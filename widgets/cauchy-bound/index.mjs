// ABOUTME: Renderer for the figure of Cauchy's bound on growing circles: the widget chrome, the static form (the
// ABOUTME: opening state, drawn as SVG from the scene the live figure uses) and the controls the module wires.
//
// No script: the template loads js/figures/cauchy-bound.mjs on the page (it
// finds the widget by data-figure), so renderScript is empty.

import { escapeHtml } from '../_shared/escape.mjs';
import { figureWidget, staticPanels } from '../_shared/static-figure.mjs';
import { LABEL_PX, RADIUS, TICK_PX } from '../../js/figures/chart-scene.mjs';
import { FNS, K_MAX, MARKS, START, radius, readoutTeX, scene } from '../../js/figures/cauchy-bound-scene.mjs';

const W = 640, H = 300;

export function renderMarkup({ widgetId: id, title, hint }) {
  return figureWidget({
    widgetId: id,
    figure: 'cauchy-bound',
    title,
    hint,
    board: staticPanels({ id, title, desc: 'The bound 2/R for the derivative at 0, against the radius R.', w: W, h: H, scene: scene(START, W, H), marks: MARKS, dotR: RADIUS, labelPx: LABEL_PX, tickPx: TICK_PX }),
    controls: [
      `<span class="mv-field" role="group" aria-label="Function"><span class="small">$f(z)=$</span>${Object.entries(FNS).map(([k, f]) => `<button type="button" data-fn="${k}">${f.tex}</button>`).join('')}</span>`,
      `<span class="mv-slider"><label for="${id}-k">radius</label><input type="range" id="${id}-k" min="0" max="${K_MAX}" step="1" value="${START.k}"><span id="${id}-k-v">R = ${radius(START)}</span></span>`,
    ],
    readout: escapeHtml(readoutTeX(START)),
    runtime: 'MVTeach',
  });
}

export function renderScript() {
  return '';
}
