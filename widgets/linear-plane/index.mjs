// ABOUTME: Renderer for the plane figures of the linear algebra page: the widget chrome, the static form (the opening
// ABOUTME: state of the mode, drawn as SVG from the scene the live figure uses) and the controls the module wires.
//
// No script: the template loads js/figures/linear-plane.mjs on the page (it
// finds the widget by data-figure), so renderScript is empty.

import { escapeHtml } from '../_shared/escape.mjs';
import { accentText, figureWidget, svgCircle, svgPlotFrame, svgText } from '../_shared/static-figure.mjs';
import { FRAME, LABEL_PX, MATRICES, MENUS, RADIUS, TICK_PX, TITLE_PX, arrowPaths, opening, readoutTeX, scene } from '../../js/figures/linear-plane-scene.mjs';

const SIZE = { 1: [440, 440], 2: [760, 392] };

function staticSvg(id, title, mode) {
  const [w, h] = SIZE[FRAME[mode].charts], s = scene(mode, opening(mode), w, h);
  const parts = [`<title>${escapeHtml(title)}</title>`];
  s.charts.forEach((c, k) => {
    parts.push(`<clipPath id="${id}-static-${k}"><rect x="${c.plot.x}" y="${c.plot.y}" width="${c.plot.w}" height="${c.plot.h}"/></clipPath>`);
    parts.push(svgPlotFrame({ ...c, zero: null }, TICK_PX));
  });
  for (const t of s.titles) parts.push(`<text x="${t.left}" y="${t.cy + 4}" font-size="${TITLE_PX}" fill="var(--ink)">${escapeHtml(t.text)}</text>`);
  for (const p of s.shapes) parts.push(`<path class="${p.cls}" d="${p.d}" clip-path="url(#${id}-static-${p.chart})"/>`);
  for (const a of s.arrows) {
    const { line, tip } = arrowPaths(a);
    parts.push(`<path class="mv-arrow${a.dashed ? ' mv-dashed' : ''}" d="${line}" style="stroke:var(--${a.color})"/>`);
    if (tip) parts.push(`<path d="${tip}" fill="var(--${a.color})"/>`);
  }
  for (const d of s.dots) parts.push(svgCircle(d.p, d.handle ? RADIUS : 5, d.hollow ? { fill: 'var(--panel)', stroke: `var(--${d.color})`, 'stroke-width': 2.5 } : { fill: `var(--${d.color})`, stroke: 'var(--panel)', 'stroke-width': 1.5 }));
  for (const l of s.labels) parts.push(svgText(l.cx, l.cy, l.html, LABEL_PX, { fill: l.color === 'mute' ? 'var(--mute)' : accentText(l.color), class: 'halo' }));
  return `<svg class="mv-static" viewBox="0 0 ${w} ${h}" role="img">${parts.join('')}</svg>`;
}

export function renderMarkup(params) {
  const { widgetId: id, mode } = params, menu = MENUS[mode];
  const options = (menu || []).map((k, i) => `<option value="${k}"${i ? '' : ' selected'}>${escapeHtml(MATRICES[k].label)}</option>`).join('');
  return figureWidget({
    widgetId: id,
    figure: 'linear-plane',
    title: params.title,
    hint: params.hint,
    board: staticSvg(id, params.title, mode),
    // The question first: its verdict is then next to the plane it is about, on a phone too.
    controls: [
      `<div class="mv-teach" id="${id}-teach" data-runtime="MVTeach"></div>`,
      `${mode === 'map' ? `<div class="mv-map-steps" id="${id}-steps" hidden role="group" aria-label="Step through basis-image contributions to Tx"></div>` : ''}${menu ? `<label for="${id}-matrix">map</label><select id="${id}-matrix">${options}</select>` : ''}<button type="button" id="${id}-reset">Reset</button>`,
    ],
    readout: escapeHtml(readoutTeX(mode, opening(mode))),
  }).replace('data-figure="linear-plane"', `data-figure="linear-plane" data-mode="${mode}"`);
}

export function renderScript() {
  return '';
}
