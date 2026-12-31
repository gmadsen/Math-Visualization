// ABOUTME: Renderer for the figures of the page on Heyting algebras and toposes; the figures are in js/figures/truth-planes-scene.mjs.
//
// No script: the template loads js/figures/truth-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/truth-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('truth-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
