// ABOUTME: Renderer for the dirichlet-half-planes figure module: the widget chrome, its static form (the s-plane with
// ABOUTME: the opening s) and the charts, controls and goals the module brings to life.
//
// No script: the template loads js/figures/dirichlet-half-planes.mjs on the
// page (it finds the widget by data-figure), so renderScript is empty.

import { figureWidget } from '../_shared/static-figure.mjs';
import { PLANE, RANGE, SERIES, START, planeMarkup, planeX, planeY, readoutTeX } from '../../js/figures/dirichlet-half-planes-scene.mjs';

export function renderMarkup(params) {
  const id = params.widgetId;
  const plane = `<svg id="${id}-plane" viewBox="0 0 ${PLANE.w} ${PLANE.h}" role="group"><title>The s-plane: drag s to a point to test the series there</title>`
    + `<g id="${id}-ground">${planeMarkup(START.key, [], false)}</g>`
    + `<g id="${id}-handle" role="slider" tabindex="0" aria-label="the point s" aria-valuemin="${RANGE.sigma[0]}" aria-valuemax="${RANGE.sigma[1]}" aria-valuenow="${START.sigma}" transform="translate(${planeX(START.sigma)} ${planeY(START.t)})">`
    + '<circle r="8" fill="var(--blue)" stroke="var(--panel)" stroke-width="2" style="cursor:grab"/><text x="13" y="-7" font-size="15" font-style="italic" class="halo" pointer-events="none">s</text></g></svg>';
  const series = Object.entries(SERIES).map(([key, { tex }]) => `<button type="button" data-series="${key}">$${tex}$</button>`).join('');
  return figureWidget({
    widgetId: id,
    figure: 'dirichlet-half-planes',
    title: params.title,
    hint: params.hint,
    boardClass: 'mv-charted',
    board: `<div>${plane}</div><div class="mv-live-only"><div class="small">Real part of the sum of the first terms</div><div id="${id}-sums"></div><div class="small">Sum of their sizes $|a_n|n^{-\\sigma}$</div><div id="${id}-sizes"></div></div>`,
    controls: `<span role="group" aria-label="the series" class="mv-field">${series}</span><button type="button" id="${id}-regions">show the half-planes</button>`,
    readout: readoutTeX(START.key, START),
    runtime: 'MVTeach',
  });
}

export function renderScript() {
  return '';
}
