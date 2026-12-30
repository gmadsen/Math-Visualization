// ABOUTME: A chart with its own scale on each axis, drawn on one of the planes of plane-scene.mjs, and an arrow.
// @ts-check

import { abs, add, num, sub } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */

/**
 * A chart on a plane without grid: the box [x0, x1] × [y0, y1], w × h pixels round the centre (cx, cy).
 * @param {any} fig @param {number} cx @param {number} cy @param {number} w @param {number} h @param {Pt} xs @param {Pt} ys
 */
export function chart(fig, cx, cy, w, h, [x0, x1], [y0, y1]) {
  const P = fig.plane(cx, cy, 1, w / 2, h / 2, true), at = (/** @type {Pt} */ [x, y]) => /** @type {Pt} */ ([w * ((x - x0) / (x1 - x0) - 0.5), h * ((y - y0) / (y1 - y0) - 0.5)]);
  const line = (/** @type {Pt[]} */ zs, /** @type {any} */ style) => P.path(zs.map(at), style);
  return {
    at, line, plane: P,
    /** The frame, the axis y = 0 and the marks on both sides. @param {number[]} xt @param {number[]} yt */
    frame(xt, yt) {
      P.path([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' });
      for (const x of xt) line([[x, y0], [x, y1]], { stroke: 'var(--line)', 'stroke-width': 0.7 });
      for (const y of yt) line([[x0, y], [x1, y]], { stroke: y ? 'var(--line)' : 'var(--mute)', 'stroke-width': y ? 0.7 : 1 });
      for (const y of yt) if (y) P.text(at([x0, y]), num(y), { fill: 'var(--mute)', 'font-size': 13 }, 14, 5);
    },
    graph(/** @type {(x: number) => number} */ f, /** @type {any} */ style, n = 240) { line(Array.from({ length: n + 1 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / n; return [x, f(x)]; }), style); },
    dot: (/** @type {Pt} */ z, /** @type {number} */ r, /** @type {string} */ fill) => P.dot(at(z), r, fill),
    text: (/** @type {Pt} */ z, /** @type {string} */ s, /** @type {any} */ style, dx = 0, dy = 0) => P.text(at(z), s, style, dx, dy),
  };
}

/** An arrow from p along v, on a plane or a chart (`at` gives its plane points). @param {any} P @param {Pt} p @param {Pt} v @param {string} color @param {(z: Pt) => Pt} [at] @param {number} [w] */
export function arrow(P, p, v, color, at = (z) => z, w = 3) {
  const a = at(p), b = at(add(p, v)), d = sub(b, a), n = abs(d), h = 9 / P.u;
  if (n * P.u < 1) return;
  const e = /** @type {Pt} */ ([d[0] / n, d[1] / n]), s = Math.min(h, n * 0.6), foot = /** @type {Pt} */ ([b[0] - s * e[0], b[1] - s * e[1]]), o = /** @type {Pt} */ ([-e[1] * s * 0.55, e[0] * s * 0.55]);
  P.path([a, foot], { stroke: color, 'stroke-width': w });
  P.path([b, add(foot, o), sub(foot, o)], { close: 1, fill: color, stroke: color, 'stroke-width': 1 });
}
