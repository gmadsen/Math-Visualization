// ABOUTME: Renderer for the page on forcing's figures; the figures are in js/figures/forcing-planes-scene.mjs.
//
// No script: the template loads js/figures/forcing-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/forcing-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('forcing-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
