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

const PLACES = [[0, -13], [0, 23], [18, 5], [-18, 5], [16, -9], [-16, -9], [16, 19], [-16, 19], [0, -30], [0, 40]];
const FARTHER = [[24, 5], [-24, 5], [20, -14], [-20, -14], [20, 25], [-20, 25], [30, -20], [-30, -20], [30, 32], [-30, 32]];
/** Does the segment from p to q meet the box round (x, y) with the half sizes w and h? @param {Pt} p @param {Pt} q @param {number} x @param {number} y @param {number} w @param {number} h */
export function meets(p, q, x, y, w, h) {
  let a = 0, b = 1;
  for (const [s, d, m, r] of [[p[0], q[0] - p[0], x, w], [p[1], q[1] - p[1], y, h]]) {
    if (Math.abs(d) < 1e-9) { if (Math.abs(s - m) >= r) return false; } else { const t = [(m - r - s) / d, (m + r - s) / d].sort((u, v) => u - v); a = Math.max(a, t[0]); b = Math.min(b, t[1]); }
  }
  return a < b;
}
/**
 * Names beside dots: each stands at the first place where it covers no dot and no other name, is not crossed by one of the `lines` and stays in the frame, on a wide and on a narrow board. Where every place is crossed by a line, a name crossed by one is still drawn; one without a free place at all is left out.
 * @param {any} P a plane @param {number} a half width in units @param {number} b half height in units @param {[Pt, number][]} dots the dots with their radius in pixels @param {[Pt, string, any][]} names @param {Pt[][]} [lines] in units
 */
export function nameDots(P, a, b, dots, names, lines = []) {
  /** @type {{ z: Pt, dx: number, dy: number, w: number }[]} */ const set = [];
  for (const [z, s, style] of names) {
    const w = 4.5 * s.length + 1, spots = [...PLACES, ...(lines.length ? FARTHER : [])].map(([dx, dy]) => [dx ? Math.sign(dx) * (Math.abs(dx) + w - 5) : 0, dy]);
    const open = (/** @type {number[]} */ [dx, dy], /** @type {boolean} */ clear) => [1, 0.57].every((k) => {
      const u = k * P.u, x = u * z[0] + dx, y = u * z[1] - dy + 5;
      return Math.abs(x) + w < u * a && Math.abs(y) + 6 < u * b && dots.every(([q, r]) => Math.hypot(Math.max(0, Math.abs(x - u * q[0]) - w), Math.max(0, Math.abs(y - u * q[1]) - 6)) > r) && set.every((t) => Math.abs(x - u * t.z[0] - t.dx) > w + t.w || Math.abs(y - u * t.z[1] + t.dy - 5) > 13)
        && (!clear || lines.every((l) => l.every((q, i) => !i || !meets([u * l[i - 1][0], u * l[i - 1][1]], [u * q[0], u * q[1]], x, y, w, 8))));
    });
    const free = spots.find((o) => open(o, true)) ?? (lines.length ? spots.find((o) => open(o, false)) : undefined);
    if (!free) continue;
    set.push({ z, dx: free[0], dy: free[1], w }); P.text(z, s, style, free[0], free[1]);
  }
}
