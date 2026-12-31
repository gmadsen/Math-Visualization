// ABOUTME: Renderer for the figures of the page grothendieck-topologies-sites on JSXGraph; they are drawn in js/figures/site-planes-scene.mjs.
//
// No script: the template loads js/figures/site-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/site-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('site-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
