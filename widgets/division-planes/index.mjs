// ABOUTME: Renderer for the figures of the page on quaternions and octonions; the figures are in js/figures/division-planes-scene.mjs.
//
// No script: the template loads js/figures/division-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/division-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('division-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
