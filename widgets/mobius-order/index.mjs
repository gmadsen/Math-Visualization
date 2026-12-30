// ABOUTME: Renderer for the mobius-order figure module (two maps applied in both orders): the widget chrome, its static form (the
// ABOUTME: opening state drawn as SVG from the same scene the live figure uses) and the controls the module brings to life.
//
// No script: the template loads js/figures/mobius-order.mjs on the page (it
// finds the widget by data-figure), so renderScript is empty.

import { escapeHtml } from '../_shared/escape.mjs';
import { figureWidget, staticPanels } from '../_shared/static-figure.mjs';
import { LABEL_PX, MAPS, MARKS, RADIUS, START, TICK_PX, readoutTeX, scene } from '../../js/figures/mobius-order-scene.mjs';

const W = 760, H = 290;
const DESC = 'Two columns of three number lines. On the left z = 2 goes to 1/2 under P and then to 3/2 under Q; on the right the maps are applied in the other order, with G, a guess for where 2 ends.';
const options = (of, chosen) => Object.entries(of).map(([k, o]) => `<option value="${k}"${k === chosen ? ' selected' : ''}>${escapeHtml(o.label)}</option>`).join('');

export function renderMarkup(params) {
  const id = params.widgetId;
  return figureWidget({
    widgetId: id,
    figure: 'mobius-order',
    title: params.title,
    hint: params.hint,
    board: staticPanels({ id, title: params.title, desc: DESC, w: W, h: H, scene: scene(START, W, H), marks: MARKS, dotR: RADIUS, labelPx: LABEL_PX, tickPx: TICK_PX }),
    controls: [
      `<button type="button" id="${id}-check" disabled>Check my guess</button><button type="button" id="${id}-show">Just show me</button>`
        + `<span class="mv-field"><label for="${id}-first">$P(z) =$</label><select id="${id}-first">${options(MAPS, START.first)}</select></span>`
        + `<span class="mv-field"><label for="${id}-second">$Q(z) =$</label><select id="${id}-second">${options(MAPS, START.second)}</select></span><button type="button" id="${id}-reset">Reset</button>`,
    ],
    readout: escapeHtml(readoutTeX(START)),
  });
}

export function renderScript() {
  return '';
}
