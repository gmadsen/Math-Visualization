// ABOUTME: Pure redraw-latency statistics, budget checking, and reporting grouped by input type
// ABOUTME: (pointer-drag, slider, button, keyboard) for scripts/profile-redraw-latency.mjs.

export const INPUT_TYPES = ['pointer-drag', 'slider', 'button', 'keyboard'];

/**
 * Nearest-rank percentile on a non-empty sorted numeric array (`p` in [0, 1]).
 * @param {number[]} sorted
 * @param {number} p
 */
export function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil(sorted.length * p) - 1));
  return sorted[idx];
}

/**
 * Summarize a numeric array of durations in milliseconds.
 * @param {number[]} values
 */
export function summarizeDurations(values) {
  const clean = values.filter((v) => Number.isFinite(v) && v >= 0).sort((a, b) => a - b);
  if (!clean.length) return { count: 0, min: 0, p50: 0, p95: 0, max: 0, mean: 0 };
  const sum = clean.reduce((a, b) => a + b, 0);
  return {
    count: clean.length,
    min: clean[0],
    p50: percentile(clean, 0.5),
    p95: percentile(clean, 0.95),
    max: clean[clean.length - 1],
    mean: sum / clean.length,
  };
}

/**
 * Group raw latency samples `{ inputType, page, widgetId, ms }` by input type
 * and by page, computing percentiles and optional budget failures.
 *
 * @param {Array<{ inputType: string, page: string, widgetId: string, ms: number }>} samples
 * @param {{ pointerCancelChecks?: Array<{ page: string, widgetId: string, ok: boolean, detail?: string }>, maxP95Ms?: number | null }} [opts]
 */
export function summarizeLatencyReport(samples, { pointerCancelChecks = [], maxP95Ms = null } = {}) {
  /** @type {Map<string, number[]>} */
  const byInputMap = new Map();
  /** @type {Map<string, number[]>} */
  const byPageMap = new Map();
  for (const s of samples) {
    if (!Number.isFinite(s.ms) || s.ms < 0) continue;
    if (!byInputMap.has(s.inputType)) byInputMap.set(s.inputType, []);
    byInputMap.get(s.inputType).push(s.ms);
    if (!byPageMap.has(s.page)) byPageMap.set(s.page, []);
    byPageMap.get(s.page).push(s.ms);
  }

  const knownOrder = new Set(INPUT_TYPES);
  const inputOrder = [
    ...INPUT_TYPES.filter((t) => byInputMap.has(t)),
    ...[...byInputMap.keys()].filter((t) => !knownOrder.has(t)).sort(),
  ];

  const byInputType = {};
  for (const type of inputOrder) {
    byInputType[type] = summarizeDurations(byInputMap.get(type));
  }

  const byPage = [...byPageMap.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([page, vals]) => ({ page, ...summarizeDurations(vals) }));

  const overall = summarizeDurations(samples.map((s) => s.ms));

  const failures = [];
  if (typeof maxP95Ms === 'number' && Number.isFinite(maxP95Ms)) {
    for (const [type, stats] of Object.entries(byInputType)) {
      if (stats.count > 0 && stats.p95 > maxP95Ms) {
        failures.push(`${type} p95 redraw latency ${stats.p95.toFixed(1)} ms exceeds budget ${maxP95Ms.toFixed(1)} ms`);
      }
    }
  }
  for (const check of pointerCancelChecks) {
    if (!check.ok) {
      failures.push(`${check.page} #${check.widgetId}: pointercancel left an active drag${check.detail ? ` (${check.detail})` : ''}`);
    }
  }

  return {
    totalSamples: overall.count,
    overall,
    byInputType,
    byPage,
    pointerCancelChecks,
    failures,
  };
}

const fmtMs = (n) => `${n.toFixed(1)} ms`;

/** Render a human-readable Markdown report of latency stats by input type. */
export function formatLatencyMarkdown(report) {
  const lines = [
    '# Redraw Latency Profile by Input Type',
    '',
    `- Total samples: **${report.totalSamples}**`,
    `- Overall p50 / p95 / max: **${fmtMs(report.overall.p50)}** / **${fmtMs(report.overall.p95)}** / **${fmtMs(report.overall.max)}**`,
    '',
    '| Input type | Samples | Min | p50 | p95 | Max | Mean |',
    '|---|---:|---:|---:|---:|---:|---:|',
  ];
  for (const [type, s] of Object.entries(report.byInputType)) {
    lines.push(`| \`${type}\` | ${s.count} | ${fmtMs(s.min)} | ${fmtMs(s.p50)} | ${fmtMs(s.p95)} | ${fmtMs(s.max)} | ${fmtMs(s.mean)} |`);
  }
  if (report.pointerCancelChecks.length) {
    const passed = report.pointerCancelChecks.filter((c) => c.ok).length;
    lines.push('', `## Pointer cancellation checks (${passed}/${report.pointerCancelChecks.length} passed)`, '');
    for (const c of report.pointerCancelChecks) {
      lines.push(`- ${c.ok ? 'PASS' : 'FAIL'} \`${c.page}\` \`#${c.widgetId}\`${c.detail ? ` — ${c.detail}` : ''}`);
    }
  }
  if (report.failures.length) {
    lines.push('', '## Failures', '');
    for (const f of report.failures) lines.push(`- ${f}`);
  }
  return `${lines.join('\n')}\n`;
}
