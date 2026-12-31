// ABOUTME: Renderer for the page on morphisms and fiber products's figures; the figures are in js/figures/morphism-planes-scene.mjs.
//
// No script: the template loads js/figures/morphism-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/morphism-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('morphism-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
