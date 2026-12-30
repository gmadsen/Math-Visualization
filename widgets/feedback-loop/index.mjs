// ABOUTME: Renderer for the figures of the feedback control page: the widget chrome, the static form (the opening state
// ABOUTME: of the mode, drawn as SVG from the scene the live figure uses) and the controls the module wires.
//
// No script: the template loads js/figures/feedback-loop.mjs on the page (it
// finds the widget by data-figure), so renderScript is empty.

import { escapeHtml } from '../_shared/escape.mjs';
import { figureWidget, staticPanels } from '../_shared/static-figure.mjs';
import { GOALS, LABEL_PX, MARKS, RADIUS, SLIDERS, TICK_PX, opening, readoutTeX, scene, sizeOf } from '../../js/figures/feedback-loop-scene.mjs';

export function renderMarkup(params) {
  const { widgetId: id, mode, title, hint } = params, [w, h] = sizeOf(mode);
  const s = { ...opening(), ...GOALS[mode]?.[0].start };
  const sliders = (SLIDERS[mode] || []).map(({ key, label, min, max, step }) => `<span class="mv-slider"><label for="${id}-${key}">${label}</label><input type="range" id="${id}-${key}" min="${min}" max="${max}" step="${step}" value="${s[key]}"><span id="${id}-${key}-v">${s[key]}</span></span>`).join('');
  return figureWidget({
    widgetId: id,
    figure: 'feedback-loop',
    title,
    hint,
    board: staticPanels({ id, title, desc: 'The opening state of the figure.', w, h, scene: scene(mode, s, w, h), marks: MARKS[mode], dotR: RADIUS, labelPx: LABEL_PX, tickPx: TICK_PX }),
    controls: [
      `${sliders}<button type="button" id="${id}-reset">Reset</button>`,
      `<div class="mv-teach" id="${id}-teach" data-runtime="MVTeach"></div>`,
    ],
    readout: escapeHtml(readoutTeX(mode, s)),
  }).replace('data-figure="feedback-loop"', `data-figure="feedback-loop" data-mode="${mode}"`);
}

export function renderScript() {
  return '';
}
