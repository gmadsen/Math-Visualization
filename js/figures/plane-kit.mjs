// ABOUTME: Small parts that the scene files of plane figures share: paints, lines of text beside a plane, cells to tap,
// ABOUTME: arrows between points. Pure; used with the `fig` of js/figures/plane-scene.mjs record().
// @ts-check

/** @typedef {[number, number]} Pt */

export const START = { 'text-anchor': 'start' };
export const BOLD = { ...START, 'font-weight': 700 };
export const THICK = { 'font-weight': 700 };
export const TICK = { fill: 'var(--mute)', 'font-size': 13 };
export const paint = (/** @type {string} */ c) => `var(--${c})`;
export const mid = (/** @type {string} */ c) => ({ fill: paint(c) });
export const ink = (/** @type {string} */ c) => ({ ...START, fill: paint(c) });
export const bold = (/** @type {string} */ c) => ({ ...BOLD, fill: paint(c) });
export const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Text that stands on a wash of its own colour. @param {string} c */
export const onWash = (c) => ({ fill: `color-mix(in srgb, var(--${c}) var(--accent-text-mix), var(--ink))` });
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
export const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
/** Lines of text beside a figure from pixel x onward. @param {any} fig @param {number} [x] */
export const lines = (fig, x = 345) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** n + 1 equally spaced numbers from a to b. @param {number} a @param {number} b @param {number} n */
export const grid = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
/**
 * A range slider bound to a readout span (`${id}-v`).
 * @param {any} fig @param {string} id @param {number} at @param {() => void} change @param {(v: number) => string} say
 */
export function knob(fig, id, at, change, say) {
  const input = fig.control(id, at);
  const out = fig.control(`${id}-v`);
  input.addEventListener('input', () => change());
  return {
    get v() { return +input.value; },
    set v(x) { input.value = x; },
    show() { out.textContent = say(+input.value); },
  };
}

/**
 * A box with a text in it. With `act` the reader can tap it; without, its border is dashed.
 * @param {any} P  the plane @param {{ key?: string, label?: string, on?: boolean | null, box: Pt[], s: string, color: string, act?: (() => void) | null, size?: number }} o
 */
export function cell(P, { key = '', label = '', on = null, box, s, color, act = null, size }) {
  const lit = on !== false;
  P.path(box, { close: 1, stroke: paint(lit ? color : 'line'), 'stroke-width': lit ? 2.5 : 1.5, fill: lit ? wash(color, 16) : 'var(--inset)', ...(act ? {} : { 'stroke-dasharray': '4 4' }) });
  P.text([(box[0][0] + box[1][0]) / 2, (box[0][1] + box[2][1]) / 2], s, { ...THICK, ...(size ? { 'font-size': size } : {}) }, 0, 5);
  if (act) P.tap(key, label, on, box, act);
}

/**
 * An arrow from a to b in the units of the plane; `bend` moves its middle to the left, `gap` keeps its ends away from the points.
 * @param {any} P @param {Pt} a @param {Pt} b @param {string} color @param {{ bend?: number, gap?: number, head?: number, width?: number, dash?: string }} [o]
 */
export function arrow(P, a, b, color, { bend = 0, gap = 0, head = 0.16, width = 2.5, dash } = {}) {
  const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(d[0], d[1]) || 1, c = [(a[0] + b[0]) / 2 - (bend * 2 * d[1]) / l, (a[1] + b[1]) / 2 + (bend * 2 * d[0]) / l];
  const at = (/** @type {number} */ t) => /** @type {Pt} */ ([0, 1].map((i) => (1 - t) ** 2 * a[i] + 2 * t * (1 - t) * c[i] + t * t * b[i])), far = (/** @type {Pt} */ p, /** @type {Pt} */ q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const T = Array.from({ length: 81 }, (_, i) => i / 80), run = T.map(at).filter((p) => far(p, a) >= gap && far(p, b) >= gap); if (run.length < 2) return;
  const tip = run[run.length - 1], back = run.filter((p) => far(p, tip) >= head * 0.9).pop() ?? run[0], m = far(tip, back) || 1, e = [(tip[0] - back[0]) / m, (tip[1] - back[1]) / m];
  P.path(run.filter((p) => far(p, tip) >= head * 0.6), { stroke: paint(color), 'stroke-width': width, ...(dash ? { 'stroke-dasharray': dash } : {}) });
  P.path([tip, [tip[0] - head * e[0] - head * 0.55 * e[1], tip[1] - head * e[1] + head * 0.55 * e[0]], [tip[0] - head * e[0] + head * 0.55 * e[1], tip[1] - head * e[1] - head * 0.55 * e[0]]], { close: 1, stroke: 'none', fill: paint(color) });
}
