// ABOUTME: Renderer for the figures of the page derived-categories on JSXGraph; they are drawn in js/figures/derived-planes-scene.mjs.
//
// No script: the template loads js/figures/derived-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/derived-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('derived-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
