// ABOUTME: Renderer for the figures of the page simplicial-sets-and-nerve on JSXGraph; they are drawn in js/figures/nerve-planes-scene.mjs.
//
// No script: the template loads js/figures/nerve-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/nerve-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('nerve-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
