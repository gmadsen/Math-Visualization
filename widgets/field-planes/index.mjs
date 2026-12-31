// ABOUTME: Renderer for the page on the equation of Klein and Gordon's figures; the figures are in js/figures/field-planes-scene.mjs.
//
// No script: the template loads js/figures/field-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/field-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('field-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
