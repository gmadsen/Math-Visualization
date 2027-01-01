// ABOUTME: Pure keyboard traversal analysis and dense-SVG focus markup inspection (#637 item 11):
// ABOUTME: ensures widget controls remain keyboard-discoverable when diagrams contain hundreds of SVG elements.

import { parse } from 'node-html-parser';

export const DEFAULT_KEYBOARD_LIMITS = {
  maxSvgStopsPerWidget: 16,
  maxTotalStepsBeforeWarn: 180,
};

const DECORATIVE_SVG_TAGS = new Set(['path', 'line', 'rect', 'circle', 'ellipse', 'polygon', 'polyline', 'g', 'text']);

/**
 * Pure-Node HTML check on a rendered page (no browser needed): counts SVG
 * primitives vs. focusable controls and flags positive tabindex values or
 * decorative SVG primitives accidentally placed in the tab order.
 */
export function inspectDensePageFocusMarkup(html, slug = '') {
  const root = parse(html);
  const findings = [];
  const allSvgPrimitives = root.querySelectorAll('svg path, svg line, svg rect, svg circle, svg ellipse, svg polygon, svg polyline, svg text').length;

  // Positive tabindex breaks natural document tab order.
  for (const el of root.querySelectorAll('[tabindex]')) {
    const raw = el.getAttribute('tabindex');
    const num = Number(raw);
    if (Number.isFinite(num) && num > 0) {
      findings.push({
        slug,
        widgetId: el.closest('.widget')?.getAttribute('id') || '(page)',
        kind: 'positive-tabindex',
        detail: `<${el.rawTagName.toLowerCase()} tabindex="${raw}"> disrupts natural keyboard tab order`,
      });
    }
  }

  // Decorative SVG primitives must not sit in the tab order without interactive semantics.
  for (const svg of root.querySelectorAll('svg')) {
    const widgetId = svg.closest('.widget')?.getAttribute('id') || '(page)';
    for (const el of svg.querySelectorAll('[tabindex]')) {
      const tag = el.rawTagName.toLowerCase();
      const ti = Number(el.getAttribute('tabindex'));
      if (!DECORATIVE_SVG_TAGS.has(tag) || !Number.isFinite(ti) || ti < 0) continue;
      const cls = el.getAttribute('class') || '';
      const hasInteractiveSemantics = Boolean(
        el.getAttribute('role') ||
        el.getAttribute('aria-label') ||
        el.getAttribute('aria-labelledby') ||
        /\bmv-(?:handle|hit)\b/.test(cls),
      );
      if (!hasInteractiveSemantics) {
        findings.push({
          slug,
          widgetId,
          kind: 'decorative-svg-focusable',
          detail: `<${tag} tabindex="${ti}"> inside SVG has no role or accessible label`,
        });
      }
    }
  }

  const widgets = root.querySelectorAll('.widget[id]').map((w) => ({
    widgetId: w.getAttribute('id'),
    svgElementCount: w.querySelectorAll('svg path, svg line, svg rect, svg circle, svg ellipse, svg polygon, svg polyline, svg text').length,
    nativeControlCount: w.querySelectorAll('button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), a[href]').length,
  }));

  return {
    slug,
    svgElementCount: allSvgPrimitives,
    widgetCount: widgets.length,
    widgets,
    findings,
  };
}

/**
 * Decide whether the next focused element in a Tab walk should be recorded,
 * treated as a full-document wrap, or flagged as a keyboard trap (stuck focus
 * or 2-node oscillation A -> B -> A -> B, including when the trap starts at
 * the very first recorded element).
 */
export function classifyTabStep(tabOrder, nextInfo, totalPageFocusable = 0) {
  const prev = tabOrder[tabOrder.length - 1];
  if (prev && prev.nodeId === nextInfo.nodeId) {
    return {
      action: 'trapped',
      trapWidgetId: nextInfo.widgetId || '(page)',
      trapDetail: `focus stuck on <${nextInfo.tag}> ("${nextInfo.label}")`,
    };
  }
  if (tabOrder.length >= 3) {
    const n = tabOrder.length;
    if (
      tabOrder[n - 2].nodeId === nextInfo.nodeId &&
      tabOrder[n - 3].nodeId === tabOrder[n - 1].nodeId
    ) {
      return {
        action: 'trapped',
        trapWidgetId: nextInfo.widgetId || '(page)',
        trapDetail: `focus oscillating between <${tabOrder[n - 1].tag}> and <${nextInfo.tag}>`,
      };
    }
  }
  if (tabOrder.length >= 2 && nextInfo.nodeId === tabOrder[0].nodeId) {
    // Returning to the first element after only 2 stops (A -> B -> A) could be
    // a 2-node focus trap rather than a real document wrap; only accept it as a
    // wrap when the page genuinely has <= 2 focusable controls, otherwise let
    // the next Tab step confirm whether focus oscillates (A -> B -> A -> B).
    if (tabOrder.length >= 3 || (totalPageFocusable > 0 && totalPageFocusable <= 2)) {
      return { action: 'wrapped' };
    }
  }
  return { action: 'record' };
}

/**
 * Self-contained DOM cataloger that runs identically in Playwright
 * (`page.evaluate(catalogPageControls, ...)`) and in Node JSDOM tests
 * (`catalogPageControls({ checkLayout: false }, dom.window)`).
 *
 * Catalogs every visible interactive control per `.widget[id]` independently
 * of its current `tabindex`, so standalone SVG buttons/sliders that lose
 * `tabindex="0"` or receive `tabindex="-1"` are still cataloged and reported
 * as `unreachable-control`, while intentional roving-tabindex groups (where a
 * visible peer in the same composite/cell/link/pressed group holds
 * `tabindex="0"`) are not falsely flagged.
 */
export function catalogPageControls(opts = {}, winOverride = null) {
  const win = winOverride || window;
  const doc = win.document;
  const checkLayout = opts.checkLayout !== false;
  const ids = new WeakMap();
  let seq = 1;
  const idOf = (el) => {
    if (!el) return 0;
    if (!ids.has(el)) ids.set(el, seq++);
    return ids.get(el);
  };
  win.__mvKbIdOf = idOf;

  const isVisible = (el) => {
    if (!el || el.hidden || el.closest('[hidden], [aria-hidden="true"], svg.mv-static')) return false;
    if (checkLayout) {
      if (typeof el.checkVisibility === 'function' && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) {
        return false;
      }
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    }
    return true;
  };

  const nameOf = (el) => {
    const aria = el.getAttribute('aria-label');
    if (aria && aria.trim()) return aria.trim();
    const labelledBy = el.getAttribute('aria-labelledby');
    if (labelledBy) {
      const joined = labelledBy.split(/\s+/).map((id) => doc.getElementById(id)?.textContent?.trim() || '').filter(Boolean).join(' ');
      if (joined) return joined;
    }
    if (el.id) {
      const esc = win.CSS && typeof win.CSS.escape === 'function' ? win.CSS.escape(el.id) : el.id.replace(/(["\\])/g, '\\$1');
      const lbl = doc.querySelector(`label[for="${esc}"]`);
      if (lbl && lbl.textContent?.trim()) return lbl.textContent.trim();
    }
    const wrappingLabel = el.closest('label');
    if (wrappingLabel && wrappingLabel.textContent?.trim()) return wrappingLabel.textContent.trim();
    const tag = el.tagName.toLowerCase();
    if (tag === 'input') {
      const type = (el.getAttribute('type') || 'text').toLowerCase();
      if (type === 'button' || type === 'submit' || type === 'reset') {
        const val = (el.getAttribute('value') || '').trim();
        if (val) return val.slice(0, 80);
        if (type === 'submit') return 'Submit';
        if (type === 'reset') return 'Reset';
      } else if (type === 'image') {
        const alt = (el.getAttribute('alt') || '').trim();
        if (alt) return alt.slice(0, 80);
      }
    } else if (tag !== 'select' && tag !== 'textarea') {
      const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (txt) return txt.slice(0, 80);
    }
    return (el.getAttribute('title') || el.getAttribute('placeholder') || '').trim();
  };
  win.__mvKbNameOf = nameOf;

  const NATIVE_TAGS = new Set(['button', 'input', 'select', 'textarea', 'a']);
  const isTabEligible = (el) => {
    const ti = el.getAttribute('tabindex');
    if (ti !== null) {
      const n = Number(ti);
      return Number.isFinite(n) && n >= 0;
    }
    const tag = el.tagName.toLowerCase();
    if (tag === 'a') return el.hasAttribute('href');
    return NATIVE_TAGS.has(tag);
  };

  const isRovingInactiveSibling = (el) => {
    if (isTabEligible(el)) return false;
    if (el.getAttribute('tabindex') !== '-1') return false;
    const svg = el.closest('svg');
    if (svg) {
      if (el.classList.contains('mv-cell') || el.hasAttribute('data-cell')) {
        return [...svg.querySelectorAll('.mv-cell[tabindex="0"], [data-cell][tabindex="0"]')].some(isVisible);
      }
      if (el.classList.contains('mv-link') || el.hasAttribute('data-link')) {
        return [...svg.querySelectorAll('.mv-link[tabindex="0"], [data-link][tabindex="0"]')].some(isVisible);
      }
      if (el.getAttribute('role') === 'button' && el.hasAttribute('aria-pressed')) {
        const scope = el.parentElement || svg;
        return [...scope.querySelectorAll('[role="button"][aria-pressed][tabindex="0"]')].some(isVisible);
      }
    }
    const composite = el.closest('[role="radiogroup"], [role="tablist"], [role="listbox"], [role="menu"], [role="toolbar"], [role="grid"]');
    if (composite) {
      return [...composite.querySelectorAll('[tabindex="0"]')].some(isVisible);
    }
    return false;
  };

  const isInactiveNativeRadio = (el) => {
    if (el.tagName.toLowerCase() !== 'input' || (el.getAttribute('type') || '').toLowerCase() !== 'radio') {
      return false;
    }
    const name = el.getAttribute('name');
    if (!name) return false;
    const scope = el.form || doc;
    const peers = [...scope.querySelectorAll('input[type="radio"]:not(:disabled)')]
      .filter((r) => (r.form || doc) === scope && r.getAttribute('name') === name && isVisible(r) && isTabEligible(r));
    if (peers.length <= 1) return false;
    const active = peers.find((r) => r.checked) || peers[0];
    return el !== active;
  };

  const SVG_SEL = 'svg path, svg line, svg rect, svg circle, svg ellipse, svg polygon, svg polyline, svg text';
  const CONTROL_SEL = [
    'button:not(:disabled)',
    'input:not(:disabled):not([type="hidden"])',
    'select:not(:disabled)',
    'textarea:not(:disabled)',
    'a[href]',
    '.mv-handle',
    '.drag-handle',
    '.mv-hit',
    '.mv-cell',
    '.mv-link',
    '[role="button"]',
    '[role="slider"]',
    '[role="checkbox"]',
    '[role="radio"]',
    '[role="switch"]',
    '[role="tab"]',
    '[role="spinbutton"]',
  ].join(', ');

  const isDisabledControl = (el) => Boolean(el.matches?.(':disabled'));
  const restStyles = new WeakMap();
  const snapStyle = (el) => {
    if (typeof win.getComputedStyle !== 'function') return null;
    const st = win.getComputedStyle(el);
    return {
      borderTopColor: st.borderTopColor,
      borderRightColor: st.borderRightColor,
      borderBottomColor: st.borderBottomColor,
      borderLeftColor: st.borderLeftColor,
      borderTopWidth: st.borderTopWidth,
      backgroundColor: st.backgroundColor,
      boxShadow: st.boxShadow,
      filter: st.filter,
    };
  };
  win.__mvKbHasFocusStyleDelta = (el, focusedStyle) => {
    const base = restStyles.get(el);
    if (!base || !focusedStyle) return false;
    return (
      focusedStyle.borderTopColor !== base.borderTopColor ||
      focusedStyle.borderRightColor !== base.borderRightColor ||
      focusedStyle.borderBottomColor !== base.borderBottomColor ||
      focusedStyle.borderLeftColor !== base.borderLeftColor ||
      focusedStyle.borderTopWidth !== base.borderTopWidth ||
      focusedStyle.backgroundColor !== base.backgroundColor ||
      focusedStyle.boxShadow !== base.boxShadow ||
      focusedStyle.filter !== base.filter
    );
  };

  const widgets = [];
  for (const w of doc.querySelectorAll('.widget[id]')) {
    const controls = [];
    for (const el of w.querySelectorAll(CONTROL_SEL)) {
      if (!isVisible(el) || isDisabledControl(el)) continue;
      if (el.getAttribute('aria-disabled') === 'true' && !isTabEligible(el)) continue;
      if (isRovingInactiveSibling(el)) continue;
      if (isInactiveNativeRadio(el)) continue;
      controls.push({
        nodeId: idOf(el),
        tag: el.tagName.toLowerCase(),
        role: el.getAttribute('role') || '',
        label: nameOf(el),
        inSvg: Boolean(el.closest('svg')),
      });
    }
    widgets.push({
      widgetId: w.id,
      svgElementCount: w.querySelectorAll(SVG_SEL).length,
      controls,
    });
  }

  let totalPageFocusable = 0;
  for (const el of doc.querySelectorAll(CONTROL_SEL)) {
    if (!isVisible(el) || isDisabledControl(el)) continue;
    const snap = snapStyle(el);
    if (snap) restStyles.set(el, snap);
    if (isTabEligible(el) && !isInactiveNativeRadio(el)) totalPageFocusable++;
  }

  return {
    svgElementCount: doc.querySelectorAll(SVG_SEL).length,
    totalPageFocusable,
    widgets,
  };
}

/**
 * Analyze a recorded Playwright Tab-traversal session on one page.
 *
 * Recording shape:
 * {
 *   slug, svgElementCount, totalTabSteps, truncated, trapped, trapDetail,
 *   tabOrder: Array<{ step, nodeId, widgetId, tag, role, label, inSvg, hasFocusCue }>,
 *   widgets: Array<{
 *     widgetId, svgElementCount,
 *     controls: Array<{ nodeId, tag, role, label, inSvg }>
 *   }>
 * }
 */
export function analyzeKeyboardTraversal(recording, customLimits = {}) {
  const limits = { ...DEFAULT_KEYBOARD_LIMITS, ...customLimits };
  const slug = recording.slug || '';
  const findings = [];

  if (recording.trapped) {
    findings.push({
      slug,
      widgetId: recording.trapWidgetId || '(page)',
      kind: 'keyboard-trap',
      detail: recording.trapDetail || 'Tab focus failed to advance',
    });
  }

  const reachedNodeIds = new Set((recording.tabOrder || []).map((s) => s.nodeId));
  const svgStopsByWidget = new Map();
  let lastReachedWidgetIdx = -1;

  for (const step of recording.tabOrder || []) {
    const wid = step.widgetId || '(page)';
    if (step.inSvg) {
      svgStopsByWidget.set(wid, (svgStopsByWidget.get(wid) || 0) + 1);
    }
    if (!String(step.label || '').trim()) {
      findings.push({
        slug,
        widgetId: wid,
        kind: 'unnamed-focus-stop',
        detail: `Tab step ${step.step} focused <${step.tag}> with empty accessible name`,
      });
    }
    if (step.hasFocusCue === false) {
      findings.push({
        slug,
        widgetId: wid,
        kind: 'missing-focus-cue',
        detail: `Tab step ${step.step} focused <${step.tag}> ("${step.label || ''}") with no visible focus indicator`,
      });
    }
  }

  const widgets = recording.widgets || [];
  widgets.forEach((w, idx) => {
    if ((w.controls || []).some((c) => reachedNodeIds.has(c.nodeId))) {
      lastReachedWidgetIdx = idx;
    }
  });

  if (recording.truncated) {
    findings.push({
      slug,
      widgetId: '(page)',
      kind: 'traversal-truncated',
      detail: `stopped at ${recording.totalTabSteps} Tab steps before wrapping around the page`,
    });
  }

  let totalControls = 0;
  let reachedControls = 0;
  widgets.forEach((w, idx) => {
    const svgStops = svgStopsByWidget.get(w.widgetId) || 0;
    if (svgStops > limits.maxSvgStopsPerWidget) {
      findings.push({
        slug,
        widgetId: w.widgetId,
        kind: 'svg-focus-flood',
        detail: `${svgStops} SVG tab stops in one widget (limit ${limits.maxSvgStopsPerWidget}) across ${w.svgElementCount} SVG primitives`,
      });
    }

    const atOrBeyondTruncation = Boolean(recording.truncated && idx >= lastReachedWidgetIdx);
    for (const c of w.controls || []) {
      totalControls++;
      if (reachedNodeIds.has(c.nodeId)) {
        reachedControls++;
      } else if (!atOrBeyondTruncation) {
        findings.push({
          slug,
          widgetId: w.widgetId,
          kind: 'unreachable-control',
          detail: `visible <${c.tag}> ("${c.label || c.role || 'unnamed'}") was never reached during Tab traversal`,
        });
      }
    }
  });

  return {
    slug,
    svgElementCount: recording.svgElementCount || 0,
    totalTabSteps: recording.totalTabSteps || (recording.tabOrder || []).length,
    totalControls,
    reachedControls,
    svgFocusStops: [...svgStopsByWidget.values()].reduce((a, b) => a + b, 0),
    truncated: Boolean(recording.truncated),
    findings,
  };
}

/** Aggregate per-page keyboard traversal analyses into a report. */
export function summarizeKeyboardReport(analyses) {
  const byKind = {};
  const allFindings = [];
  for (const a of analyses) {
    for (const f of a.findings) {
      allFindings.push(f);
      byKind[f.kind] = (byKind[f.kind] || 0) + 1;
    }
  }
  return {
    pagesChecked: analyses.length,
    totalFindings: allFindings.length,
    byKind,
    pages: analyses,
    findings: allFindings,
  };
}

/** Render a concise Markdown summary table of dense-page keyboard traversals. */
export function formatKeyboardMarkdown(report) {
  const lines = [
    '# Dense-Page Keyboard Traversal Audit',
    '',
    `- Pages recorded: **${report.pagesChecked}** (**${report.totalFindings}** finding(s))`,
    '',
    '| Page | SVG elements | Tab steps | Controls reached | SVG tab stops | Findings |',
    '|---|---:|---:|---:|---:|---:|',
  ];
  for (const p of report.pages) {
    lines.push(`| \`${p.slug}\` | ${p.svgElementCount} | ${p.totalTabSteps}${p.truncated ? '+' : ''} | ${p.reachedControls}/${p.totalControls} | ${p.svgFocusStops} | ${p.findings.length} |`);
  }
  if (report.findings.length) {
    lines.push('', '## Findings', '');
    for (const f of report.findings) {
      lines.push(`- \`${f.slug}\` \`#${f.widgetId}\` (\`${f.kind}\`): ${f.detail}`);
    }
  }
  return `${lines.join('\n')}\n`;
}
