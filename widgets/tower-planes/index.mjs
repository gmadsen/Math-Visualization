// ABOUTME: Renderer for the figures of the page on Iwasawa theory; the figures are in js/figures/tower-planes-scene.mjs.
//
// No script: the template loads js/figures/tower-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/tower-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('tower-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
