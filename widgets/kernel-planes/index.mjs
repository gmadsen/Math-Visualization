// ABOUTME: Renderer for the kernel methods page's figures; the figures are in js/figures/kernel-planes-scene.mjs.
//
// No script: the template loads js/figures/kernel-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/kernel-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('kernel-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
