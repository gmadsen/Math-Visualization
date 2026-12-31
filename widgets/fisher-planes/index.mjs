// ABOUTME: Renderer for the information geometry page's figures; the figures are in js/figures/fisher-planes-scene.mjs.
//
// No script: the template loads js/figures/fisher-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/fisher-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('fisher-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
