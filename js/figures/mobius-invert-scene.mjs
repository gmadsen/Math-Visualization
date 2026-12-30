// ABOUTME: The image of a circle under 1/z (mobius-transformations w-invert) as data: a circle the reader moves and sizes,
// ABOUTME: what kind its image is, and both drawn in charts side by side.
// @ts-check
//
// The kind of image is told by whether 0 is on, inside or outside the circle,
// a comparison of |c| with r. The picture is computed apart from that: the
// circle's equation carried through the matrix of 1/z (projective-line.mjs
// imageCircle()), and drawn by its curvature, so a line is a line and not an
// arc of some huge circle. No DOM and no library.
// Unit tests: scripts/test-mobius-circles.mjs.

import { num, tex } from './complex-text.mjs';
import { aroundPoint, boxAt, placeLabels, plotFrame } from './layout.mjs';
import { arcNear, imageCircle } from './projective-line.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {import('./projective-line.mjs').Cx} Cx */
/** `said`: the reader's checked guess, until the circle moves. @typedef {{ c: Cx, r: number, revealed: boolean, said: string }} State */

/** The circles the "Another circle" button goes through. @type {{ c: Cx, r: number }[]} */
export const CIRCLES = [{ c: [1, 0], r: 1 }, { c: [1, 0], r: 1.1 }, { c: [-1, 0.5], r: 0.7 }, { c: [0.6, 0.8], r: 1 }, { c: [0, 0], r: 1 }, { c: [1, 0], r: 0.9 }];
/** @type {State} */
export const START = { ...CIRCLES[0], revealed: false, said: '' };
export const KINDS = { line: 'a straight line', around: 'a circle with 0 inside', beside: 'a circle with 0 outside' };
export const HALF = 3, STEP = 0.05, LEAST = 0.1, MOST = 2.5;
export const LABEL_PX = 14, TICK_PX = 12, RADIUS = 6;

const grid = (/** @type {number} */ v) => +(STEP * Math.round(v / STEP)).toFixed(6) + 0;
const within = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => Math.min(hi, Math.max(lo, v));
/** The state with the centre at c, or the radius r, on the grid. @param {State} s @param {{ c?: Cx, r?: number }} to @returns {State} */
export function moved(s, { c = s.c, r = s.r }) {
  return { ...s, c: [grid(within(c[0], -HALF, HALF)), grid(within(c[1], -HALF, HALF))], r: grid(within(r, LEAST, MOST)), said: '' };
}
/** What the image is, from where 0 lies. @param {State} s @returns {keyof typeof KINDS} */
export function answer({ c, r }) {
  const d = c[0] ** 2 + c[1] ** 2 - r * r;
  return Math.abs(d) < 1e-9 ? 'line' : d < 0 ? 'around' : 'beside';
}
/** The matrix of 1/z. @type {import('./projective-line.mjs').Mat} */
const INVERT = [[[0, 0], [1, 0]], [[1, 0], [0, 0]]];
/** The circle as an equation, and its image. @param {State} s */
export function curves({ c, r }) {
  const source = { A: 1, B: /** @type {Cx} */ ([-c[0], -c[1]]), C: answer({ c, r, revealed: false, said: '' }) === 'line' ? 0 : c[0] ** 2 + c[1] ** 2 - r * r };
  return { source, image: imageCircle(INVERT, source) };
}

/** What is true now, in TeX. @param {State} s */
export function readoutTeX(s) {
  const c = tex(s.c), circle = c === '0' ? '|z|' : `|z-${/[ +]|^-/.test(c) ? `(${c})` : c}|`, kind = answer(s);
  const first = `$${circle}=${num(s.r, 2)}$.`;
  if (!s.revealed) return `${first} What is the image under $w=1/z$?`;
  const { image: { A, B, C } } = curves(s), size = Math.hypot(...s.c);
  const where = { line: 'The circle passes through $0$', around: '$0$ is inside the circle', beside: '$0$ is outside the circle' }[kind];
  // 2 Re(conj(B) w) + C = 0, scaled so that the first coefficient is 1 where it can be.
  const lead = Math.abs(B[0]) > 1e-9 ? B[0] : B[1];
  const p = B[0] / lead, q = B[1] / lead, k = num(-C / (2 * lead), 2);
  const term = (/** @type {number} */ v, /** @type {string} */ name, /** @type {boolean} */ lone) => (Math.abs(v) < 1e-9 ? '' : `${v < 0 ? '-' : lone ? '' : '+'}${Math.abs(Math.abs(v) - 1) < 1e-9 ? '' : num(Math.abs(v), 2)}\\operatorname{${name}}w`);
  const image = kind === 'line' ? `the line $${term(p, 'Re', true)}${term(q, 'Im', Math.abs(p) < 1e-9)}=${k}$`
    : `the circle with centre $${tex([-B[0] / A, -B[1] / A])}$ and radius $${num(Math.sqrt(Math.max(0, B[0] ** 2 + B[1] ** 2 - A * C)) / Math.abs(A), 2)}$`;
  const verdict = !s.said ? '' : s.said === kind ? ' As you said.' : ' Not what you said.';
  return `${first} ${where}${kind === 'line' ? '' : `, $${num(Math.abs(size - s.r), 2)}$ from its edge`}.\nThe image is ${image}.${verdict}`;
}

/** Back to front; `c` and `r` are the reader's to move. */
export const MARKS = [{ id: 'o' }, { id: 'w0' }, { id: 'c', name: 'c' }, { id: 'r', name: 'r', hollow: true }];
const PAD = { left: 38, right: 8, top: 26, bottom: 24 };
/** @param {string} t @param {number} px @returns {[number, number]} */
const estimateSize = (t, px) => [Math.ceil(t.length * px * 0.62), Math.ceil(px * 1.35)];
const LIGHT = 'stroke:color-mix(in srgb, var(--mute) 35%, var(--panel));stroke-width:1';

/** Where the radius handle sits: right of the centre, or left of it when that is outside the view. @param {State} s @returns {Cx} */
export const handle = ({ c, r }) => [c[0] + r <= HALF ? c[0] + r : c[0] - r, c[1]];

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
  const seg = (/** @type {Cx[] | null} */ l, /** @type {number} */ k) => (l ? `M${l.map((p) => charts[k].px(...p).map((v) => v.toFixed(1)).join()).join('L')}` : '');
  const { source, image } = curves(s), reach = HALF * Math.SQRT2 + 0.2;
  const drawn = s.revealed ? arcNear(image, [0, 0], reach) : null;
  /** @type {import('./panels.mjs').Stroke[]} */
  const strokes = [
    ...[0, 1].map((k) => ({ id: `axes${k}`, d: seg([[-HALF, 0], [HALF, 0]], k) + seg([[0, -HALF], [0, HALF]], k), css: LIGHT, chart: k })),
    { id: 'spoke', d: seg([s.c, handle(s)], 0), css: 'stroke:var(--mute);stroke-width:1.5;stroke-dasharray:4 4', chart: 0 },
    { id: 'source', d: seg(arcNear(source, [0, 0], HALF * 4), 0), css: 'stroke:var(--yellow);stroke-width:2.5', chart: 0 },
    { id: 'image', d: seg(drawn, 1), css: 'stroke:var(--green);stroke-width:2.5', chart: 1 },
  ];
  const all = [
    { id: 'o', text: '0', k: 0, at: /** @type {Cx} */ ([0, 0]), color: 'pink' }, { id: 'w0', text: '0', k: 1, at: /** @type {Cx} */ ([0, 0]), color: 'blue' },
    { id: 'c', text: 'c', k: 0, at: s.c, color: 'yellow' }, { id: 'r', text: 'r', k: 0, at: handle(s), color: 'yellow' },
  ].map((q) => ({ ...q, p: charts[q.k].px(...q.at) }));
  const placed = placeLabels({
    frame: { x: 0, y: 0, w, h }, lines: [[charts[0].px(...s.c), charts[0].px(...handle(s))]],
    boxes: [...charts.flatMap((c) => c.tickLabels.map((t) => t.box)), ...all.map((d) => boxAt(d.p[0], d.p[1], 2 * RADIUS + 2, 2 * RADIUS + 2)), ...charts.map((c) => boxAt(c.plot.x + c.plot.w / 2, c.plot.y - 14, c.plot.w, 24))],
    labels: all.map((q) => { const [lw, lh] = measure(q.text, LABEL_PX); return { id: q.id, w: lw, h: lh, candidates: aroundPoint(q.p, RADIUS, lw, lh) }; }),
  });
  const seen = !!drawn && drawn.some(([x, y]) => Math.abs(x) <= HALF && Math.abs(y) <= HALF);
  const captions = charts.flatMap((c, k) => [
    { id: `title${k}`, text: k ? 'w = 1/z' : 'z', italic: true, left: c.plot.x, cy: c.plot.y - 12 },
    { id: `note${k}`, text: k && s.revealed && !seen ? 'the image is outside this view' : '', right: w - c.plot.x - c.plot.w, cy: c.plot.y - 12 },
  ]);
  return { w, h, charts, strokes, dots: all.map(({ id, p, color }) => ({ id, p, color })), labels: all.map((q) => ({ id: q.id, text: q.text, color: q.color, ...placed[q.id] })), captions };
}

/** The place in the z chart under a pixel. @param {ReturnType<typeof scene>} sc @param {Pt} px @returns {Cx} */
export function placeAt(sc, [x, y]) {
  const { plot, kx, ky } = sc.charts[0];
  return [(x - plot.x) / kx - HALF, HALF - (y - plot.y) / ky];
}
