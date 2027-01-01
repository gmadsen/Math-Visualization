// ABOUTME: Renderer for the figures of the page on condensed mathematics; the figures are in js/figures/condense-planes-scene.mjs.
//
// No script: the template loads js/figures/condense-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/condense-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('condense-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
