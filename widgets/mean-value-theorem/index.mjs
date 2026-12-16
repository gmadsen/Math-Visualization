// ABOUTME: Renderer for the mean value theorem figure module: the widget chrome, its static form (the opening state
// ABOUTME: drawn as SVG from the same scene the live figure uses) and the controls the module brings to life.
//
// No script: the template loads js/figures/mean-value-theorem.mjs on the
// page (it finds the widget by data-figure), so renderScript is empty.

import { escapeHtml } from '../_shared/escape.mjs';
import { accentText, figureWidget, svgCircle, svgLine, svgPlotFrame, svgPolyline, svgText, zoomControls } from '../_shared/static-figure.mjs';
import { A_MAX, A_MIN, FNS, LABEL_PX, RADIUS, START, TICK_PX, optionTeX, readoutTeX, scene } from '../../js/figures/mean-value-theorem-scene.mjs';

const W = 640, H = 340;

function staticSvg(title) {
  const s = scene(START.key, START.a, W, H);
  const parts = [
    `<title>${escapeHtml(title)}</title>`,
    '<desc>Graph of f(x) = x³/6 − x on [0, 3] with the secant from 0 to 3, the tangent at a = 1.2, and the point c where the tangent is parallel to the secant.</desc>',
    svgPlotFrame(s, TICK_PX),
    svgPolyline(s.curve, { stroke: 'var(--pink)', 'stroke-width': 2 }),
  ];
  if (s.secant) parts.push(svgLine(s.secant, { stroke: 'var(--violet)', 'stroke-width': 2, 'stroke-dasharray': '5 5' }));
  if (s.tangent) parts.push(svgLine(s.tangent, { stroke: 'var(--yellow)', 'stroke-width': 2 }));
  if (s.cTangent) parts.push(svgLine(s.cTangent, { stroke: 'var(--green)', 'stroke-width': 2, 'stroke-dasharray': '5 5' }));
  for (const p of s.ends) parts.push(svgCircle(p, RADIUS.end, { fill: 'var(--violet)' }));
  if (s.cPoint) parts.push(svgCircle(s.cPoint, RADIUS.c, { fill: 'var(--green)', stroke: 'var(--panel)', 'stroke-width': 1.5 }));
  parts.push(svgCircle(s.point, RADIUS.a, { fill: 'var(--yellow)', stroke: 'var(--panel)', 'stroke-width': 1.5 }));
  for (const l of s.labels) parts.push(svgText(l.cx, l.cy, l.html, LABEL_PX, { fill: accentText(l.color), class: 'halo' }));
  return `<svg class="mv-static" viewBox="0 0 ${W} ${H}" role="img">${parts.join('')}</svg>`;
}

export function renderMarkup(params) {
  const id = params.widgetId;
  const options = Object.keys(FNS).map((k) => `<option value="${k}"${k === START.key ? ' selected' : ''}>${optionTeX(k)}</option>`).join('');
  const controls = `<label for="${id}-a">$a$</label><input type="range" id="${id}-a" min="${A_MIN}" max="${A_MAX}" step="0.01" value="${START.a}">`
    + `<label for="${id}-fn">function</label><select id="${id}-fn">${options}</select>${zoomControls()}`;
  return figureWidget({
    widgetId: id,
    figure: 'mean-value-theorem',
    title: params.title,
    hint: params.hint,
    board: staticSvg(params.title),
    controls,
    readout: escapeHtml(readoutTeX(START.key, START.a)),
  });
}

export function renderScript() {
  return '';
}
