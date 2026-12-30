// ABOUTME: Renderer for the figure of boxes tested against functions: the widget chrome, the static form (the opening
// ABOUTME: state, drawn as SVG from the scene the live figure uses) and the controls the module wires.
//
// No script: the template loads js/figures/delta-bumps.mjs on the page (it
// finds the widget by data-figure), so renderScript is empty.

import { escapeHtml } from '../_shared/escape.mjs';
import { figureWidget, staticPanels } from '../_shared/static-figure.mjs';
import { LABEL_PX, RADIUS, TICK_PX } from '../../js/figures/chart-scene.mjs';
import { K_MAX, MARKS, PHIS, START, count, readoutTeX, scene } from '../../js/figures/delta-bumps-scene.mjs';

const W = 640, H = 300;

export function renderMarkup({ widgetId: id, title, hint }) {
  return figureWidget({
    widgetId: id,
    figure: 'delta-bumps',
    title,
    hint,
    board: staticPanels({ id, title, desc: 'A box of width 1 and height 1, and a bump-shaped test function.', w: W, h: H, scene: scene(START, W, H), marks: MARKS, dotR: RADIUS, labelPx: LABEL_PX, tickPx: TICK_PX }),
    controls: [
      `<span class="mv-field" role="group" aria-label="Test function"><span class="small">test function:</span>${Object.entries(PHIS).map(([k, f]) => `<button type="button" data-phi="${k}">${f.tex}</button>`).join('')}</span>`,
      `<span class="mv-slider"><label for="${id}-k">box</label><input type="range" id="${id}-k" min="0" max="${K_MAX}" step="1" value="${START.k}"><span id="${id}-k-v">n = ${count(START)}</span></span>`,
    ],
    readout: escapeHtml(readoutTeX(START)),
    runtime: 'MVTeach',
  });
}

export function renderScript() {
  return '';
}
