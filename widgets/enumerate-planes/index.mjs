// ABOUTME: Renderer for the figures of the page on Donaldson–Thomas and Gromov–Witten invariants; the figures are in js/figures/enumerate-planes-scene.mjs.
//
// No script: the template loads js/figures/enumerate-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/enumerate-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('enumerate-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
