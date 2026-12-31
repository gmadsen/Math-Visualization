// ABOUTME: Pure geometry and parallel-transport math for differential-geometry w-hol (holonomy on the unit sphere).
// ABOUTME: Provides exact closed-form transport along spherical loops, Three.js solid data, and flat tangent-plane comparison.
// @ts-check

import { aroundPoint, boxAt, placeLabels } from './layout.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {import('./stage.mjs').V3} V3 */
/** @typedef {'triangle' | 'latitude' | 'small'} LoopKind */
/** @typedef {{ loop: LoopKind, thetaDeg: number, t: number }} State */

/** @type {State} */
export const START = { loop: 'triangle', thetaDeg: 60, t: 0 };
export const LABEL_PX = 14;
export const TICK_PX = 12;
export const RADIUS = 6;
export const REACH = 1.45;
/** Default 3D camera [azimuth, elevation] in degrees. */
export const VIEW = /** @type {[number, number]} */ ([38, 30]);
/** Top-down view over the north pole [azimuth, elevation] in degrees. */
export const POLE_VIEW = /** @type {[number, number]} */ ([45, 84]);

const TAU = 2 * Math.PI;
/** The widest a tile of the shaded area is, in radians. */
const TILE = Math.PI / 12;
const rad = (/** @type {number} */ d) => (d * Math.PI) / 180;
const deg = (/** @type {number} */ r) => (r * 180) / Math.PI;
const clamp = (/** @type {number} */ x, /** @type {number} */ lo, /** @type {number} */ hi) => Math.min(hi, Math.max(lo, x));

/** @param {V3} a @param {V3} b @returns {V3} */
function add3(a, b) {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}
/** @param {V3} a @param {number} s @returns {V3} */
function scale3(a, s) {
  return [a[0] * s, a[1] * s, a[2] * s];
}
/** @param {V3} a @param {V3} b @returns {V3} */
function cross3(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

/**
 * Exact enclosed area (= holonomy angle in radians on the unit sphere K = 1)
 * for the selected loop.
 * @param {State} s
 */
export function areaOfLoop(s) {
  if (s.loop === 'triangle') return Math.PI / 2;
  if (s.loop === 'small') return Math.PI / 6;
  return TAU * (1 - Math.cos(rad(s.thetaDeg)));
}

/**
 * Signed rotation angle (radians in [0, 2π)) from starting vector v₀ to final
 * parallel-transported vector v(1) in the oriented tangent plane at P.
 * @param {State} s
 */
export function holonomyAngle(s) {
  const raw = areaOfLoop(s) % TAU;
  return raw < 0 ? raw + TAU : raw;
}

/**
 * Exact point p(t) on the unit sphere S² for progress t ∈ [0, 1].
 * @param {State} s
 * @param {number} t
 * @returns {V3}
 */
export function pointOnLoop(s, t) {
  const u = clamp(t, 0, 1);
  if (s.loop === 'latitude') {
    const th = rad(s.thetaDeg);
    const phi = TAU * u;
    return [Math.sin(th) * Math.cos(phi), Math.sin(th) * Math.sin(phi), Math.cos(th)];
  }
  const dPhi = s.loop === 'triangle' ? Math.PI / 2 : Math.PI / 6;
  if (u <= 1 / 3) {
    const th = (Math.PI / 2) * (3 * u);
    return [Math.sin(th), 0, Math.cos(th)];
  }
  if (u <= 2 / 3) {
    const phi = dPhi * (3 * u - 1);
    return [Math.cos(phi), Math.sin(phi), 0];
  }
  const th = (Math.PI / 2) * (1 - (3 * u - 2));
  return [Math.sin(th) * Math.cos(dPhi), Math.sin(th) * Math.sin(dPhi), Math.cos(th)];
}

/**
 * Exact unit tangent vector v(t) ∈ T_{p(t)} S² obtained by Levi-Civita
 * parallel transport of v₀ along the loop from t = 0 to t.
 * @param {State} s
 * @param {number} t
 * @returns {V3}
 */
export function transportedVector(s, t) {
  const u = clamp(t, 0, 1);
  if (s.loop === 'latitude') {
    const th = rad(s.thetaDeg);
    const phi = TAU * u;
    // Orthonormal frame at (θ₀, φ): e_θ points south, e_φ points east.
    // Parallel transport along constant latitude satisfies ψ'(φ) = -cos(θ₀).
    const psi = -phi * Math.cos(th);
    const eTh = /** @type {V3} */ ([Math.cos(th) * Math.cos(phi), Math.cos(th) * Math.sin(phi), -Math.sin(th)]);
    const ePh = /** @type {V3} */ ([-Math.sin(phi), Math.cos(phi), 0]);
    return add3(scale3(eTh, Math.cos(psi)), scale3(ePh, Math.sin(psi)));
  }
  const dPhi = s.loop === 'triangle' ? Math.PI / 2 : Math.PI / 6;
  if (u <= 1 / 3) {
    const th = (Math.PI / 2) * (3 * u);
    return [Math.cos(th), 0, -Math.sin(th)];
  }
  if (u <= 2 / 3) {
    return [0, 0, -1];
  }
  const th = (Math.PI / 2) * (1 - (3 * u - 2));
  return [Math.cos(th) * Math.cos(dPhi), Math.cos(th) * Math.sin(dPhi), -Math.sin(th)];
}

/**
 * Effective angle (radians) displayed in the flat tangent-plane dial: tracks
 * accumulated geometric phase continuously from 0 to holonomyAngle(s).
 * @param {State} s
 */
export function displayedSweep(s) {
  const u = clamp(s.t, 0, 1);
  if (s.loop === 'latitude') {
    return TAU * u * (1 - Math.cos(rad(s.thetaDeg)));
  }
  const total = areaOfLoop(s);
  if (u <= 1 / 3) return 0;
  if (u <= 2 / 3) return total * (3 * u - 1);
  return total;
}

/** The answers the reader picks from: every loop fits exactly one. */
export const PREDICTIONS = [
  { value: 0, label: 'Same direction ($0^\\circ$)' },
  { value: 1, label: 'Rotated, but not by $180^\\circ$' },
  { value: 2, label: 'Reversed ($180^\\circ$)' },
];

/**
 * Expected prediction for MVTeach.commit, a value of PREDICTIONS.
 * @param {State} s
 */
export function predictionAnswer(s) {
  const a = holonomyAngle(s);
  const distZero = Math.min(a, TAU - a);
  if (distZero < rad(1.5)) return 0;
  if (Math.abs(a - Math.PI) < rad(1.5)) return 2;
  return 1;
}

/** Explanation shown after revealing the prediction. @param {State} s */
export function predictionWhy(s) {
  const aDeg = Math.round(deg(holonomyAngle(s)));
  if (s.loop === 'triangle') {
    return 'The octant triangle encloses area $\\pi/2$ on the unit sphere ($K=1$), so parallel transport turns $v_0$ by $90^\\circ$.';
  }
  if (s.loop === 'small') {
    return 'The $30^\\circ$ geodesic triangle encloses area $\\pi/6$, so parallel transport turns $v_0$ by $30^\\circ$.';
  }
  if (Math.abs(s.thetaDeg - 90) < 1) {
    return 'At $\\theta_0=90^\\circ$ the latitude circle is the equator, a geodesic: $2\\pi(1-\\cos 90^\\circ)=2\\pi\\equiv 0^\\circ$, so $v_0$ returns unchanged.';
  }
  if (Math.abs(s.thetaDeg - 60) < 1) {
    return 'At $\\theta_0=60^\\circ$, $\\Omega=2\\pi(1-\\tfrac12)=\\pi$, so $v_0$ returns reversed by $180^\\circ$.';
  }
  return `The polar cap at $\\theta_0=${s.thetaDeg}^\\circ$ has area $2\\pi(1-\\cos\\theta_0)$, turning $v_0$ by $${aDeg}^\\circ$.`;
}

/** Concise state readout in TeX (W4: <= 40 words). @param {State} s */
export function readoutTeX(s) {
  const pct = Math.round(clamp(s.t, 0, 1) * 100);
  const aDeg = deg(holonomyAngle(s)).toFixed(1).replace(/\.0$/, '');
  const area = areaOfLoop(s).toFixed(2);
  if (s.t >= 0.999 && predictionAnswer(s) === 0) {
    return `Loop complete: $v(1)$ points the same way as $v_0$. The enclosed area $\\Omega=${area}\\,\\text{rad}$ is $2\\pi$, one full turn.`;
  }
  if (s.t >= 0.999) {
    return `Loop complete: $v(1)$ turns by $\\Delta\\alpha=${aDeg}^\\circ$ from $v_0$, matching the enclosed area $\\Omega=${area}\\,\\text{rad}$.`;
  }
  if (s.t <= 0.001) {
    return `At the start $P$ ($t=0\\%$): $v_0$ is tangent to the sphere. Step or play to carry it around the loop.`;
  }
  // The total angle waits for the end of the loop: it is what the reader is asked to predict.
  return `Progress $t=${pct}\\%$: carrying $v(t)$ parallel along the loop. At the end, compare it with $v_0$.`;
}

/** Build a 3D arrow (shaft + two barb strokes) rooted at p in tangent direction v.
 * @param {string} id @param {V3} p @param {V3} v @param {string} color @param {number} len
 */
function arrow3D(id, p, v, color, len) {
  const tip = add3(p, scale3(v, len));
  const side = cross3(p, v);
  const back = add3(p, scale3(v, len * 0.72));
  const wing = len * 0.19;
  const left = add3(back, scale3(side, wing));
  const right = add3(back, scale3(side, -wing));
  return [
    { id: `${id}-shaft`, points: [p, tip], color, width: 0.022 },
    { id: `${id}-barb`, points: [left, tip, right], color, width: 0.017 },
  ];
}

/**
 * Three.js solid description for js/figures/stage.mjs.
 * @param {State} s
 * @returns {import('./stage.mjs').Solid}
 */
export function solid(s) {
  const N = 72;
  const loopPts = Array.from({ length: N + 1 }, (_, i) => pointOnLoop(s, i / N));
  const trailN = Math.max(2, Math.round(clamp(s.t, 0, 1) * N));
  const trailPts = s.t > 0.005
    ? Array.from({ length: trailN + 1 }, (_, i) => pointOnLoop(s, (s.t * i) / trailN))
    : [];

  // Reference equator and prime meridian wire guides.
  const eq = Array.from({ length: 65 }, (_, i) => /** @type {V3} */ ([Math.cos((TAU * i) / 64), Math.sin((TAU * i) / 64), 0]));
  const mer = Array.from({ length: 65 }, (_, i) => /** @type {V3} */ ([Math.sin((TAU * i) / 64), 0, Math.cos((TAU * i) / 64)]));

  const p0 = pointOnLoop(s, 0);
  const v0 = transportedVector(s, 0);
  const pt = pointOnLoop(s, s.t);
  const vt = transportedVector(s, s.t);
  const done = s.t >= 0.999;

  // The enclosed area, in tiles whose corners lie on the sphere: a wash of the surface itself.
  /** @type {import('./stage.mjs').Solid['faces']} */
  const faces = [];
  const [far, wide, opacity] = s.loop === 'latitude'
    ? [rad(s.thetaDeg), TAU, 0.14]
    : [Math.PI / 2, areaOfLoop(s), 0.18]; // the triangle from the pole has the area of its angle there
  const rows = Math.ceil(far / TILE), columns = Math.ceil(wide / TILE - 1e-9);
  const on = (/** @type {number} */ i, /** @type {number} */ k) => {
    const th = (far * i) / rows, phi = (wide * k) / columns;
    return /** @type {V3} */ ([Math.sin(th) * Math.cos(phi), Math.sin(th) * Math.sin(phi), Math.cos(th)]);
  };
  for (let i = 0; i < rows; i++) {
    for (let k = 0; k < columns; k++) {
      const corners = [on(i, k), on(i + 1, k), on(i + 1, k + 1), ...(i ? [on(i, k + 1)] : [])];
      faces.push({ id: `area-${i}-${k}`, corners, color: 'cyan', opacity });
    }
  }

  /** @type {import('./stage.mjs').Solid['curves']} */
  const curves = [
    { id: 'equator', points: eq, color: 'line', width: 0.006 },
    { id: 'meridian', points: mer, color: 'line', width: 0.006 },
    { id: 'loop', points: loopPts, color: 'cyan', width: 0.015 },
    ...(trailPts.length >= 2 ? [{ id: 'trail', points: trailPts, color: 'yellow', width: 0.02 }] : []),
    ...arrow3D('v0', p0, v0, 'blue', 0.42),
    ...arrow3D('vt', pt, vt, done ? 'green' : 'yellow', 0.46),
  ];

  const tip0 = add3(p0, scale3(v0, 0.46));
  const tipt = add3(pt, scale3(vt, 0.50));
  /** @type {import('./stage.mjs').Solid['dots']} */
  const dots = [
    { id: 'P', p: p0, color: 'ink', text: 'P', r: 0.04 },
    { id: 'v0', p: tip0, color: 'blue', text: 'v₀', r: 0.025 },
    ...(s.t > 0.02
      ? [{ id: 'vt', p: tipt, color: done ? 'green' : 'yellow', text: done ? 'v(1)' : 'v(t)', r: 0.028 }]
      : []),
  ];

  return { curves, faces, dots };
}

/** Marks for staticPanels / startPanels (flat tangent-plane dial). */
export const MARKS = [{ id: 'P' }, { id: 'V0' }, { id: 'VT' }];

/** @param {string} t @param {number} px @returns {[number, number]} */
const estimateSize = (t, px) => [Math.ceil(t.length * px * 0.62), Math.ceil(px * 1.35)];

/**
 * Flat comparison view (shown beside the 3D sphere, and standalone when WebGL
 * is unavailable or scripts are disabled): tangent plane at P comparing v₀ and
 * the transported direction v(t) with the swept holonomy angle.
 * @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: (text: string, px: number) => [number, number] }} [opts]
 */
export function scene(s, w, h, { measure = estimateSize } = {}) {
  const cx = w * 0.5;
  const cy = h * 0.5;
  const r = Math.min(w, h) * 0.31;
  const done = s.t >= 0.999;
  const sweep = displayedSweep(s);

  const ptAt = (/** @type {number} */ ang, /** @type {number} */ radPx) => /** @type {Pt} */ ([
    cx + radPx * Math.cos(ang),
    cy - radPx * Math.sin(ang),
  ]);
  const arrowPath = (/** @type {number} */ ang, /** @type {number} */ radPx) => {
    const tip = ptAt(ang, radPx);
    const back = ptAt(ang, radPx - 12);
    const perp = [-Math.sin(ang), -Math.cos(ang)];
    const l = [back[0] + perp[0] * 6, back[1] + perp[1] * 6];
    const ri = [back[0] - perp[0] * 6, back[1] - perp[1] * 6];
    return `M${cx.toFixed(1)},${cy.toFixed(1)}L${tip[0].toFixed(1)},${tip[1].toFixed(1)}`
      + `M${l[0].toFixed(1)},${l[1].toFixed(1)}L${tip[0].toFixed(1)},${tip[1].toFixed(1)}L${ri[0].toFixed(1)},${ri[1].toFixed(1)}`;
  };

  // Circle outline of the tangent plane compass.
  const ringPts = Array.from({ length: 65 }, (_, i) => ptAt((TAU * i) / 64, r));
  const ringD = 'M' + ringPts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L') + 'Z';

  // Swept holonomy arc (from 0 to sweep).
  let arcD = '';
  if (sweep > 0.02) {
    const arcR = r * 0.45;
    const steps = Math.max(8, Math.round((sweep / TAU) * 48));
    const pts = Array.from({ length: steps + 1 }, (_, i) => ptAt((sweep * i) / steps, arcR));
    arcD = 'M' + pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L');
  }

  // Progress bar along bottom of frame.
  const barY = h - 22;
  const barX0 = 36;
  const barX1 = w - 36;
  const barCur = barX0 + clamp(s.t, 0, 1) * (barX1 - barX0);

  /** @type {import('./panels.mjs').Stroke[]} */
  const strokes = [
    { id: 'ring', chart: null, d: ringD, css: 'stroke:var(--line);stroke-width:1.5;stroke-dasharray:4 4' },
    { id: 'cross-h', chart: null, d: `M${(cx - r).toFixed(1)},${cy.toFixed(1)}L${(cx + r).toFixed(1)},${cy.toFixed(1)}`, css: 'stroke:var(--line);stroke-width:1' },
    { id: 'cross-v', chart: null, d: `M${cx.toFixed(1)},${(cy - r).toFixed(1)}L${cx.toFixed(1)},${(cy + r).toFixed(1)}`, css: 'stroke:var(--line);stroke-width:1' },
    { id: 'arc', chart: null, d: arcD, css: `stroke:var(--${done ? 'green' : 'yellow'});stroke-width:2.5` },
    { id: 'v0', chart: null, d: arrowPath(0, r * 0.88), css: 'stroke:var(--blue);stroke-width:3' },
    { id: 'vt', chart: null, d: arrowPath(sweep, r * 0.92), css: `stroke:var(--${done ? 'green' : 'yellow'});stroke-width:3` },
    { id: 'bar-bg', chart: null, d: `M${barX0},${barY}L${barX1},${barY}`, css: 'stroke:var(--line);stroke-width:4;stroke-linecap:round' },
    { id: 'bar-fg', chart: null, d: `M${barX0},${barY}L${barCur.toFixed(1)},${barY}`, css: `stroke:var(--${done ? 'green' : 'yellow'});stroke-width:4;stroke-linecap:round` },
  ];

  const tip0 = ptAt(0, r * 0.88);
  const tipt = ptAt(sweep, r * 0.92);
  const dots = [
    { id: 'P', p: /** @type {Pt} */ ([cx, cy]), color: 'ink' },
    { id: 'V0', p: tip0, color: 'blue' },
    { id: 'VT', p: tipt, color: done ? 'green' : 'yellow' },
  ];

  const TOP = 26;
  const labelItems = [
    { id: 'V0', text: 'v₀', color: 'blue', p: tip0 },
    ...(sweep > 0.15 || done
      ? [{ id: 'VT', text: done ? 'v(1)' : 'v(t)', color: done ? 'green' : 'yellow', p: tipt }]
      : []),
  ];
  const placed = placeLabels({
    frame: { x: 4, y: TOP, w: w - 8, h: h - TOP - 32 },
    lines: [
      /** @type {[Pt, Pt]} */ ([[cx, cy], tip0]),
      /** @type {[Pt, Pt]} */ ([[cx, cy], tipt]),
    ],
    boxes: [
      boxAt(w / 2, TOP / 2, w, TOP),
      boxAt(cx, cy, 2 * RADIUS + 4, 2 * RADIUS + 4),
      boxAt(tip0[0], tip0[1], 2 * RADIUS + 2, 2 * RADIUS + 2),
      boxAt(tipt[0], tipt[1], 2 * RADIUS + 2, 2 * RADIUS + 2),
    ],
    labels: labelItems.map((q) => {
      const [lw, lh] = measure(q.text, LABEL_PX);
      return { id: q.id, w: lw, h: lh, candidates: aroundPoint(q.p, RADIUS + 4, lw, lh) };
    }),
  });
  const labels = labelItems.map((q) => ({ id: q.id, text: q.text, color: q.color, ...placed[q.id] }));

  const aDeg = deg(holonomyAngle(s)).toFixed(0);
  const angle = done ? `Δα = ${aDeg}°` : `t = ${Math.round(s.t * 100)}%`;
  // The longer title only where it stays clear of the angle at its widest, so that it does not change on the way.
  const full = 'Tangent plane at P (start vs. transported)';
  const fits = 10 + measure(full, TICK_PX)[0] + 16 + measure('Δα = 360°', TICK_PX)[0] + 10 <= w;
  const captions = [
    { id: 'title', left: 10, cy: 14, text: fits ? full : 'Tangent plane at P', italic: true },
    { id: 'angle', right: 10, cy: 14, text: angle },
  ];

  return { w, h, charts: [], strokes, dots, labels, captions };
}
