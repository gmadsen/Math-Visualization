// ABOUTME: Renderer for the figures of the page on Khovanov homology; the figures are in js/figures/resolve-planes-scene.mjs.
//
// No script: the template loads js/figures/resolve-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/resolve-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('resolve-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
