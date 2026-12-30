// ABOUTME: The two-period figure (mobius-transformations w-torus) as data: the lattice of 1 and τ, a point and the reader's
// ABOUTME: guess for its representative in the parallelogram, and the parallelogram glued in two steps to a torus.
// @ts-check
//
// A point is kept as its lattice coordinates [s, t], meaning s + tτ, on a grid
// of STEP, so that it stays the same point of the torus while τ moves. The
// glued surface is a drawing of the shape only: its lengths and angles are
// not those of the parallelogram.
// No DOM and no library. Unit tests: scripts/test-mobius-periods.mjs.

import { aroundPoint, boxAt, placeLabels, plotFrame } from './layout.mjs';
import { tex } from './complex-text.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** `z` and `guess` in lattice coordinates; `glue` from 0 (flat) through 1 (a cylinder) to 2 (a torus). @typedef {{ tau: Pt, z: Pt, guess: Pt, glue: number, revealed: boolean }} State */

export const STEP = 0.1, TAU_STEP = 0.05, X = /** @type {Pt} */ ([-1.5, 3]), Y = /** @type {Pt} */ ([-0.5, 2.1]);
export const TAU_X = /** @type {Pt} */ ([-1, 1.2]), TAU_Y = /** @type {Pt} */ ([0.4, 1.8]);
/** @type {State} */
export const START = { tau: [0.4, 1.1], z: [1.6, 0.7], guess: [0.3, 0.2], glue: 2, revealed: false };
/** Points to ask about, in turn: a step right, a step up and one left, two right and one down, one of each. @type {Pt[]} */
export const POINTS = [[1.6, 0.7], [-0.3, 1.6], [2.2, -0.3], [1.3, 1.2]];
export const LABEL_PX = 14, TICK_PX = 12, RADIUS = 6;

const clean = (/** @type {number} */ v) => +v.toFixed(6) + 0;
const grid = (/** @type {number} */ v, /** @type {number} */ step) => clean(step * Math.round(v / step));
const clamp = (/** @type {number} */ v, /** @type {Pt} */ [lo, hi]) => Math.min(hi, Math.max(lo, v));

/** s + tτ. @param {Pt} st @param {Pt} tau @returns {Pt} */
export const place = ([s, t], [a, b]) => [s + t * a, t * b];
/** The lattice coordinates of a point of the plane. @param {Pt} p @param {Pt} tau @returns {Pt} */
export const coordinates = ([x, y], [a, b]) => [x - (y / b) * a, y / b];
export const inView = (/** @type {Pt} */ st, /** @type {Pt} */ tau) => { const [x, y] = place(st, tau); return x >= X[0] && x <= X[1] && y >= Y[0] && y <= Y[1]; };
/** The representative with both coordinates in [0, 1). @param {Pt} st @returns {Pt} */
export const reduce = ([s, t]) => [clean(s - Math.floor(s + 1e-9)), clean(t - Math.floor(t + 1e-9))];
/** τ brought to its grid and kept above the real line, in reach. @param {Pt} p @returns {Pt} */
export const snapTau = ([x, y]) => [grid(clamp(x, TAU_X), TAU_STEP), grid(clamp(y, TAU_Y), TAU_STEP)];
export const snapZ = (/** @type {Pt} */ [s, t]) => /** @type {Pt} */ ([grid(s, STEP), grid(t, STEP)]);
/** G stays in the closed parallelogram. @param {Pt} st @returns {Pt} */
export const snapGuess = ([s, t]) => snapZ([clamp(s, [0, 1]), clamp(t, [0, 1])]);

/**
 * z − G in lattice coordinates, and whether it is a lattice point: found from
 * the two points of the plane, not from where the picture puts the copies.
 * @param {State} s
 */
export function verdict({ tau, z, guess }) {
  const p = place(z, tau), g = place(guess, tau), [m, n] = coordinates([p[0] - g[0], p[1] - g[1]], tau);
  return { m: clean(m), n: clean(n), equal: Math.abs(m - Math.round(m)) < 1e-9 && Math.abs(n - Math.round(n)) < 1e-9 };
}
/** The point of the parallelogram G meant: a representative of z within `steps` grid steps each way; null if none is. @param {State} s @param {number} steps @returns {Pt | null} */
export function meant({ z, guess }, steps) {
  const [a, b] = reduce(z);
  // On an edge the point has two representatives, at a corner four.
  for (const s of a === 0 ? [0, 1] : [a]) for (const t of b === 0 ? [0, 1] : [b]) {
    if (Math.abs(s - guess[0]) <= steps * STEP + 1e-9 && Math.abs(t - guess[1]) <= steps * STEP + 1e-9) return [s, t];
  }
  return null;
}

/** s + tτ in TeX, or with another symbol for τ. @param {Pt} st @param {string} [tau] */
export function combo([s, t], tau = '\\tau') {
  const k = Math.abs(t) === 1 ? tau : `${Math.abs(t)}${tau}`;
  if (t === 0) return String(s);
  return s === 0 ? `${t < 0 ? '-' : ''}${k}` : `${s} ${t < 0 ? '-' : '+'} ${k}`;
}
/** z less the steps m + nτ. @param {number} m @param {number} n @param {string} tau */
const stepped = (m, n, tau) => {
  const part = (/** @type {number} */ k, /** @type {string} */ unit) => (k === 0 ? '' : ` ${k > 0 ? '-' : '+'} ${unit === '1' ? Math.abs(k) : (Math.abs(k) === 1 ? '' : Math.abs(k)) + unit}`);
  return `z${part(m, '1')}${part(n, tau)}`;
};
/** What is true now, in TeX. @param {State} s */
export function readoutTeX(s) {
  const at = `$\\tau=${tex(s.tau)}$, $z=${combo(s.z)}$.`;
  if (!s.revealed) return `${at}\n$G$ is your guess: the same point, inside the parallelogram.`;
  const { m, n, equal } = verdict(s);
  if (equal) return `${at}\n$G=${combo(s.guess)}${m || n ? `=${stepped(m, n, '\\tau')}` : ''}$ is the same point of the torus.`;
  return `${at}\n$z-G=${combo([m, n])}$ is not made of whole steps: another point.`;
}

/** Back to front; z, G and τ are the reader's to move. A point on the far side of the surface is hollow. */
export const MARKS = [
  { id: 'r' }, { id: 'gb', hollow: true }, { id: 'zb', hollow: true }, { id: 'gf', face: 'diamond' }, { id: 'zf' },
  { id: 'a0' }, { id: 'a1' }, { id: 'b0' }, { id: 'b1' }, // names of the glued edges: labels without a point
  { id: 'tau', name: 'τ' }, { id: 'z', name: 'z' }, { id: 'G', name: 'G', hollow: true },
];

const LENGTH = 2.7, TUBE = 1 / (2 * Math.PI);
/**
 * Where the drawing puts the point s + tτ of the parallelogram, in the
 * figure's own units, y up. The sheet is rolled about its long axis until its
 * edges s = 0 and s = 1 meet, then the tube is bent until its ends meet.
 * Orthographic, seen from a little above.
 * @param {number} s @param {number} t @param {number} glue @returns {Pt}
 */
export function glued(s, t, glue) {
  const k = 2 * Math.PI * Math.min(1, glue), K = 2 * Math.PI * Math.max(0, glue - 1), a = k * (s - 0.5);
  const u = k < 1e-6 ? s - 0.5 : Math.sin(a) / k, sink = k < 1e-6 ? 0 : -(1 - Math.cos(a)) / k;
  let along = LENGTH * (t - 0.5), away = sink;
  if (K > 1e-6) {
    const R = LENGTH / K, rho = R + sink + TUBE, psi = K * (t - 0.5);
    along = rho * Math.sin(psi); away = rho * Math.cos(psi) - R - TUBE;
  }
  const tilt = 0.25 + 0.35 * glue;
  // Turned aside while it is a tube, so that its open ends show. t runs to
  // the left: the sheet is turned and not turned over.
  const turn = 0.65 * (1 - Math.abs(glue - 1)), x = -along * Math.cos(turn) - away * Math.sin(turn), near = away * Math.cos(turn) - along * Math.sin(turn);
  return [x, u * Math.cos(tilt) - near * Math.sin(tilt)];
}
/** Whether the outside of the surface faces the reader there. @param {number} s @param {number} t @param {number} glue */
export function faces(s, t, glue) {
  const e = 1e-4, [x0, y0] = glued(s - e, t, glue), [x1, y1] = glued(s + e, t, glue), [x2, y2] = glued(s, t - e, glue), [x3, y3] = glued(s, t + e, glue);
  return (x1 - x0) * (y3 - y2) - (y1 - y0) * (x3 - x2) >= 0;
}

/** @param {string} s @param {number} px @returns {[number, number]} */
const estimateSize = (s, px) => [Math.ceil(s.length * px * 0.62), Math.ceil(px * 1.35)];
const LIGHT = 'stroke:color-mix(in srgb, var(--mute) 35%, var(--panel));stroke-width:1';

/**
 * The lattice beside the glued surface in a w×h px frame, or above it when the frame is taller than wide.
 * @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: (text: string, px: number) => [number, number] }} [opts]
 */
export function scene(s, w, h, { measure = estimateSize } = {}) {
  const stacked = h > w, L = 36, TOP = 30, FOOT = 28, wide = X[1] - X[0], high = Y[1] - Y[0];
  const u = stacked ? (w - L - 12) / wide : Math.min((h - TOP - FOOT) / high, (0.6 * w - L) / wide);
  const plane = plotFrame({ w, h, pad: { left: L, top: TOP, right: w - L - wide * u, bottom: h - TOP - high * u }, x: X, y: Y, tickPx: TICK_PX, measure, every: { x: 1, y: 1 } });
  const room = stacked
    ? { x: L, y: 2 * TOP + FOOT + high * u, w: w - L - 12, h: h - 2 * TOP - FOOT - high * u - 12 }
    : { x: L + wide * u + 34, y: TOP, w: w - L - wide * u - 34 - 14, h: high * u };
  const M = (/** @type {Pt[]} */ ps) => `M${ps.map((p) => p.map((v) => v.toFixed(1)).join()).join('L')}`;
  const at = (/** @type {number} */ a, /** @type {number} */ b) => plane.px(...place([a, b], s.tau));
  const line = (/** @type {Pt} */ p, /** @type {Pt} */ q) => M([at(...p), at(...q)]);

  // The lattice points and the lines through them that can reach the view.
  const reachT = Math.ceil(Y[1] / s.tau[1]) + 1, reachS = Math.ceil(wide + reachT * Math.abs(s.tau[0])) + 2;
  const run = (/** @type {number} */ n) => Array.from({ length: 2 * n + 1 }, (_, i) => i - n);
  const inside = (/** @type {Pt} */ p) => p[0] >= plane.plot.x - 1 && p[0] <= plane.plot.x + plane.plot.w + 1 && p[1] >= plane.plot.y - 1 && p[1] <= plane.plot.y + plane.plot.h + 1;
  const spot = (/** @type {Pt} */ [x, y], /** @type {number} */ r) => `M${(x - r).toFixed(1)},${y.toFixed(1)}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0`;
  const copies = (/** @type {Pt} */ st, /** @type {number} */ r) => run(reachT).flatMap((n) => run(reachS).map((m) => at(st[0] + m, st[1] + n))).filter(inside).map((p) => spot(p, r)).join('');
  const arrow = (/** @type {Pt} */ p, /** @type {Pt} */ q) => {
    const a = at(...p), b = at(...q), len = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], m = [(a[0] + b[0]) / 2 + 4 * d[0], (a[1] + b[1]) / 2 + 4 * d[1]];
    return M([[m[0] - 8 * d[0] - 5 * d[1], m[1] - 8 * d[1] + 5 * d[0]], /** @type {Pt} */ (m), [m[0] - 8 * d[0] + 5 * d[1], m[1] - 8 * d[1] - 5 * d[0]]]);
  };

  // The surface, scaled to its room at every stage of the gluing.
  const N = 48;
  /** @type {{ id: string, pts: Pt[] }[]} */
  const mesh = [];
  for (let i = 0; i <= 8; i++) mesh.push({ id: i % 8 === 0 ? 'a' : '', pts: Array.from({ length: N + 1 }, (_, j) => /** @type {Pt} */ ([i / 8, j / N])) });
  for (let j = 0; j <= 12; j++) mesh.push({ id: j % 12 === 0 ? 'b' : '', pts: Array.from({ length: N + 1 }, (_, i) => /** @type {Pt} */ ([i / N, j / 12])) });
  const flat = mesh.flatMap((l) => l.pts.map(([a, b]) => glued(a, b, s.glue)));
  const lo = [0, 1].map((k) => Math.min(...flat.map((p) => p[k]))), hi = [0, 1].map((k) => Math.max(...flat.map((p) => p[k])));
  const f = Math.min((room.w - 24) / (hi[0] - lo[0]), (room.h - 24) / (hi[1] - lo[1]));
  const on = (/** @type {number} */ a, /** @type {number} */ b) => { const [x, y] = glued(a, b, s.glue); return /** @type {Pt} */ ([room.x + room.w / 2 + f * (x - (lo[0] + hi[0]) / 2), room.y + room.h / 2 - f * (y - (lo[1] + hi[1]) / 2)]); };
  /** @type {(id: string, front: boolean) => string} */
  const wires = (id, front) => mesh.filter((l) => l.id === id).map((l) => {
    let d = '', open = false;
    for (let i = 1; i < l.pts.length; i++) {
      const [a0, b0] = l.pts[i - 1], [a1, b1] = l.pts[i];
      if (faces((a0 + a1) / 2, (b0 + b1) / 2, s.glue) !== front) { open = false; continue; }
      const p = on(a1, b1);
      d += open ? `L${p[0].toFixed(1)},${p[1].toFixed(1)}` : M([on(a0, b0), p]);
      open = true;
    }
    return d;
  }).join('');

  const v = verdict(s), good = s.revealed && v.equal, rep = reduce(s.z);
  const m = clean(s.z[0] - rep[0]), n = clean(s.z[1] - rep[1]);
  /** @type {import('./panels.mjs').Stroke[]} */
  const strokes = [
    { id: 'cell', d: `${M([at(0, 0), at(1, 0), at(1, 1), at(0, 1)])}Z`, css: 'fill:var(--tint-yellow);stroke:none', chart: 0 },
    { id: 'lattice', d: run(reachT).map((k) => line([-reachS, k], [reachS, k])).join('') + run(reachS).map((k) => line([k, -reachT], [k, reachT])).join(''), css: LIGHT, chart: 0 },
    { id: 'nodes', d: copies([0, 0], 2.5), css: 'fill:var(--mute);stroke:none', chart: 0 },
    { id: 'a', d: line([0, 0], [0, 1]) + line([1, 0], [1, 1]) + arrow([0, 0], [0, 1]) + arrow([1, 0], [1, 1]), css: 'stroke:var(--orange);stroke-width:2.5', chart: 0 },
    { id: 'b', d: line([0, 0], [1, 0]) + line([0, 1], [1, 1]) + arrow([0, 0], [1, 0]) + arrow([0, 1], [1, 1]), css: 'stroke:var(--blue);stroke-width:2.5', chart: 0 },
    { id: 'copies', d: s.revealed ? copies(s.z, 4) : '', css: 'fill:var(--green);stroke:none', chart: 0 },
    { id: 'way', d: s.revealed && (m || n) ? M([at(...s.z), at(rep[0], s.z[1]), at(...rep)]) : '', css: 'stroke:var(--green);stroke-width:2;stroke-dasharray:6 4', chart: 0 },
    { id: 'back', d: wires('', false), css: `${LIGHT};stroke-opacity:.55`, chart: null },
    { id: 'aBack', d: wires('a', false), css: 'stroke:var(--orange);stroke-width:1.5;stroke-dasharray:3 4', chart: null },
    { id: 'bBack', d: wires('b', false), css: 'stroke:var(--blue);stroke-width:1.5;stroke-dasharray:3 4', chart: null },
    { id: 'front', d: wires('', true), css: 'stroke:var(--mute);stroke-width:1', chart: null },
    { id: 'aFront', d: wires('a', true), css: 'stroke:var(--orange);stroke-width:2.5', chart: null },
    { id: 'bFront', d: wires('b', true), css: 'stroke:var(--blue);stroke-width:2.5', chart: null },
  ];
  /** @type {{ id: string, text: string, p: Pt, color: string }[]} */
  const all = [];
  const surface = (/** @type {'z' | 'g'} */ id, /** @type {Pt} */ st, /** @type {string} */ color) => all.push({ id: id + (faces(...st, s.glue) ? 'f' : 'b'), text: '', p: on(...st), color });
  if (s.revealed && !good) surface('g', s.guess, 'pink');
  surface('z', rep, good ? 'green' : 'yellow');
  if (s.revealed && !good && (m || n)) all.push({ id: 'r', text: stepped(m, n, 'τ').replaceAll('-', '−'), p: at(...rep), color: 'green' });
  all.push({ id: 'tau', text: 'τ', p: at(0, 1), color: 'violet' }, { id: 'z', text: 'z', p: at(...s.z), color: 'yellow' }, { id: 'G', text: 'G', p: at(...s.guess), color: 'pink' });
  const dots = all.map(({ id, p, color }) => ({ id, p, color }));
  const own = all.filter((q) => q.text).sort((p, q) => +(p.id === 'r') - +(q.id === 'r'));
  /** @type {[string, string, Pt, string][]} */
  const edges = [['a0', 'a', at(0, 0.5), 'orange'], ['a1', 'a', at(1, 0.5), 'orange'], ['b0', 'b', at(0.5, 0), 'blue'], ['b1', 'b', at(0.5, 1), 'blue']];
  const named = [...own.map((q) => ({ ...q, r: RADIUS })), ...edges.map(([id, text, p, color]) => ({ id, text, p, color, r: 4 }))];
  const placed = placeLabels({
    frame: { x: 0, y: 0, w, h },
    prefer: plane.plot,
    lines: [[at(0, 0), at(1, 0), at(1, 1), at(0, 1), at(0, 0)], ...(strokes.find((q) => q.id === 'way')?.d ? [[at(...s.z), at(rep[0], s.z[1]), at(...rep)]] : [])],
    boxes: [...plane.tickLabels.map((q) => q.box), ...dots.map((d) => boxAt(d.p[0], d.p[1], 2 * RADIUS + 2, 2 * RADIUS + 2)), boxAt(w / 2, plane.plot.y - 15, w, 22), room],
    labels: named.map((q) => { const [lw, lh] = measure(q.text, LABEL_PX); return { id: q.id, w: lw, h: lh, candidates: aroundPoint(q.p, q.r, lw, lh) }; }),
  });
  const labels = named.map((q) => ({ id: q.id, text: q.text, color: q.color, ...placed[q.id] }));
  const stage = s.glue === 0 ? 'the parallelogram, laid out' : s.glue < 1 ? 'gluing a to a' : s.glue === 1 ? 'a glued to a: a cylinder' : s.glue < 2 ? 'gluing b to b' : 'a torus (shape only, not to scale)';
  const captions = [
    { id: 'plane', text: 'the lattice of 1 and τ', left: plane.plot.x, cy: plane.plot.y - 15 },
    { id: 'surface', text: stage, left: room.x, cy: room.y - 15 },
  ];
  return { w, h, charts: [plane], strokes, dots, labels, captions, plane };
}

/** The point of the plane under a pixel, inside the view. @param {ReturnType<typeof scene>} sc @param {Pt} px @returns {Pt} */
export function pointAt({ plane: f }, [x, y]) {
  return [clamp(X[0] + (x - f.plot.x) / f.kx, X), clamp(Y[1] - (y - f.plot.y) / f.ky, Y)];
}
