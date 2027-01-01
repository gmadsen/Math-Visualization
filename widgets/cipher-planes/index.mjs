// ABOUTME: Renderer for the figures of the page on mathematics and cryptography; the figures are in js/figures/cipher-planes-scene.mjs.
//
// No script: the template loads js/figures/cipher-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/cipher-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('cipher-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
