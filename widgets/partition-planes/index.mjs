// ABOUTME: Renderer for the page on partitions's figures; the figures are in js/figures/partition-planes-scene.mjs.
//
// No script: the template loads js/figures/partition-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/partition-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('partition-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
