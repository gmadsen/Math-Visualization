// ABOUTME: Fixture gallery for adopted figure families (#637 item 6): renders near-empty, ordinary, crowded, and
// ABOUTME: degenerate stress cases through shared layout/plane/static-figure engines and checks geometry/token invariants.

import {
  alongSegment,
  aroundPoint,
  boxAt,
  boxesOverlap,
  clipLine,
  clipSegment,
  placeLabels,
  plotFrame,
} from '../../js/figures/layout.mjs';
import { layout as planeLayout, narrowHeight, record as recordPlane } from '../../js/figures/plane-scene.mjs';
import {
  accentText,
  staticPanels,
  svgCircle,
  svgLine,
  svgPlotFrame,
  svgPolyline,
  svgText,
} from '../../widgets/_shared/static-figure.mjs';

export const STRESS_CASES = ['near-empty', 'ordinary', 'crowded', 'degenerate'];
export const DEFAULT_WIDTHS = [640, 360];

const measureText = (text, px = 12) => [Math.max(8, String(text || '').length * px * 0.58), px * 1.25];

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Check any generated SVG string for NaN/Infinity, valid viewBox, and theme-token discipline. */
export function auditFixtureSvg(svg, { requireCleanLabels = false, labelPlacements = null, frame = null } = {}) {
  const issues = [];
  if (!svg || !svg.includes('<svg')) {
    issues.push('missing <svg> output');
    return issues;
  }
  if (/\b(?:NaN|Infinity|-Infinity)\b/.test(svg)) {
    issues.push('non-finite coordinate (NaN or Infinity) in SVG markup');
  }
  const vbMatch = svg.match(/\bviewBox="([^"]+)"/);
  if (!vbMatch) {
    issues.push('missing viewBox attribute');
  } else {
    const nums = vbMatch[1].trim().split(/[\s,]+/).map(Number);
    if (nums.length !== 4 || nums.some((n) => !Number.isFinite(n)) || nums[2] <= 0 || nums[3] <= 0) {
      issues.push(`invalid viewBox "${vbMatch[1]}"`);
    }
  }
  if (/#[0-9a-f]{3,8}\b/i.test(svg)) {
    issues.push('hardcoded hex color literal found in fixture SVG (use theme tokens)');
  }
  for (const m of svg.matchAll(/<rect\b([^>]*)>/gi)) {
    const attrs = m[1];
    const wm = attrs.match(/\bwidth="([^"]+)"/i);
    const hm = attrs.match(/\bheight="([^"]+)"/i);
    const rw = wm ? Number(wm[1]) : 1;
    const rh = hm ? Number(hm[1]) : 1;
    if (!Number.isFinite(rw) || !Number.isFinite(rh) || rw <= 0 || rh <= 0) {
      issues.push(`non-positive <rect> dimensions (width=${wm?.[1]}, height=${hm?.[1]})`);
      break;
    }
  }
  if (labelPlacements && frame) {
    const placed = Object.entries(labelPlacements);
    for (const [id, p] of placed) {
      if (!Number.isFinite(p.cx) || !Number.isFinite(p.cy)) {
        issues.push(`label "${id}" has non-finite position`);
      }
      if (requireCleanLabels && !p.ok) {
        issues.push(`label "${id}" could not be placed conflict-free in ordinary fixture`);
      }
    }
    if (requireCleanLabels) {
      for (let i = 0; i < placed.length; i++) {
        for (let j = i + 1; j < placed.length; j++) {
          if (boxesOverlap(placed[i][1].box, placed[j][1].box)) {
            issues.push(`labels "${placed[i][0]}" and "${placed[j][0]}" overlap in ordinary fixture`);
          }
        }
      }
    }
  }
  return issues;
}

/** Family 1: 1D/2D function plots & axes layout (`js/figures/layout.mjs` + `svgPlotFrame`). */
function renderPlotFrameFixture(stressCase, w) {
  const h = w < 480 ? 240 : 300;
  const pad = { left: 42, right: 16, top: 18, bottom: 32 };
  const frameBox = { x: 0, y: 0, w, h };

  const spec = {
    'near-empty': { x: [-2, 2], y: [-1, 1], pts: [[0, 0, 'O']], curves: [] },
    ordinary: {
      x: [-3, 3],
      y: [-2, 4],
      pts: [[-1, 1, 'a'], [1.5, 2.25, 'b']],
      curves: [Array.from({ length: 41 }, (_, i) => { const x = -3 + (6 * i) / 40; return [x, x * x - 1]; })],
    },
    crowded: {
      x: [-4, 4],
      y: [-3, 3],
      pts: Array.from({ length: 12 }, (_, i) => [-3.2 + i * 0.58, Math.sin(i * 0.8) * 2.1, `p${i + 1}`]),
      curves: [
        Array.from({ length: 61 }, (_, i) => { const x = -4 + (8 * i) / 60; return [x, 2 * Math.sin(x)]; }),
        Array.from({ length: 61 }, (_, i) => { const x = -4 + (8 * i) / 60; return [x, 1.5 * Math.cos(1.4 * x)]; }),
      ],
    },
    degenerate: {
      x: [0, 1e-4],
      y: [-1e-4, 1e-4],
      pts: [[0, 0, 'p'], [0, 0, 'q']],
      curves: [[[0, 0], [0, 0]]],
    },
  }[stressCase];

  const f = plotFrame({ w, h, pad, x: spec.x, y: spec.y, tickPx: 11, measure: measureText });
  const pixelCurves = spec.curves.map((c) => c.map(([x, y]) => f.px(x, y)));
  const pixelPts = spec.pts.map(([x, y, label]) => ({ p: f.px(x, y), label }));

  // Exercise clipSegment & clipLine on every case including degenerate zero-length segment
  const clippedSeg = pixelPts.length >= 2 ? clipSegment(pixelPts[0].p, pixelPts[1].p, f.plot) : null;
  const clippedLine = stressCase === 'ordinary' ? clipLine(f.px(0, 0), [1, -0.5], f.plot) : null;

  const labelReqs = pixelPts.map(({ p, label }, idx) => {
    const [lw, lh] = measureText(label, 12);
    return { id: `${label}-${idx}`, label, w: lw, h: lh, candidates: aroundPoint(p, 5, lw, lh) };
  });
  if (clippedSeg) {
    const [lw, lh] = measureText('sec', 11);
    labelReqs.push({ id: 'sec', label: 'sec', w: lw, h: lh, candidates: alongSegment(clippedSeg[0], clippedSeg[1], lw, lh, 4, [0.5, 0.35, 0.65]) });
  }
  const clippedCurveLines = pixelCurves.flatMap((pts) => {
    const segs = [];
    for (let i = 0; i + 1 < pts.length; i++) {
      const seg = clipSegment(pts[i], pts[i + 1], f.plot);
      if (seg) segs.push(seg);
    }
    return segs;
  });

  const placements = placeLabels({
    frame: frameBox,
    prefer: f.plot,
    lines: clippedCurveLines,
    boxes: f.tickLabels.map((t) => t.box),
    points: pixelPts.map(({ p }) => boxAt(p[0], p[1], 10, 10)),
    labels: labelReqs,
  });

  const clipId = `fix-plot-${stressCase}-${w}`;
  const curveParts = [
    ...pixelCurves.map((pts, idx) => svgPolyline(pts, { stroke: idx === 0 ? 'var(--blue)' : 'var(--violet)', 'stroke-width': 2 })),
    ...(clippedLine ? [svgLine(clippedLine, { stroke: 'var(--mute)', 'stroke-dasharray': '4 4' })] : []),
    ...(clippedSeg ? [svgLine(clippedSeg, { stroke: 'var(--green)', 'stroke-width': 1.5 })] : []),
  ];

  const parts = [
    `<title>Plot frame fixture (${stressCase})</title>`,
    `<defs><clipPath id="${clipId}"><rect x="${f.plot.x}" y="${f.plot.y}" width="${f.plot.w}" height="${f.plot.h}"/></clipPath></defs>`,
    svgPlotFrame(f, 11),
    ...(curveParts.length ? [`<g clip-path="url(#${clipId})">${curveParts.join('')}</g>`] : []),
    ...pixelPts.map(({ p }) => svgCircle(p, 4.5, { fill: 'var(--yellow)', stroke: 'var(--panel)', 'stroke-width': 1.5 })),
    ...labelReqs.map((r) => svgText(placements[r.id].cx, placements[r.id].cy, escapeHtml(r.label), 12, { fill: accentText('yellow') })),
  ];
  const svg = `<svg class="mv-static" viewBox="0 0 ${w} ${h}" role="img" aria-label="Plot frame ${stressCase}">${parts.join('')}</svg>`;
  return {
    svg,
    width: w,
    height: h,
    issues: auditFixtureSvg(svg, {
      requireCleanLabels: stressCase === 'ordinary',
      labelPlacements: placements,
      frame: frameBox,
    }),
  };
}

/** Family 2: Plane figures (`js/figures/plane-scene.mjs` + `staticPanels`). */
function renderPlaneSceneFixture(stressCase, w) {
  const drawn = recordPlane((fig) => {
    const p = fig.plane(170, 140, 42, 3, 2);
    if (stressCase === 'near-empty') {
      p.dot([0, 0], 5, 'var(--yellow)');
      fig.write(430, 80, 'z = 0', { fill: 'var(--ink)' });
    } else if (stressCase === 'ordinary') {
      const p2 = fig.plane(410, 140, 42, 3, 2);
      p.path([[-2, -1], [0, 1.5], [2, 0.5]], { stroke: 'var(--blue)', 'stroke-width': 2 });
      p.drag('z', 'z', [1, 1], { ok: () => true }, () => {});
      p2.ring([0, 0], 1.4, { stroke: 'var(--green)', 'stroke-width': 2 });
      p2.dot([1.4, 0], 5, 'var(--green)');
      fig.write(170, 260, 'Domain', { fill: 'var(--mute)' });
      fig.write(410, 260, 'Image', { fill: 'var(--mute)' });
    } else if (stressCase === 'crowded') {
      for (let i = -2; i <= 2; i++) {
        p.path([[-3, i * 0.7], [3, -i * 0.6]], { stroke: 'var(--blue)', 'stroke-width': 1.2 });
        p.dot([i * 0.9, Math.sin(i)], 4, 'var(--pink)');
        p.text([i * 0.9, Math.sin(i)], `v_${i + 3}`, { fill: 'var(--ink)', 'font-size': 12 }, 8, -8);
      }
      p.drag('h1', 'h1', [0.5, 0.5], { ok: () => true }, () => {});
      p.drag('h2', 'h2', [-1, 1], { ok: () => true }, () => {});
      fig.write(430, 60, 'Crowded plane scene', { fill: 'var(--ink)' });
      fig.write(430, 90, '10 curves, 5 marks, 2 handles', { fill: 'var(--mute)' });
    } else {
      // degenerate: coincident handles, zero-radius ring, zero-length path
      p.path([[0, 0], [0, 0]], { stroke: 'var(--blue)', 'stroke-width': 2 });
      p.ring([0, 0], 0, { stroke: 'var(--pink)' });
      p.drag('a', 'a', [0, 0], { ok: () => true }, () => {});
      p.drag('b', 'b', [0, 0], { ok: () => true }, () => {});
      fig.write(430, 100, '', { fill: 'var(--ink)' });
    }
  });

  const h = w < 580 ? Math.max(220, narrowHeight(drawn)) : 280;
  const laid = planeLayout(drawn, w);
  const marks = [...drawn.handles.values()].map((hm) => ({ id: hm.key, name: hm.label, size: hm.r }));
  const svg = staticPanels({
    id: `fix-plane-${stressCase}-${w}`,
    title: `Plane scene (${stressCase})`,
    desc: `Plane-scene stress fixture: ${stressCase}`,
    w,
    h,
    scene: laid.scene,
    marks,
    dotR: 6,
    labelPx: 12,
    tickPx: 11,
  });
  return { svg, width: w, height: h, issues: auditFixtureSvg(svg) };
}

/** Shift a plotFrame's pixel geometry by (dx, dy). */
function translateChart(chart, dx, dy) {
  const shift = ([x, y]) => [x + dx, y + dy];
  return {
    ...chart,
    plot: { ...chart.plot, x: chart.plot.x + dx, y: chart.plot.y + dy },
    px: (x, y) => shift(chart.px(x, y)),
    spines: chart.spines.map(([a, b]) => [shift(a), shift(b)]),
    ticks: chart.ticks.map(([a, b]) => [shift(a), shift(b)]),
    tickLabels: chart.tickLabels.map((t) => ({
      ...t,
      cx: t.cx + dx,
      cy: t.cy + dy,
      box: { ...t.box, x: t.box.x + dx, y: t.box.y + dy },
    })),
  };
}

/** Family 3: Multi-chart panels (`js/figures/panels.mjs` scene contract + `staticPanels`). */
function renderPanelsSceneFixture(stressCase, w) {
  const stacked = w < 480;
  const h = stacked ? 380 : 250;
  const charts = stacked
    ? [
      plotFrame({ w, h: 185, pad: { left: 36, right: 14, top: 22, bottom: 26 }, x: [-2, 2], y: [-2, 2], tickPx: 10, measure: measureText }),
      translateChart(
        plotFrame({ w, h: 185, pad: { left: 36, right: 14, top: 22, bottom: 26 }, x: [-2, 2], y: [-2, 2], tickPx: 10, measure: measureText }),
        0,
        195,
      ),
    ]
    : [
      plotFrame({ w: w / 2, h, pad: { left: 36, right: 14, top: 22, bottom: 28 }, x: [-2, 2], y: [-2, 2], tickPx: 10, measure: measureText }),
      translateChart(
        plotFrame({ w: w / 2, h, pad: { left: 36, right: 14, top: 22, bottom: 28 }, x: [-2, 2], y: [-2, 2], tickPx: 10, measure: measureText }),
        w / 2,
        0,
      ),
    ];

  const dots = [];
  const strokes = [];
  const labels = [];
  const marks = [];
  if (stressCase === 'near-empty') {
    const p = charts[0].px(0, 0);
    dots.push({ id: 'z0', p, color: 'yellow' });
    marks.push({ id: 'z0', size: 6 });
  } else if (stressCase === 'ordinary') {
    const p0 = charts[0].px(1, 0.8), p1 = charts[1].px(-0.6, 1.2);
    dots.push({ id: 'z', p: p0, color: 'yellow' }, { id: 'fz', p: p1, color: 'green' });
    marks.push({ id: 'z', size: 6 }, { id: 'fz', size: 6, hollow: true });
    strokes.push({ id: 'c0', chart: 0, d: `M${charts[0].px(-1.5, -1).join(' ')}L${p0.join(' ')}`, css: 'stroke:var(--blue);stroke-width:2' });
    strokes.push({ id: 'c1', chart: 1, d: `M${charts[1].px(-1.5, 0).join(' ')}L${p1.join(' ')}`, css: 'stroke:var(--green);stroke-width:2' });
    labels.push({ text: 'z', cx: p0[0] + 14, cy: p0[1] - 10, color: 'yellow' });
    labels.push({ text: 'f(z)', cx: p1[0] + 18, cy: p1[1] - 10, color: 'green' });
  } else if (stressCase === 'crowded') {
    for (let i = 0; i < 10; i++) {
      const a = (2 * Math.PI * i) / 10;
      const p0 = charts[0].px(1.3 * Math.cos(a), 1.3 * Math.sin(a));
      const p1 = charts[1].px(1.1 * Math.cos(2 * a), 1.1 * Math.sin(2 * a));
      dots.push({ id: `a${i}`, p: p0, color: 'yellow' }, { id: `b${i}`, p: p1, color: 'green' });
      marks.push({ id: `a${i}`, size: 4 }, { id: `b${i}`, size: 4 });
      labels.push({ text: `z${i}`, cx: p0[0] + 10, cy: p0[1] - 8, color: 'yellow' });
    }
  } else {
    // degenerate: coincident points + empty path d
    const p0 = charts[0].px(0, 0);
    dots.push({ id: 'd1', p: p0, color: 'pink' }, { id: 'd2', p: p0, color: 'yellow' });
    marks.push({ id: 'd1', size: 6 }, { id: 'd2', size: 6 });
    strokes.push({ id: 'empty', chart: 0, d: '', css: 'stroke:var(--blue);stroke-width:2' });
  }

  const scene = {
    charts,
    strokes,
    captions: [
      { id: 'c-left', text: 'Input', left: charts[0].plot.x, cy: charts[0].plot.y - 10, italic: false },
      { id: 'c-right', text: 'Output', left: charts[1].plot.x, cy: charts[1].plot.y - 10, italic: false },
    ],
    pictures: [],
    dots,
    labels,
  };
  const svg = staticPanels({
    id: `fix-panels-${stressCase}-${w}`,
    title: `Panels scene (${stressCase})`,
    desc: `Multi-chart panels fixture: ${stressCase}`,
    w,
    h,
    scene,
    marks,
    dotR: 6,
    labelPx: 12,
    tickPx: 10,
  });
  return { svg, width: w, height: h, issues: auditFixtureSvg(svg) };
}

/** Family 4: Interactive SVG cell boards (`js/figures/cells.mjs` contract). */
function renderCellsBoardFixture(stressCase, w) {
  const cfg = {
    'near-empty': { cols: 1, rows: 1, active: [0] },
    ordinary: { cols: 4, rows: 3, active: [0, 5, 10] },
    crowded: { cols: 8, rows: 6, active: [0, 3, 9, 14, 21, 27, 33, 40, 47] },
    degenerate: { cols: 1, rows: 1, active: [], emptyLabel: true },
  }[stressCase];
  const pad = 12;
  const gap = 4;
  const cellW = Math.max(18, (w - 2 * pad - gap * (cfg.cols - 1)) / cfg.cols);
  const cellH = Math.min(44, Math.max(20, cellW * 0.72));
  const h = Math.round(2 * pad + cfg.rows * cellH + Math.max(0, cfg.rows - 1) * gap);
  const activeSet = new Set(cfg.active);

  const cells = [];
  for (let r = 0; r < cfg.rows; r++) {
    for (let c = 0; c < cfg.cols; c++) {
      const k = r * cfg.cols + c;
      const x = Math.round((pad + c * (cellW + gap)) * 10) / 10;
      const y = Math.round((pad + r * (cellH + gap)) * 10) / 10;
      const on = activeSet.has(k);
      const fill = on ? 'color-mix(in srgb, var(--green) 24%, var(--panel2))' : 'var(--panel2)';
      const stroke = on ? 'var(--green)' : 'var(--line)';
      const label = cfg.emptyLabel ? '' : `${r + 1},${c + 1}`;
      cells.push(
        `<g class="mv-cell" role="button" tabindex="${k === 0 ? 0 : -1}" data-cell="${k}" aria-label="Cell ${k + 1}" aria-pressed="${on}">` +
        `<rect x="${x}" y="${y}" width="${Math.round(cellW * 10) / 10}" height="${Math.round(cellH * 10) / 10}" rx="4" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>` +
        (label ? svgText(x + cellW / 2, y + cellH / 2, label, Math.min(12, Math.max(10, Math.floor(cellH * 0.42))), { fill: 'var(--ink)' }) : '') +
        `</g>`,
      );
    }
  }
  const svg = `<svg class="mv-static" viewBox="0 0 ${w} ${h}" role="group" aria-label="Cells board ${stressCase}"><g class="mv-cells">${cells.join('')}</g></svg>`;
  return { svg, width: w, height: h, issues: auditFixtureSvg(svg) };
}

export const FAMILIES = [
  { id: 'plot-frame', label: '1D/2D Plot Frame (layout.mjs)', render: renderPlotFrameFixture },
  { id: 'plane-scene', label: 'Plane Figures (plane-scene.mjs)', render: renderPlaneSceneFixture },
  { id: 'panels-scene', label: 'Multi-Chart Panels (panels.mjs)', render: renderPanelsSceneFixture },
  { id: 'cells-board', label: 'Interactive Cell Boards (cells.mjs)', render: renderCellsBoardFixture },
];

/** Evaluate every adopted figure family across all 4 stress cases and widths. */
export function evaluateAllFixtures({ families = FAMILIES.map((f) => f.id), widths = DEFAULT_WIDTHS } = {}) {
  const familySet = new Set(families);
  const selected = FAMILIES.filter((f) => familySet.has(f.id));
  const results = [];
  for (const fam of selected) {
    for (const stressCase of STRESS_CASES) {
      for (const width of widths) {
        const rendered = fam.render(stressCase, width);
        results.push({
          family: fam.id,
          familyLabel: fam.label,
          stressCase,
          width,
          height: rendered.height,
          svg: rendered.svg,
          issues: rendered.issues,
        });
      }
    }
  }
  const totalIssues = results.reduce((sum, r) => sum + r.issues.length, 0);
  return {
    families: selected.map((f) => f.id),
    stressCases: STRESS_CASES,
    widths,
    totalFixtures: results.length,
    cleanFixtures: results.filter((r) => r.issues.length === 0).length,
    totalIssues,
    results,
  };
}

/** Render a concise Markdown summary table for CLI/PR inspection. */
export function formatFixtureMarkdown(report) {
  const lines = [
    '# Adopted Figure Family Fixture Gallery',
    '',
    `- Fixtures evaluated: **${report.totalFixtures}** (${report.cleanFixtures} clean, **${report.totalIssues}** issue(s))`,
    `- Families: ${report.families.map((f) => `\`${f}\``).join(', ')}`,
    `- Stress cases: ${report.stressCases.map((s) => `\`${s}\``).join(', ')}`,
    '',
    '| Family | Stress case | Width | Height | Status |',
    '|---|---|---:|---:|---|',
  ];
  for (const r of report.results) {
    const st = r.issues.length === 0 ? 'ok' : `FAIL (${r.issues.join('; ')})`;
    lines.push(`| \`${r.family}\` | \`${r.stressCase}\` | ${r.width}px | ${r.height}px | ${st} |`);
  }
  return `${lines.join('\n')}\n`;
}

/** Render a self-contained offline HTML review gallery with dark/light/contrast + grayscale toggles. */
export function renderFixtureGalleryHtml(report) {
  const maxWidth = Math.max(360, ...report.results.map((r) => r.width));
  const cards = report.results.map((r) => `
    <article class="card" data-family="${escapeHtml(r.family)}" data-case="${escapeHtml(r.stressCase)}">
      <header><strong>${escapeHtml(r.family)}</strong> · <code>${escapeHtml(r.stressCase)}</code> · ${r.width}×${r.height}px</header>
      <div class="frame"><div class="frame-stage" style="width:${r.width}px;min-width:${r.width}px">${r.svg}</div></div>
      <footer>${r.issues.length ? `Issues: ${escapeHtml(r.issues.join('; '))}` : 'Clean'}</footer>
    </article>`).join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Adopted Figure Family Fixture Gallery</title>
<style>
  :root { --bg:#0f1218; --panel:#161b24; --panel2:#1c2230; --inset:#121720; --ink:#e8ecf1; --mute:#9aa4b2; --line:#2a3242; --yellow:#ffd866; --blue:#6fb3ff; --green:#7bd88f; --pink:#ff7aa2; --violet:#b89aff; --cyan:#6be4f0; --accent-text-mix:70%; }
  html[data-theme="light"] { --bg:#fdfcfa; --panel:#ffffff; --panel2:#f4f1ec; --inset:#f4f1ec; --ink:#1a2130; --mute:#6b7686; --line:#d8d3c9; --yellow:#9a7200; --blue:#2368b8; --green:#2f8f3b; --pink:#d63a6a; --violet:#7a4fc7; --cyan:#0a7794; --accent-text-mix:60%; }
  html[data-theme="contrast"] { --bg:#000000; --panel:#0b0b0b; --panel2:#1c1c1c; --inset:#0b0b0b; --ink:#ffffff; --mute:#d8d8d8; --line:#8a8a8a; --yellow:#ffe46b; --blue:#7cc4ff; --green:#7ff08a; --pink:#ff8ab0; --violet:#d1b8ff; --cyan:#7ef2ff; --accent-text-mix:80%; }
  html[data-gray="1"] main { filter: grayscale(1); }
  body { margin:0; padding:1.25rem; background:var(--bg); color:var(--ink); font:14px/1.45 system-ui,sans-serif; }
  .bar { display:flex; gap:.5rem; flex-wrap:wrap; align-items:center; margin-bottom:1.2rem; }
  .bar button { background:var(--panel2); color:var(--ink); border:1px solid var(--line); border-radius:6px; padding:.35rem .7rem; cursor:pointer; }
  .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(100%, ${maxWidth + 32}px),1fr)); gap:1rem; }
  .card { background:var(--panel); border:1px solid var(--line); border-radius:8px; padding:.75rem; min-width:0; }
  .card header { margin-bottom:.5rem; font-size:.9rem; }
  .card footer { margin-top:.45rem; font-size:.82rem; color:var(--mute); }
  .frame { overflow-x:auto; }
  .frame-stage svg { display:block; width:100%; height:auto; background:var(--panel); border:1px solid var(--line); border-radius:4px; }
</style>
</head>
<body>
  <div class="bar">
    <strong>Figure Fixture Gallery</strong>
    <button type="button" onclick="document.documentElement.removeAttribute('data-theme')">Dark</button>
    <button type="button" onclick="document.documentElement.dataset.theme='light'">Light</button>
    <button type="button" onclick="document.documentElement.dataset.theme='contrast'">High Contrast</button>
    <button type="button" onclick="document.documentElement.dataset.gray = document.documentElement.dataset.gray==='1' ? '' : '1'">Grayscale</button>
  </div>
  <main class="grid">${cards}</main>
</body>
</html>
`;
}
