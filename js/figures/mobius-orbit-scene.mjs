// ABOUTME: The repeated-map figure (mobius-transformations w-orbit) as data: a map with chosen fixed points, the orbit of a
// ABOUTME: point and of a cloud, drawn in the chart z around 0 and in the chart 1/z around infinity.
// @ts-check
//
// The picture applies the matrix step by step; what the readout says of the
// orbit comes from the fixed points and their factors (dynamics.mjs fate()).
// No DOM and no library. Unit tests: scripts/test-mobius-dynamics.mjs.

import { tex } from './complex-text.mjs';
import { fate, fixedPoints, flow, kindOf, orbit, pull, shiftFixing, withFixed } from './dynamics.mjs';
import { aroundPoint, boxAt, clipSegment, placeLabels, plotFrame } from './layout.mjs';
import { EPS, INFINITY, abs, conj, distance, finite, mul, onSphere, point, scale, value } from './projective-line.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {import('./projective-line.mjs').Cx} Cx */
/** @typedef {import('./projective-line.mjs').P1} P1 */
/** @typedef {import('./projective-line.mjs').Mat} Mat */
/** `said`: the reader's checked guess, until something moves. @typedef {{ map: string, P: P1, Q: P1, z: P1, n: number, revealed: boolean, said: string, cloud: boolean }} State */

/** w ↦ kw, or w ↦ w + 1 where k is null. In menu order. @type {Record<string, { label: string, k: Cx | null }>} */
export const MAPS = {
  quarter: { label: 'quarter turn, $iw$', k: [0, 1] },
  radian: { label: 'turn by $1$ radian, $e^{i}w$', k: [Math.cos(1), Math.sin(1)] },
  stretch: { label: 'stretch, $2w$', k: [2, 0] },
  shrink: { label: 'shrink, $\\tfrac12w$', k: [0.5, 0] },
  spiral: { label: 'stretch and turn, $2iw$', k: [0, 2] },
  shift: { label: 'translation, $w+1$', k: null },
  identity: { label: 'identity, $w$', k: [1, 0] },
};
/** What the reader can say of the orbit. */
export const FATES = { back: 'comes back to z', round: 'goes round for ever', P: 'approaches P', Q: 'approaches Q', still: 'never leaves z' };
export const ZERO = finite(0);
/** @type {State} */
export const START = { map: 'quarter', P: ZERO, Q: INFINITY, z: finite(1.5, 0.5), n: 0, revealed: false, said: '', cloud: false };
export const HALF = 3, MOST = 24, APART = 0.1;
export const LABEL_PX = 14, TICK_PX = 12, RADIUS = 6;

/** The matrix of the map. @param {State} s @returns {Mat} */
export const matrix = (s) => { const { k } = MAPS[s.map]; return k ? withFixed(k, s.P, s.Q) : shiftFixing(s.Q); };
/** Which of P and Q the map has: the translation has one fixed point, and the identity singles out none. @param {State} s @returns {('P' | 'Q')[]} */
export const named = (s) => (s.map === 'identity' ? [] : MAPS[s.map].k ? ['P', 'Q'] : ['Q']);
/** The name of a fixed point: that of the nearer of P and Q. @param {State} s @param {P1} at @returns {'P' | 'Q'} */
const nameOf = (s, at) => (named(s).length === 2 && distance(at, s.P) < distance(at, s.Q) ? 'P' : 'Q');
/** What the orbit of z does, as a key of FATES, and its period if it has one. @param {State} s */
export function answer(s) {
  const f = fate(matrix(s), s.z, MOST);
  return f.go === 'to' ? { key: nameOf(s, f.at), steps: 0 } : { key: f.go, steps: f.go === 'back' ? f.steps : 0 };
}

const KINDS = { identity: 'The identity', parabolic: 'Parabolic', elliptic: 'Elliptic', hyperbolic: 'Hyperbolic', loxodromic: 'Loxodromic' };
const PULLS = { '-1': 'attracting', 0: 'neutral', 1: 'repelling' };
/** The matrix scaled so that its last non-zero entry is 1. @param {Mat} m */
function matrixTeX(m) {
  const n = Math.max(...m.flat().map(abs)), by = [m[1][1], m[1][0]].find((v) => abs(v) > EPS * n) ?? [1, 0];
  const e = m.flat().map((v) => tex(scale(mul(v, conj(by)), 1 / (by[0] ** 2 + by[1] ** 2))));
  return `\\begin{pmatrix}${e[0]}&${e[1]}\\\\${e[2]}&${e[3]}\\end{pmatrix}`;
}
/** What is true now, in TeX. @param {State} s */
export function readoutTeX(s) {
  const m = matrix(s), fixed = fixedPoints(m), z = tex(value(s.z));
  const list = fixed === 'all' ? [] : fixed.map((f) => ({ ...f, name: nameOf(s, f.at) })).sort((a, b) => (a.name < b.name ? -1 : 1));
  const spans = (/** @type {P1} */ p) => { const v = value(p); return v ? `(${tex(v)},\\,1)` : '(1,\\,0)'; };
  const lines = [`$M=${matrixTeX(m)}$. ${!list.length ? 'Every point is fixed.' : list.length === 1 ? `One fixed point: $Q=${tex(value(list[0].at))}$.` : `Fixed points: $${list.map((f) => `${f.name}=${tex(value(f.at))}`).join('$, $')}$.`}`];
  if (!s.revealed) return [...lines, `What will the orbit of $z=${z}$ do?`].join('\n');
  if (list.length) lines.push(list.map((f) => `$${f.name}$: eigenvector $${spans(f.at)}$, factor $${tex(f.factor)}$, ${PULLS[/** @type {-1 | 0 | 1} */ (pull(f.factor))]}.`).join(' '));
  const { key, steps } = answer(s);
  const does = { back: `comes back after $${steps}$ steps`, round: `goes round and has not closed after $${MOST}$ steps`, P: 'approaches $P$', Q: 'approaches $Q$', still: 'never leaves $z$' }[key];
  const verdict = !s.said ? '' : s.said === key ? ', as you said' : ', not what you said';
  lines.push(`${KINDS[kindOf(m)]}: the orbit of $z=${z}$ ${does}${verdict}. ${s.n ? `$T^{${s.n}}(z)=${tex(value(orbit(m, s.z, s.n)[s.n]))}$.` : 'Step to watch it.'}`);
  return lines.join('\n');
}

/** Back to front; `now` is where the steps have carried z. Each point is drawn in both charts. */
export const MARKS = [0, 1].flatMap((k) => [{ id: `now${k}` }, { id: `P${k}`, name: 'P', face: 'diamond' }, { id: `Q${k}`, name: 'Q', face: 'diamond' }, { id: `z${k}`, name: 'z', hollow: true }]);
const PAD = { left: 38, right: 8, top: 26, bottom: 24 };
/** @param {string} t @param {number} px @returns {[number, number]} */
const estimateSize = (t, px) => [Math.ceil(t.length * px * 0.62), Math.ceil(px * 1.35)];
const LIGHT = 'stroke:color-mix(in srgb, var(--mute) 35%, var(--panel));stroke-width:1';
const raised = (/** @type {number} */ n) => String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]);

/** Points spread evenly over the sphere, so that infinity gets its share. */
const CLOUD = Array.from({ length: 60 }, (_, i) => {
  const t = 1 - (2 * i + 1) / 60, r = Math.sqrt(1 - t * t), a = i * Math.PI * (3 - Math.sqrt(5));
  return point([r * Math.cos(a), r * Math.sin(a)], [1 - t, 0]);
});
/** A point's coordinate in chart 0 (z) or chart 1 (1/z); null at that chart's infinity. @param {P1} p @param {number} k */
export const coordinate = (p, k) => value(k ? [p[1], p[0]] : p);
/** The point with coordinate v in chart k. @param {Cx} v @param {number} k */
export const pointIn = (v, k) => (k ? point([1, 0], v) : point(v, [1, 0]));

/**
 * Both charts in a w×h px frame, side by side, or stacked when it is taller than wide.
 * @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: (text: string, px: number) => [number, number] }} [opts]
 */
export function scene(s, w, h, { measure = estimateSize } = {}) {
  const stacked = h > w, cw = stacked ? w : w / 2, ch = stacked ? h / 2 : h;
  const side = Math.min(cw - PAD.left - PAD.right, ch - PAD.top - PAD.bottom);
  const charts = [0, 1].map((k) => {
    const left = (stacked ? 0 : k * cw) + PAD.left + (cw - PAD.left - PAD.right - side) / 2, top = (stacked ? k * ch : 0) + PAD.top;
    return plotFrame({ w, h, pad: { left, right: w - left - side, top, bottom: h - top - side }, x: [-HALF, HALF], y: [-HALF, HALF], tickPx: TICK_PX, measure });
  });
  const m = matrix(s), steps = orbit(m, s.z, s.n), fixed = fixedPoints(m);
  const seg = (/** @type {[Pt, Pt] | null} */ l) => (l ? `M${l.map((p) => p.map((v) => v.toFixed(1)).join()).join('L')}` : '');
  const ring = (/** @type {Pt} */ [x, y], /** @type {number} */ r) => `M${(x - r).toFixed(1)},${y.toFixed(1)}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0`;
  const inView = (/** @type {Cx | null} */ v) => !!v && Math.max(Math.abs(v[0]), Math.abs(v[1])) <= HALF + 1e-9;
  const spots = (/** @type {P1[]} */ ps, /** @type {number} */ k, /** @type {number} */ r) => ps.map((p) => coordinate(p, k)).filter(inView).map((v) => ring(charts[k].px(.../** @type {Cx} */ (v)), r)).join('');
  const cloud = s.cloud ? CLOUD.map((p) => orbit(m, p, s.n)[s.n]) : [];

  /** @type {Pt[][]} */
  const segments = [];
  /** @type {import('./panels.mjs').Stroke[]} */
  const strokes = [0, 1].flatMap((k) => {
    const c = charts[k], path = steps.map((p) => coordinate(p, k));
    let d = '';
    path.slice(1).forEach((v, i) => {
      const from = path[i];
      const cut = from && v && Math.max(abs(from), abs(v)) < 1e6 ? clipSegment(c.px(...from), c.px(...v), c.plot) : null;
      if (cut) { d += seg(cut); segments.push(cut); }
    });
    return [
      { id: `axes${k}`, d: seg([c.px(-HALF, 0), c.px(HALF, 0)]) + seg([c.px(0, -HALF), c.px(0, HALF)]), css: LIGHT, chart: k },
      // |z| = 1 is the same circle in both charts, which is how the eye passes from one to the other.
      { id: `unit${k}`, d: ring(c.px(0, 0), +c.kx.toFixed(1)), css: 'stroke:var(--blue);stroke-width:1.2;stroke-dasharray:3 4', chart: k },
      { id: `cloud${k}`, d: spots(cloud, k, 2.2), css: 'fill:var(--mute);stroke:none', chart: k },
      { id: `path${k}`, d, css: 'stroke:var(--pink);stroke-width:1.5;stroke-dasharray:5 4', chart: k },
      { id: `trail${k}`, d: spots(steps.slice(1, -1), k, 3), css: 'fill:var(--pink);stroke:none', chart: k },
    ];
  });

  /** @type {{ id: string, text: string, k: number, p: P1, color: string }[]} */
  const all = [];
  for (const k of [0, 1]) {
    if (s.n) all.push({ id: `now${k}`, text: `T${s.n === 1 ? '' : raised(s.n)}(z)`, k, p: steps[s.n], color: 'pink' });
    for (const name of named(s)) {
      const f = fixed === 'all' ? undefined : fixed.find((x) => nameOf(s, x.at) === name), way = f && s.revealed ? pull(f.factor) : null;
      all.push({ id: `${name}${k}`, text: name, k, p: s[name], color: way === null || way === 0 ? 'blue' : way < 0 ? 'green' : 'orange' });
    }
    all.push({ id: `z${k}`, text: 'z', k, p: s.z, color: 'yellow' });
  }
  const seen = all.flatMap((q) => { const v = coordinate(q.p, q.k); return v && inView(v) ? [{ ...q, px: charts[q.k].px(...v) }] : []; });
  const dots = seen.map((q) => ({ id: q.id, p: q.px, color: q.color }));
  const placed = seen.length ? placeLabels({
    frame: { x: 0, y: 0, w, h }, lines: segments.slice(-12),
    boxes: [...charts.flatMap((c) => c.tickLabels.map((t) => t.box)), ...dots.map((d) => boxAt(d.p[0], d.p[1], 2 * RADIUS + 2, 2 * RADIUS + 2)), ...charts.map((c) => boxAt(c.plot.x + c.plot.w / 2, c.plot.y - 14, c.plot.w, 24))],
    labels: seen.map((q) => { const [lw, lh] = measure(q.text, LABEL_PX); return { id: q.id, w: lw, h: lh, candidates: aroundPoint(q.px, RADIUS, lw, lh) }; }),
  }) : {};
  const labels = seen.map((q) => ({ id: q.id, text: q.text, color: q.color, ...placed[q.id] }));
  // The colours of P and Q say this too, and colour alone would not be enough.
  const pulls = !s.revealed || fixed === 'all' ? [] : fixed.map((f) => ({ name: nameOf(s, f.at), way: pull(f.factor) })).sort((p, q) => (p.name < q.name ? -1 : 1));
  const says = pulls.length === 1 ? 'one fixed point' : pulls.map(({ name, way }) => `${name} ${way < 0 ? 'attracts' : way > 0 ? 'repels' : 'neutral'}`).join(', ');
  const captions = charts.flatMap((c, k) => [
    { id: `title${k}`, text: k ? '1/z, ∞ at the centre' : 'z, 0 at the centre', left: c.plot.x, cy: c.plot.y - 12 },
    { id: `note${k}`, text: says, right: w - c.plot.x - c.plot.w, cy: c.plot.y - 12 },
  ]);
  return { w, h, charts, strokes, dots, labels, captions };
}

/** Degrees the camera opens at, round and up, and how far from the middle it shows. */
export const VIEW = /** @type {[number, number]} */ ([-62, 20]), REACH = 1.3;
/** The same points on the sphere, and once the guess is judged the curve the orbit runs along. @param {State} s @returns {import('./stage.mjs').Solid} */
export function solid(s) {
  const m = matrix(s), steps = orbit(m, s.z, s.n), fixed = fixedPoints(m);
  const ring = (/** @type {(a: number) => import('./stage.mjs').V3} */ f) => Array.from({ length: 65 }, (_, i) => f((i * Math.PI) / 32));
  // The ends of a curve crowd round a fixed point; points on top of one another make no tube.
  const along = (/** @type {P1[]} */ ps) => ps.map(onSphere).filter((p, i, all) => i === 0 || Math.hypot(...p.map((v, j) => v - all[i - 1][j])) > 1e-4);
  const run = s.revealed ? flow(MAPS[s.map].k, s.P, s.Q, s.z, s.n) : { all: [], ahead: [] };
  const names = named(s).map((name) => {
    const f = fixed === 'all' ? undefined : fixed.find((x) => nameOf(s, x.at) === name), way = f && s.revealed ? pull(f.factor) : 0;
    return { id: name, p: onSphere(s[name]), text: name, color: way === 0 ? 'blue' : way < 0 ? 'green' : 'orange' };
  });
  const homes = [{ id: 'zero', at: ZERO, text: '0' }, { id: 'inf', at: INFINITY, text: '∞' }].filter((h) => !named(s).some((q) => distance(s[q], h.at) < 0.05));
  return {
    faces: [],
    curves: [
      { id: 'unit', points: ring((a) => [Math.cos(a), Math.sin(a), 0]), color: 'blue', width: 0.007 },
      { id: 'real', points: ring((a) => [Math.cos(a), 0, Math.sin(a)]), color: 'mute', width: 0.005 },
      { id: 'imag', points: ring((a) => [0, Math.cos(a), Math.sin(a)]), color: 'mute', width: 0.005 },
      { id: 'curve', points: along(run.all), color: 'yellow', width: 0.009 },
      { id: 'ahead', points: along(run.ahead), color: 'pink', width: 0.02 },
    ],
    dots: [
      ...names,
      { id: 'z', p: onSphere(s.z), color: 'yellow', text: 'z' },
      ...(s.n ? [{ id: 'now', p: onSphere(steps[s.n]), color: 'pink', text: `T${s.n === 1 ? '' : raised(s.n)}(z)` }] : []),
      ...homes.map((h) => ({ id: h.id, p: onSphere(h.at), color: 'mute', text: h.text, r: 0.02 })),
      ...steps.slice(1, -1).map((p, i) => ({ id: `t${i}`, p: onSphere(p), color: 'pink', r: 0.026 })),
      ...(s.cloud ? CLOUD.map((p, i) => ({ id: `c${i}`, p: onSphere(orbit(m, p, s.n)[s.n]), color: 'mute', r: 0.018 })) : []),
    ],
  };
}

/** The point of the sphere under a pixel of chart k, in steps of 0.05 there. @param {ReturnType<typeof scene>} sc @param {number} k @param {Pt} px */
export function pointAt(sc, k, [x, y]) {
  const { plot, kx, ky } = sc.charts[k], to = (/** @type {number} */ v) => Math.min(HALF, Math.max(-HALF, Math.round(v * 20) / 20)) + 0;
  return pointIn([to((x - plot.x) / kx - HALF), to(HALF - (y - plot.y) / ky)], k);
}
/** The state with one point moved; P and Q stay a little apart, since a map with both in one place is not of this kind. @param {State} s @param {string} q @param {P1} to @returns {State} */
export function moved(s, q, to) {
  if (q !== 'z' && named(s).length === 2 && distance(to, q === 'P' ? s.Q : s.P) < APART) return s;
  return { ...s, [q]: to, said: '' };
}
