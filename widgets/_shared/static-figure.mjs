// ABOUTME: Build-time markup for figure modules (js/figures/): the widget chrome with its static and live parts, and
// ABOUTME: SVG primitives for the static form, the still picture shown until the module runs or when it cannot.
//
// A figure module's widget opens as data-figure-state="static": the hint
// says it is a still picture and the controls are hidden (css/figure.css),
// so a page opened by double-click, where browsers refuse module scripts, or
// read with scripts off shows a true picture and no dead control. The module
// replaces the picture with the live figure and sets the state to "live".
// The template loads js/figures/<data-figure>.mjs and css/figure.css on any
// page with such a widget (scripts/lib/topic-shell.mjs).

import { escapeHtml } from './escape.mjs';

const STATIC_NOTE = 'A still picture of the opening state: the figure turns interactive when the page is served with scripts on.';

/** One decimal is finer than a pixel at any size the figure is drawn. */
const n = (v) => String(Math.round(v * 10) / 10);

/** Accent text that stays readable on the panel in every theme (AGENTS.md § House conventions → SVG). */
export const accentText = (hue) => `color-mix(in srgb, var(--${hue}) var(--accent-text-mix), var(--ink))`;

export function svgPolyline(points, attrs) {
  return `<polyline points="${points.map(([x, y]) => `${n(x)},${n(y)}`).join(' ')}" fill="none"${attrString(attrs)}/>`;
}

export function svgLine([a, b], attrs) {
  return `<line x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}"${attrString(attrs)}/>`;
}

export function svgCircle([x, y], r, attrs) {
  return `<circle cx="${n(x)}" cy="${n(y)}" r="${r}"${attrString(attrs)}/>`;
}

/**
 * A text centred on (cx, cy). `html` may carry <i>…</i>, drawn as italic
 * tspans, so the static label reads like the live one.
 */
export function svgText(cx, cy, html, px, attrs) {
  const body = html.split(/(<i>[^<]*<\/i>)/).filter(Boolean)
    .map((part) => (part.startsWith('<i>') ? `<tspan font-style="italic">${part.slice(3, -4)}</tspan>` : part)).join('');
  return `<text x="${n(cx)}" y="${n(cy + px * 0.35)}" text-anchor="middle" font-size="${px}"${attrString(attrs)}>${body}</text>`;
}

/**
 * A plot's frame (js/figures/layout.mjs plotFrame()): the zero line, the
 * spines with their ticks, and the tick numbers.
 */
export function svgPlotFrame({ spines, ticks, zero, tickLabels }, tickPx) {
  const out = zero ? [svgLine(zero, { stroke: 'var(--line)' })] : [];
  for (const seg of [...spines, ...ticks]) out.push(svgLine(seg, { stroke: 'var(--mute)' }));
  for (const t of tickLabels) out.push(svgText(t.cx, t.cy, escapeHtml(t.text), tickPx, { fill: 'var(--mute)' }));
  return out.join('');
}

function attrString(attrs = {}) {
  return Object.entries(attrs).map(([k, v]) => ` ${k}="${v}"`).join('');
}

/** HTML with <sub> and <sup>, as tspans that stand lower or higher. */
function svgRich(html) {
  let off = 0;
  return html.split(/(<su[bp]>[^<]*<\/su[bp]>)/).filter(Boolean).map((part) => {
    const m = part.match(/^<su([bp])>(.*)<\/su/), to = m ? (m[1] === 'p' ? -5 : 4) : 0, dy = to - off;
    off = to;
    return dy || m ? `<tspan dy="${dy}"${m ? ' font-size="0.75em"' : ''}>${m ? m[2] : part}</tspan>` : part;
  }).join('');
}

/**
 * The static form of a figure made of panels, from the scene its live form
 * (js/figures/panels.mjs) draws. `marks` say which points are hollow.
 */
export function staticPanels({ id, title, desc, w, h, scene, marks, dotR, labelPx, tickPx }) {
  const clip = (k) => `${id}-static-${k}`;
  const parts = [`<title>${escapeHtml(title)}</title>`, `<desc>${escapeHtml(desc)}</desc>`];
  scene.charts.forEach(({ plot: p }, k) => parts.push(`<clipPath id="${clip(k)}"><rect x="${n(p.x)}" y="${n(p.y)}" width="${n(p.w)}" height="${n(p.h)}"/></clipPath>`));
  for (const p of scene.pictures ?? []) parts.push(`<image href="${p.href}" x="${n(p.x)}" y="${n(p.y)}" width="${n(p.w)}" height="${n(p.h)}"/>`);
  for (const s of scene.strokes) if (s.d) parts.push(`<path d="${s.d}" style="fill:none;${s.css}"${s.chart === null ? '' : ` clip-path="url(#${clip(s.chart)})"`}/>`);
  for (const c of scene.charts) parts.push(svgPlotFrame({ ...c, zero: null }, tickPx));
  for (const c of scene.captions) {
    if (!c.text) continue;
    if (c.html !== undefined) {
      parts.push(`<text x="${n(c.cx ?? c.left)}" y="${n(c.cy + 5)}" font-size="${c.size}" text-anchor="${c.cx === undefined ? 'start' : 'middle'}" font-weight="${c.weight}" class="halo" fill="${c.fill}">${svgRich(c.html)}</text>`);
      continue;
    }
    const x = c.left === undefined ? w - c.right : c.left;
    parts.push(`<text x="${n(x)}" y="${n(c.cy + 4)}" font-size="13" text-anchor="${c.left === undefined ? 'end' : 'start'}"${c.italic ? ' font-style="italic"' : ''} fill="var(--ink)">${escapeHtml(c.text)}</text>`);
  }
  for (const m of marks) {
    const d = scene.dots.find((x) => x.id === m.id);
    if (d) parts.push(svgCircle(d.p, m.size ?? dotR, m.hollow ? { fill: 'var(--panel)', stroke: `var(--${d.color})`, 'stroke-width': 2.5 } : { fill: `var(--${d.color})`, stroke: 'var(--panel)', 'stroke-width': 1.5 }));
  }
  for (const l of scene.labels) parts.push(svgText(l.cx, l.cy, `<i>${escapeHtml(l.text)}</i>`, labelPx, { fill: accentText(l.color), class: 'halo' }));
  return `<svg class="mv-static" viewBox="0 0 ${w} ${h}" role="img">${parts.join('')}</svg>`;
}

/** The zoom buttons of a plot, for its controls row; js/figures/board.mjs trackView() wires them. */
export function zoomControls() {
  const button = (does, text, label) => `<button type="button" data-zoom="${does}" aria-label="${label}" title="${label}">${text}</button>`;
  return '<span class="mv-zoom" role="group" aria-label="Zoom the plot">'
    + `${button('out', '−', 'Zoom out (or Ctrl + scroll over the plot)')}${button('in', '+', 'Zoom in (or Ctrl + scroll over the plot); Shift + drag then moves the plot')}${button('reset', 'Reset', 'Back to the opening view')}</span>`;
}

/**
 * The widget around a figure module. `board` is the static picture (an
 * <svg>); `controls` the inner HTML of the controls row, or of each row; `readout` the
 * readout's text for the opening state. `boardClass` names the frame in
 * css/figure.css: mv-board for a board, mv-charted for a picture beside a chart.
 * `stage` puts an empty place for a picture in space (js/figures/stage.mjs)
 * beside the board, or with 'below' under it; it shows only when live.
 * `mode` names one of a module's figures (data-mode); `after` is markup between the board and the controls.
 * `runtime` names the page global (MVTeach) the module puts its questions in
 * `<widgetId>-teach` with: the template loads a runtime where a page's markup names it.
 */
export function figureWidget({ widgetId, figure, title, hint, stageHint = '', board, stage = false, controls, readout, boardClass = 'mv-board', boardStyle = '', mode = '', after = '', runtime = '' }) {
  const place = `  <div class="mv-stage" id="${widgetId}-stage"></div>`;
  return [
    `<div class="widget" id="${widgetId}" data-figure="${figure}"${mode ? ` data-mode="${mode}"` : ''} data-figure-state="static">`,
    `  <div class="hd"><div class="ttl">${escapeHtml(title)}</div><div class="hint"><span class="mv-live-only">${escapeHtml(hint)}${stageHint ? `<span class="mv-solid-only"> ${escapeHtml(stageHint)}</span>` : ''}</span><span class="mv-static-only">${STATIC_NOTE}</span></div></div>`,
    ...(stage === 'below' || !stage ? [] : ['  <div class="mv-pair">', place]),
    `  <div class="${boardClass}" id="${widgetId}-board"${boardStyle ? ` style="${boardStyle}"` : ''}>${board}</div>`,
    ...(after ? [`  <div class="mv-live-only">${after}</div>`] : []),
    ...(stage === 'below' ? [place] : stage ? ['  </div>'] : []),
    ...[controls].flat().map((row) => `  <div class="row mv-live-only">${row}</div>`),
    ...(readout === undefined ? [] : [`  <div class="readout" id="${widgetId}-out" aria-live="polite">${readout}</div>`]),
    ...(runtime ? [`  <div class="mv-live-only" id="${widgetId}-teach" data-runtime="${runtime}"></div>`] : []),
    '</div>',
  ].join('\n');
}
