// ABOUTME: Renderer for the charts of the online learning page: the widget chrome, the static form (the opening state, drawn
// ABOUTME: as SVG from the scene the live figure uses) and the controls the module wires.
//
// No script: the template loads js/figures/bandit-curves.mjs on the page
// (it finds the widget by data-figure), so renderScript is empty.

import { escapeHtml } from '../_shared/escape.mjs';
import { figureWidget, staticPanels } from '../_shared/static-figure.mjs';
import { LABEL_PX, RADIUS, TICK_PX } from '../../js/figures/chart-scene.mjs';
import { MARKS, SLIDER, opening, readoutTeX, scene, sizeOf } from '../../js/figures/bandit-curves-scene.mjs';

export function renderMarkup(params) {
  const { widgetId: id, mode, title, hint } = params, [w, h] = sizeOf(mode), s = opening(mode), sl = SLIDER[mode];
  const slider = sl ? `<span class="mv-slider"><label for="${id}-${sl.key}">${sl.label}</label><input type="range" id="${id}-${sl.key}" min="${sl.min}" max="${sl.max}" step="${sl.step}" value="${s[sl.key]}"><span id="${id}-${sl.key}-v">${s[sl.key].toFixed(2)}</span></span>` : '';
  return figureWidget({
    widgetId: id,
    figure: 'bandit-curves',
    title,
    hint,
    board: staticPanels({ id, title, desc: 'The opening state of the figure.', w, h, scene: scene(mode, s, w, h), marks: MARKS[mode], dotR: RADIUS, labelPx: LABEL_PX, tickPx: TICK_PX }),
    controls: [`${slider}<button type="button" id="${id}-reset">Reset</button>`, `<div class="mv-teach" id="${id}-teach" data-runtime="MVTeach"></div>`],
    readout: escapeHtml(readoutTeX(mode, s)),
  }).replace('data-figure="bandit-curves"', `data-figure="bandit-curves" data-mode="${mode}"`);
}

export function renderScript() {
  return '';
}
