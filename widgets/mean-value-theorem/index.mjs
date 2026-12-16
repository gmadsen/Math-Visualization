// ABOUTME: Renderer for the mean value theorem figure module: the widget chrome, its static form (the opening state
// ABOUTME: drawn as SVG from the same scene the live figure uses) and the controls the module brings to life.
//
// No script: the template loads js/figures/mean-value-theorem.mjs on the
// page (it finds the widget by data-figure), so renderScript is empty.

import { escapeHtml } from '../_shared/escape.mjs';
import { accentText, figureWidget, svgCircle, svgLine, svgPlotFrame, svgPolyline, svgText, zoomControls } from '../_shared/static-figure.mjs';
import { FNS, LABEL_PX, RADIUS, START, X_MAX, X_MIN, TICK_PX, optionTeX, readoutTeX, scene } from '../../js/figures/mean-value-theorem-scene.mjs';

const W = 640, H = 340;

function staticSvg(title) {
  const s = scene(START.key, START.x, W, H);
  const parts = [
    `<title>${escapeHtml(title)}</title>`,
    '<desc>Graph of f(x) = x³/6 − x from a = 0 to b = 3, the dashed line joining its ends, whose slope is the average slope, and the line through the point x = 0.6 with the slope of the curve there.</desc>',
    svgPlotFrame(s, TICK_PX),
    svgPolyline(s.curve, { stroke: 'var(--pink)', 'stroke-width': 2 }),
  ];
  if (s.average) parts.push(svgLine(s.average, { stroke: 'var(--violet)', 'stroke-width': 2, 'stroke-dasharray': '5 5' }));
  if (s.slope) parts.push(svgLine(s.slope, { stroke: 'var(--yellow)', 'stroke-width': 2 }));
  for (const p of s.ends) parts.push(svgCircle(p, RADIUS.end, { fill: 'var(--violet)' }));
  parts.push(svgCircle(s.point, RADIUS.x, { fill: 'var(--yellow)', stroke: 'var(--panel)', 'stroke-width': 1.5 }));
  for (const l of s.labels) parts.push(svgText(l.cx, l.cy, l.html, LABEL_PX, { fill: accentText(l.color), class: 'halo' }));
  return `<svg class="mv-static" viewBox="0 0 ${W} ${H}" role="img">${parts.join('')}</svg>`;
}

export function renderMarkup(params) {
  const id = params.widgetId;
  const options = Object.keys(FNS).map((k) => `<option value="${k}"${k === START.key ? ' selected' : ''}>${optionTeX(k)}</option>`).join('');
  const controls = `<label for="${id}-x">$x$</label><input type="range" id="${id}-x" min="${X_MIN}" max="${X_MAX}" step="0.01" value="${START.x}">`
    + `<button type="button" id="${id}-show">Show me</button>`
    + `<label for="${id}-fn">function</label><select id="${id}-fn">${options}</select>${zoomControls()}`;
  return figureWidget({
    widgetId: id,
    figure: 'mean-value-theorem',
    title: params.title,
    hint: params.hint,
    board: staticSvg(params.title),
    controls,
    readout: escapeHtml(readoutTeX(START.key, START.x)),
  });
}

export function renderScript() {
  return '';
}
