// ABOUTME: Renderer for the figures of the page on mapping class groups; the figures are in js/figures/twist-planes-scene.mjs.
//
// No script: the template loads js/figures/twist-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/twist-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('twist-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
