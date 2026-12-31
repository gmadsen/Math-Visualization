// ABOUTME: Renderer for the figures of the page infinity-categories on JSXGraph; they are drawn in js/figures/coherence-planes-scene.mjs.
//
// No script: the template loads js/figures/coherence-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/coherence-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('coherence-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
