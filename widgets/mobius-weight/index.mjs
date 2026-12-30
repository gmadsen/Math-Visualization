// ABOUTME: Renderer for the mobius-weight figure module (a modular form at a point and at its image): the widget chrome, its static form (the
// ABOUTME: opening state drawn as SVG from the same scene the live figure uses) and the controls the module brings to life.
//
// No script: the template loads js/figures/mobius-weight.mjs on the page (it
// finds the widget by data-figure), so renderScript is empty.

import { escapeHtml } from '../_shared/escape.mjs';
import { figureWidget, staticPanels } from '../_shared/static-figure.mjs';
import { FORMS, LABEL_PX, MAPS, MARKS, RADIUS, START, TICK_PX, readoutTeX, scene } from '../../js/figures/mobius-weight-scene.mjs';

const W = 760, H = 290;
const DESC = 'On the left the upper half-plane with z = 1 + i, its image −1/z, and the arrow cz + d, which here is z itself. On the right the plane of values with E4(z), about 1.46, and G, a guess for the value at the image.';
const options = (of, chosen) => Object.entries(of).map(([k, o]) => `<option value="${k}"${k === chosen ? ' selected' : ''}>${escapeHtml(o.label)}</option>`).join('');

export function renderMarkup(params) {
  const id = params.widgetId;
  return figureWidget({
    widgetId: id,
    figure: 'mobius-weight',
    title: params.title,
    hint: params.hint,
    board: staticPanels({ id, title: params.title, desc: DESC, w: W, h: H, scene: scene(START, W, H), marks: MARKS, dotR: RADIUS, labelPx: LABEL_PX, tickPx: TICK_PX }),
    controls: [
      `<button type="button" id="${id}-check" disabled>Check my guess</button><button type="button" id="${id}-show">Just show me</button>`
        + `<button type="button" id="${id}-i">$z=i$</button><button type="button" id="${id}-rho">$z=e^{2\\pi i/3}$</button><button type="button" id="${id}-carry" disabled>$z$ from the figure before</button><button type="button" id="${id}-reset">Reset</button>`,
      `<span class="mv-field"><label for="${id}-form">$f$</label><select id="${id}-form">${options(FORMS, START.form)}</select></span>`
        + `<span class="mv-field"><label for="${id}-map">$\\gamma z=$</label><select id="${id}-map">${options(MAPS, START.map)}</select></span>`,
    ],
    readout: escapeHtml(readoutTeX(START)),
  });
}

export function renderScript() {
  return '';
}
