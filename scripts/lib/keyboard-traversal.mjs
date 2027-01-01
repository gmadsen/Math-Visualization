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
