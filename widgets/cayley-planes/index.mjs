// ABOUTME: Renderer for the figures of the page on geometric group theory; the figures are in js/figures/cayley-planes-scene.mjs.
//
// No script: the template loads js/figures/cayley-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/cayley-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('cayley-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
