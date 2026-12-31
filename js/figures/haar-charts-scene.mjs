// ABOUTME: The charts of the page on locally compact groups as data: four modes (scale, affine, dual, border), each with
// ABOUTME: its mathematics, its goals, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (haar-charts.mjs) uses the same call. Unit tests:
// scripts/test-haar-charts.mjs.

import { chartScene } from './chart-scene.mjs';

/** @typedef {import('./chart-scene.mjs').V} V */
/** @typedef {'scale' | 'affine' | 'dual' | 'border'} Mode */
/**
 * @typedef {object} State
 * @property {number} p  scale: the left end of the interval
 * @property {number} q  scale: the right end
 * @property {number} t  scale: the factor
 * @property {number} s  affine: the factor of the fixed element
 * @property {number} r  affine: its shift
 * @property {number} d  dual: the distance of neighbours in the set
 * @property {number} m  dual: the number of its elements
 * @property {number} g  border: 1 for the grid, 2 for the free group
 * @property {number} n  border: the size of the set
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** The box of the figure `affine`: shifts from −1 to 1, factors from 1 to 2. */
export const BOX = { b: [-1, 1], a: [1, 2] };
/** g·h and h·g for the maps x ↦ ax + b, written as [b, a]. @param {State} s @param {V} h @returns {V} */
export const left = ({ s, r }, [b, a]) => [s * b + r, s * a];
/** @param {State} s @param {V} h @returns {V} */
export const right = ({ s, r }, [b, a]) => [b + a * r, a * s];
/** The left Haar measure ∬ da db / a² of a region between two graphs over a, by the midpoint rule. @param {(a: number) => [number, number]} span @param {number} lo @param {number} hi */
export function measure2(span, lo, hi) { let sum = 0; const N = 4000, h = (hi - lo) / N; for (let i = 0; i < N; i++) { const a = lo + (i + 0.5) * h, [x, y] = span(a); sum += ((y - x) * h) / (a * a); } return sum; }
/** The left measures of the box, of gB and of Bg. @param {State} s */
export const three = ({ s }) => ({ box: 1, gB: 1, Bg: 1 / s });

export const N = 12;
/** The set as places 0 … 11. @param {State} s */
export const members = ({ d, m }) => [...new Set(Array.from({ length: m }, (_, i) => (i * d) % N))].sort((a, b) => a - b);
/** |f̂(k)| for the function that is 1 on the set. @param {State} s */
export function transform(s) { const A = members(s); return Array.from({ length: N }, (_, k) => { const x = A.reduce((v, a) => [v[0] + Math.cos((2 * Math.PI * a * k) / N), v[1] + Math.sin((2 * Math.PI * a * k) / N)], [0, 0]); return Math.hypot(x[0], x[1]); }); }
export const support = (/** @type {State} */ s) => transform(s).filter((v) => v > 1e-9).length;

/** The number of elements of the set, and of the steps that leave it. @param {State} s */
export const exits = ({ g, n }) => (g === 1 ? { size: 4 * n * n, out: 8 * n } : { size: 2 * 3 ** (n - 1) - 1, out: 4 * 3 ** (n - 1) });
export const ratio = (/** @type {State} */ s) => exits(s).out / exits(s).size;

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, import('./chart-scene.mjs').ChartSpec[]>} */
export const CHARTS = {
  scale: [{ x: [0, 8.2], y: [0, 4.2], title: 'the area under 1/x', every: { x: 1, y: 1 } }],
  affine: [{ x: [-5.2, 5.2], y: [0, 4.4], title: 'factor a (up) and shift b', every: { x: 2, y: 1 } }],
  dual: [{ x: [-0.7, 11.7], y: [0, 1.15], title: 'the set', every: { x: 3, y: 1 } }, { x: [-0.7, 11.7], y: [0, 1.15], title: 'its transform', every: { x: 3, y: 1 } }],
  border: [{ x: [-7, 7], y: [-7, 7], square: true, title: '' }],
};
/** The size the build draws each mode at. @param {Mode} mode @returns {[number, number]} */
export const sizeOf = (mode) => (mode === 'border' ? [420, 340] : mode === 'dual' ? [640, 250] : [640, 300]);
/** @type {Record<Mode, import('./chart-scene.mjs').FigureMark[]>} */
export const MARKS = { scale: [{ id: 'p', name: 'the left end', chart: 0 }, { id: 'q', name: 'the right end', chart: 0 }], affine: [{ id: 'n-B', chart: 0, bare: true }, { id: 'n-gB', chart: 0, bare: true }, { id: 'n-Bg', chart: 0, bare: true }], dual: [], border: [] };
/** @typedef {{ key: 't' | 's' | 'r' | 'd' | 'm' | 'g' | 'n', label: string, min: number, max: number, step: number, digits: number }} Slider */
/** @type {Record<Mode, Slider[]>} */
export const SLIDERS = {
  scale: [{ key: 't', label: 'factor $t$', min: 0.5, max: 2, step: 0.25, digits: 2 }],
  affine: [{ key: 's', label: '$s$', min: 0.5, max: 2, step: 0.25, digits: 2 }, { key: 'r', label: '$r$', min: -2, max: 2, step: 0.5, digits: 1 }],
  dual: [{ key: 'd', label: 'step', min: 1, max: 6, step: 1, digits: 0 }, { key: 'm', label: 'number', min: 1, max: 12, step: 1, digits: 0 }],
  border: [{ key: 'g', label: 'group', min: 1, max: 2, step: 1, digits: 0 }, { key: 'n', label: 'size', min: 1, max: 6, step: 1, digits: 0 }],
};
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ p: 1, q: 2, t: 1.5, s: 1.5, r: 1, d: 1, m: 6, g: 1, n: 2 });
/** The state after a slider moved. A set never holds an element twice. @param {Mode} mode @param {State} s @param {keyof State} key @param {number} v @returns {State} */
export const set = (mode, s, key, v) => { const o = { ...s, [key]: v }; return mode === 'dual' ? { ...o, m: members(o).length } : o; };
const quarter = (/** @type {number} */ x, /** @type {number} */ lo, /** @type {number} */ hi) => Math.min(hi, Math.max(lo, Math.round(4 * x) / 4));
/** The state after an end of the interval was moved to z. @param {Mode} mode @param {State} s @param {string} id @param {V} z @returns {State} */
export function moved(mode, s, id, z) { if (mode !== 'scale') return s; return id === 'p' ? { ...s, p: quarter(z[0], 0.5, s.q - 0.25) } : { ...s, q: quarter(z[0], s.p + 0.25, 4) }; }
/** The state after `by` steps right and `up` steps up with the arrow keys. @param {Mode} mode @param {State} s @param {string} id @param {number} by @param {number} up @returns {State} */
export const nudged = (mode, s, id, by, up) => moved(mode, s, id, [(id === 'p' ? s.p : s.q) + (by + up) / 4, 0]);
/** The point of the first chart under a pixel. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {V} at @returns {V} */
export function pointAt(mode, sc, [x, y]) { const f = sc.charts[0], c = CHARTS[mode][0]; return [c.x[0] + (x - f.plot.x) / f.kx, c.y[1] - (y - f.plot.y) / f.ky]; }

/** What a screen reader says about the moving points. @param {Mode} mode @param {State} s */
export const describe = (mode, s) => (mode === 'scale' ? `from ${s.p} to ${s.q}` : '');
const num = (/** @type {number} */ x, n = 2) => String(+x.toFixed(n));
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'scale') return `The length goes from $${num(s.q - s.p)}$ to $${num(s.t * (s.q - s.p), 3)}$. The area under $\\tfrac1x$ stays $\\log\\tfrac{${num(s.q)}}{${num(s.p)}}=${Math.log(s.q / s.p).toFixed(3)}$.`;
  if (mode === 'affine') { const v = three(s); return `For $g(x)=${s.s === 1 ? '' : num(s.s)}x${s.r ? `${s.r > 0 ? '+' : '-'}${num(Math.abs(s.r))}` : ''}$, the left measure of $B$ is $1$, of $gB$ it is $${num(v.gB)}$, and of $Bg$ it is $${num(v.Bg)}$.`; }
  if (mode === 'dual') { const k = members(s).length, l = support(s); return `The set has $${k}$ ${k === 1 ? 'element' : 'elements'}. The transform is not $0$ at $${l}$ ${l === 1 ? 'place' : 'places'}. The product is $${k * l}$.`; }
  const e = exits(s); return `${s.g === 1 ? 'Grid $\\mathbb Z^2$' : 'Free group $F_2$'}: $${e.size}$ ${e.size === 1 ? 'element' : 'elements'}, $${e.out}$ steps lead out. That is $${ratio(s).toFixed(2)}$ per element.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  scale: [
    {
      goal: 'Choose the interval so that the area under $\\tfrac1x$ is $\\log3\\approx1.099$.',
      check: (s) => Math.abs(s.q - 3 * s.p) < 1e-9 || `it is $${Math.log(s.q / s.p).toFixed(3)}$.`,
      why: 'Only the quotient of the ends matters: $q=3p$. For the group with multiplication, all these intervals have the same size.',
      hint: 'The area is $\\log\\tfrac qp$.',
    },
    {
      goal: 'Move the interval to one twice as long that has no common inner point with the first.',
      check: (s) => (s.t !== 2 ? 'the length is not doubled.' : 2 * s.p >= s.q || 'they overlap.'),
      why: 'With $t=2$ the length doubles, and the two are apart if $q\\le2p$. The areas are the same.',
      hint: 'Take $t=2$ and a short interval.',
    },
    {
      goal: 'Choose $t$ so that the area changes.',
      impossible: true,
      check: () => 'the area is the same.',
      why: 'The area over $[tp,tq]$ is $\\log\\tfrac{tq}{tp}=\\log\\tfrac qp$. The factor $t$ cancels.',
    },
  ],
  affine: [
    {
      goal: 'Choose $g$ so that $Bg$ has twice the left measure of $B$.',
      check: (s) => s.s === 0.5 || `it has $${num(three(s).Bg)}$ times the measure.`,
      why: 'The factor is $\\tfrac1s$, so $s=\\tfrac12$. The shift $r$ has no influence.',
      hint: 'Move only $s$ and watch the last number.',
    },
    {
      goal: 'Choose $g$ so that $Bg$ is not $B$, but has the same left measure.',
      check: (s) => (s.s !== 1 ? 'the measure is different.' : s.r !== 0 || 'here $g$ is the identity.'),
      why: 'For $s=1$ the region is only slanted: each horizontal piece moves by $ar$. Its measure stays the same.',
      hint: 'Take $s=1$.',
    },
    {
      goal: 'Choose $g$ so that $gB$ has another left measure than $B$.',
      impossible: true,
      check: () => 'the measure of $gB$ is $1$, too.',
      why: 'The region $gB$ is $s^2$ times as large in the usual sense. But all factors $a$ become $sa$, and the density $\\tfrac1{a^2}$ makes up for it.',
    },
  ],
  dual: [
    {
      goal: 'Choose a set whose transform is not $0$ at exactly $4$ places.',
      check: (s) => support(s) === 4 || `there are $${support(s)}$ places.`,
      why: 'The set $\\{0,4,8\\}$ is a subgroup with $3$ elements. Its transform lives on the $4$ characters that are $1$ on it.',
      hint: 'Try a subgroup.',
    },
    {
      goal: 'Choose a set with at least two elements whose transform is nowhere $0$.',
      check: (s) => (s.m < 2 ? 'the set has only one element.' : support(s) === N || `it is $0$ at $${N - support(s)}$ ${N - support(s) === 1 ? 'place' : 'places'}.`),
      why: 'For example five neighbours: the sum of their values under a character is never $0$, because $5$ and $12$ have no common factor.',
      hint: 'Keep the step $1$ and change the number.',
    },
    {
      goal: 'Make the product of the two numbers smaller than $12$.',
      impossible: true,
      check: (s) => `the product is $${members(s).length * support(s)}$.`,
      why: 'A function on a finite abelian group $G$ and its transform cannot both be concentrated. The product is at least $|G|$. This is an uncertainty principle.',
    },
  ],
  border: [
    {
      goal: 'Find a set with less than $0.5$ steps out per element.',
      check: (s) => ratio(s) < 0.5 || `there are $${ratio(s).toFixed(2)}$ per element.`,
      why: 'In the grid the border grows like the side, but the area grows like its square. So the quotient becomes as small as we like.',
      hint: 'Take the grid and a large square.',
    },
    {
      goal: 'In the free group, get below $2.1$ steps out per element.',
      check: (s) => (s.g !== 2 ? 'take group $2$.' : ratio(s) < 2.1 || `there are $${ratio(s).toFixed(2)}$ per element.`),
      why: 'The quotient goes down to $2$, but not further. Most elements of the set lie at its border.',
      hint: 'Take a larger set.',
    },
    {
      goal: 'In the free group, get below $2$ steps out per element.',
      impossible: true,
      check: (s) => (s.g !== 2 ? 'take group $2$.' : `there are more than $2$ per element.`),
      why: 'A finite set $A$ in a tree has at most $|A|-1$ edges inside. Each element has $4$ steps, so at least $4|A|-2(|A|-1)=2|A|+2$ of them lead out. This holds for every finite set.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------
const TITLES = { scale: '', affine: '', dual: '', border: 'a finite set and the steps out of it' };
const range = (/** @type {number} */ n) => Array.from({ length: n + 1 }, (_, i) => i / n);
/**
 * The figure in a w×h px frame, in the form js/figures/panels.mjs draws.
 * @param {Mode} mode @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: import('./chart-scene.mjs').Measure }} [opts]
 */
export function scene(mode, s, w, h, { measure } = {}) {
  const fig = chartScene(CHARTS[mode].map((c) => ({ ...c, title: TITLES[mode] || c.title })), w, h, measure), { curve, mark, strokes, px } = fig;
  const DASH = ';stroke-dasharray:5 4';
  /** Round spots. @param {string} id @param {V[]} at @param {string} color @param {number} size */
  const spots = (id, at, color, size) => strokes.push({ id, chart: 0, css: `stroke:var(--${color});stroke-width:${size};stroke-linecap:round`, d: at.map((z) => { const p = px(0, z); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}L${(p[0] + 0.1).toFixed(1)},${p[1].toFixed(1)}`; }).join('') });
  /** Many separate lines as one stroke. @param {string} id @param {[V, V][]} pairs @param {string} css */
  const lines = (id, pairs, css) => strokes.push({ id, chart: 0, css, d: pairs.map(([a, b]) => { const p = px(0, a), q = px(0, b); return `M${p[0].toFixed(1)},${p[1].toFixed(1)}L${q[0].toFixed(1)},${q[1].toFixed(1)}`; }).join('') });
  /** Closed polygons as one stroke. @param {string} id @param {V[][]} all @param {string} css */
  const loops = (id, all, css) => strokes.push({ id, chart: 0, css, d: all.filter((zs) => zs.length > 2).map((zs) => `${zs.map((z, i) => { const p = px(0, z); return `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`; }).join('')}Z`).join('') });
  /** @type {{ id: string, text: string, color: string, at: V[] }[]} */
  const said = [];
  const wash = (/** @type {string} */ c) => `stroke:var(--${c});stroke-width:2;fill:color-mix(in srgb, var(--${c}) 24%, transparent)`;
  if (mode === 'scale') {
    const under = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {V[]} */ ([[x, 0], ...range(40).map((u) => /** @type {V} */ ([x + (y - x) * u, 1 / (x + (y - x) * u)])), [y, 0]]);
    loops('new', [under(s.t * s.p, s.t * s.q)], wash('green')); loops('old', [under(s.p, s.q)], wash('yellow'));
    curve('graph', 0, range(200).map((u) => { const x = 0.239 * (8.2 / 0.239) ** u; return /** @type {V} */ ([x, Math.min(4.2, 1 / x)]); }), 'stroke:var(--blue);stroke-width:2.5', false);
    mark('p', '', 'yellow', 0, [[s.p, 0]]); mark('q', '', 'yellow', 0, [[s.q, 0]]);
  } else if (mode === 'affine') {
    const { b: [b0, b1], a: [a0, a1] } = BOX, corners = /** @type {V[]} */ ([[b0, a0], [b1, a0], [b1, a1], [b0, a1]]), gB = corners.map((z) => left(s, z)), Bg = corners.map((z) => right(s, z));
    loops('gB', [gB], wash('green')); loops('Bg', [Bg], wash('pink')); loops('B', [corners], wash('yellow'));
    said.push({ id: 'n-gB', text: 'gB', color: 'green', at: gB }, { id: 'n-Bg', text: 'Bg', color: 'pink', at: Bg }, { id: 'n-B', text: 'B', color: 'yellow', at: corners });
  } else if (mode === 'dual') {
    const A = members(s), F = transform(s), stems = (/** @type {string} */ id, /** @type {number} */ k, /** @type {number[]} */ ys, /** @type {string} */ c) => { strokes.push({ id, chart: k, css: `stroke:var(--${c});stroke-width:3`, d: ys.map((y, i) => { const a = px(k, [i, 0]), b = px(k, [i, y]); return y > 1e-9 ? `M${a[0].toFixed(1)},${a[1].toFixed(1)}L${b[0].toFixed(1)},${b[1].toFixed(1)}` : ''; }).join('') }); strokes.push({ id: `${id}-dots`, chart: k, css: `stroke:var(--${c});stroke-width:8;stroke-linecap:round`, d: ys.map((y, i) => { const b = px(k, [i, y > 1e-9 ? y : 0]); return `M${b[0].toFixed(1)},${b[1].toFixed(1)}l0.1,0`; }).join('') }); };
    stems('set', 0, Array.from({ length: N }, (_, i) => (A.includes(i) ? 1 : 0)), 'yellow'); stems('hat', 1, F.map((v) => v / A.length), 'green');
  } else {
    const inside = /** @type {[V, V][]} */ ([]), out = /** @type {[V, V][]} */ ([]), at = /** @type {V[]} */ ([]);
    if (s.g === 1) {
      const c = (/** @type {number} */ i) => i - s.n + 0.5, last = 2 * s.n - 1;
      for (let i = 0; i <= last; i++) for (let j = 0; j <= last; j++) { at.push([c(i), c(j)]); if (i < last) inside.push([[c(i), c(j)], [c(i + 1), c(j)]]); if (j < last) inside.push([[c(i), c(j)], [c(i), c(j + 1)]]); if (!i) out.push([[c(0), c(j)], [c(0) - 0.7, c(j)]]); if (i === last) out.push([[c(i), c(j)], [c(i) + 0.7, c(j)]]); if (!j) out.push([[c(i), c(0)], [c(i), c(0) - 0.7]]); if (j === last) out.push([[c(i), c(j)], [c(i), c(j) + 0.7]]); }
    } else {
      const DIRS = /** @type {V[]} */ ([[1, 0], [0, 1], [-1, 0], [0, -1]]);
      const grow = (/** @type {V} */ z, /** @type {number} */ depth, /** @type {number} */ from, /** @type {number} */ len) => { at.push(z); DIRS.forEach((e, k) => { if (k === from) return; const w = /** @type {V} */ ([z[0] + len * e[0], z[1] + len * e[1]]); if (depth < s.n - 1) { inside.push([z, w]); grow(w, depth + 1, (k + 2) % 4, len / 2); } else out.push([z, [z[0] + 0.75 * len * e[0], z[1] + 0.75 * len * e[1]]]); }); };
      grow([0, 0], 0, -1, 3.4);
    }
    const fine = s.g === 2 && s.n > 4; lines('inside', inside, `stroke:var(--blue);stroke-width:${fine ? 1.2 : 2}`); lines('out', out, `stroke:var(--pink);stroke-width:${fine ? 1 : 2}`); spots('dots', at, 'yellow', s.g === 1 ? 6 : Math.max(2.2, 9 - 1.5 * s.n));
  }
  const out = fig.finish(), size = measure ?? ((/** @type {string} */ t) => /** @type {[number, number]} */ ([8 * t.length, 17]));
  // A name stands beside an edge of its own region, where no edge of the others passes and no other name stands.
  if (said.length) {
    const polys = /** @type {Record<string, V[]>} */ (Object.fromEntries(said.map(({ id, at }) => [id, at.map((z) => px(0, z))])));
    const done = /** @type {{ x: number, y: number, w: number, h: number }[]} */ ([]), c = out.charts[0].plot;
    for (const { id, text, color } of said) {
      const [a, b] = size(text, 14), zs = polys[id]; let best = -Infinity, cx = 0, cy = 0;
      zs.forEach((z, i) => { const w = zs[(i + 1) % 4], len = Math.hypot(w[0] - z[0], w[1] - z[1]) || 1, n = [(w[1] - z[1]) / len, (z[0] - w[0]) / len]; for (const u of [0.5, 0.25, 0.75, 0.1, 0.9]) for (const side of [1, -1]) {
        const off = side * (4 + (Math.abs(n[0]) * a + Math.abs(n[1]) * b) / 2), x = z[0] + (w[0] - z[0]) * u + off * n[0], y = z[1] + (w[1] - z[1]) * u + off * n[1];
        let room = Math.min(x - a / 2 - c.x, c.x + c.w - x - a / 2, y - b / 2 - c.y, c.y + c.h - y - b / 2);
        for (const o of done) room = Math.min(room, Math.max(Math.abs(x - o.x - o.w / 2) - (a + o.w) / 2, Math.abs(y - o.y - o.h / 2) - (b + o.h) / 2));
        for (const q of Object.values(polys)) q.forEach((v, k) => { const e = q[(k + 1) % 4]; for (let t = 0; t <= 1.0001; t += 0.02) room = Math.min(room, Math.max(Math.abs(v[0] + (e[0] - v[0]) * t - x) - a / 2, Math.abs(v[1] + (e[1] - v[1]) * t - y) - b / 2)); });
        const score = Math.min(room, 3) - (i === 2 ? 0 : 0.3) - (side === -1 ? 0 : 0.2) - Math.abs(u - 0.5) * 0.2; if (score > best) { best = score; cx = x; cy = y; }
      } });
      const box = { x: cx - a / 2, y: cy - b / 2, w: a, h: b }; done.push(box); out.labels.push({ id, text, color, cx, cy, box, ok: true });
    }
  }
  if (mode === 'border') for (const c of out.charts) { c.spines = []; c.ticks = []; c.tickLabels = []; } // a picture, not a plot: no axes
  return out;
}
