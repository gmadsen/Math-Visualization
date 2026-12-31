// ABOUTME: Renderer for the figures of the page hecke-operators on JSXGraph; they are drawn in js/figures/hecke-planes-scene.mjs.
//
// No script: the template loads js/figures/hecke-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/hecke-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('hecke-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
