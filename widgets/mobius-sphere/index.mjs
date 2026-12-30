// ABOUTME: Renderer for the mobius-sphere figure module (a circle on the sphere and its shadow): the widget chrome, its static form (the
// ABOUTME: opening state drawn as SVG from the same scene the live figure uses) and the controls the module brings to life.
//
// No script: the template loads js/figures/mobius-sphere.mjs on the page (it
// finds the widget by data-figure), so renderScript is empty.

import { escapeHtml } from '../_shared/escape.mjs';
import { figureWidget, staticPanels } from '../_shared/static-figure.mjs';
import { LABEL_PX, MARKS, RADIUS, START, TICK_PX, readoutTeX, scene } from '../../js/figures/mobius-sphere-scene.mjs';

const W = 400, H = 320;
const DESC = 'The sphere from the side: a circle with N at the top, cut in half by a level line, the plane. A slanted chord AB is the cut seen edge on. Dashed rays from N through A and B reach the plane at two points, the ends of the shadow.';

export function renderMarkup(params) {
  const id = params.widgetId;
  return figureWidget({
    widgetId: id,
    figure: 'mobius-sphere',
    title: params.title,
    hint: params.hint,
    stageHint: 'Turn the solid picture by dragging it; that only changes where you look from.',
    stage: true,
    board: staticPanels({ id, title: params.title, desc: DESC, w: W, h: H, scene: scene(START, W, H), marks: MARKS, dotR: RADIUS, labelPx: LABEL_PX, tickPx: TICK_PX }),
    controls: [
      `<button type="button" id="${id}-pole">Take the cut through $N$</button><button type="button" id="${id}-reset">Reset</button>`
        + `<span class="mv-field"><label for="${id}-follow">move $C$ round the circle</label><input type="range" id="${id}-follow" min="0" max="360" step="5" value="${START.c}"></span>`,
      `<span class="mv-field mv-solid-only">view <button type="button" id="${id}-above">from above</button><button type="button" id="${id}-home">as at first</button></span>`,
    ],
    readout: escapeHtml(readoutTeX(START)),
  });
}

export function renderScript() {
  return '';
}
