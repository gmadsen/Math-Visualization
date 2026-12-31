// ABOUTME: Renderer for the schemes page's figures; the figures are in js/figures/scheme-planes-scene.mjs.
//
// No script: the template loads js/figures/scheme-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/scheme-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('scheme-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
