// ABOUTME: Renderer for the figures of the page on group schemes; the figures are in js/figures/torsor-planes-scene.mjs.
//
// No script: the template loads js/figures/torsor-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/torsor-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('torsor-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
