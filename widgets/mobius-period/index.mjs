// ABOUTME: Renderer for the mobius-period figure module (the plane in strips, the cylinder and q): the widget chrome, its static form (the
// ABOUTME: opening state drawn as SVG from the same scene the live figure uses) and the controls the module brings to life.
//
// No script: the template loads js/figures/mobius-period.mjs on the page (it
// finds the widget by data-figure), so renderScript is empty.

import { escapeHtml } from '../_shared/escape.mjs';
import { figureWidget, staticPanels } from '../_shared/static-figure.mjs';
import { LABEL_PX, MARKS, RADIUS, START, TICK_PX, readoutTeX, scene } from '../../js/figures/mobius-period-scene.mjs';

const W = 760, H = 250;
const DESC = 'On the left the plane cut into strips of width 1, with the point z = 0.3 + 0.15i and G, a guess, at −0.55 + 0.7i. In the middle the cylinder made by gluing the two edges of a strip, with z on it at the same height. On the right q = exp(2πiz), inside the unit circle, which is the image of the real line; 0 is a hole.';

export function renderMarkup(params) {
  const id = params.widgetId;
  return figureWidget({
    widgetId: id,
    figure: 'mobius-period',
    title: params.title,
    hint: params.hint,
    board: staticPanels({ id, title: params.title, desc: DESC, w: W, h: H, scene: scene(START, W, H), marks: MARKS, dotR: RADIUS, labelPx: LABEL_PX, tickPx: TICK_PX }),
    controls: [
      `<button type="button" id="${id}-check" disabled>Check my guess</button><button type="button" id="${id}-show">Just show me</button>`
        + `<button type="button" id="${id}-one">Add $1$ to $z$</button><button type="button" id="${id}-i">Add $i$ to $z$</button><button type="button" id="${id}-reset">Reset</button>`,
    ],
    readout: escapeHtml(readoutTeX(START)),
  });
}

export function renderScript() {
  return '';
}
