// ABOUTME: Renderer for the mobius-lines figure module (a matrix acting on lines through 0): the widget chrome, its static form (the
// ABOUTME: opening state drawn as SVG from the same scene the live figure uses) and the controls the module brings to life.
//
// No script: the template loads js/figures/mobius-lines.mjs on the page (it
// finds the widget by data-figure), so renderScript is empty.

import { escapeHtml } from '../_shared/escape.mjs';
import { figureWidget, staticPanels } from '../_shared/static-figure.mjs';
import { plain } from '../../js/figures/complex-text.mjs';
import { EXAMPLES, LABEL_PX, MARKS, RADIUS, START, TICK_PX, opening, readoutTeX, scene } from '../../js/figures/mobius-lines-scene.mjs';

const W = 760, H = 384;
const DESC = 'On the left a line through the origin, spanned by a vector v, meets the line Y = 1 at x. On the right the line Y = 1 again, with G, a guess for the point where the image of the line under the matrix M meets it.';
const options = (of, chosen) => Object.entries(of).map(([k, o]) => `<option value="${k}"${k === chosen ? ' selected' : ''}>${escapeHtml(o.label)}</option>`).join('');

export function renderMarkup(params) {
  const id = params.widgetId;
  return figureWidget({
    widgetId: id,
    figure: 'mobius-lines',
    title: params.title,
    hint: params.hint,
    board: staticPanels({ id, title: params.title, desc: DESC, w: W, h: H, scene: scene(opening(START), W, H), marks: MARKS, dotR: RADIUS, labelPx: LABEL_PX, tickPx: TICK_PX }),
    controls: [
      `<button type="button" id="${id}-check" disabled>Check my guess</button><button type="button" id="${id}-show">Just show me</button><button type="button" id="${id}-ginf">Guess $\\infty$</button>`
        + `<label for="${id}-example">matrix</label><select id="${id}-example">${options(EXAMPLES, START)}</select><button type="button" id="${id}-reset">Reset</button>`,
      ['a', 'b', 'c', 'd'].map((e, k) => `<label for="${id}-${e}">$${e}$</label><input type="text" id="${id}-${e}" value="${plain(opening(START).m.flat()[k])}" autocomplete="off" spellcheck="false">`).join('')
        + `<button type="button" id="${id}-scale">Multiply $M$ by $-3$</button>`
        + `<label for="${id}-view">draw</label><select id="${id}-view"><option value="lines" selected>lines in the real plane</option><option value="chart">points of the complex plane</option></select>`,
    ],
    readout: escapeHtml(readoutTeX(opening(START))),
  });
}

export function renderScript() {
  return '';
}
