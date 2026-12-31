// ABOUTME: Renderer for the figures of the page harmonic-analysis-fourier on JSXGraph; they are drawn in js/figures/harmonic-planes-scene.mjs.
//
// No script: the template loads js/figures/harmonic-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/harmonic-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('harmonic-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
