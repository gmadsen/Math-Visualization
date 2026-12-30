// ABOUTME: The moving-observer figure (mobius-transformations w-sky) as data: stars as points of the sphere and of the complex
// ABOUTME: plane, a heading and a rapidity, and where each star is seen by someone moving.
// @ts-check
//
// The picture moves the stars by the determinant-1 matrix (celestial.mjs).
// The verdict and the angles in the readout come from the four-vector, a
// separate sum. No DOM and no library. Unit tests: scripts/test-mobius-celestial.mjs.

import { angle, boostMatrix, boosted, direction, inSky, seen } from './celestial.mjs';
import { num, tex } from './complex-text.mjs';
import { flow } from './dynamics.mjs';
import { aroundPoint, boxAt, clipSegment, placeLabels, plotFrame } from './layout.mjs';
import { abs, apply, finite, value } from './projective-line.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {import('./celestial.mjs').V3} V3 */
/** @typedef {import('./projective-line.mjs').P1} P1 */
/** @typedef {import('./projective-line.mjs').Cx} Cx */
/** `said`: the reader's checked guess, until something changes. @typedef {{ axis: string, eta: number, S: P1, revealed: boolean, said: string }} State */

/** In menu order; `u` is the heading. @type {Record<string, { label: string, u: V3 }>} */
export const AXES = {
  up: { label: '$\\infty$, straight up', u: [0, 0, 1] },
  one: { label: '$1$', u: [1, 0, 0] },
  i: { label: '$i$', u: [0, 1, 0] },
  tilted: { label: '$1+i$', u: [2 / 3, 2 / 3, 1 / 3] },
};
export const ANSWERS = { ahead: 'nearer to my heading', same: 'where it was', behind: 'further from my heading' };
/** @type {State} */
export const START = { axis: 'up', eta: 0.7, S: finite(0.6, 0.8), revealed: false, said: '' };
export const HALF = 3, TOP_ETA = 2, REACH = 1.3;
export const LABEL_PX = 14, TICK_PX = 12, RADIUS = 6;
/** Degrees the camera opens at: round and up. */
export const VIEW = /** @type {[number, number]} */ ([-62, 18]);
/** Forty stars, spread evenly over the sky. */
export const STARS = Array.from({ length: 40 }, (_, i) => {
  const h = 1 - (2 * i + 1) / 40, r = Math.sqrt(1 - h * h), a = i * Math.PI * (3 - Math.sqrt(5));
  return inSky([r * Math.cos(a), r * Math.sin(a), h]);
});

const headingOf = (/** @type {State} */ s) => AXES[s.axis].u;
const opposite = (/** @type {V3} */ u) => /** @type {V3} */ (u.map((v) => -v + 0));
/** Where the star at p is seen, by the matrix. @param {State} s @param {P1} p */
export const moved = (s, p) => apply(boostMatrix(headingOf(s), s.eta), p);
/** What happens to S, as a key of ANSWERS, by the four-vector. @param {State} s @returns {'ahead' | 'same' | 'behind'} */
export function answer(s) {
  const u = headingOf(s), n = direction(s.S), d = angle(n, u) - angle(seen(n, u, s.eta), u);
  // Degrees. An angle near 0 or 180 is good to about 1e-6 only; the least real change on the drag grid is 0.18.
  return Math.abs(d) < 1e-4 ? 'same' : d > 0 ? 'ahead' : 'behind';
}
/** The way S takes as the speed grows from 0: the curve of the map done part of the way. @param {State} s */
const way = (s) => (Math.abs(s.eta) < 1e-9 ? [] : flow([Math.exp(s.eta), 0], inSky(opposite(headingOf(s))), inSky(headingOf(s)), s.S, 1).ahead);

const degrees = (/** @type {number} */ v) => `$${num(v, 0)}^\\circ$`;
/** What is true now, in TeX. @param {State} s */
export function readoutTeX(s) {
  const u = headingOf(s), n = direction(s.S), eta = num(s.eta, 1);
  const lines = [`Rapidity $\\eta=${eta}$, speed $\\beta=\\tanh\\eta=${num(Math.tanh(s.eta), 2)}$ of the speed of light, heading $${tex(value(inSky(u)))}$.`];
  const still = `Standing still you see $S$ at $z=${tex(value(s.S))}$, ${degrees(angle(n, u))} from the heading.`;
  if (!s.revealed) return [...lines, `${still} Where do you see it when you move?`].join('\n');
  const key = answer(s), after = seen(n, u, s.eta), verdict = !s.said ? '' : s.said === key ? ', as you said' : ', not what you said';
  const says = { ahead: 'nearer to the heading', same: 'where it was', behind: 'further from the heading' }[key];
  lines.push(`${still} Moving, you see it at $z'=${tex(value(inSky(after)))}$, ${degrees(angle(after, u))} from the heading: ${says}${verdict}.`);
  const vec = (/** @type {number[]} */ k) => `(${k.map((v) => num(v, 2)).join(',\\,')})`, e = boostMatrix(u, s.eta).flat().map((z) => tex(z));
  lines.push(`$B=\\begin{pmatrix}${e[0]}&${e[1]}\\\\${e[2]}&${e[3]}\\end{pmatrix}$, $\\;k=${vec([1, ...n])}\\mapsto${vec(boosted([1, ...n], u, s.eta))}$.`);
  return lines.join('\n');
}

/** Back to front; S is the reader's to move. */
export const MARKS = [{ id: 'F', face: 'diamond' }, { id: 'R', face: 'diamond' }, { id: 'S1' }, { id: 'S', name: 'S', hollow: true }];
/** @param {string} t @param {number} px @returns {[number, number]} */
const estimateSize = (t, px) => [Math.ceil(t.length * px * 0.62), Math.ceil(px * 1.35)];
const inView = (/** @type {Cx | null} */ v) => !!v && Math.max(Math.abs(v[0]), Math.abs(v[1])) <= HALF + 1e-9;

/**
 * The sky as the complex plane, in a w×h px frame.
 * @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: (text: string, px: number) => [number, number] }} [opts]
 */
export function scene(s, w, h, { measure = estimateSize } = {}) {
  const top = 26, bottom = 24, side = Math.min(w - 38 - 8, h - top - bottom), left = 38 + (w - 46 - side) / 2;
  const chart = plotFrame({ w, h, pad: { left, right: w - left - side, top, bottom: h - top - side }, x: [-HALF, HALF], y: [-HALF, HALF], tickPx: TICK_PX, measure });
  const seg = (/** @type {[Pt, Pt] | null} */ l) => (l ? `M${l.map((p) => p.map((v) => v.toFixed(1)).join()).join('L')}` : '');
  const ring = (/** @type {Pt} */ [x, y], /** @type {number} */ r) => `M${(x - r).toFixed(1)},${y.toFixed(1)}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0`;
  const spots = (/** @type {P1[]} */ ps, /** @type {number} */ r) => ps.map(value).filter(inView).map((v) => ring(chart.px(.../** @type {Cx} */ (v)), r)).join('');
  const path = s.revealed ? way(s).map(value) : [];
  /** @type {[Pt, Pt][]} */
  const segments = path.slice(1).flatMap((v, i) => {
    const from = path[i], cut = from && v && Math.max(abs(from), abs(v)) < 1e6 ? clipSegment(chart.px(...from), chart.px(...v), chart.plot) : null;
    return cut ? [cut] : [];
  });
  /** @type {import('./panels.mjs').Stroke[]} */
  const strokes = [
    { id: 'axes', d: seg([chart.px(-HALF, 0), chart.px(HALF, 0)]) + seg([chart.px(0, -HALF), chart.px(0, HALF)]), css: 'stroke:color-mix(in srgb, var(--mute) 35%, var(--panel));stroke-width:1', chart: 0 },
    { id: 'unit', d: ring(chart.px(0, 0), +chart.kx.toFixed(1)), css: 'stroke:var(--blue);stroke-width:1.2;stroke-dasharray:3 4', chart: 0 },
    { id: 'still', d: spots(STARS, 2.2), css: `fill:${s.revealed ? 'none' : 'var(--mute)'};stroke:var(--mute);stroke-width:1`, chart: 0 },
    { id: 'seen', d: s.revealed ? spots(STARS.map((p) => moved(s, p)), 2.6) : '', css: 'fill:var(--pink);stroke:none', chart: 0 },
    { id: 'way', d: segments.map(seg).join(''), css: 'stroke:var(--pink);stroke-width:2', chart: 0 },
  ];
  const u = headingOf(s), after = s.revealed ? moved(s, s.S) : null;
  const all = [
    { id: 'F', text: 'ahead', p: inSky(u), color: 'green' }, { id: 'R', text: 'behind', p: inSky(opposite(u)), color: 'orange' },
    ...(after ? [{ id: 'S1', text: 'S′', p: after, color: 'pink' }] : []), { id: 'S', text: 'S', p: s.S, color: 'yellow' },
  ].flatMap((q) => { const v = value(q.p); return v && inView(v) ? [{ ...q, px: chart.px(...v) }] : []; });
  const placed = all.length ? placeLabels({
    frame: { x: 0, y: 0, w, h }, lines: segments.filter((_, i) => i % 8 === 0),
    boxes: [...chart.tickLabels.map((t) => t.box), ...all.map((d) => boxAt(d.px[0], d.px[1], 2 * RADIUS + 2, 2 * RADIUS + 2)), boxAt(w / 2, top / 2 - 1, w, top - 4)],
    labels: all.map((q) => { const [lw, lh] = measure(q.text, LABEL_PX); return { id: q.id, w: lw, h: lh, candidates: aroundPoint(q.px, RADIUS, lw, lh) }; }),
  }) : {};
  const out = [!all.some((q) => q.id === 'F') && 'ahead', after && !all.some((q) => q.id === 'S1') && 'S′'].filter(Boolean);
  return {
    w, h, charts: [chart], strokes, dots: all.map((q) => ({ id: q.id, p: q.px, color: q.color })), labels: all.map((q) => ({ id: q.id, text: q.text, color: q.color, ...placed[q.id] })),
    captions: [{ id: 'title', text: 'the sky in z', left: chart.plot.x, cy: top / 2 }, { id: 'far', text: !out.length ? '' : s.axis === 'up' && out.length === 1 && out[0] === 'ahead' ? 'ahead: ∞' : `outside: ${out.join(', ')}`, right: w - chart.plot.x - chart.plot.w, cy: top / 2 }],
  };
}
/** The point of the sky under a pixel, in steps of 0.05. @param {ReturnType<typeof scene>} sc @param {Pt} px */
export function pointAt(sc, [x, y]) {
  const { plot, kx, ky } = sc.charts[0], to = (/** @type {number} */ v) => Math.min(HALF, Math.max(-HALF, Math.round(v * 20) / 20)) + 0;
  return finite(to((x - plot.x) / kx - HALF), to(HALF - (y - plot.y) / ky));
}

/** The same on the sphere, with the observer at its middle. @param {State} s @returns {import('./stage.mjs').Solid} */
export function solid(s) {
  const u = headingOf(s), ring = (/** @type {(a: number) => V3} */ f) => Array.from({ length: 65 }, (_, i) => f((i * Math.PI) / 32));
  const S = direction(s.S), after = s.revealed ? direction(moved(s, s.S)) : null, path = s.revealed ? way(s).filter((_, i) => i % 8 === 0).map(direction) : [];
  // Points on top of one another make no tube.
  const line = path.filter((p, i) => i === 0 || Math.hypot(...p.map((v, j) => v - path[i - 1][j])) > 1e-4);
  return {
    faces: [],
    curves: [
      { id: 'unit', points: ring((a) => [Math.cos(a), Math.sin(a), 0]), color: 'blue', width: 0.007 },
      { id: 'heading', points: [opposite(u), u], color: 'mute', width: 0.006 },
      { id: 'light', points: [S, [0, 0, 0]], color: 'yellow', width: 0.01 },
      ...(after ? [{ id: 'light1', points: /** @type {V3[]} */ ([after, [0, 0, 0]]), color: 'pink', width: 0.014 }] : []),
      { id: 'way', points: line, color: 'pink', width: 0.02 },
    ],
    dots: [
      { id: 'F', p: u, color: 'green', text: 'ahead' }, { id: 'R', p: opposite(u), color: 'orange', text: 'behind' },
      { id: 'S', p: S, color: 'yellow', text: 'S' }, ...(after ? [{ id: 'S1', p: after, color: 'pink', text: 'S′' }] : []),
      { id: 'you', p: [0, 0, 0], color: 'ink', text: 'you', r: 0.025 },
      ...STARS.map((p, i) => ({ id: `s${i}`, p: direction(p), color: 'mute', r: s.revealed ? 0.01 : 0.018 })),
      ...(s.revealed ? STARS.map((p, i) => ({ id: `m${i}`, p: direction(moved(s, p)), color: 'pink', r: 0.02 })) : []),
    ],
  };
}
