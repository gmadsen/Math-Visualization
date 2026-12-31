// ABOUTME: Renderer for the figures of the page on automorphic forms; the figures are in js/figures/automorphic-planes-scene.mjs.
//
// No script: the template loads js/figures/automorphic-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/automorphic-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('automorphic-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
