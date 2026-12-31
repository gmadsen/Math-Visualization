// ABOUTME: Renderer for the holonomy-sphere figure module (#849): Three.js sphere beside its flat tangent-plane
// ABOUTME: comparison, static SVG fallback (showing the completed comparison), prediction host, and keyboard controls.

import { escapeHtml } from '../_shared/escape.mjs';
import { figureWidget, staticPanels } from '../_shared/static-figure.mjs';
import { LABEL_PX, MARKS, RADIUS, START, TICK_PX, readoutTeX, scene } from '../../js/figures/holonomy-sphere-scene.mjs';

const W = 400;
const H = 320;
const STATIC_STATE = { ...START, t: 1 };
const DESC = 'Tangent plane at the starting point P of an octant triangle on the unit sphere, comparing the initial vector v₀ with the parallel-transported vector v(1) turned by 90 degrees.';

export function renderMarkup(params) {
  const id = params.widgetId;
  return figureWidget({
    widgetId: id,
    figure: 'holonomy-sphere',
    runtime: 'MVTeach',
    title: params.title,
    hint: params.hint,
    stageHint: 'Drag the sphere (or Shift + arrow keys) to turn the camera without changing progress.',
    stage: true,
    board: staticPanels({
      id,
      title: params.title,
      desc: DESC,
      w: W,
      h: H,
      scene: scene(STATIC_STATE, W, H),
      marks: MARKS,
      dotR: RADIUS,
      labelPx: LABEL_PX,
      tickPx: TICK_PX,
    }),
    controls: [
      `<span class="mv-field"><label for="${id}-loop">Loop</label>`
        + `<select id="${id}-loop">`
        + '<option value="triangle" selected>Octant triangle (area $\\pi/2$)</option>'
        + '<option value="latitude">Latitude circle at $\\theta_0$</option>'
        + '<option value="small">$30^\\circ$ geodesic triangle (area $\\pi/6$)</option>'
        + '</select></span>'
        + `<span class="mv-field" id="${id}-theta-field" hidden><label for="${id}-theta">Colatitude $\\theta_0$</label>`
        + `<input type="range" id="${id}-theta" min="15" max="90" step="5" value="${START.thetaDeg}">`
        + `<span id="${id}-theta-v">${START.thetaDeg}°</span></span>`,
      `<span class="mv-field">`
        + `<button type="button" id="${id}-back" aria-label="Step backward along loop">Step back</button>`
        + `<button type="button" id="${id}-play">Play</button>`
        + `<button type="button" id="${id}-fwd" aria-label="Step forward along loop">Step forward</button>`
        + `<button type="button" id="${id}-replay">Replay</button>`
        + `<label for="${id}-t">Progress</label>`
        + `<input type="range" id="${id}-t" min="0" max="100" step="1" value="0">`
        + `<span id="${id}-t-v">0%</span></span>`,
      `<span class="mv-field mv-solid-only">View `
        + `<button type="button" id="${id}-pole-view">From north pole</button>`
        + `<button type="button" id="${id}-home-view">Reset view</button></span>`,
    ],
    readout: escapeHtml(readoutTeX(STATIC_STATE)),
  });
}

export function renderScript() {
  return '';
}
