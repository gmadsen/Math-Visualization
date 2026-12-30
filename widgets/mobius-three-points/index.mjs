// ABOUTME: Renderer for the three-point rigidity figure module: the widget chrome, its static form (the opening state
// ABOUTME: drawn as SVG from the same scene the live figure uses) and the controls the module brings to life.
//
// No script: the template loads js/figures/mobius-three-points.mjs on the
// page (it finds the widget by data-figure), so renderScript is empty.

import { escapeHtml } from '../_shared/escape.mjs';
import { accentText, figureWidget, svgCircle, svgPlotFrame, svgText } from '../_shared/static-figure.mjs';
import { EXAMPLES, HANDLES, LABEL_PX, RADIUS, START, TICK_PX, TITLE_PX, opening, readoutTeX, scene } from '../../js/figures/mobius-three-points-scene.mjs';

const W = 760, H = 384;

function staticSvg(id, title) {
  const s = scene(opening(START), W, H);
  const parts = [
    `<title>${escapeHtml(title)}</title>`,
    '<desc>Two charts of the complex plane. On the left a square grid with points A, B, C and D; on the right the image of the grid, made of circles, under the Möbius map taking A, B, C to A′, B′, C′, and the point G, a guess for the image of D.</desc>',
  ];
  s.charts.forEach((c, k) => {
    const clip = `${id}-static-${k}`;
    parts.push(`<clipPath id="${clip}"><rect x="${c.plot.x}" y="${c.plot.y}" width="${c.plot.w}" height="${c.plot.h}"/></clipPath><g clip-path="url(#${clip})" fill="none">`
      + `<path class="mv-grid-re" d="${c.grid.re}"/><path class="mv-grid-im" d="${c.grid.im}"/><path class="mv-grid-axes" d="${c.grid.axes}"/></g>`);
    parts.push(svgPlotFrame({ ...c, zero: null }, TICK_PX));
    const t = s.texts[k];
    parts.push(`<text x="${t.left}" y="${t.cy + 4}" font-size="${TITLE_PX}" font-style="italic" fill="var(--ink)">${escapeHtml(t.title)}</text>`);
  });
  for (const d of s.dots) parts.push(svgCircle(d.p, RADIUS, d.id === 'G' ? { fill: 'var(--panel)', stroke: `var(--${d.color})`, 'stroke-width': 2.5 } : { fill: `var(--${d.color})`, stroke: 'var(--panel)', 'stroke-width': 1.5 }));
  for (const l of s.labels) parts.push(svgText(l.cx, l.cy, `<i>${l.text}</i>`, LABEL_PX, { fill: accentText(l.color), class: 'halo' }));
  return `<svg class="mv-static" viewBox="0 0 ${W} ${H}" role="img">${parts.join('')}</svg>`;
}

export function renderMarkup(params) {
  const id = params.widgetId;
  const examples = Object.entries(EXAMPLES).map(([k, e]) => `<option value="${k}"${k === START ? ' selected' : ''}>${escapeHtml(e.label)}</option>`).join('');
  const points = HANDLES.map((h) => `<option value="${h.id}"${h.id === 'G' ? ' selected' : ''}>${h.name}</option>`).join('');
  const g = opening(START).at.G;
  return figureWidget({
    widgetId: id,
    figure: 'mobius-three-points',
    title: params.title,
    hint: params.hint,
    board: staticSvg(id, params.title),
    controls: [
      `<button type="button" id="${id}-check" disabled>Check my guess</button><button type="button" id="${id}-show">Just show me</button>`
        + `<label for="${id}-example">example</label><select id="${id}-example">${examples}</select><button type="button" id="${id}-reset">Reset</button>`,
      `<label for="${id}-point">point</label><select id="${id}-point">${points}</select>`
        + `<label for="${id}-re">real part</label><input type="number" id="${id}-re" step="0.1" value="${g[0]}">`
        + `<label for="${id}-im">imaginary part</label><input type="number" id="${id}-im" step="0.1" value="${g[1]}">`
        + `<button type="button" id="${id}-inf">Send to $\\infty$</button>`,
    ],
    readout: escapeHtml(readoutTeX(opening(START))),
  });
}

export function renderScript() {
  return '';
}
