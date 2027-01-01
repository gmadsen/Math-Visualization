// ABOUTME: Renderer for the figures of the page on Mostow rigidity; the figures are in js/figures/rigid-planes-scene.mjs.
//
// No script: the template loads js/figures/rigid-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/rigid-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('rigid-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
