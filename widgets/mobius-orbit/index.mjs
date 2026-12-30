// ABOUTME: Renderer for the mobius-orbit figure module (a Möbius map repeated, in two charts): the widget chrome, its static form (the
// ABOUTME: opening state drawn as SVG from the same scene the live figure uses) and the controls the module brings to life.
//
// No script: the template loads js/figures/mobius-orbit.mjs on the page (it
// finds the widget by data-figure), so renderScript is empty.

import { escapeHtml } from '../_shared/escape.mjs';
import { figureWidget, staticPanels } from '../_shared/static-figure.mjs';
import { FATES, LABEL_PX, MAPS, MARKS, RADIUS, START, TICK_PX, readoutTeX, scene } from '../../js/figures/mobius-orbit-scene.mjs';

const W = 760, H = 384;
const DESC = 'The point z = 1.5 + 0.5i in two charts. On the left z itself, with the fixed point P = 0 in the middle. On the right 1/z, with the fixed point Q = ∞ in the middle.';

export function renderMarkup(params) {
  const id = params.widgetId;
  return figureWidget({
    widgetId: id,
    figure: 'mobius-orbit',
    title: params.title,
    hint: params.hint,
    stageHint: 'Drag the sphere to turn it; that only changes where you look from.',
    stage: 'below',
    board: staticPanels({ id, title: params.title, desc: DESC, w: W, h: H, scene: scene(START, W, H), marks: MARKS, dotR: RADIUS, labelPx: LABEL_PX, tickPx: TICK_PX }),
    controls: [
      `<span class="mv-field"><label for="${id}-map">map</label><select id="${id}-map">${Object.entries(MAPS).map(([k, o]) => `<option value="${k}"${k === START.map ? ' selected' : ''}>${escapeHtml(o.label)}</option>`).join('')}</select></span>`
        + `<span class="mv-field"><label for="${id}-guess">the orbit</label><select id="${id}-guess"><option value="" selected>choose…</option>${Object.entries(FATES).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></span>`
        + `<button type="button" id="${id}-check" disabled>Check my guess</button><button type="button" id="${id}-show">Just show me</button>`,
      `<button type="button" id="${id}-step" disabled>Step</button><button type="button" id="${id}-back" disabled>Back</button><button type="button" id="${id}-play" disabled>Play</button><button type="button" id="${id}-reset">Reset</button>`
        + `<button type="button" id="${id}-move">Move $P$ to $-1$ and $Q$ to $1$</button>`
        + `<span class="mv-field"><input type="checkbox" id="${id}-cloud"><label for="${id}-cloud">60 more points</label></span>`
        + `<span class="mv-field mv-solid-only">sphere <button type="button" id="${id}-above">from above</button><button type="button" id="${id}-home">as at first</button></span>`,
    ],
    readout: escapeHtml(readoutTeX(START)),
  });
}

export function renderScript() {
  return '';
}
