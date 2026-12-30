// ABOUTME: Renderer for the mobius-modular figure module (the modular group acting on the upper half-plane): the widget chrome, its static form (the
// ABOUTME: opening state drawn as SVG from the same scene the live figure uses) and the controls the module brings to life.
//
// No script: the template loads js/figures/mobius-modular.mjs on the page (it
// finds the widget by data-figure), so renderScript is empty.

import { escapeHtml } from '../_shared/escape.mjs';
import { figureWidget, staticPanels } from '../_shared/static-figure.mjs';
import { GROUPS, LABEL_PX, MARKS, RADIUS, START, TICK_PX, readoutTeX, scene } from '../../js/figures/mobius-modular-scene.mjs';

const W = 760, H = 300;
const DESC = 'On the left the upper half-plane cut into tiles, with the standard domain shaded and the point z = 0.45 + 0.2i far below it. On the right two disks: q of z, and j of z with infinity at the rim and j(i) = 1728 marked.';
const options = (of, chosen) => Object.entries(of).map(([k, o]) => `<option value="${k}"${k === chosen ? ' selected' : ''}>${escapeHtml(o.label)}</option>`).join('');

export function renderMarkup(params) {
  const id = params.widgetId;
  return figureWidget({
    widgetId: id,
    figure: 'mobius-modular',
    title: params.title,
    hint: params.hint,
    board: staticPanels({ id, title: params.title, desc: DESC, w: W, h: H, scene: scene(START, W, H), marks: MARKS, dotR: RADIUS, labelPx: LABEL_PX, tickPx: TICK_PX }),
    controls: [
      `<button type="button" id="${id}-T">$T$: add $1$</button><button type="button" id="${id}-t">$T^{-1}$: take $1$ away</button><button type="button" id="${id}-S">$S$: $-1/z$</button>`
        + `<button type="button" id="${id}-undo" disabled>Undo</button><button type="button" id="${id}-show">Show me a move</button><button type="button" id="${id}-reset">Reset</button>`,
      `<span class="mv-field"><label for="${id}-group">moves</label><select id="${id}-group">${options(GROUPS, START.group)}</select></span>`
        + `<button type="button" id="${id}-i">$z=i$</button><button type="button" id="${id}-rho">$z=e^{2\\pi i/3}$</button>`
        + `<span class="mv-field"><label for="${id}-letters">tiles</label><input type="range" id="${id}-letters" min="0" max="6" step="1" value="${START.letters}"></span>`,
    ],
    readout: escapeHtml(readoutTeX(START)),
  });
}

export function renderScript() {
  return '';
}
