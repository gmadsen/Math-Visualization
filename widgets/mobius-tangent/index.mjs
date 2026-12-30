// ABOUTME: Renderer for the mobius-tangent figure module (a unit vector, its line and the tangent): the widget chrome, its static form (the
// ABOUTME: opening state drawn as SVG from the same scene the live figure uses) and the controls the module brings to life.
//
// No script: the template loads js/figures/mobius-tangent.mjs on the page (it
// finds the widget by data-figure), so renderScript is empty.

import { escapeHtml } from '../_shared/escape.mjs';
import { figureWidget, staticPanels } from '../_shared/static-figure.mjs';
import { GOALS, LABEL_PX, MARKS, RADIUS, START, TICK_PX, readoutTeX, scene } from '../../js/figures/mobius-tangent-scene.mjs';

const W = 760, H = 384;
const DESC = 'On the left the unit vector v at 20° and the line it spans, which meets the line x = 1 at the height of its slope. On the right the graph of the tangent from 0° to 360°, in three branches separated at 90° and 270°, with the angle of v marked.';
const options = (of, chosen) => Object.entries(of).map(([k, o]) => `<option value="${k}"${k === chosen ? ' selected' : ''}>${escapeHtml(o.label)}</option>`).join('');

export function renderMarkup(params) {
  const id = params.widgetId;
  return figureWidget({
    widgetId: id,
    figure: 'mobius-tangent',
    title: params.title,
    hint: params.hint,
    board: staticPanels({ id, title: params.title, desc: DESC, w: W, h: H, scene: scene(START, W, H), marks: MARKS, dotR: RADIUS, labelPx: LABEL_PX, tickPx: TICK_PX }),
    controls: [
      `<label for="${id}-goal">slope to find</label><select id="${id}-goal">${options(GOALS, START.goal)}</select>`
        + `<button type="button" id="${id}-turn">Turn by $45^\\circ$</button><button type="button" id="${id}-show">Show me one</button><button type="button" id="${id}-reset">Reset</button>`,
    ],
    readout: escapeHtml(readoutTeX(START)),
  });
}

export function renderScript() {
  return '';
}
