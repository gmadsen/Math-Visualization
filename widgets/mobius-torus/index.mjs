// ABOUTME: Renderer for the mobius-torus figure module (a lattice, its parallelogram and the torus): the widget chrome, its static form (the
// ABOUTME: opening state drawn as SVG from the same scene the live figure uses) and the controls the module brings to life.
//
// No script: the template loads js/figures/mobius-torus.mjs on the page (it
// finds the widget by data-figure), so renderScript is empty.

import { escapeHtml } from '../_shared/escape.mjs';
import { figureWidget, staticPanels } from '../_shared/static-figure.mjs';
import { LABEL_PX, MARKS, RADIUS, START, TICK_PX, readoutTeX, scene } from '../../js/figures/mobius-torus-scene.mjs';

const W = 760, H = 290;
const DESC = 'On the left the lattice of 1 and τ = 0.4 + 1.1i, its parallelogram with opposite edges named a and b, the point z = 1.6 + 0.7τ outside it, and G, a guess, inside. On the right the torus made by gluing a to a and b to b, with z on it.';

export function renderMarkup(params) {
  const id = params.widgetId;
  return figureWidget({
    widgetId: id,
    figure: 'mobius-torus',
    title: params.title,
    hint: params.hint,
    board: staticPanels({ id, title: params.title, desc: DESC, w: W, h: H, scene: scene(START, W, H), marks: MARKS, dotR: RADIUS, labelPx: LABEL_PX, tickPx: TICK_PX }),
    controls: [
      `<button type="button" id="${id}-check" disabled>Check my guess</button><button type="button" id="${id}-show">Just show me</button>`
        + `<button type="button" id="${id}-next">Another point</button><button type="button" id="${id}-reset">Reset</button>`,
      `<label for="${id}-glue">glue: flat, cylinder, torus</label><input type="range" id="${id}-glue" min="0" max="2" step="0.05" value="${START.glue}">`,
    ],
    readout: escapeHtml(readoutTeX(START)),
  });
}

export function renderScript() {
  return '';
}
