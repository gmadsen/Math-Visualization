// ABOUTME: Renderer for the figures of the page on several complex variables; the figures are in js/figures/domain-planes-scene.mjs.
//
// No script: the template loads js/figures/domain-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/domain-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('domain-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
