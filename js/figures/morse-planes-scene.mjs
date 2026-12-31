// ABOUTME: The figures of the page on Morse theory: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/morse-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { num } from './plane-scene.mjs';
import { arrow } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

const PI = Math.PI, span = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const mod = (/** @type {number} */ x, m = 1) => ((x % m) + m) % m;
/** The gradient of a function. @param {(x: number, y: number) => number} f @param {Pt} z @returns {Pt} */
export const slope = (f, [x, y], h = 1e-4) => [(f(x + h, y) - f(x - h, y)) / (2 * h), (f(x, y + h) - f(x, y - h)) / (2 * h)];
/** The second derivatives fxx, fxy, fyy. @param {(x: number, y: number) => number} f @param {Pt} z */
export const second = (f, [x, y], h = 1e-3) => [(f(x + h, y) - 2 * f(x, y) + f(x - h, y)) / (h * h), (f(x + h, y + h) - f(x + h, y - h) - f(x - h, y + h) + f(x - h, y - h)) / (4 * h * h), (f(x, y + h) - 2 * f(x, y) + f(x, y - h)) / (h * h)];
/** The eigenvalues of ((a, b), (b, c)) and a direction for the smaller one. @param {number[]} H @returns {{ low: number, high: number, dir: Pt }} */
export function eigen([a, b, c]) { const m = (a + c) / 2, r = Math.hypot((a - c) / 2, b), t = 0.5 * Math.atan2(2 * b, a - c) + PI / 2; return { low: m - r, high: m + r, dir: [Math.cos(t), Math.sin(t)] }; }
/** The number of negative eigenvalues, or −1 if 0 is an eigenvalue. @param {number[]} H */
export const index = (H) => { const { low, high } = eigen(H); return Math.abs(low) < 1e-6 || Math.abs(high) < 1e-6 ? -1 : (low < 0 ? 1 : 0) + (high < 0 ? 1 : 0); };
/** The part of the box |x| ≤ w, |y| ≤ h where the form is negative, as polygons. @param {number[]} H @param {number} w @param {number} h @returns {Pt[][]} */
export function negative([a, b, c], w, h) {
  const val = (/** @type {number} */ t) => a * Math.cos(t) ** 2 + 2 * b * Math.cos(t) * Math.sin(t) + c * Math.sin(t) ** 2, edge = (/** @type {number} */ t) => { const x = Math.cos(t), y = Math.sin(t), r = Math.min(w / (Math.abs(x) || 1e-9), h / (Math.abs(y) || 1e-9)); return /** @type {Pt} */ ([r * x, r * y]); };
  const { low, high, dir } = eigen([a, b, c]); if (low >= -1e-9) return []; const m = Math.atan2(dir[1], dir[0]), half = high <= 0 ? PI / 2 : Math.atan(Math.sqrt(-low / high)), k = Math.atan2(h, w), cut = [k, PI - k, PI + k, 2 * PI - k, 2 * PI + k, 3 * PI - k, 3 * PI + k, 4 * PI - k];
  return [0, PI].map((s) => { const p = mod(m + s, 2 * PI) + 2 * PI, from = p - half, to = p + half; return /** @type {Pt[]} */ ([[0, 0], edge(from), ...[...cut, ...cut.map((q) => q + 2 * PI)].filter((q) => q > from && q < to).sort((x, y) => x - y).filter((q, i, Q) => !i || q - Q[i - 1] > 1e-9).map(edge), edge(to)]); }).filter((s) => val(m) < 0 && s.length);
}
/** Newton's method for a critical point. @param {(x: number, y: number) => number} f @param {Pt} z @returns {Pt} */
export function critical(f, z) { for (let i = 0; i < 40; i++) { const g = slope(f, z), [a, b, c] = second(f, z), D = a * c - b * b; z = [z[0] - (c * g[0] - b * g[1]) / D, z[1] - (a * g[1] - b * g[0]) / D]; } return z; }
/** The landscape: two valleys, two passes and a hill in the middle. @param {number} x @param {number} y */
export const land = (x, y) => (x * x + y * y - 1) ** 2 - 0.3 * (x * x - y * y) + 0.08 * x + 0.12 * y;
/** Its critical points in the order of their heights. */
export const SPOTS = /** @type {{ k: string, z: Pt, h: number, i: number }[]} */ (/** @type {[string, Pt][]} */ ([['A', [-1.07, 0]], ['B', [1.05, 0]], ['s', [0, -0.95]], ['t', [0, 0.9]], ['m', [0, 0]]]).map(([k, z]) => { const p = critical(land, z); return { k, z: p, h: land(...p), i: index(second(land, p)) }; }));
/** The number of lakes and islands if the water stands at the height c. @param {number} c */
export const flood = (c) => { const on = (/** @type {string} */ k) => (/** @type {any} */ (SPOTS.find((s) => s.k === k)).h < c ? 1 : 0); return { lakes: on('A') + on('B') - on('s'), islands: on('t') - on('m') }; };
/** The curves f = c in a box, as chains of points (marching squares). @param {(x: number, y: number) => number} f @param {number} c @param {number[]} box  x0, x1, y0, y1 @param {number} n @returns {Pt[][]} */
export function contour(f, c, [x0, x1, y0, y1], n = 44) {
  const X = span(x0, x1, n), Y = span(y0, y1, n), v = X.map((x) => Y.map((y) => f(x, y) - c || 1e-12)), next = /** @type {Map<string, { z: Pt, to: string[] }>} */ (new Map());
  const at = (/** @type {number} */ i, /** @type {number} */ j, /** @type {number} */ d) => { const a = v[i][j], b = d ? v[i][j + 1] : v[i + 1][j]; if (a * b >= 0) return ''; const k = `${i},${j},${d}`, t = a / (a - b); if (!next.has(k)) next.set(k, { z: d ? [X[i], Y[j] + t * (Y[j + 1] - Y[j])] : [X[i] + t * (X[i + 1] - X[i]), Y[j]], to: [] }); return k; };
  const join = (/** @type {string} */ a, /** @type {string} */ b) => { next.get(a)?.to.push(b); next.get(b)?.to.push(a); };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const e = [at(i, j, 0), at(i + 1, j, 1), at(i, j + 1, 0), at(i, j, 1)], on = e.filter(Boolean); if (on.length === 2) join(on[0], on[1]); else if (on.length === 4) { const mid0 = f((X[i] + X[i + 1]) / 2, (Y[j] + Y[j + 1]) / 2) - c; if (mid0 * v[i][j] > 0) { join(e[0], e[1]); join(e[2], e[3]); } else { join(e[0], e[3]); join(e[1], e[2]); } } }
  const out = /** @type {Pt[][]} */ ([]), seen = new Set(), walk = (/** @type {string} */ k) => { const run = /** @type {Pt[]} */ ([]), first = k; while (k && !seen.has(k)) { seen.add(k); const p = /** @type {{ z: Pt, to: string[] }} */ (next.get(k)); run.push(p.z); k = p.to.find((q) => !seen.has(q)) ?? (p.to.includes(first) && run.length > 2 ? first : ''); if (k === first) { run.push(/** @type {any} */ (next.get(first)).z); break; } } if (run.length > 1) out.push(run); };
  for (const [k, p] of next) if (p.to.length === 1) walk(k); for (const k of next.keys()) if (!seen.has(k)) walk(k); return out;
}
/** The rows of the region f ≤ c in a box as rectangles x, y, width, height. @param {(x: number, y: number) => number} f @param {number} c @param {number[]} box @param {number} n @returns {number[][]} */
export function region(f, c, [x0, x1, y0, y1], n = 44) { const out = [], h = (y1 - y0) / n, cut = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ y) => { for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (f(m, y) <= c === f(a, y) <= c) a = m; else b = m; } return (a + b) / 2; }; for (let j = 0; j < n; j++) { const y = y0 + (j + 0.5) * h; let s = f(x0, y) <= c ? x0 : NaN; for (let i = 1; i <= n; i++) { const a = x0 + ((x1 - x0) * (i - 1)) / n, b = x0 + ((x1 - x0) * i) / n, p = f(a, y) <= c, q = f(b, y) <= c; if (p !== q) { const m = cut(a, b, y); if (q) s = m; else out.push([s, y - h / 2, m - s, h]); } } if (f(x1, y) <= c) out.push([s, y - h / 2, x1 - s, h]); } return out; }
/** The height on a standing torus, for the angles 2πx and 2πy; t tilts the torus. @param {number} t */
export const ring = (t = 0) => (/** @type {number} */ x, /** @type {number} */ y) => -(2 + Math.cos(2 * PI * y)) * Math.cos(2 * PI * x) + 0.15 * t * Math.sin(2 * PI * y);
/** The path of steepest descent (s = −1) or ascent (s = 1) from a point. @param {(x: number, y: number) => number} f @param {Pt} z @param {number} s @param {number} step @param {number} n @param {number} rate  shorter steps where the slope is small @returns {Pt[]} */
export function fall(f, z, s, step, n = 900, rate = 0.06) { const out = [z], dir = (/** @type {Pt} */ p) => { const g = slope(f, p), m = Math.hypot(...g); return { m, d: /** @type {Pt} */ ([(s * g[0]) / (m || 1), (s * g[1]) / (m || 1)]) }; }; for (let i = 0; i < n; i++) { const a = dir(z); if (a.m < 0.004) break; const h = Math.min(step, a.m * rate), b = dir([z[0] + (h / 2) * a.d[0], z[1] + (h / 2) * a.d[1]]); z = [z[0] + h * b.d[0], z[1] + h * b.d[1]]; out.push(z); } return out; }
/** The critical points of the tilted torus: minimum, lower saddle, upper saddle, maximum. @param {number} t @returns {Pt[]} */
export const PEAKS = (t) => /** @type {Pt[]} */ ([[0, 0], [0, 0.5], [0.5, 0.5], [0.5, 0]]).map((z) => critical(ring(t), z));
/** The two lines of descent from the upper (k = 2) or lower (k = 1) saddle, and where they end: 0 is the minimum, 1 the lower saddle. @param {number} t @param {number} k */
export function descents(t, k) { const f = ring(t), P = PEAKS(t), p = P[k], { dir } = eigen(second(f, p)); return [1, -1].map((s) => { const path = [p, ...fall(f, [p[0] + 0.004 * s * dir[0], p[1] + 0.004 * s * dir[1]], -1, 0.006, 900, 0.003)], e = path[path.length - 1], near = [0, 1].map((j) => Math.hypot(mod(e[0] - P[j][0] + 0.5) - 0.5, mod(e[1] - P[j][1] + 0.5) - 0.5)); return { path, end: near[0] < near[1] ? 0 : 1 }; }); }
/** A disk with two bands at the places 0 to 7 of its boundary: the number of boundary circles. A straight band joins its sides crosswise. @param {number[][]} E @param {boolean[]} twist */
export function rims(E, twist) {
  const at = E.flatMap(([a, b], i) => [{ s: a, i, e: 0 }, { s: b, i, e: 1 }]).sort((x, y) => x.s - y.s), key = (/** @type {number} */ i, /** @type {number} */ e, /** @type {number} */ side) => 4 * i + 2 * e + side, arc = /** @type {number[]} */ ([]), over = /** @type {number[]} */ ([]);
  at.forEach((p, n) => { const q = at[(n + 1) % at.length], a = key(p.i, p.e, 1), b = key(q.i, q.e, 0); arc[a] = b; arc[b] = a; }); E.forEach((_, i) => { for (const s of [0, 1]) { const a = key(i, 0, s), b = key(i, 1, twist[i] ? s : 1 - s); over[a] = b; over[b] = a; } });
  const seen = new Set(); let n = 0; for (let k = 0; k < 4 * E.length; k++) { if (seen.has(k)) continue; n++; let j = k; do { seen.add(j); j = arc[j]; seen.add(j); j = over[j]; } while (j !== k); } return n;
}
/** The closed surface after all boundary circles are closed with disks. @param {number} b @param {boolean} flat  no band is twisted */
export const surface = (b, flat) => (flat ? (b === 3 ? 'sphere' : 'torus') : b === 1 ? 'Klein bottle' : 'projective plane');
/** The minima and maxima of a cyclic list of heights; a flat piece counts once. @param {number[]} h @returns {{ min: number, max: number }} */
export function turns(h) { const d = h.map((x, i) => Math.sign(h[(i + 1) % h.length] - x)).filter(Boolean); let min = 0, max = 0; d.forEach((s, i) => { const n = d[(i + 1) % d.length]; if (s < 0 && n > 0) min++; if (s > 0 && n < 0) max++; }); return { min, max }; }
/** The critical points of x⁴/4 − tx²/2 + sx in increasing order, with their multiplicity. @param {number} s @param {number} t @returns {{ x: number, m: number }[]} */
export function wells(s, t) { if (!s && !t) return [{ x: 0, m: 3 }]; const D = 4 * t ** 3 - 27 * s * s; if (Math.abs(D) < 1e-9) { const a = (3 * s) / (2 * t); return [{ x: a, m: 2 }, { x: -2 * a, m: 1 }].sort((p, q) => p.x - q.x); } if (D < 0) { const r = Math.sqrt((s * s) / 4 - t ** 3 / 27); return [{ x: Math.cbrt(-s / 2 + r) + Math.cbrt(-s / 2 - r), m: 1 }]; } const r = 2 * Math.sqrt(t / 3), a = Math.acos((-3 * s) / (t * r)) / 3; return [0, 1, 2].map((k) => ({ x: r * Math.cos(a - (2 * PI * k) / 3), m: 1 })).sort((p, q) => p.x - q.x); }
/** The value of this function. @param {number} s @param {number} t @param {number} x */
export const well = (s, t, x) => x ** 4 / 4 - (t * x * x) / 2 + s * x;

/** A chart in a plane of pixels: the box from (l, b) with the size w × h shows x0 ≤ x ≤ x1 and y0 ≤ y ≤ y1. @param {any} P @param {number[]} box @param {Pt} X @param {Pt} Y */
function chart(P, [l, b, w, h], [x0, x1], [y0, y1]) {
  const at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([l + ((x - x0) / (x1 - x0)) * w, b + ((y - y0) / (y1 - y0)) * h]);
  const cut = (/** @type {Pt} */ [x, y], /** @type {Pt} */ [u, v]) => { const c = v > y1 ? y1 : v < y0 ? y0 : v, t = Math.abs(v - y) < 1e-12 ? 0 : (c - y) / (v - y); return at(x + t * (u - x), c); };
  return {
    at,
    /** The frame with the numbers xs below it and ys on its left. @param {number[]} xs @param {number[]} ys */
    frame(xs, ys) { P.path(corners(l, b, w, h), { close: 1, fill: 'var(--inset)', stroke: paint('line') }); for (const x of xs) { P.path([at(x, y0), at(x, y1)], { stroke: paint(x ? 'line' : 'mute'), 'stroke-width': x ? 0.7 : 1 }); P.text([at(x, y0)[0], b], num(x), { ...mid('mute'), 'font-size': 12 }, 0, 14); } for (const y of ys) { P.path([at(x0, y), at(x1, y)], { stroke: paint(y ? 'line' : 'mute'), 'stroke-width': y ? 0.7 : 1 }); P.text([l, at(x0, y)[1]], num(y), { ...mid('mute'), 'font-size': 12 }, num(y).length > 3 ? -20 : -12, 4); } },
    /** The graph of f, cut off at the frame. @param {(x: number) => number} f @param {any} style @param {Pt} [part] */
    graph(f, style, [a, c] = [x0, x1]) { const Z = span(a, c, 480).map((x) => /** @type {Pt} */ ([x, f(x)])), ok = (/** @type {Pt} */ z) => z[1] >= y0 - 1e-9 && z[1] <= y1 + 1e-9; /** @type {Pt[]} */ let run = []; Z.forEach((z, i) => { if (ok(z)) { if (!run.length && i && !ok(Z[i - 1])) run.push(cut(z, Z[i - 1])); run.push(at(...z)); } else { if (run.length) run.push(cut(Z[i - 1], z)); if (run.length > 1) P.path(run, style); run = []; } }); if (run.length > 1) P.path(run, style); },
    /** The area between the graph of f and the axis over [a, c]. @param {(x: number) => number} f @param {Pt} part @param {any} style */
    area(f, [a, c], style) { P.path([at(a, 0), ...span(a, c, 240).map((x) => at(x, f(x))), at(c, 0)], { close: 1, ...style }); },
  };
}

const WHITE = { stroke: 'var(--inset)', 'stroke-width': 1.5 }, NUM = { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700 };
const neg = (/** @type {number} */ x) => String(x).replace('-', '−');
/** A sum such as "2x² − y": the coefficients and their names. @param {number[]} c @param {string[]} s */
const sum = (c, s) => { const out = c.map((x, i) => ({ x, s: s[i] })).filter((t) => t.x).map((t, i) => `${t.x < 0 ? (i ? ' − ' : '−') : i ? ' + ' : ''}${Math.abs(t.x) === 1 && t.s ? '' : Math.abs(t.x)}${t.s}`).join(''); return out || '0'; };
/** The frame of a plane. @param {any} P @param {number} w @param {number} h  half width and half height in units */
const frame = (P, w, h) => P.path(corners(-w, -h, 2 * w, 2 * h), { close: 1, fill: 'var(--inset)', stroke: paint('line') });
/** The region f ≤ c with its edge. @param {any} P @param {(x: number, y: number) => number} f @param {number} c @param {number[]} box @param {(z: Pt) => Pt} [at] @param {number} [k] */
function water(P, f, c, box, at = (z) => z, k = 1) { for (const [x, y, w, h] of region(f, c, box)) { const p = at([x, y]); P.cell(p[0], p[1], w * k, h * k, wash('blue', 38)); } for (const run of contour(f, c, box)) P.path(run.map(at), { stroke: paint('blue'), 'stroke-width': 2 }); }
/** Pieces of a path on the torus that lie in the square −¼ ≤ x, y ≤ ¾. @param {Pt[]} z @returns {Pt[][]} */
export function pieces(z) { const out = /** @type {Pt[][]} */ ([]), cell = (/** @type {Pt} */ p) => /** @type {Pt} */ ([Math.floor(p[0] + 0.25), Math.floor(p[1] + 0.25)]); let run = /** @type {Pt[]} */ ([]), c = cell(z[0]); for (let i = 0; i < z.length; i++) { const d = cell(z[i]); if (d[0] !== c[0] || d[1] !== c[1]) { const a = z[i - 1], b = z[i], k = d[0] !== c[0] ? 0 : 1, line = Math.max(c[k], d[k]) - 0.25, t = (line - a[k]) / (b[k] - a[k] || 1), m = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]; run.push([m[0] - c[0], m[1] - c[1]]); out.push(run); run = [[m[0] - d[0], m[1] - d[1]]]; c = d; } run.push([z[i][0] - c[0], z[i][1] - c[1]]); } out.push(run); return out.filter((r) => r.length > 1); }

/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

export const FIGURES = {
  // Flood a landscape.
  lakes: {
    height: 300, last: 250,
    desc: 'A map of a landscape with two valleys A and B, two passes s and t between them, and a hill m in the middle. Blue water covers everything below the chosen level.',
    draw(fig) {
      const U = 80, W = 142 / U, H = 126 / U, P = fig.plane(152, 140, U, W, H), S = slider(fig, 'mo-c', 0, () => change()), change = () => { goals.update(); draw(); }, c = () => S.v / 10, F = () => flood(c());
      function draw() {
        S.show(neg(c())); fig.clear(); frame(P, W, H); for (const h of [-0.2, 0, 0.3, 0.6, 0.9, 1.5, 2.5]) for (const run of contour(land, h, [-W, W, -H, H])) P.path(run, { stroke: paint('line'), 'stroke-width': 1 }); water(P, land, c(), [-W, W, -H, H]);
        for (const s of SPOTS) { P.dot(s.z, 5, paint(['green', 'yellow', 'pink'][s.i]), WHITE); P.text(s.z, s.k, { ...NUM, fill: 'var(--ink)', class: 'halo' }, 14, 5); }
        const l = lines(fig, 312), f = F(), low = SPOTS.filter((s) => s.h < c()); l(48, `level c = ${neg(c())}`, bold('blue')); l(72, low.length ? `below it: ${low.map((s) => s.k).join(', ')}` : 'below it: no critical point'); l(120, f.lakes === 1 ? '1 lake' : `${f.lakes} lakes`, BOLD); l(144, f.islands ? '1 island' : 'no island', BOLD); l(192, 'green: bottom of a valley', { ...START, ...mid('green') }); l(216, 'yellow: pass', { ...START, ...mid('yellow') }); l(240, 'pink: top of the hill', { ...START, ...mid('pink') });
      }
      const start = () => { S.v = 0; };
      const goals = fig.goals({
        state: () => [S.v],
        targets: [
          { goal: 'Make one lake with an island.', setup: start, check: () => (F().islands ? true : F().lakes === 1 ? 'the lake has no island.' : `there are $${F().lakes}$ lakes.`), hint: 'The water must reach both passes, but not the top of the hill.', why: 'At the first pass $s$ the two lakes become one lake. At the second pass $t$ the water meets itself, and a loop around the hill is closed.' },
          { goal: 'Make one lake without an island that covers both valleys. The water must not cover the hill.', setup: start, check: () => (c() > SPOTS[4].h ? 'the hill is under water.' : F().lakes !== 1 ? `there are $${F().lakes}$ lakes.` : SPOTS.some((s) => s.k === 'B' && s.h >= c()) ? 'the valley $B$ is still dry.' : !F().islands || 'the lake has an island.'), hint: 'The level must lie between the two passes.', why: 'Between the heights of the two passes the lake has the shape of a bent strip. It can be contracted to a point, so for topology it is the same as a single small lake.' },
          { goal: 'Make two lakes and an island at the same time.', setup: start, impossible: true, check: () => `there ${F().lakes === 1 ? 'is $1$ lake' : `are $${F().lakes}$ lakes`} and ${F().islands ? 'an' : 'no'} island.`, why: 'The island appears at the higher pass. At this moment the water has already covered the lower pass, and so there is only one lake.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The index of a quadratic form.
  form: {
    height: 300, last: 250,
    desc: 'The level curves of a quadratic form in two variables. In the blue region the form is negative.',
    draw(fig) {
      const U = 60, W = 142 / U, H = 126 / U, P = fig.plane(152, 140, U, W, H), S = ['a', 'b', 'c'].map((s, i) => slider(fig, `mo-f${s}`, [2, 1, 1][i], () => change())), change = () => { goals.update(); draw(); }, h = () => S.map((s) => s.v), I = () => index(h()), f = (/** @type {number} */ x, /** @type {number} */ y) => h()[0] * x * x + 2 * h()[1] * x * y + h()[2] * y * y;
      function draw() {
        S.forEach((s) => s.show(num(s.v))); fig.clear(); frame(P, W, H); const box = [-W, W, -H, H]; if (h().some(Boolean)) { for (const s of negative(h(), W, H)) P.path(s, { close: 1, fill: wash('blue', 26), stroke: 'none' }); for (const v of [-9, -5, -2, -0.5, 0.5, 2, 5, 9]) for (const run of contour(f, v, box)) P.path(run, { stroke: paint(v < 0 ? 'blue' : 'yellow'), 'stroke-width': 1.5 }); } P.dot([0, 0], 5, paint('pink'), WHITE);
        const l = lines(fig, 312), [a, b, c] = h(), e = eigen(h()), D = a * c - b * b, r = (/** @type {number} */ x) => neg(+x.toFixed(2) + 0); l(48, `f = ${sum([a, 2 * b, c], ['x²', 'xy', 'y²'])}`, BOLD); l(84, `ac − b² = ${neg(D)}`); l(108, `eigenvalues: ${r(e.low)} and ${r(e.high)}`); l(144, I() < 0 ? 'degenerate' : `index ${I()}`, bold('pink')); l(168, I() < 0 ? 'an eigenvalue is 0' : ['a minimum', 'a saddle', 'a maximum'][I()]); l(216, 'yellow: f is positive', { ...START, ...mid('yellow') }); l(240, 'blue: f is negative', { ...START, ...mid('blue') });
      }
      const start = () => { [2, 1, 1].forEach((v, i) => { S[i].v = v; }); };
      const goals = fig.goals({
        state: h,
        targets: [
          { goal: 'Make a form with the index $1$ and with $a=c=1$.', setup: start, check: () => (S[0].v !== 1 || S[2].v !== 1 ? 'take $a=c=1$.' : I() === 1 || (I() < 0 ? 'the form is degenerate.' : `the index is $${I()}$.`)), hint: 'The two eigenvalues must have different signs. Their product is $ac-b^2$.', why: 'On both axes the form is positive. But on the line $y=-x$ or $y=x$ it is negative, if $|b|\\gt1$. So the diagonal entries do not decide the index.' },
          { goal: 'Make a degenerate form with $b=2$.', setup: start, check: () => (S[1].v !== 2 ? 'take $b=2$.' : I() < 0 || `the form is not degenerate, its index is $${I()}$.`), hint: 'The number $ac-b^2$ must be $0$.', why: 'For $ac=4$ the form is $\\pm$ a square of a linear function. It vanishes on a whole line, so the critical point is not isolated.' },
          { goal: 'Make a form with the index $1$ and with $ac-b^2\\gt0$.', setup: start, impossible: true, check: () => (S[0].v * S[2].v - S[1].v ** 2 <= 0 ? '$ac-b^2$ is not positive.' : `the index is $${I()}$.`), why: 'The number $ac-b^2$ is the determinant, the product of the two eigenvalues. If it is positive, then both eigenvalues have the same sign, and the index is $0$ or $2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Sublevel sets of the height on a torus.
  torus: {
    height: 300, last: 250,
    desc: 'A torus as a square with glued sides. Blue is the part of the torus below the chosen height. The four critical points are marked with their index.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 126, 126, true), S = slider(fig, 'mo-h', -4, () => change()), change = () => { goals.update(); draw(); }, c = () => S.v / 2, f = ring(0), k = 224, at = (/** @type {Pt} */ z) => /** @type {Pt} */ ([(z[0] - 0.25) * k, (z[1] - 0.25) * k]), PTS = /** @type {[Pt, number, number][]} */ ([[[0, 0], 0, -3], [[0, 0.5], 1, -1], [[0.5, 0.5], 1, 1], [[0.5, 0], 2, 3]]), low = () => PTS.filter((p) => p[2] < c()), crit = () => PTS.some((p) => p[2] === c()), b = () => [low().length ? 1 : 0, low().filter((p) => p[1] === 1).length, low().length === 4 ? 1 : 0];
      function draw() {
        S.show(neg(c())); fig.clear(); P.path(corners(-112, -112, k, k), { close: 1, fill: 'var(--inset)', stroke: paint('mute'), 'stroke-width': 1.5 }); water(P, f, c(), [-0.25, 0.75, -0.25, 0.75], at, k); for (const [z, i] of PTS) { P.dot(at(z), 11, paint(['green', 'yellow', 'pink'][i]), WHITE); P.text(at(z), String(i), { ...NUM, fill: 'var(--on-accent)', 'pointer-events': 'none' }, 0, 5); }
        const l = lines(fig, 300), n = low().length; l(48, `height c = ${neg(c())}`, bold('blue')); l(84, 'the part below c is'); l(108, crit() ? 'at a critical height' : ['empty', 'a disk', 'a ring', 'the torus without a disk', 'the whole torus'][n], BOLD); if (!crit()) { l(144, `pieces: ${b()[0]}`); l(168, `independent loops: ${b()[1]}`); } l(204, 'numbers: index', START); l(228, 'opposite sides are glued');
      }
      const start = () => { S.v = -4; };
      const goals = fig.goals({
        state: () => [S.v],
        targets: [
          { goal: 'Make the blue part a ring.', setup: start, check: () => (crit() ? 'this height is critical.' : low().length === 2 || 'it has a different shape.'), hint: 'The water must have passed exactly one critical point of index $1$.', why: 'At the height $-1$ a band has been attached to the disk. Its two ends are glued to the same disk, so a loop has formed.' },
          { goal: 'Make a blue part with two independent loops that is not the whole torus.', setup: start, check: () => (crit() ? 'this height is critical.' : low().length === 3 || (low().length === 4 ? 'this is the whole torus.' : `there ${b()[1] === 1 ? 'is one loop' : 'is no loop'}.`)), hint: 'Two bands are needed, but not yet the last piece.', why: 'Between the heights $1$ and $3$ the blue part is the torus without a disk. The last critical point has the index $2$: there a disk closes the hole.' },
          { goal: 'Make a blue part with two pieces.', setup: start, impossible: true, check: () => (low().length || crit() ? 'there is one piece.' : 'the blue part is empty.'), why: 'Each piece is compact, so the height has a minimum on it, and this is a critical point of index $0$. Our function has only one such point.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Attach two bands to a disk.
  bands: {
    height: 300, last: 250,
    desc: 'A disk with two bands. The ends of each band can be moved around the edge of the disk, and each band can be straight or twisted.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), R = 50; let E = [[0, 2], [4, 6]], tw = [false, false]; const change = () => { goals.update(); draw(); }, shows = [0, 1].map((i) => fig.choice(`mo-t${i + 1}`, () => (tw[i] ? '1' : '0'), (/** @type {string} */ v) => { tw = tw.map((x, j) => (j === i ? v === '1' : x)); change(); })), ang = (/** @type {number} */ s) => ((s + 0.5) * PI) / 4, pt = (/** @type {number} */ a, /** @type {number} */ r) => /** @type {Pt} */ ([r * Math.cos(a), r * Math.sin(a)]), n = () => rims(E, tw), flat = () => !tw[0] && !tw[1], HUE = ['yellow', 'violet'], free = (/** @type {number} */ s) => !E.flat().includes(s);
      function draw() {
        shows.forEach((f) => f()); fig.clear(); frame(P, 142, 126); E.forEach(([a, b], i) => { let A = ang(a), B = ang(b); if (B - A > PI) B -= 2 * PI; if (A - B > PI) B += 2 * PI; const far = 50 + 11 * i + (Math.abs(B - A) > 2.5 ? 6 : 0), mid0 = (/** @type {number} */ u) => pt(A + (B - A) * u, R - 3 + (far - 4) * Math.sin(PI * u) ** 0.7), U = span(0, 1, 40), one = /** @type {Pt[]} */ ([]), two = /** @type {Pt[]} */ ([]); for (const u of U) { const p = mid0(u), q = mid0(Math.min(1, u + 0.01)), o = mid0(Math.max(0, u - 0.01)), d = [q[0] - o[0], q[1] - o[1]], m = Math.hypot(d[0], d[1]) || 1, w = 9 * (tw[i] ? Math.cos(PI * u) : 1); one.push([p[0] - (w * d[1]) / m, p[1] + (w * d[0]) / m]); two.push([p[0] + (w * d[1]) / m, p[1] - (w * d[0]) / m]); }
          for (let j = 0; j < 40; j++) P.path([one[j], one[j + 1], two[j + 1], two[j]], { close: 1, fill: `color-mix(in srgb, var(--${HUE[i]}) 34%, var(--inset))`, stroke: 'none' }); for (const e of [one, two]) P.path(e, { stroke: paint(HUE[i]), 'stroke-width': 2 }); });
        P.dot([0, 0], R, 'color-mix(in srgb, var(--blue) 30%, var(--inset))', { stroke: paint('blue'), 'stroke-width': 2 }); E.forEach((e, i) => e.forEach((s, j) => P.drag(`e${i}${j}`, `end ${j + 1} of band ${i + 1}`, pt(ang(s), R), { step: 1, r: 7, color: paint(HUE[i]), ok: (/** @type {Pt} */ z) => Math.hypot(...z) > 15, say: () => `place ${s + 1} of 8`, by: (/** @type {Pt} */ d) => { let q = s; do q = mod(q + (d[1] || -d[0]), 8); while (!free(q) && q !== s); return pt(ang(q), R); } }, (/** @type {Pt} */ z) => { const q = mod(Math.round((Math.atan2(z[1], z[0]) * 4) / PI - 0.5), 8); if (q === s || !free(q)) return; E = E.map((x, a) => (a === i ? x.map((y, c) => (c === j ? q : y)) : x)); change(); })));
        const l = lines(fig, 312), b = n(); l(48, 'one disk and two bands', BOLD); l(72, 'Euler characteristic: 1 − 2 = −1'); l(108, `boundary circles: ${b}`, bold('blue')); l(144, 'close each of them with a disk:'); l(168, `1 − 2 + ${b} = ${b - 1}`); l(192, `the ${surface(b, flat())}`, bold('green')); l(240, 'drag the ends of the bands');
      }
      const start = () => { E = [[0, 2], [4, 6]]; tw = [false, false]; };
      const goals = fig.goals({
        state: () => [...E.flat(), ...tw],
        targets: [
          { goal: 'Attach the bands so that we get the torus.', setup: start, check: () => (surface(n(), flat()) === 'torus' ? true : `this is the ${surface(n(), flat())}.`), hint: 'Leave both bands straight. Going around the disk, we should meet the bands alternately.', why: 'The ends lie in the order yellow, violet, yellow, violet. There is only one boundary circle, and one more disk closes the surface. These are the pieces that we found with the height function.' },
          { goal: 'Attach the bands so that we get the projective plane.', setup: start, check: () => (surface(n(), flat()) === 'projective plane' ? true : `this is the ${surface(n(), flat())}.`), hint: 'Twist one band, and keep the ends of the bands apart.', why: 'There are two boundary circles, and with two disks the sum is $1-2+2=1$. The simplest way is one twisted band, which gives a Möbius band with one boundary circle, and a straight band beside it, which adds one more circle.' },
          { goal: 'Attach two straight bands so that there are exactly two boundary circles.', setup: start, impossible: true, check: () => (!flat() ? 'a band is twisted.' : `there ${n() === 1 ? 'is one boundary circle' : `are $${n()}$ boundary circles`}.`), why: 'With straight bands the surface is orientable. Closed with $b$ disks it has the Euler characteristic $b-1$, and for a closed orientable surface this number is even. So $b$ is odd.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A function on the circle.
  circle: {
    height: 300, last: 250,
    desc: 'The graph of a function on a circle. The circle is cut open: the left and the right end are the same point. Eight points of the graph can be moved up and down.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), w = 32, first = [0, 2, 3, 1, -3, -1, 1, -1]; let h = [...first]; const change = () => { goals.update(); draw(); }, T = () => turns(h), X = (/** @type {number} */ i) => -128 + w * i, Y = (/** @type {number} */ v) => v * 32;
      function draw() {
        fig.clear(); frame(P, 142, 126); for (let v = -3; v <= 3; v++) P.path([[-128, Y(v)], [128, Y(v)]], { stroke: paint('line'), 'stroke-width': v ? 0.7 : 1.4 }); const all = [...h, h[0]]; for (let i = 0; i < 8; i++) P.path(span(0, 1, 12).map((u) => /** @type {Pt} */ ([X(i + u), Y(all[i] + ((1 - Math.cos(PI * u)) / 2) * (all[i + 1] - all[i]))])), { stroke: paint('blue'), 'stroke-width': 2.5 });
        const kind = (/** @type {number} */ i) => { const v = h[i]; let a = i, b = i, g = 0; do a = mod(a - 1, 8); while (h[a] === v && ++g < 8); if (g >= 8) return 0; do b = mod(b + 1, 8); while (h[b] === v); return h[a] > v && h[b] > v ? -1 : h[a] < v && h[b] < v ? 1 : 0; }; P.dot([X(8), Y(h[0])], 7, paint(kind(0) < 0 ? 'green' : kind(0) > 0 ? 'pink' : 'mute')); h.forEach((v, i) => P.drag(`x${i}`, `point ${i + 1}`, [X(i), Y(v)], { step: 32, vert: true, r: 7, color: paint(kind(i) < 0 ? 'green' : kind(i) > 0 ? 'pink' : 'yellow'), ok: (/** @type {Pt} */ z) => Math.abs(z[1]) <= 96, say: () => `height ${v}` }, (/** @type {Pt} */ z) => { h = h.map((x, j) => (j === i ? Math.round(z[1] / 32) : x)); change(); }));
        const l = lines(fig, 312), t = T(); l(48, 'both ends are the same point'); l(96, `minima (index 0): ${t.min}`, bold('green')); l(120, `maxima (index 1): ${t.max}`, bold('pink')); l(156, t.min ? `difference: ${t.min} − ${t.max} = 0` : 'the function is constant', BOLD); l(192, 'a flat piece counts once'); l(240, 'drag the points up and down');
      }
      const start = () => { h = [...first]; }, now = () => `there ${T().min === 1 ? 'is $1$ minimum' : `are $${T().min}$ minima`} and $${T().max}$ ${T().max === 1 ? 'maximum' : 'maxima'}.`;
      const goals = fig.goals({
        state: () => h,
        targets: [
          { goal: 'Make a function with four minima.', setup: start, check: () => T().min === 4 || now(), hint: 'The points must go up and down alternately.', why: 'Now there are four minima and four maxima, although the circle has only the Betti numbers $1$ and $1$. A function can have more critical points than necessary.' },
          { goal: 'Make a function with only one minimum and one maximum.', setup: start, check: () => (T().min === 1 && T().max === 1 ? true : T().min ? now() : 'the function is constant.'), hint: 'From the lowest point the graph must climb on both sides to the highest point.', why: 'This is the smallest possible number. A function that is not constant has a minimum and a maximum on the circle, because the circle is compact.' },
          { goal: 'Make a function with more maxima than minima.', setup: start, impossible: true, check: () => now(), why: 'If we go once around the circle, then after each maximum the function falls, and it can climb again only after a minimum. So the two kinds alternate, and their numbers are equal.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The boundary of a combination of passes.
  descent: {
    height: 300, last: 250,
    desc: 'The landscape with the lines of steepest descent. From each pass one line goes down to the valley A and one to the valley B. Dashed lines lead from the hill down to the passes.',
    draw(fig) {
      const U = 80, W = 142 / U, H = 126 / U, P = fig.plane(152, 140, U, W, H), Sx = slider(fig, 'mo-x', 1, () => change()), Sy = slider(fig, 'mo-y', 0, () => change()), change = () => { goals.update(); draw(); }, spot = (/** @type {string} */ k) => /** @type {{ k: string, z: Pt, h: number, i: number }} */ (SPOTS.find((s) => s.k === k));
      const down = (/** @type {string} */ k) => { const p = spot(k).z, { dir } = eigen(second(land, p)), s = dir[0] > 0 ? 1 : -1; return [-s, s].map((e) => [p, ...fall(land, [p[0] + 0.03 * e * dir[0], p[1] + 0.03 * e * dir[1]], -1, 0.02, 500)]); }, up = (/** @type {string} */ k) => { const p = spot(k).z, s = k === 's' ? 1 : -1; return [p, ...fall(land, [p[0], p[1] + 0.03 * s], 1, 0.02, 500)]; }, LINES = { s: down('s'), t: down('t') }, UPS = [up('s'), up('t')];
      function draw() {
        Sx.show(num(Sx.v)); Sy.show(num(Sy.v)); fig.clear(); frame(P, W, H); for (const h of [-0.2, 0, 0.3, 0.6, 0.9, 1.5, 2.5]) for (const run of contour(land, h, [-W, W, -H, H])) P.path(run, { stroke: paint('line'), 'stroke-width': 1 }); for (const u of UPS) P.path(u, { stroke: paint('pink'), 'stroke-width': 1.5, 'stroke-dasharray': '4 4' });
        for (const [k, v] of /** @type {['s' | 't', number][]} */ ([['s', Sx.v], ['t', Sy.v]])) { for (const L of LINES[k]) P.path(L, { stroke: paint(v ? 'yellow' : 'mute'), 'stroke-width': v ? 1.5 + Math.abs(v) : 1.5 }); if (v) { const L = LINES[k][1], j = Math.round(L.length * 0.42), a = L[j], b = L[j + 4], g = Math.sign(v), n = Math.hypot(b[0] - a[0], b[1] - a[1]); arrow(P, a, [(g * 0.13 * (b[0] - a[0])) / n, (g * 0.13 * (b[1] - a[1])) / n], paint('yellow')); } }
        for (const s of SPOTS) { P.dot(s.z, 5.5, paint(['green', 'yellow', 'pink'][s.i]), WHITE); P.text(s.z, s.k, { ...NUM, ...mid(['green', 'yellow', 'pink'][s.i]), class: 'halo' }, s.k === 'A' ? -15 : s.k === 's' || s.k === 't' ? 0 : 15, s.k === 's' ? 23 : s.k === 't' ? -11 : 5); }
        const l = lines(fig, 312), n = Sx.v + Sy.v; l(48, 'boundary of a pass: B − A'); l(72, 'boundary of the hill: s − t'); l(120, `u = ${sum([Sx.v, Sy.v], ['s', 't'])}`, bold('yellow')); l(144, `boundary of u = ${n > 0 ? sum([n, -n], ['B', 'A']) : n ? sum([-n, n], ['A', 'B']) : '0'}`, bold(n ? 'ink' : 'green')); if (!n) l(168, Sx.v ? 'u is a cycle' : 'u is 0'); l(204, 'green: index 0', { ...START, ...mid('green') }); l(228, 'yellow: 1, pink: 2');
      }
      const start = () => { Sx.v = 1; Sy.v = 0; };
      const goals = fig.goals({
        state: () => [Sx.v, Sy.v],
        targets: [
          { goal: 'Find a $u$ with the boundary $3B-3A$.', setup: start, check: () => Sx.v + Sy.v === 3 || 'the boundary is a different one.', hint: 'Each pass contributes $B-A$.', why: 'The two valleys differ by a boundary. So in homology $A$ and $B$ are the same class, and $H_0=\\mathbb Z$: the land is connected.' },
          { goal: 'Find a cycle that is not $0$.', setup: start, check: () => (!Sx.v && !Sy.v ? 'this is $0$.' : Sx.v + Sy.v === 0 || 'the boundary is not $0$.'), hint: 'The two contributions must cancel.', why: 'The lines from $A$ over $s$ to $B$ and back over $t$ form a closed loop around the hill.' },
          { goal: 'Find a cycle that is not a multiple of the boundary of the hill.', setup: start, impossible: true, check: () => (Sx.v + Sy.v !== 0 ? 'the boundary is not $0$.' : 'this is a multiple of $s-t$.'), why: 'The cycles are $x(s-t)$, and $s-t$ is the boundary of $m$. So $H_1=0$. This is right, because the whole map is a disk: the hill fills the loop.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Tilt the torus.
  tilt: {
    height: 300, last: 250,
    desc: 'The torus as a square with glued sides, with its four critical points. Yellow lines of descent start at the upper saddle, blue ones at the lower saddle.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 126, 126, true), S = slider(fig, 'mo-i', 0, () => change()), change = () => { goals.update(); draw(); }, k = 224, at = (/** @type {Pt} */ z) => /** @type {Pt} */ ([(z[0] - 0.25) * k, (z[1] - 0.25) * k]), ends = () => descents(S.v, 2).map((d) => d.end), NAME = ['minimum', 'lower saddle', 'upper saddle', 'maximum'];
      function draw() {
        S.show(num(S.v)); fig.clear(); P.path(corners(-112, -112, k, k), { close: 1, fill: 'var(--inset)', stroke: paint('mute'), 'stroke-width': 1.5 }); const f = ring(S.v); for (const h of [-2.5, -1.7, -0.5, 0.5, 1.7, 2.5]) for (const run of contour(f, h, [-0.25, 0.75, -0.25, 0.75])) P.path(run.map(at), { stroke: paint('line'), 'stroke-width': 1 }); for (const [q, h] of /** @type {[number, string][]} */ ([[1, 'blue'], [2, 'yellow']])) for (const d of descents(S.v, q)) for (const run of pieces(d.path)) P.path(run.map(at), { stroke: paint(h), 'stroke-width': 2.5 });
        PEAKS(S.v).forEach((z, i) => { const p = at(/** @type {Pt} */ ([mod(z[0] + 0.25) - 0.25, mod(z[1] + 0.25) - 0.25])); P.dot(p, 11, paint(['green', 'blue', 'yellow', 'pink'][i]), WHITE); P.text(p, String([0, 1, 1, 2][i]), { ...NUM, fill: 'var(--on-accent)', 'pointer-events': 'none' }, 0, 5); });
        const l = lines(fig, 300), e = ends(); l(48, `tilt: ${neg(S.v)}`, BOLD); l(84, 'lines from the upper saddle', bold('yellow')); l(108, e[0] === e[1] ? `both end at the ${NAME[e[0]]}` : `end at the ${NAME[e[0]]} and the ${NAME[e[1]]}`); l(144, 'lines from the lower saddle', bold('blue')); l(168, 'both end at the minimum'); l(204, e.includes(1) ? 'a line joins the two saddles' : 'no line joins the saddles', bold(e.includes(1) ? 'pink' : 'green')); l(240, 'numbers: index');
      }
      const start = (/** @type {number} */ v) => () => { S.v = v; };
      const goals = fig.goals({
        state: () => [S.v],
        targets: [
          { goal: 'Let both lines from the upper saddle end at the minimum.', setup: start(0), check: () => ends().every((e) => !e) || 'they end at the lower saddle.', hint: 'Tilt the torus a little.', why: 'Already the smallest tilt is enough. The lines miss the lower saddle and flow around it to the minimum.' },
          { goal: 'Make a line from one saddle to the other.', setup: start(3), check: () => ends().includes(1) || 'no line joins the two saddles.', hint: 'The torus must stand exactly upright.', why: 'This happens only for one position. Each other tilt destroys the line, so it is an accident that we can avoid.' },
          { goal: 'Make a line of descent from the lower saddle to the upper one.', setup: start(0), impossible: true, check: () => 'the lines from the lower saddle end at the minimum.', why: 'Along a line of descent the height always decreases. So no line can lead from a lower point to a higher one, and it can never return to its start either.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A quadratic form on the sphere and on the projective plane.
  axes: {
    height: 300, last: 262,
    desc: 'The upper half of a sphere, seen from above, with level curves of the function a x squared plus b y squared plus c z squared. Critical points lie on the three axes. Opposite points of the edge are the same point of the projective plane.',
    draw(fig) {
      const R = 104, P = fig.plane(152, 140, 1, 126, 126, true), S = ['a', 'b', 'c'].map((s, i) => slider(fig, `mo-a${s}`, [1, 2, 3][i], () => change())), change = () => { goals.update(); draw(); }, v = () => S.map((s) => s.v), ind = (/** @type {number} */ i) => v().filter((x) => x < v()[i]).length, same = () => new Set(v()).size;
      function draw() {
        S.forEach((s) => s.show(num(s.v))); fig.clear(); P.path(span(0, 2 * PI, 90).map((t) => /** @type {Pt} */ ([R * Math.cos(t), R * Math.sin(t)])), { close: 1, fill: 'var(--inset)', stroke: paint('mute'), 'stroke-width': 1.5 }); const [a, b, c] = v(), f = (/** @type {number} */ x, /** @type {number} */ y) => c + (a - c) * x * x + (b - c) * y * y, lo = Math.min(a, b, c), hi = Math.max(a, b, c);
        if (lo < hi) for (let i = 1; i < 10; i++) for (const run of contour(f, lo + ((hi - lo) * i) / 10 + 0.001, [-1, 1, -1, 1], 60)) { let r = /** @type {Pt[]} */ ([]); const end = () => { if (r.length > 1) P.path(r, { stroke: paint('line'), 'stroke-width': 1.3 }); r = []; }; for (const z of run) if (Math.hypot(...z) <= 1) r.push([z[0] * R, z[1] * R]); else end(); end(); }
        if (same() === 2) { const [i, j] = a === b ? [0, 1] : a === c ? [0, 2] : [1, 2]; if (j === 1) P.ring([0, 0], R, { stroke: paint('violet'), 'stroke-width': 4 }); else P.path(i ? [[0, -R], [0, R]] : [[-R, 0], [R, 0]], { stroke: paint('violet'), 'stroke-width': 4 }); }
        if (same() > 1) /** @type {Pt[][]} */ ([[[R, 0], [-R, 0]], [[0, R], [0, -R]], [[0, 0]]]).forEach((Z, i) => { if (v().filter((x) => x === v()[i]).length > 1) return; const q = same() === 2 ? (v()[i] === lo ? 0 : 2) : ind(i); for (const z of Z) { P.dot(z, 11, paint(['green', 'yellow', 'pink'][q]), WHITE); P.text(z, String(q), { ...NUM, fill: 'var(--on-accent)', 'pointer-events': 'none' }, 0, 5); } });
        const l = lines(fig, 300); l(48, `f = ${sum(v(), ['x²', 'y²', 'z²'])}`, BOLD); if (same() === 3) { l(84, 'critical points of index 0, 1, 2:'); l(108, 'on the sphere: 2, 2, 2'); l(132, '2 − 2 + 2 = 2', bold('blue')); l(168, 'on the projective plane: 1, 1, 1'); l(192, '1 − 1 + 1 = 1', bold('green')); } else { l(84, same() === 1 ? 'f is constant on the sphere' : 'violet: a circle of critical points', { ...START, ...mid('violet') }); l(108, 'not a Morse function', bold('pink')); } l(238, 'to the right: x, upwards: y'); l(262, 'z points towards us');
      }
      const start = () => { [1, 2, 3].forEach((x, i) => { S[i].v = x; }); };
      const goals = fig.goals({
        state: v,
        targets: [
          { goal: 'Make the point in the middle a saddle.', setup: start, check: () => (same() < 3 ? 'this is not a Morse function.' : ind(2) === 1 || `the point in the middle has the index $${ind(2)}$.`), hint: 'The number $c$ must lie between $a$ and $b$.', why: 'Near the point $(0,0,1)$ we have $f=c+(a-c)x^2+(b-c)y^2$. So the index is the number of coefficients that are smaller than $c$.' },
          { goal: 'Make a circle of critical points.', setup: start, check: () => same() === 2 || (same() === 1 ? 'here all points are critical.' : 'all critical points are isolated.'), hint: 'What happens if two of the three numbers are equal?', why: 'Along the circle the function is constant. In the direction across the circle the second derivative is not $0$. Bott has extended the theory to such functions.' },
          { goal: 'Make a Morse function on the projective plane with only two critical points.', setup: start, impossible: true, check: () => (same() < 3 ? 'this is not a Morse function.' : 'there are three critical points on the projective plane.'), why: 'No Morse function on the projective plane can do this. By the theorem of Reeb above, a closed manifold with only two critical points is homeomorphic to a sphere.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A family of functions.
  family: {
    height: 300, last: 262,
    desc: 'On the left the graph of a function of degree 4 with its minima and maxima. On the right the critical values as curves over s; a vertical line marks the present s.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), Q = fig.plane(430, 90, 1, 118, 76, true), Ss = slider(fig, 'mo-s', 1, () => change()), St = slider(fig, 'mo-u', 3, () => change()), change = () => { goals.update(); draw(); }, C = () => wells(Ss.v, St.v), kind = (/** @type {number} */ x) => 3 * x * x - St.v;
      function draw() {
        const s = Ss.v, t = St.v; Ss.show(num(s)); St.show(num(t)); fig.clear(); frame(P, 142, 126); const A = chart(P, [-142, -126, 284, 252], [-2.8, 2.8], [-9, 7]), B = chart(Q, [-118, -76, 236, 152], [-3.4, 3.4], [-9.5, 2.5]); A.graph((x) => well(s, t, x), { stroke: paint('blue'), 'stroke-width': 2.5 }); for (const { x, m } of C()) P.dot(A.at(x, well(s, t, x)), 6, paint(m > 1 ? 'violet' : kind(x) > 0 ? 'green' : 'pink'), WHITE);
        frame(Q, 118, 76); Q.path([B.at(s, -9.5), B.at(s, 2.5)], { stroke: paint('mute'), 'stroke-width': 1.2, 'stroke-dasharray': '4 3' }); let run = /** @type {Pt[]} */ ([]), was = 0; const end = () => { if (run.length > 1) Q.path(run, { stroke: paint(was > 0 ? 'green' : 'pink'), 'stroke-width': 2 }); run = []; }; for (const x of span(-2.6, 2.6, 520)) { const S0 = t * x - x ** 3, V = well(S0, t, x), g = Math.sign(kind(x)) || was; if (Math.abs(S0) > 3.4 || V < -9.5) { end(); continue; } if (g !== was) { const e = run[run.length - 1]; end(); was = g; if (e) run.push(e); } run.push(B.at(S0, V)); } end(); for (const { x, m } of C()) Q.dot(B.at(s, well(s, t, x)), 4.5, paint(m > 1 ? 'violet' : kind(x) > 0 ? 'green' : 'pink'), WHITE);
        const l = lines(fig, 312), G = C(), n = G.filter((g) => g.m === 1); l(190, `minima: ${n.filter((g) => kind(g.x) > 0).length + (G.some((g) => g.m === 3) ? 1 : 0)}, maxima: ${n.filter((g) => kind(g.x) < 0).length}`, BOLD); l(214, G.some((g) => g.m > 1) ? 'violet: a degenerate point' : 'a Morse function', bold(G.some((g) => g.m > 1) ? 'violet' : 'green')); l(238, n.length === 3 && !s ? 'two critical values are equal' : ''); l(262, 'right: critical values over s');
      }
      const start = () => { Ss.v = 1; St.v = 3; };
      const goals = fig.goals({
        state: () => [Ss.v, St.v],
        targets: [
          { goal: 'Make two minima of the same height.', setup: start, check: () => (C().length < 3 ? 'there is only one minimum.' : Ss.v === 0 || 'the heights are different.'), hint: 'The function must be symmetric.', why: 'For $s=0$ the graph is symmetric. If $s$ passes $0$, then the two minima exchange their order. No critical point appears or disappears.' },
          { goal: 'Take $t=3$. Find an $s$ for which the function is not a Morse function.', setup: start, check: () => (St.v !== 3 ? 'take $t=3$.' : C().some((g) => g.m > 1) || 'all critical points are nondegenerate.'), hint: 'Move $s$ until the maximum and one minimum meet.', why: 'For $s=\\pm2$ and $t=3$ the derivative is $x^3-3x\\pm2=(x\\mp1)^2(x\\pm2)$. A minimum and a maximum have met. After this moment both are gone.' },
          { goal: 'Make a Morse function in this family with exactly two critical points.', setup: start, impossible: true, check: () => (C().some((g) => g.m > 1) ? 'this is not a Morse function.' : `there ${C().length === 1 ? 'is one critical point' : 'are three critical points'}.`), why: 'The function goes to $+\\infty$ on both sides. So there is one more minimum than there are maxima, and the number of critical points is odd. They can only appear or disappear in pairs.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
