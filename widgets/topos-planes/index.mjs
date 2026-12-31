// ABOUTME: Renderer for the figures of the page elementary-topos-theory on JSXGraph; they are drawn in js/figures/topos-planes-scene.mjs.
//
// No script: the template loads js/figures/topos-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/topos-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('topos-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
