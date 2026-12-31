// ABOUTME: Renderer for the page on ZFC and ordinals's figures; the figures are in js/figures/zfc-planes-scene.mjs.
//
// No script: the template loads js/figures/zfc-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/zfc-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('zfc-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
