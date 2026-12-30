// ABOUTME: Renderer for the mobius-sky figure module (where a moving observer sees the stars): the widget chrome, its static form (the
// ABOUTME: opening state drawn as SVG from the same scene the live figure uses) and the controls the module brings to life.
//
// No script: the template loads js/figures/mobius-sky.mjs on the page (it
// finds the widget by data-figure), so renderScript is empty.

import { escapeHtml } from '../_shared/escape.mjs';
import { figureWidget, staticPanels } from '../_shared/static-figure.mjs';
import { ANSWERS, AXES, LABEL_PX, MARKS, RADIUS, START, TICK_PX, TOP_ETA, readoutTeX, scene } from '../../js/figures/mobius-sky-scene.mjs';

const W = 400, H = 320;
const DESC = 'The sky as the complex plane, with 40 stars as dots. The star S is at 0.6 + 0.8i, on the unit circle. The heading is at infinity, outside the picture, and the direction behind is at 0.';

export function renderMarkup(params) {
  const id = params.widgetId, options = (o, from) => Object.entries(o).map(([k, v]) => `<option value="${k}"${k === from ? ' selected' : ''}>${escapeHtml(v.label ?? v)}</option>`).join('');
  return figureWidget({
    widgetId: id,
    figure: 'mobius-sky',
    title: params.title,
    hint: params.hint,
    stageHint: 'Drag the sphere to turn it; that only changes where you look from.',
    stage: true,
    board: staticPanels({ id, title: params.title, desc: DESC, w: W, h: H, scene: scene(START, W, H), marks: MARKS, dotR: RADIUS, labelPx: LABEL_PX, tickPx: TICK_PX }),
    controls: [
      `<span class="mv-field"><label for="${id}-guess">I see $S$</label><select id="${id}-guess"><option value="" selected>choose…</option>${options(ANSWERS)}</select></span>`
        + `<button type="button" id="${id}-check" disabled>Check my guess</button><button type="button" id="${id}-show">Just show me</button>`,
      `<span class="mv-field"><label for="${id}-eta">rapidity $\\eta$</label><input type="range" id="${id}-eta" min="${-TOP_ETA}" max="${TOP_ETA}" step="0.1" value="${START.eta}"></span>`
        + `<button type="button" id="${id}-turn">Opposite speed</button><span class="mv-field"><label for="${id}-axis">heading</label><select id="${id}-axis">${options(AXES, START.axis)}</select></span><button type="button" id="${id}-reset">Reset</button>`
        + `<span class="mv-field mv-solid-only">sphere <button type="button" id="${id}-above">from above</button><button type="button" id="${id}-home">as at first</button></span>`,
    ],
    readout: escapeHtml(readoutTeX(START)),
  });
}

export function renderScript() {
  return '';
}
