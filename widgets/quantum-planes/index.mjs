// ABOUTME: Renderer for the page on the Schrödinger equation's figures; the figures are in js/figures/quantum-planes-scene.mjs.
//
// No script: the template loads js/figures/quantum-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/quantum-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('quantum-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
