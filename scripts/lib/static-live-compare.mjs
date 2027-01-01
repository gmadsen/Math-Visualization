// ABOUTME: Pure comparison engine between a widget's plain static fallback (JS disabled) and its first live frame
// ABOUTME: (#637 item 5): detects missing labels, premature answer reveals, mount failures, and major layout shifts.

import { parse } from 'node-html-parser';

export const DEFAULT_THRESHOLDS = {
  maxHeightShiftPx: 48,
  maxHeightShiftRatio: 0.2,
  minStaticLabelsForDropCheck: 2,
  minRevealLeakChars: 12,
};

/** Normalize label text for static-vs-live comparison (whitespace + Unicode minus). */
export function normalizeLabel(s) {
  return String(s || '')
    .replace(/\u2212/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Resolve a CLI topic/story slug (or served path) to its relative served HTML path. */
export function resolveTargetPath(rawSlug, storySlugSet = new Set()) {
  const clean = String(rawSlug || '').trim().replace(/^\.\//, '').replace(/\.html$/, '');
  if (!clean) return '';
  if (clean.startsWith('stories/')) return `${clean}.html`;
  if (storySlugSet.has(clean)) return `stories/${clean}.html`;
  return `${clean}.html`;
}

/** True for named labels (not bare axis tick numbers or punctuation). */
export function isSubstantiveLabel(s) {
  const n = normalizeLabel(s);
  return n.length > 0 && /[A-Za-z\u0370-\u03FF\u2100-\u214F]/.test(n);
}

function parseViewBox(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const parts = raw.trim().split(/[\s,]+/).map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) return null;
  const [x, y, w, h] = parts;
  if (w <= 0 || h <= 0) return null;
  return { x, y, w, h };
}

/**
 * Pure HTML check (no browser required) on every static-fallback widget in a
 * rendered page: verifies svg.mv-static presence, valid positive viewBox, and
 * absence of premature met/reveal states in the static markup.
 */
export function inspectStaticMarkup(html, slug = '') {
  const root = parse(html);
  const widgets = root.querySelectorAll('.widget[data-figure-state="static"]');
  const findings = [];
  const staticWidgets = [];

  for (const w of widgets) {
    const widgetId = w.getAttribute('id') || '(anonymous)';
    const figure = w.getAttribute('data-figure') || '';
    const svg = w.querySelector('svg.mv-static');
    const vb = svg ? parseViewBox(svg.getAttribute('viewBox')) : null;
    const labels = svg
      ? svg.querySelectorAll('text').map((t) => normalizeLabel(t.textContent)).filter(Boolean)
      : [];

    staticWidgets.push({ widgetId, figure, hasSvg: Boolean(svg), viewBox: vb, labelCount: labels.length });

    if (!svg) {
      findings.push({
        slug,
        widgetId,
        kind: 'empty-static-fallback',
        detail: 'data-figure-state="static" widget has no <svg class="mv-static"> fallback',
      });
    } else if (!vb) {
      findings.push({
        slug,
        widgetId,
        kind: 'invalid-static-viewbox',
        detail: `svg.mv-static has missing or non-positive viewBox (${JSON.stringify(svg.getAttribute('viewBox'))})`,
      });
    }

    if (w.querySelector('[data-state="met"], [data-met="true"], .mv-targets[data-state="conceded"]')) {
      findings.push({
        slug,
        widgetId,
        kind: 'premature-reveal',
        detail: 'static fallback markup already marks a goal/target as met or conceded before interaction',
      });
    }
    const revealedCommit = w.querySelectorAll('.mv-commit[data-state="revealed"], .mv-choices.is-marked')
      .find((el) => !el.hasAttribute('hidden'));
    if (revealedCommit) {
      findings.push({
        slug,
        widgetId,
        kind: 'premature-reveal',
        detail: 'static fallback markup renders a teaching panel in its revealed/marked state before interaction',
      });
    }
    const openReveal = w.querySelectorAll('[data-role="reveal"], .mv-predict-reveal, .mv-answer').find((el) => !el.hasAttribute('hidden'));
    if (openReveal && normalizeLabel(openReveal.textContent).length > 0) {
      findings.push({
        slug,
        widgetId,
        kind: 'premature-reveal',
        detail: 'static fallback markup leaves a reveal block unhidden before interaction',
      });
    }
  }

  return { slug, staticWidgets, findings };
}

/**
 * Compare one widget's JS-disabled static snapshot with its pre-interaction
 * first live frame snapshot.
 *
 * Snapshot shape:
 * {
 *   slug, widgetId, figure, figureState,
 *   widgetWidth, widgetHeight, figureWidth, figureHeight, overflowPx,
 *   labels: string[],
 *   hasMetTarget: boolean,
 *   visibleReveals: string[],
 *   hiddenRevealTexts: string[],
 *   visibleText: string,
 * }
 */
export function compareWidgetFrames(staticSnap, liveSnap, customThresholds = {}) {
  const t = { ...DEFAULT_THRESHOLDS, ...customThresholds };
  const slug = (liveSnap && liveSnap.slug) || (staticSnap && staticSnap.slug) || '';
  const widgetId = (liveSnap && liveSnap.widgetId) || (staticSnap && staticSnap.widgetId) || '';
  const findings = [];

  if (staticSnap && !liveSnap) {
    const staticLabels = [...new Set((staticSnap.labels || []).map(normalizeLabel).filter(isSubstantiveLabel))];
    findings.push({
      slug,
      widgetId,
      kind: 'widget-missing-live',
      detail: 'widget present in static fallback disappeared or lost its id during live initialization',
    });
    return {
      slug,
      widgetId,
      findings,
      metrics: {
        staticHeight: Math.round(staticSnap.widgetHeight || 0),
        liveHeight: 0,
        heightDeltaPx: -Math.round(staticSnap.widgetHeight || 0),
        staticLabelCount: staticLabels.length,
        liveLabelCount: 0,
      },
    };
  }

  const isFigureModule = Boolean(staticSnap.figure || liveSnap.figure);

  // 1. Mount & fallback presence
  if (staticSnap.figureState === 'static' && staticSnap.figureHeight <= 0) {
    findings.push({
      slug,
      widgetId,
      kind: 'empty-static-fallback',
      detail: 'static fallback figure rendered with zero height under JS disabled',
    });
  }
  if (isFigureModule && staticSnap.figureState === 'static' && liveSnap.figureState !== 'live') {
    findings.push({
      slug,
      widgetId,
      kind: 'mount-failed',
      detail: `figure "${staticSnap.figure || liveSnap.figure}" remained "${liveSnap.figureState || 'static'}" instead of mounting live`,
    });
  }

  // 2. Missing labels (static -> live drops, or unlabeled static fallback when live has named labels)
  const staticLabels = [...new Set((staticSnap.labels || []).map(normalizeLabel).filter(isSubstantiveLabel))];
  const liveLabels = [...new Set((liveSnap.labels || []).map(normalizeLabel).filter(isSubstantiveLabel))];
  const liveSet = new Set(liveLabels);
  const labelPresentInLive = (lbl) => {
    if (liveSet.has(lbl)) return true;
    if (lbl.length < 2) {
      const esc = lbl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`(?:^|[^A-Za-z0-9_])${esc}(?:$|[^A-Za-z0-9_])`);
      return liveLabels.some((l) => re.test(l));
    }
    return liveLabels.some((l) => l.includes(lbl));
  };

  const droppedFromStatic = staticLabels.filter((lbl) => !labelPresentInLive(lbl));
  if (droppedFromStatic.length > 0 && staticSnap.figureState === 'static' && liveSnap.figureState === 'live') {
    findings.push({
      slug,
      widgetId,
      kind: 'missing-live-label',
      detail: `static label(s) missing from first live frame: ${droppedFromStatic.slice(0, 6).join(', ')}`,
    });
  }
  if (
    staticSnap.figureState === 'static' &&
    liveSnap.figureState === 'live' &&
    staticLabels.length === 0 &&
    liveLabels.length >= t.minStaticLabelsForDropCheck
  ) {
    findings.push({
      slug,
      widgetId,
      kind: 'missing-static-labels',
      detail: `static fallback has 0 named labels while first live frame shows ${liveLabels.length} (${liveLabels.slice(0, 4).join(', ')})`,
    });
  }

  // 3. Premature answer reveals
  if (staticSnap.hasMetTarget || (staticSnap.visibleReveals || []).length > 0) {
    findings.push({
      slug,
      widgetId,
      kind: 'premature-reveal',
      detail: 'static fallback shows a met target or visible reveal before interaction',
    });
  }
  if (liveSnap.hasMetTarget || (liveSnap.visibleReveals || []).length > 0) {
    findings.push({
      slug,
      widgetId,
      kind: 'premature-reveal',
      detail: 'first live frame shows a met target or visible reveal before interaction',
    });
  }
  const staticVisibleNorm = normalizeLabel(staticSnap.visibleText || '');
  for (const hiddenText of liveSnap.hiddenRevealTexts || []) {
    const norm = normalizeLabel(hiddenText);
    if (norm.length >= t.minRevealLeakChars && staticVisibleNorm.includes(norm)) {
      findings.push({
        slug,
        widgetId,
        kind: 'static-reveal-leak',
        detail: `static fallback exposes text hidden in the live reveal ("${norm.slice(0, 60)}")`,
      });
      break;
    }
  }

  // 4. Major layout shifts between static fallback and first live frame
  const heightDeltaPx = liveSnap.widgetHeight - staticSnap.widgetHeight;
  const absHeightDelta = Math.abs(heightDeltaPx);
  const heightRatio = staticSnap.widgetHeight > 0 ? absHeightDelta / staticSnap.widgetHeight : (absHeightDelta > 0 ? 1 : 0);
  if (absHeightDelta > t.maxHeightShiftPx && heightRatio > t.maxHeightShiftRatio) {
    findings.push({
      slug,
      widgetId,
      kind: 'layout-shift',
      detail: `widget height shifted from ${Math.round(staticSnap.widgetHeight)}px to ${Math.round(liveSnap.widgetHeight)}px (${heightDeltaPx >= 0 ? '+' : ''}${Math.round(heightDeltaPx)}px, ${(heightRatio * 100).toFixed(0)}%)`,
    });
  }
  if ((liveSnap.overflowPx || 0) > 2 && (staticSnap.overflowPx || 0) <= 2) {
    findings.push({
      slug,
      widgetId,
      kind: 'horizontal-overflow',
      detail: `live mount introduced ${Math.round(liveSnap.overflowPx)}px of horizontal overflow`,
    });
  }

  return {
    slug,
    widgetId,
    findings,
    metrics: {
      staticHeight: Math.round(staticSnap.widgetHeight || 0),
      liveHeight: Math.round(liveSnap.widgetHeight || 0),
      heightDeltaPx: Math.round(heightDeltaPx || 0),
      staticLabelCount: staticLabels.length,
      liveLabelCount: liveLabels.length,
    },
  };
}

/** Aggregate per-widget comparison results into a report. */
export function summarizeStaticLiveReport(results) {
  const byKind = {};
  const allFindings = [];
  for (const r of results) {
    for (const f of r.findings) {
      allFindings.push(f);
      byKind[f.kind] = (byKind[f.kind] || 0) + 1;
    }
  }
  return {
    widgetsChecked: results.length,
    cleanWidgets: results.filter((r) => r.findings.length === 0).length,
    totalFindings: allFindings.length,
    byKind,
    findings: allFindings,
    results,
  };
}

/** Render a concise Markdown summary of a static-vs-live comparison report. */
export function formatStaticLiveMarkdown(report) {
  const lines = [
    '# Static Fallback vs. First Live Frame Audit',
    '',
    `- Widgets checked: **${report.widgetsChecked}** (${report.cleanWidgets} clean, **${report.totalFindings}** finding(s))`,
  ];
  if (Object.keys(report.byKind).length) {
    lines.push('', '| Finding kind | Count |', '|---|---:|');
    for (const [kind, count] of Object.entries(report.byKind).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))) {
      lines.push(`| \`${kind}\` | ${count} |`);
    }
  }
  if (report.findings.length) {
    lines.push('', '## Findings', '');
    for (const f of report.findings) {
      lines.push(`- \`${f.slug}\` \`#${f.widgetId}\` (\`${f.kind}\`): ${f.detail}`);
    }
  }
  return `${lines.join('\n')}\n`;
}
