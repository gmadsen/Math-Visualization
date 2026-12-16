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
 * Axes through the origin with tick marks and their numbers, from a scene's
 * { w, h, origin: [ox, oy], tickLabels: [{ axis, cx, cy, text }] }.
 */
export function svgAxes({ w, h, origin: [ox, oy], tickLabels }, tickPx) {
  const out = [svgLine([[0, oy], [w, oy]], { stroke: 'var(--mute)' }), svgLine([[ox, 0], [ox, h]], { stroke: 'var(--mute)' })];
  for (const t of tickLabels) {
    out.push(t.axis === 'x'
      ? svgLine([[t.cx, oy - 4], [t.cx, oy + 4]], { stroke: 'var(--mute)' })
      : svgLine([[ox - 4, t.cy], [ox + 4, t.cy]], { stroke: 'var(--mute)' }));
    out.push(svgText(t.cx, t.cy, escapeHtml(t.text), tickPx, { fill: 'var(--mute)', class: 'halo' }));
  }
  return out.join('');
}

function attrString(attrs = {}) {
  return Object.entries(attrs).map(([k, v]) => ` ${k}="${v}"`).join('');
}

/**
 * The widget around a figure module. `board` is the static picture (an
 * <svg>); `controls` the inner HTML of the controls row; `readout` the
 * readout's text for the opening state.
 */
export function figureWidget({ widgetId, figure, title, hint, board, controls, readout }) {
  return [
    `<div class="widget" id="${widgetId}" data-figure="${figure}" data-figure-state="static">`,
    `  <div class="hd"><div class="ttl">${escapeHtml(title)}</div><div class="hint"><span class="mv-live-only">${escapeHtml(hint)}</span><span class="mv-static-only">${STATIC_NOTE}</span></div></div>`,
    `  <div class="mv-board" id="${widgetId}-board">${board}</div>`,
    `  <div class="row mv-live-only">${controls}</div>`,
    `  <div class="readout" id="${widgetId}-out" aria-live="polite">${readout}</div>`,
    '</div>',
  ].join('\n');
}
