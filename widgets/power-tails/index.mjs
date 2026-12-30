// ABOUTME: Renderer for the figure of powers and their squares: the widget chrome, the static form (the opening state,
// ABOUTME: drawn as SVG from the scene the live figure uses) and the buttons the module wires.
//
// No script: the template loads js/figures/power-tails.mjs on the page (it
// finds the widget by data-figure), so renderScript is empty.

import { escapeHtml } from '../_shared/escape.mjs';
import { figureWidget, staticPanels } from '../_shared/static-figure.mjs';
import { LABEL_PX, RADIUS, TICK_PX } from '../../js/figures/chart-scene.mjs';
import { MARKS, PLACES, POWERS, START, readoutTeX, scene } from '../../js/figures/power-tails-scene.mjs';

const W = 640, H = 300;

export function renderMarkup({ widgetId: id, title, hint }) {
  const row = (key, label, lead, items) => `<span class="mv-field" role="group" aria-label="${label}"><span class="small">${lead}</span>${items.map(([v, t]) => `<button type="button" data-set="${key}" data-v="${v}">$${t}$</button>`).join('')}</span>`;
  return figureWidget({
    widgetId: id,
    figure: 'power-tails',
    title,
    hint,
    board: staticPanels({ id, title, desc: 'The graphs of a power of x and of its square on the interval from 0 to 1.', w: W, h: H, scene: scene(START, W, H), marks: MARKS, dotR: RADIUS, labelPx: LABEL_PX, tickPx: TICK_PX }),
    controls: [row('on', 'Interval', 'interval:', PLACES), row('a', 'Exponent', '$f(x)=x^{-a}$ with $a=$', POWERS)],
    readout: escapeHtml(readoutTeX(START)),
    runtime: 'MVTeach',
  });
}

export function renderScript() {
  return '';
}
