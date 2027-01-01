// ABOUTME: Renderer for the figures of the page on analytic number theory; the figures are in js/figures/sieve-planes-scene.mjs.
//
// No script: the template loads js/figures/sieve-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/sieve-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('sieve-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
