// ABOUTME: Renderer for the figures of the page dynamical-systems on JSXGraph; they are drawn in js/figures/dynamics-planes-scene.mjs.
//
// No script: the template loads js/figures/dynamics-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/dynamics-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('dynamics-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
