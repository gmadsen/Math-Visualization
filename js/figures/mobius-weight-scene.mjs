// ABOUTME: The covariance figure (mobius-transformations w-weight) as data: a point and its image under a modular map, the
// ABOUTME: value of a form at each, and the power of cz + d that turns and stretches one value into the other.
// @ts-check
//
// The value at the image is summed there from the q-series. The path from
// f(z) follows the factor alone. That the two end together is what the
// figure shows, not how it is drawn.
// No DOM and no library. Unit tests: scripts/test-mobius-modular.mjs.

import { aroundPoint, boxAt, placeLabels, plotFrame } from './layout.mjs';
import { num, tex } from './complex-text.mjs';
import { mul } from './projective-line.mjs';
import { E4, E6, S, T, act, factor, j, power } from './modular.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {{ z: Pt, form: string, map: string, guess: Pt, revealed: boolean }} State  `guess` in units of half the value plane's width */

export const STEP = 0.05, X = /** @type {Pt} */ ([-2, 2]), Y = /** @type {Pt} */ ([0, 2.2]), LOWEST = 0.3, HIGHEST = 2.1;
/**
 * The functions on offer. `value` null marks the factor on its own: it has the
 * weight but is no form, and nothing is evaluated for it.
 * @type {Record<string, { label: string, tex: string, k: number, value: ((z: Pt) => Pt | null) | null }>}
 */
export const FORMS = {
  E4: { label: '$E_4$, weight $4$', tex: 'E_4', k: 4, value: E4 },
  E6: { label: '$E_6$, weight $6$', tex: 'E_6', k: 6, value: E6 },
  j: { label: '$j/1728$, weight $0$', tex: 'j/1728', k: 0, value: (z) => { const v = j(z); return v && [v[0] / 1728, v[1] / 1728]; } },
  factor: { label: 'only the factor, weight $4$', tex: '1', k: 4, value: null },
};
/** @type {Record<string, { label: string, m: import('./modular.mjs').Mat }>} */
export const MAPS = { S: { label: '$-1/z$', m: S }, T: { label: '$z+1$', m: T }, U: { label: '$z/(z+1)$', m: [1, 0, 1, 1] } };
/** @type {State} */
export const START = { z: [1, 1], form: 'E4', map: 'S', guess: [0.6, 0.6], revealed: false };
export const LABEL_PX = 14, TICK_PX = 12, RADIUS = 6;
/** How near, as a part of half the plane's width, a guess counts as right. */
export const NEAR = 0.07;
const ZERO = 1e-9;

const clean = (/** @type {number} */ v) => +v.toFixed(6) + 0;
/** @param {Pt} p @returns {Pt} */
export const snap = ([x, y]) => [clean(Math.min(X[1], Math.max(X[0], STEP * Math.round(x / STEP)))), clean(Math.min(HIGHEST, Math.max(LOWEST, STEP * Math.round(y / STEP))))];
export const image = (/** @type {State} */ s) => act(MAPS[s.map].m, s.z);
/** Both sides of the law: `there` = f(γz), summed at γz; `carried` = (cz + d)^k f(z). @param {State} s */
export function sides(s) {
  const f = FORMS[s.form], c = factor(MAPS[s.map].m, s.z), p = power(c, f.k);
  const here = f.value ? f.value(s.z) ?? [NaN, NaN] : /** @type {Pt} */ ([1, 0]), carried = mul(p, here);
  const there = f.value ? f.value(image(s)) ?? [NaN, NaN] : p;
  return { c, p, here, carried, there, zero: Math.hypot(...here) < ZERO };
}
/** Half the width of the value plane: a round number that holds both values. @param {State} s */
export function halfWidth(s) {
  const { here, there } = sides(s), need = 1.2 * Math.max(Math.hypot(...here), Math.hypot(...there), 0.5);
  const p = 10 ** Math.floor(Math.log10(need));
  return [1, 2, 5, 10].map((m) => m * p).find((v) => v >= need) ?? 10 * p;
}
/** The guess against f(γz), as a part of half the plane's width. @param {State} s */
export function off(s) { const R = halfWidth(s), { there } = sides(s); return Math.hypot(s.guess[0] - there[0] / R, s.guess[1] - there[1] / R); }
/** The guess moved onto the answer. @param {State} s @returns {Pt} */
export function exact(s) { const R = halfWidth(s), { there } = sides(s); return [there[0] / R, there[1] / R]; }

const three = (/** @type {Pt} */ v) => { const r = Math.hypot(...v), cut = (/** @type {number} */ x) => (Math.abs(x) < Math.max(1e-9, r * 1e-6) ? 0 : x), d = r >= 100 ? 1 : r >= 0.1 || r < ZERO ? 3 : 5; return tex([cut(v[0]), cut(v[1])], d); };
/** What is true now, in TeX. @param {State} s */
export function readoutTeX(s) {
  const f = FORMS[s.form], { c, p, here, carried, there, zero } = sides(s);
  const turn = clean(((f.k * Math.atan2(c[1], c[0]) * 180) / Math.PI) % 360), size = Math.hypot(...p);
  const angle = +(turn > 180 ? turn - 360 : turn).toFixed(1);
  const move = f.k === 0 ? 'Weight $0$: the factor is $1$' : `$(cz+d)^${f.k}$ has size $${num(size, 3)}$ and angle $${angle}^\\circ$`;
  const first = `$cz+d=${tex(c)}$. ${move}.`;
  if (!f.value) return `${first}\nThis is the factor, not a form: no function is evaluated.`;
  if (!s.revealed) return `${first}\n$f(z)=${three(here)}$. $G$ is your guess for $f(\\gamma z)$.`;
  if (zero) return `${first}\n$f(z)=0$ and $f(\\gamma z)=${three(there)}$: zero stays zero, and has no angle to turn.`;
  return `${first}\nFactor times $f(z)$: $${three(carried)}$. Summed at $\\gamma z$: $${three(there)}$.`;
}

/** Large round numbers as a digit times a power of ten. @param {number} v @param {string} text */
const tickName = (v, text) => {
  if (Math.abs(v) < 1000) return text;
  const [m, e] = Math.abs(v).toExponential().split('e+');
  return `${v < 0 ? '\u2212' : ''}${m}·10${[...e].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join('')}`;
};
/** Back to front; z and G are the reader's to move. */
export const MARKS = [{ id: 'w' }, { id: 'c', face: 'diamond' }, { id: 'here' }, { id: 'there' }, { id: 'z', name: 'z' }, { id: 'G', name: 'G', hollow: true }];
/** @param {string} s @param {number} px @returns {[number, number]} */
const estimateSize = (s, px) => [Math.ceil(s.length * px * 0.62), Math.ceil(px * 1.35)];
const LIGHT = 'stroke:color-mix(in srgb, var(--mute) 45%, var(--panel));stroke-width:1';

/**
 * The half-plane beside the plane of values in a w×h px frame, or above it when the frame is taller than wide.
 * @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: (text: string, px: number) => [number, number] }} [opts]
 */
export function scene(s, w, h, { measure = estimateSize } = {}) {
  const stacked = h > w, L = 30, TOP = 30, FOOT = 28, wide = X[1] - X[0], high = Y[1] - Y[0], GAP = 62, R = halfWidth(s);
  const u = stacked ? (w - L - 14) / wide : Math.min((h - TOP - FOOT) / high, (w - L - GAP - 14) / (wide + high));
  const half = plotFrame({ w, h, pad: { left: L, top: TOP, right: w - L - wide * u, bottom: h - TOP - high * u }, x: X, y: Y, tickPx: TICK_PX, measure, every: { x: 1, y: 1 } });
  // No number at y = 0: the baseline says it, and it would crowd the corner.
  const plane = { ...half, tickLabels: half.tickLabels.filter((t) => t.axis === 'x' || t.value !== 0) };
  const side = stacked ? Math.min(w - 46 - 14, h - 2 * TOP - 2 * FOOT - high * u) : high * u;
  const vl = stacked ? 46 + (w - 60 - side) / 2 : L + wide * u + GAP, vt = stacked ? 2 * TOP + FOOT + high * u : TOP;
  const full = plotFrame({ w, h, pad: { left: vl, top: vt, right: w - vl - side, bottom: h - vt - side }, x: [-R, R], y: [-R, R], tickPx: TICK_PX, measure, every: { x: R / 2, y: R / 2 } });
  const values = { ...full, tickLabels: full.tickLabels.filter((t) => t.axis === 'y' || Math.abs(t.value) < R).map((t) => {
    const text = tickName(t.value, t.text), [tw, th] = measure(text, TICK_PX), cx = t.axis === 'y' ? full.plot.x - 8 - tw / 2 : t.cx;
    return { ...t, text, cx, box: boxAt(cx, t.cy, tw, th) };
  }) };
  const M = (/** @type {Pt[]} */ ps) => `M${ps.map((p) => p.map((v) => v.toFixed(1)).join()).join('L')}`;
  const f = FORMS[s.form], { c, here, there, zero } = sides(s), moved = image(s), O = values.px(0, 0);
  const shown = s.revealed || !f.value, good = shown && off(s) < 1e-9;

  // From f(z) by the factor alone, turning k times the angle of cz + d.
  const a = Math.atan2(c[1], c[0]) * f.k, l = Math.log(Math.hypot(...c)) * f.k, n = Math.max(2, Math.ceil(Math.abs(a) * 24));
  const way = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, r = Math.exp(l * t); return values.px(...mul(here, [r * Math.cos(a * t), r * Math.sin(a * t)])); });
  const inside = (/** @type {Pt} */ [x, y]) => x >= X[0] && x <= X[1] && y >= 0 && y <= Y[1];
  /** @type {import('./panels.mjs').Stroke[]} */
  const strokes = [
    { id: 'axes', d: M([values.px(-R, 0), values.px(R, 0)]) + M([values.px(0, -R), values.px(0, R)]), css: LIGHT, chart: 1 },
    { id: 'circle', d: M(Array.from({ length: 49 }, (_, i) => plane.px(Math.cos((Math.PI * i) / 48), Math.sin((Math.PI * i) / 48)))), css: LIGHT, chart: 0 },
    { id: 'factor', d: M([plane.px(0, 0), plane.px(...c)]), css: 'stroke:var(--violet);stroke-width:2.5', chart: 0 },
    { id: 'way', d: shown && !zero && f.k ? M(way) : '', css: 'stroke:var(--violet);stroke-width:2;stroke-dasharray:6 4', chart: 1 },
    { id: 'from', d: M([O, values.px(...here)]), css: 'stroke:var(--yellow);stroke-width:2.5', chart: 1 },
    { id: 'to', d: shown ? M([O, values.px(...there)]) : '', css: 'stroke:var(--green);stroke-width:2.5', chart: 1 },
  ];
  /** @type {{ id: string, text: string, p: Pt, color: string }[]} */
  const all = [{ id: 'here', text: f.value ? 'f(z)' : '1', p: values.px(...here), color: 'yellow' }];
  if (shown) all.push({ id: 'there', text: f.value ? 'f(γz)' : '(cz+d)⁴', p: values.px(...there), color: 'green' });
  if (inside(moved)) all.push({ id: 'w', text: 'γz', p: plane.px(...moved), color: 'green' });
  if (inside(c)) all.push({ id: 'c', text: 'cz+d', p: plane.px(...c), color: 'violet' });
  all.push({ id: 'z', text: 'z', p: plane.px(...s.z), color: 'yellow' });
  if (f.value) all.push({ id: 'G', text: good ? '' : 'G', p: values.px(s.guess[0] * R, s.guess[1] * R), color: 'pink' });
  const dots = all.map(({ id, p, color }) => ({ id, p, color })), named = all.filter((q) => q.text).reverse();
  const placed = placeLabels({
    frame: { x: 0, y: 0, w, h },
    lines: [[plane.px(0, 0), plane.px(...c)], [O, values.px(...here)], ...(shown ? [[O, values.px(...there)]] : [])],
    boxes: [...[plane, values].flatMap((q) => q.tickLabels.map((t) => t.box)), ...dots.map((d) => boxAt(d.p[0], d.p[1], 2 * RADIUS + 2, 2 * RADIUS + 2)), boxAt(w / 2, plane.plot.y - 15, w, 22), boxAt(w / 2, values.plot.y - 15, w, 22)],
    labels: named.map((q) => { const [lw, lh] = measure(q.text, LABEL_PX); return { id: q.id, w: lw, h: lh, candidates: aroundPoint(q.p, RADIUS, lw, lh) }; }),
  });
  const labels = named.map((q) => ({ id: q.id, text: q.text, color: q.color, ...placed[q.id] }));
  const captions = [
    { id: 'plane', text: inside(moved) ? 'the upper half-plane' : 'the upper half-plane; γz is outside this view', left: plane.plot.x, cy: plane.plot.y - 15 },
    { id: 'values', text: f.value ? 'values of f' : 'the factor (not a form)', left: values.plot.x, cy: values.plot.y - 15 },
  ];
  return { w, h, charts: [plane, values], strokes, dots, labels, captions, plane, values, R };
}

/** z under a pixel, on the grid. @param {ReturnType<typeof scene>} sc @param {Pt} px */
export function pointAt({ plane: f }, [x, y]) { return snap([X[0] + (x - f.plot.x) / f.kx, Y[1] - (y - f.plot.y) / f.ky]); }
/** The guess under a pixel, kept in the plane of values. @param {ReturnType<typeof scene>} sc @param {Pt} px @returns {Pt} */
export function guessAt({ values: f }, [x, y]) {
  const at = (/** @type {number} */ v) => clean(Math.min(1, Math.max(-1, v)));
  return [at((2 * (x - f.plot.x)) / f.plot.w - 1), at(1 - (2 * (y - f.plot.y)) / f.plot.h)];
}
