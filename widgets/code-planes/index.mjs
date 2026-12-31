// ABOUTME: Renderer for the page on coding theory's figures; the figures are in js/figures/code-planes-scene.mjs.
//
// No script: the template loads js/figures/code-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/code-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('code-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
