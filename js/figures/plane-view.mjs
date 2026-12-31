// ABOUTME: Shared parts of the scenes drawn on planes: text styles, lines of text beside a figure, a window on the plane,
// ABOUTME: curves cut off at a box, many small points as one path, and steps of Runge and Kutta.
// @ts-check
//
// A scene draws itself through `fig` (plane-scene.mjs record()); these are the
// pieces that several scenes need. No DOM and no library.

import { abs, add, num, sub } from './plane-scene.mjs';
import { arrow, chart } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */

export const START = { 'text-anchor': 'start' }, THICK = { 'font-weight': 700 };
export const paint = (/** @type {string} */ c) => `var(--${c})`;
export const bold = (/** @type {string} */ c) => ({ ...START, 'font-weight': 700, fill: paint(c) });
export const mid = (/** @type {string} */ c) => ({ 'font-weight': 700, fill: paint(c) });
export const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
export const near = (/** @type {number} */ x, /** @type {number} */ y, e = 1e-9) => Math.abs(x - y) < e;
/** A number for the TeX of a check. @param {number} x @param {number} [k] */
export const tex = (x, k = 2) => num(x, k).replace('−', '-');
export const pair = (/** @type {Pt} */ z, k = 2) => `(${num(z[0], k)}, ${num(z[1], k)})`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
export const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** n + 1 points of a curve. @param {number} a @param {number} b @param {(t: number) => Pt} f @param {number} [n] */
export const curve = (a, b, f, n = 240) => Array.from({ length: n + 1 }, (_, i) => f(a + ((b - a) * i) / n));

/** The parts of a curve in the box [x0, x1] × [y0, y1], cut exactly at its border. @param {Pt[]} zs @param {Pt} xs @param {Pt} ys @returns {Pt[][]} */
export function cut(zs, [x0, x1], [y0, y1]) {
  /** @type {Pt[][]} */ const out = []; /** @type {Pt[]} */ let run = [];
  const flush = () => { if (run.length > 1) out.push(run); run = []; };
  for (let i = 1; i < zs.length; i++) {
    const p = zs[i - 1], d = sub(zs[i], p); let a = 0, b = 1;
    if (![...p, ...d].every(Number.isFinite)) { flush(); continue; }
    for (const [s, v, lo, hi] of [[p[0], d[0], x0, x1], [p[1], d[1], y0, y1]]) {
      if (Math.abs(v) < 1e-12) { if (s < lo - 1e-9 || s > hi + 1e-9) b = -1; } else { const t = [(lo - s) / v, (hi - s) / v].sort((x, y) => x - y); a = Math.max(a, t[0]); b = Math.min(b, t[1]); }
    }
    if (a >= b) { flush(); continue; }
    const at = (/** @type {number} */ t) => /** @type {Pt} */ ([p[0] + t * d[0], p[1] + t * d[1]]);
    if (!run.length || a > 0) { flush(); run = [at(a)]; }
    run.push(at(b)); if (b < 1) flush();
  }
  flush();
  return out;
}

/** Small squares round many points as one closed path: the thin lines that join them have no area. @param {Pt[]} zs @param {number} r half a side @param {number} [ry] */
export const specks = (zs, r, ry = r) => /** @type {Pt[]} */ (zs.flatMap(([x, y]) => [[0, 0], [x - r, y - ry], [x + r, y - ry], [x + r, y + ry], [x - r, y + ry], [x - r, y - ry], [0, 0]]));

/** The states of x' = v(x) from x on during the time t, in steps of Runge and Kutta. @param {(x: number[]) => number[]} v @param {number[]} x @param {number} t @param {number} [h] @returns {number[][]} */
export function motion(v, x, t, h = 0.025) {
  const n = Math.max(1, Math.ceil(Math.abs(t) / h - 1e-9)), s = t / n, out = [x], go = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ k) => a.map((y, i) => y + k * b[i]);
  for (let i = 0; i < n; i++) { const a = v(x), b = v(go(x, a, s / 2)), c = v(go(x, b, s / 2)), d = v(go(x, c, s)); x = x.map((y, j) => y + (s * (a[j] + 2 * b[j] + 2 * c[j] + d[j])) / 6); out.push(x); }
  return out;
}

/**
 * A chart whose names and numbers are written last, with an edge in the colour of the panel, so that curves may pass under them. On the left `m` pixels stay free for the numbers and on the right `n` for a dot at the end.
 * @param {any} fig @param {number} cx @param {number} cy @param {number} w @param {number} h @param {Pt} xs @param {Pt} ys @param {number} [m] @param {number} [n]
 */
export function plot(fig, cx, cy, w, h, [x0, x1], ys, m = 36, n = 8) {
  const u = (x1 - x0) / (w - m - n), l = x0 - m * u, r = x1 + n * u, C = chart(fig, cx, cy, w, h, [l, r], ys), small = { fill: paint('mute'), 'font-size': 13, class: 'halo' };
  return {
    ...C, small: (/** @type {Pt} */ z, /** @type {string} */ s, dx = 0, dy = 0, style = {}) => C.text(z, s, { ...small, ...style }, dx, dy),
    /** The frame with lines at the given places. @param {number[]} xt @param {number[]} yt */
    frame(xt, yt) { C.frame(xt, []); for (const y of yt) C.line([[l, y], [r, y]], { stroke: paint(y ? 'line' : 'mute'), 'stroke-width': y ? 0.7 : 1 }); },
    /** A graph between x0 and x1, cut off at the box. @param {(x: number) => number} f @param {any} style @param {number} [n] */
    graph(f, style, k = 240) { for (const r of cut(curve(x0, x1, (x) => [x, f(x)], k), [x0, x1], ys)) C.line(r, style); },
    /** Any curve, cut off at the box. @param {Pt[]} zs @param {any} style */
    path(zs, style) { for (const q of cut(zs, [l, r], ys)) C.line(q, style); },
    /** The names of both axes, below on the right and above on the left, and the numbers of the scale. @param {string} x @param {string} y @param {number[]} [yt] */
    names(x, y, yt = []) {
      for (const v of yt) C.text([l, v], num(v), { ...small, ...START }, 3, 5);
      C.text([r, ys[0]], x, { ...small, 'text-anchor': 'end' }, -6, -7); C.text([l, ys[1]], y, { ...small, ...START }, 34, 16);
    },
  };
}

/** A window on the plane: the box round (ox, oy), 2a wide and 2b high, `u` pixels per unit. @param {any} fig @param {number} cx @param {number} cy @param {number} u @param {Pt} o @param {number} a @param {number} [b] */
export function view(fig, cx, cy, u, [ox, oy], a, b = a) {
  const P = fig.plane(cx, cy, u, a, b, true), at = (/** @type {Pt} */ z) => /** @type {Pt} */ ([z[0] - ox, z[1] - oy]), back = (/** @type {Pt} */ w) => /** @type {Pt} */ ([w[0] + ox, w[1] + oy]);
  return {
    P, at, inside: (/** @type {Pt} */ z) => Math.abs(z[0] - ox) <= a + 1e-9 && Math.abs(z[1] - oy) <= b + 1e-9,
    /** The box with its grid; the axes are stronger. @param {number} [step] */
    frame(step = 1) {
      P.path([[-a, -b], [a, -b], [a, b], [-a, b]], { close: 1, fill: 'var(--inset)', stroke: paint('line') });
      for (let i = Math.ceil((ox - a) / step - 1e-9); i * step <= ox + a + 1e-9; i++) P.path([[i * step - ox, -b], [i * step - ox, b]], { stroke: paint(i ? 'line' : 'mute'), 'stroke-width': i ? 0.7 : 1 });
      for (let i = Math.ceil((oy - b) / step - 1e-9); i * step <= oy + b + 1e-9; i++) P.path([[-a, i * step - oy], [a, i * step - oy]], { stroke: paint(i ? 'line' : 'mute'), 'stroke-width': i ? 0.7 : 1 });
    },
    /** A curve, cut off at the box. @param {Pt[]} zs @param {any} style */
    path(zs, style) { for (const run of cut(zs, [ox - a, ox + a], [oy - b, oy + b])) P.path(run.map(at), style); },
    region: (/** @type {Pt[]} */ zs, /** @type {any} */ style) => P.path(zs.map(at), { close: 1, ...style }),
    dot: (/** @type {Pt} */ z, /** @type {number} */ r, /** @type {string} */ c, /** @type {any} */ style = undefined) => P.dot(at(z), r, paint(c), style),
    name: (/** @type {Pt} */ z, /** @type {string} */ s, /** @type {string} */ c, dx = 0, dy = -13) => P.text(at(z), s, { ...THICK, fill: paint(c), class: 'halo' }, dx, dy),
    /** A name of an axis or a scale. @param {Pt} z @param {string} s @param {number} [dx] @param {number} [dy] */
    small: (z, s, dx = 0, dy = 0) => P.text(at(z), s, { fill: paint('mute'), 'font-size': 13, class: 'halo' }, dx, dy),
    arrow: (/** @type {Pt} */ z, /** @type {Pt} */ v, /** @type {string} */ c) => arrow(P, at(z), v, paint(c)),
    /** @param {string} key @param {string} label @param {Pt} z @param {any} o @param {(z: Pt) => void} move */
    drag(key, label, z, { ok, say = pair, c = 'yellow', ...o }, move) { P.drag(key, label, at(z), { ...o, color: paint(c), ok: (/** @type {Pt} */ w) => ok(back(w)), say: (/** @type {Pt} */ w) => say(back(w)) }, (/** @type {Pt} */ w) => move(back(w))); },
  };
}
export { abs, add, num, sub };
