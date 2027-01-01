// ABOUTME: Renderer for the figures of the page on Shimura varieties; the figures are in js/figures/datum-planes-scene.mjs.
//
// No script: the template loads js/figures/datum-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/datum-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('datum-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
