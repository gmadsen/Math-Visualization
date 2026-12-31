// ABOUTME: Renderer for the figures of the page on singular cubics; the figures are in js/figures/node-planes-scene.mjs.
//
// No script: the template loads js/figures/node-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/node-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('node-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
