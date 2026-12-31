// ABOUTME: Renderer for the figures of the page modularity-and-flt on JSXGraph; they are drawn in js/figures/frey-planes-scene.mjs.
//
// No script: the template loads js/figures/frey-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/frey-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('frey-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
