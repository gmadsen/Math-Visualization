// ABOUTME: The figures of the Riemann surfaces page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/riemann-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { abs, add, circle, div, fmt, mul, num, pol, sub } from './plane-scene.mjs';
import { arrow, nameDots } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, TICK = { fill: 'var(--mute)', 'font-size': 13 }, THICK = { 'font-weight': 700 };
const ink = (/** @type {string} */ c) => ({ ...START, fill: `var(--${c})` }), bold = (/** @type {string} */ c) => ({ ...BOLD, fill: `var(--${c})` }), mid = (/** @type {string} */ c) => ({ fill: `var(--${c})` }), paint = (/** @type {string} */ c) => `var(--${c})`;
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** A panel without grid: its frame. @param {any} P @param {number} a @param {number} b */
const panel = (P, a, b) => P.path([[-a, -b], [a, -b], [a, b], [-a, b]], { close: 1, fill: 'var(--inset)', stroke: 'var(--line)' });
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
/** Draws the parts of a curve that lie in the box |x|, |y| ≤ a. @param {any} P @param {Pt[]} zs @param {number} a @param {any} style */
function inside(P, zs, a, style) {
  /** @type {Pt[]} */ let run = []; const end = () => { if (run.length > 1) P.path(run, style); run = []; };
  for (const z of zs) { if (Math.abs(z[0]) <= a && Math.abs(z[1]) <= a) run.push(z); else end(); }
  end();
}

/** The name of a chart in its upper left corner. @param {any} P @param {string} s @param {number} a */
const named = (P, s, a) => P.text([0, -a], s, { ...THICK, 'font-style': 'italic', fill: 'var(--mute)' }, 0, 17);

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

const TAU = 2 * Math.PI, one = /** @type {Pt} */ ([1, 0]);
/** The square root with real part ≥ 0. @param {Pt} z @returns {Pt} */
export const root = (z) => { const r = abs(z), t = Math.atan2(z[1], z[0]) / 2; return pol(Math.sqrt(r), t); };
/** The changes of charts: the map, its derivative on the two arms 1 and i. @type {Record<string, { say: string, f: (z: Pt) => Pt, arms: (z: Pt) => [Pt, Pt] }>} */
export const CHANGES = {
  inv: { say: 'w = 1/z', f: (z) => div(one, z), arms: (z) => { const d = div([-1, 0], mul(z, z)); return [d, mul(d, [0, 1])]; } },
  sq: { say: 'w = z^2/2', f: (z) => { const q = mul(z, z); return [q[0] / 2, q[1] / 2]; }, arms: (z) => [z, mul(z, [0, 1])] },
  conj: { say: 'w = x − iy', f: ([x, y]) => [x, -y + 0], arms: () => [[1, 0], [0, -1]] },
  shear: { say: 'w = x + y/2 + iy', f: ([x, y]) => [x + y / 2, y], arms: () => [[1, 0], [0.5, 1]] },
};
/** The angle from u to v in degrees, between −180 and 180. @param {Pt} u @param {Pt} v */
export const angle = (u, v) => { const q = div(v, u); return (Math.atan2(q[1], q[0]) * 180) / Math.PI; };
/** The point of the line through a and b that is nearest to 0. @param {Pt} a @param {Pt} b @returns {Pt} */
export const nearest = (a, b) => { const d = sub(b, a), k = -(a[0] * d[0] + a[1] * d[1]) / (d[0] ** 2 + d[1] ** 2); return [a[0] + k * d[0], a[1] + k * d[1]]; };
/** The value of w on the segment from z to z2, continued from w, for w² = ∏(z − a). @param {Pt} w @param {Pt} z @param {Pt} z2 @param {number[]} roots @returns {Pt} */
export const follow = (w, z, z2, roots) => roots.reduce((v, a) => mul(v, root(div(sub(z2, [a, 0]), sub(z, [a, 0])))), w);
/** The value of w on the first sheet. @param {Pt} z @param {number[]} roots */
export const sheet = (z, roots) => roots.reduce((v, a) => mul(v, root(sub(z, [a, 0]))), one);
/** 2g − 2 for a cover of the sphere with n sheets. @param {number} n @param {number[][]} parts the numbers e over each branch point */
export const hurwitz = (n, parts) => -2 * n + parts.flat().reduce((s, e) => s + e - 1, 0);
/** Glue the sides of a polygon in pairs: sides with the same letter, along their arrows. @param {string} word @param {boolean[]} back is the arrow of a side reversed? */
export function glued(word, back) {
  const n = word.length, up = Array.from({ length: n }, (_, i) => i), find = (/** @type {number} */ i) => { while (up[i] !== i) i = up[i]; return i; };
  let oriented = true;
  for (let i = 0; i < n; i++) { const j = word.indexOf(word[i], i + 1); if (j < 0) continue; const e = (/** @type {number} */ k) => (back[k] ? [(k + 1) % n, k] : [k, (k + 1) % n]); if (back[i] === back[j]) oriented = false; [0, 1].forEach((k) => { up[find(e(i)[k])] = find(e(j)[k]); }); }
  const names = [...new Set(up.map((_, i) => find(i)))];
  return { corner: up.map((_, i) => names.indexOf(find(i)) + 1), V: names.length, chi: names.length - n / 2 + 1, oriented };
}
/** The angle in degrees of a regular hyperbolic polygon with n corners at the distance r from the centre of the disk. @param {number} n @param {number} r */
export const corner = (n, r) => (2 * Math.atan(1 / Math.tan(Math.PI / n) / ((1 + r * r) / (1 - r * r))) * 180) / Math.PI;
/** Is there a function on the torus with these zeros and poles? Points are pairs of eighths. @param {Pt[]} zeros @param {Pt[]} poles */
export const exists = (zeros, poles) => zeros.length === poles.length && [0, 1].every((k) => (zeros.reduce((s, z) => s + z[k], 0) - poles.reduce((s, z) => s + z[k], 0)) % 8 === 0);
/** Two orders from `on` whose sum is missing, for a surface of genus g. @param {boolean[]} on on[n]: does the order n occur? @returns {[number, number] | null} */
export function missing(on) { for (let a = 1; a < on.length; a++) for (let b = a; a + b < on.length; b++) if (on[a] && on[b] && !on[a + b]) return [a, b]; return null; }

/** The two axes in a box. @param {number} a @returns {Pt[][]} */
const axes = (a) => [[[-a, 0], [a, 0]], [[0, -a], [0, a]]];

export const FIGURES = {
  // Which maps may change charts: what happens to a right angle.
  charts: {
    height: 330,
    desc: 'On the left a point z with two short arrows at a right angle, to the right and up. On the right the image of the point and the directions of the images of the arrows.',
    draw(fig) {
      const P = fig.plane(140, 125, 48, 2.4), Q = fig.plane(430, 125, 37.5, 3.1); let m = 'inv'; /** @type {Pt} */ let z = [1, 0.5]; const change = () => { goals.update(); draw(); }, b = fig.choice('ch-m', () => m, (/** @type {string} */ v) => { m = v; change(); }), arms = () => CHANGES[m].arms(z), turn = () => Math.round(angle(...arms()) * 10) / 10;
      function draw() {
        b(); fig.clear(); named(P, 'z', 2.4); named(Q, 'w', 3.1); arrow(P, z, [0.85, 0], paint('yellow')); arrow(P, z, [0, 0.85], paint('blue')); P.drag('z', 'the point z', z, { ok: (v) => abs(v) >= 0.5 && abs(v) <= 1.5, step: 0.5, color: paint('green'), r: 5 }, (v) => { z = v; change(); });
        const w = CHANGES[m].f(z); arms().forEach((d, i) => arrow(Q, w, [(0.9 * d[0]) / abs(d), (0.9 * d[1]) / abs(d)], paint(i ? 'blue' : 'yellow'))); Q.dot(w, 5, paint('green'));
        fig.write(290, 278, `${CHANGES[m].say} = ${fmt(w)}`, THICK); fig.write(290, 306, `from yellow to blue: ${turn() < 0 ? '' : '+'}${num(turn(), 1)}°`, { ...THICK, ...mid(turn() === 90 ? 'green' : 'pink') });
      }
      const setup = () => { m = 'inv'; z = [1, 0.5]; }, now = () => `the angle is $${num(turn(), 1).replace('−', '-')}^\\circ$.`;
      const goals = fig.goals({
        state: () => [m, z],
        targets: [
          { goal: 'Find a map that keeps the size of the right angle, but reverses its sense.', setup, check: () => turn() === -90 || now(), hint: 'Think of a mirror.', why: 'The map $z\\mapsto\\bar z$ is a reflection. It is smooth, but not holomorphic. If we allow it, we cannot say which sense is positive.' },
          { goal: 'Find a map that changes the size of the angle.', setup, check: () => Math.abs(turn()) !== 90 || now(), hint: 'One of the maps shifts the horizontal lines against each other.', why: 'The shear is smooth and has a smooth inverse. For smooth manifolds it is allowed. Here it is not.' },
          { goal: 'For $w=\\frac1z$, find a point where the angle is not $+90^\\circ$.', setup, impossible: true, check: () => (m === 'inv' ? now() : 'choose $w=\\frac1z$.'), why: 'The derivative $-\\frac1{z^2}$ is a complex number other than $0$. Multiplication by it turns and stretches both arrows in the same way.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A line in one chart of the sphere, seen in the other.
  sphere: {
    height: 330,
    desc: 'On the left a line through two points A and B in the chart z. On the right the same points in the chart w = 1/z. The point 0 of the right chart is the point ∞.',
    draw(fig) {
      const P = fig.plane(140, 125, 52, 2.23), Q = fig.plane(430, 125, 44, 2.64); /** @type {Pt} */ let a = [1, 1]; /** @type {Pt} */ let b = [1, -1]; const change = () => { goals.update(); draw(); }, n = () => nearest(a, b), far = () => abs(n()), flat = () => far() < 1e-9, r = () => 1 / (2 * far());
      function draw() {
        fig.clear(); named(P, 'z', 2.23); named(Q, 'w', 2.64); const d = sub(b, a), l = abs(d), e = /** @type {Pt} */ ([d[0] / l, d[1] / l]), o = n(); inside(P, Array.from({ length: 1201 }, (_, i) => /** @type {Pt} */ ([o[0] + ((i - 600) / 200) * e[0], o[1] + ((i - 600) / 200) * e[1]])), 2.23, { stroke: paint('blue'), 'stroke-width': 3 });
        const line = flat() ? Array.from({ length: 1601 }, (_, i) => /** @type {Pt} */ ([((i - 800) / 200) * e[0], (-(i - 800) / 200) * e[1]])) : circle([o[0] / (2 * far() ** 2), -o[1] / (2 * far() ** 2)], r(), 2400);
        inside(Q, line, 2.64, { stroke: paint('blue'), 'stroke-width': 3 }); Q.dot([0, 0], 6, paint('pink')); const of = (/** @type {Pt} */ z) => /** @type {Pt} */ (abs(z) ? div(one, z) : [0, 0]);
        for (const [k, c, z, set] of /** @type {[string, string, Pt, (z: Pt) => void][]} */ ([['A', 'yellow', a, (z) => { a = z; }], ['B', 'green', b, (z) => { b = z; }]])) { const w = /** @type {Pt} */ (abs(z) ? div(one, z) : [0, 0]); if (abs(z)) { Q.dot(w, 6, paint(c)); } P.drag(k, `the point ${k}`, z, { ok: (v) => abs(sub(v, k === 'A' ? b : a)) > 0 && Math.abs(v[0]) <= 2 && Math.abs(v[1]) <= 2, step: 0.5, color: paint(c) }, (v) => { set(v); change(); }); }
        nameDots(P, 2.23, 2.23, [[a, 9], [b, 9]], [[a, 'A', THICK], [b, 'B', THICK]], [[sub(o, [6 * e[0], 6 * e[1]]), add(o, [6 * e[0], 6 * e[1]])], ...axes(2.23)]); nameDots(Q, 2.64, 2.64, [[[0, 0], 6], [of(a), 6], [of(b), 6]], [[[0, 0], '∞', { ...THICK, ...mid('pink') }], ...[a, b].flatMap((z, i) => (abs(z) ? [/** @type {[Pt, string, any]} */ ([of(z), 'AB'[i], THICK])] : []))], [line.filter((q, i) => i % 8 === 0 && Math.abs(q[0]) < 9 && Math.abs(q[1]) < 9), ...axes(2.64)]);
        fig.write(290, 278, `distance of the line from z = 0: ${num(far(), 3)}`, THICK); fig.write(290, 306, flat() ? 'in the chart w: a line through w = 0' : `in the chart w: a circle of radius ${num(r(), 3)}`, { ...THICK, ...mid('blue') });
      }
      const setup = () => { a = [1, 1]; b = [1, -1]; }, now = () => (flat() ? 'the image is a line.' : `the image is a circle of radius $${num(r(), 3)}$.`);
      const goals = fig.goals({
        state: () => [a, b],
        targets: [
          { goal: 'Find a line that is also a line in the chart $w$.', setup, check: () => flat() || now(), hint: 'A line contains the point $\\infty$ of its chart. Which point is $\\infty$ for the chart $w$?', why: 'The line must contain $z=0$, because $z=0$ is the point $w=\\infty$. On the sphere the two charts have equal rights.' },
          { goal: 'Make the image a circle of radius $1$.', setup, check: () => (!flat() && Math.abs(r() - 1) < 1e-9) || now(), hint: 'The point of the line nearest to $0$ goes to the point of the circle farthest from $0$.', why: 'The nearest point has the distance $\\frac12$, and its image has the distance $2$. This is a diameter of the circle.' },
          { goal: 'Find a line whose image does not go through $w=0$.', setup, impossible: true, check: () => (flat() ? 'the line goes through $w=0$.' : 'the circle goes through $w=0$.'), why: 'Far away on the line $z$ is large, so $w=\\frac1z$ is close to $0$. On the sphere every line passes through the point $\\infty$, and two parallel lines meet there.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A walk of z and the value of w that goes with it.
  sheets: {
    height: 330,
    desc: 'On the left a path of the point z. It is yellow on the first sheet and blue on the second sheet; the sheets are cut along the dashed lines. On the right the value w that belongs to z, and the opposite value.',
    draw(fig) {
      const P = fig.plane(140, 125, 49, 2.36), Q = fig.plane(430, 125, 106, 1.1, 1.1, true);
      /** @type {Record<string, { say: string, tex: string, roots: number[], start: Pt, cuts: Pt[][], size: number }>} */ const M = { a: { say: 'w^2 = z', tex: 'w^2=z', roots: [0], start: [1, 0], cuts: [[[-2.36, 0], [0, 0]]], size: 1.69 }, b: { say: 'w^2 = z^2 − 1', tex: 'w^2=z^2-1', roots: [1, -1], start: [2, 0], cuts: [[[-1, 0], [1, 0]]], size: 3 }, c: { say: 'w^2 = z^3 − z', tex: 'w^2=z^3-z', roots: [1, 0, -1], start: [2, 0], cuts: [[[-2.36, 0], [-1, 0]], [[0, 0], [1, 0]]], size: 5.1 } };
      let m = 'a'; /** @type {Pt} */ let z = [1, 0]; /** @type {Pt} */ let w = [1, 0]; /** @type {[Pt, Pt, boolean][]} */ let trail = []; /** @type {number[]} */ let wind = [0];
      const first = () => sheet(M[m].start, M[m].roots), same = (/** @type {Pt} */ p, /** @type {Pt} */ q) => abs(sub(p, q)) < 1e-6, restart = (/** @type {string} */ k) => { m = k; z = M[k].start; w = first(); trail = []; wind = M[k].roots.map(() => 0); }, change = () => { goals.update(); draw(); }, b = fig.choice('sh-m', () => m, (/** @type {string} */ v) => { restart(v); change(); });
      const free = (/** @type {Pt} */ v) => Math.abs(v[0]) <= 2 && Math.abs(v[1]) <= 2 && M[m].roots.every((a) => { const p = sub(z, [a, 0]), q = sub(v, [a, 0]); return abs(q) > 0 && !(Math.abs(p[0] * q[1] - p[1] * q[0]) < 1e-9 && p[0] * q[0] + p[1] * q[1] < 0); });
      const walk = (/** @type {Pt} */ v) => { const from = z, N = 8; for (let i = 1; i <= N; i++) { const q = /** @type {Pt} */ ([from[0] + ((v[0] - from[0]) * i) / N, from[1] + ((v[1] - from[1]) * i) / N]); w = follow(w, z, q, M[m].roots); M[m].roots.forEach((a, k) => { const t = div(sub(q, [a, 0]), sub(z, [a, 0])); wind[k] += Math.atan2(t[1], t[0]) / TAU; }); trail.push([z, q, same(w, sheet(q, M[m].roots))]); z = q; } z = v; trail = trail.slice(-640); };
      const back = () => same(z, M[m].start), kept = () => same(w, first()), around = () => wind.map((t) => Math.round(t));
      function draw() {
        b(); fig.clear(); named(P, 'z', 2.36); for (const c of M[m].cuts) P.path(c, { stroke: paint('mute'), 'stroke-width': 3, 'stroke-dasharray': '6 5' }); for (const [p, q, s] of trail) P.path([p, q], { stroke: paint(s ? 'yellow' : 'blue'), 'stroke-width': 3 });
        for (const a of M[m].roots) P.dot([a, 0], 6, paint('pink')); P.ring(M[m].start, 0.2, { stroke: paint('mute'), 'stroke-width': 1.5 }); const on = same(w, sheet(z, M[m].roots)); P.drag('z', 'the point z', z, { ok: free, step: 0.5, color: paint(on ? 'yellow' : 'blue') }, (v) => { walk(v); change(); });
        panel(Q, 1.1, 1.1); named(Q, 'w', 1.1); Q.path([[-1.1, 0], [1.1, 0]], { stroke: 'var(--line)', 'stroke-width': 1 }); Q.path([[0, -1.1], [0, 1.1]], { stroke: 'var(--line)', 'stroke-width': 1 }); const at = (/** @type {Pt} */ v, k = 1) => /** @type {Pt} */ ([(k * v[0]) / M[m].size, (k * v[1]) / M[m].size]); Q.ring(at(first()), 0.09, { stroke: paint('mute'), 'stroke-width': 1.5 }); Q.dot(at(w, -1), 5, paint('mute')); Q.dot(at(w), 7, paint(on ? 'yellow' : 'blue')); nameDots(Q, 1.1, 1.1, [[at(w), 7], [at(w, -1), 5]], [[at(w), 'w', THICK]], [circle(at(first()), 0.09, 24)]);
        fig.write(290, 278, `z = ${fmt(z)},  w = ${fmt(w)}`, THICK); fig.write(290, 306, trail.length && back() ? (kept() ? 'z is back, and w too' : 'z is back, but w has the other sign') : `${M[m].say}: walk back to the ring`, { ...THICK, ...mid(trail.length && back() ? (kept() ? 'green' : 'pink') : 'mute') });
      }
      const other = (/** @type {string} */ k) => m !== k && `choose $${M[k].tex}$.`, now = () => (!trail.length ? '$z$ has not moved.' : back() ? `$z$ is back, and $w$ ${kept() ? 'has its first value' : 'has the other sign'}.` : '$z$ is not back.');
      const goals = fig.goals({
        state: () => [m, z, w, trail.length],
        targets: [
          { goal: 'For $w^2=z$, walk with $z$ and come back, so that $w$ has the other sign.', setup: () => restart('a'), check: () => other('a') || (trail.length > 0 && back() && !kept()) || now(), hint: 'Look at the pink point.', why: 'One turn around $0$ adds $2\\pi$ to the angle of $z$, but only $\\pi$ to the angle of $w$. The path of $z$ is closed, but the path on the surface is not: it ends on the other sheet.' },
          { goal: 'For $w^2=z^2-1$, walk once around both pink points and come back.', setup: () => restart('b'), check: () => other('b') || (back() && Math.abs(around()[0]) === 1 && around()[0] === around()[1]) || (back() ? `the turns around $1$ and $-1$ are $${around()[0]}$ and $${around()[1]}$.` : now()), hint: 'Stay outside the dashed line.', why: 'Each point changes the sign once, so together they change nothing. A path outside the dashed line never crosses the cut, and it stays on one sheet.' },
          { goal: 'For $w^2=z$, come back with the other sign of $w$, without a turn around $0$.', setup: () => restart('a'), impossible: true, check: () => other('a') || (back() ? `the number of turns around $0$ is $${around()[0]}$, and $w$ ${kept() ? 'has its first value' : 'has the other sign'}.` : now()), why: 'The angle of $w$ is half the angle of $z$. Without a turn around $0$ the angle of $z$ comes back to its first value, and the angle of $w$ too.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The genus of a cover of the sphere from its sheets.
  cover: {
    height: 300,
    desc: 'The sheets of a cover of the sphere as horizontal lines. At six places some sheets can meet in one point. The figure adds the numbers e − 1 and gives the genus.',
    draw(fig) {
      /** @type {Record<number, number[][]>} */ const PARTS = { 2: [[1, 1], [2]], 3: [[1, 1, 1], [2, 1], [3]], 4: [[1, 1, 1, 1], [2, 1, 1], [2, 2], [3, 1], [4]] };
      const Q = fig.plane(148, 125, 1, 140, 105, true); let n = 2, at = [1, 1, 0, 0, 0, 0]; const change = () => { goals.update(); draw(); }, b = fig.choice('co-n', () => n, (/** @type {string} */ v) => { n = +v; at = at.map(() => 0); change(); }), over = () => at.map((i) => PARTS[n][i]), S = () => over().flat().reduce((s, e) => s + e - 1, 0), k = () => hurwitz(n, over()), g = () => k() / 2 + 1, good = () => k() >= -2 && k() % 2 === 0, used = () => at.filter((i) => i).length;
      function draw() {
        b(); fig.clear(); panel(Q, 140, 105); const y = (/** @type {number} */ i) => 60 - i * 36, C = ['yellow', 'blue', 'green', 'violet'];
        for (let i = 0; i < n; i++) for (let j = 0; j <= 6; j++) Q.path([[j ? -115 + (j - 1) * 46 + 14 : -138, y(i)], [j < 6 ? -115 + j * 46 - 14 : 138, y(i)]], { stroke: paint(C[i]), 'stroke-width': 2.5 });
        over().forEach((p, j) => { const x = -115 + j * 46; let i = 0; for (const e of p) { const c = y(i + (e - 1) / 2); for (let s = 0; s < e; s++) Q.path([[x - 14, y(i + s)], [x, c], [x + 14, y(i + s)]], { stroke: paint(C[i + s]), 'stroke-width': 2.5 }); if (e > 1) { Q.dot([x, c], 6, paint('pink')); } i += e; } Q.dot([x, -84], 4, paint(at[j] ? 'pink' : 'mute')); if (at[j]) Q.text([x, -84], p.filter((e) => e > 1).join('+'), { ...THICK, ...mid('pink') }, 0, 19); Q.tap('c' + j, `place ${j + 1}: the sheets meet as ${p.join(' + ')}`, null, corners(x - 22, -103, 44, 206), () => { at = at.map((v, h) => (h === j ? (v + 1) % PARTS[n].length : v)); change(); }); });
        Q.path([[-138, -84], [138, -84]], { stroke: paint('mute'), 'stroke-width': 1.5 });
        const l = lines(fig, 310); l(48, `n = ${n} sheets`, BOLD); l(78, `sum of all e − 1: ${S()}`, bold('pink')); l(118, `2g − 2 = −${2 * n} + ${S()} = ${num(k())}`, BOLD); l(158, good() ? `genus g = ${g()}` : k() % 2 ? 'an odd number: no surface' : 'less than −2: no connected surface', bold(good() ? 'green' : 'pink')); l(210, 'bottom line: the sphere', ink('mute'));
      }
      const setup = (/** @type {number} */ s) => () => { n = s; at = [0, 0, 0, 0, 0, 0]; }, now = () => (n === want() ? `$2g-2=${k()}$.` : `choose $n=${want()}$.`); let need = 2; const want = () => need;
      const goals = fig.goals({
        state: () => [n, at],
        targets: [
          { goal: 'Make a surface of genus $2$ with two sheets.', setup: () => { need = 2; setup(2)(); }, check: () => (n === 2 && good() && g() === 2) || now(), hint: 'With $b$ places where the sheets meet, $2g-2=-4+b$.', why: 'All six places are needed. The surface is $w^2=P(z)$ for a polynomial $P$ of degree $6$ with six different roots.' },
          { goal: 'Make a surface of genus $1$ with three sheets that meet at only three places.', setup: () => { need = 3; setup(3)(); }, check: () => (n === 3 && good() && g() === 1 && used() === 3) || (n === 3 && good() && g() === 1 ? `the sheets meet at $${used()}$ places.` : now()), hint: 'The sum must be $6$.', why: 'At each of the three places all three sheets meet, so the sum is $3\\cdot2=6$. An example is $w^3=z^3-1$, with the projection to $z$.' },
          { goal: 'Make a connected surface with three sheets and the sum $2$.', setup: () => { need = 3; setup(3)(); }, impossible: true, check: () => (n === 3 ? `the sum is $${S()}$, and $g$ would be $${num(g()).replace('−', '-')}$.` : now()), why: 'Then $2g-2=-6+2=-4$ and $g=-1$. A connected surface has $g\\ge0$, so $n$ sheets need at least the sum $2n-2$. In particular, a cover of the sphere without branch points is a union of copies of the sphere.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Glue the sides of a polygon.
  polygon: {
    height: 300,
    desc: 'A polygon whose sides are glued in pairs along their arrows. Corners with the same number become one point. The figure counts them and names the surface.',
    draw(fig) {
      const Q = fig.plane(145, 142, 1, 135, 135, true), W = { 4: 'abab', 6: 'abcabc', 8: 'ababcdcd' }; let word = W[4], back = [false, false, false, false]; const change = () => { goals.update(); draw(); }, b = fig.choice('po-n', () => word.length, (/** @type {string} */ v) => { word = W[/** @type {4 | 6 | 8} */ (+v)]; back = [...word].map(() => false); change(); }), R = () => glued(word, back);
      const name = () => { const { chi, oriented } = R(); return oriented ? (chi === 2 ? 'a sphere' : chi === 0 ? 'a torus' : `genus ${(2 - chi) / 2}`) : chi === 1 ? 'a projective plane' : chi === 0 ? 'a Klein bottle' : `not orientable, χ = ${num(chi)}`; };
      function draw() {
        b(); fig.clear(); panel(Q, 135, 135); const n = word.length, v = Array.from({ length: n }, (_, i) => pol(96, (TAU * (i - 0.5)) / n)), r = R(); Q.path(v, { close: 1, stroke: 'none', fill: wash('blue', 12) });
        [...word].forEach((c, i) => { const p = v[i], q = v[(i + 1) % n], [s, e] = back[i] ? [q, p] : [p, q], col = { a: 'yellow', b: 'blue', c: 'green', d: 'pink' }[c] ?? 'mute', m = /** @type {Pt} */ ([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]), h = abs(m); Q.path([s, e], { stroke: paint(col), 'stroke-width': 3 }); arrow(Q, s, [(e[0] - s[0]) * 0.6, (e[1] - s[1]) * 0.6], paint(col)); Q.text([(m[0] * (h + 20)) / h, (m[1] * (h + 20)) / h], c, { ...THICK, ...mid(col) }, 0, 5); Q.tap('s' + i, `side ${i + 1}, letter ${c}: ${back[i] ? 'clockwise' : 'counterclockwise'}`, null, [p, q, [q[0] * 0.55, q[1] * 0.55], [p[0] * 0.55, p[1] * 0.55]], () => { back = back.map((x, j) => (j === i ? !x : x)); change(); }); });
        v.forEach((p, i) => { Q.dot(p, 4, paint('mute')); Q.text([p[0] * 0.8, p[1] * 0.8], String(r.corner[i]), THICK, 0, 5); });
        const l = lines(fig, 310); l(56, `points from the corners: V = ${r.V}`); l(82, `sides: E = ${n / 2}`); l(108, 'faces: F = 1'); l(146, `χ = V − E + F = ${num(r.chi)}`, BOLD); l(186, r.oriented ? 'orientable' : 'not orientable', bold(r.oriented ? 'green' : 'pink')); l(216, name(), BOLD);
      }
      const setup = (/** @type {4 | 6 | 8} */ n) => () => { word = W[n]; back = [...word].map(() => false); }, now = () => { const r = R(); return `the surface is ${r.oriented ? '' : 'not '}orientable, and $\\chi=${r.chi}$.`; };
      const goals = fig.goals({
        state: () => [word, back],
        targets: [
          { goal: 'Make a torus from four sides.', setup: setup(4), check: () => { const r = R(); return (word.length === 4 && r.oriented && r.chi === 0) || (word.length === 4 ? now() : 'choose four sides.'); }, hint: 'If we walk around the polygon, the two arrows of each letter must have opposite senses.', why: 'We glue the first pair and get a tube. Then we glue its two ends. All four corners become one point, and $\\chi=1-2+1=0$.' },
          { goal: 'Make an orientable surface of genus $2$.', setup: setup(8), check: () => { const r = R(); return (r.oriented && r.chi === -2) || now(); }, hint: 'How do we get $\\chi=-2$ from $V-E+1$?', why: 'Two tori, each with a hole, glued along the edges of the holes. All eight corners become one point, and $\\chi=1-4+1=-2$.' },
          { goal: 'Make an orientable surface for which $\\chi$ is odd.', setup: setup(6), impossible: true, check: () => now(), why: 'An orientable closed surface has $\\chi=2-2g$, an even number. The projective plane has $\\chi=1$, and it is not orientable. So it is not a Riemann surface.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A hyperbolic polygon whose corners must fit together.
  disk: {
    height: 300,
    desc: 'A regular polygon in the hyperbolic disk. Its sides are arcs of circles that are perpendicular to the edge of the disk. The figure gives the sum of its angles.',
    draw(fig) {
      const P = fig.plane(145, 140, 126, 1.04, 1.04, true), ri = fig.control('di-r', 50), ro = fig.control('di-r-v'); let g = 2; const r = () => +ri.value / 100, n = () => 4 * g, change = () => { goals.update(); draw(); }, b = fig.choice('di-g', () => g, (/** @type {string} */ v) => { g = +v; change(); }), A = () => corner(n(), r()), sum = () => n() * A(); ri.addEventListener('input', change);
      function draw() {
        b(); fig.clear(); ro.textContent = 'r = ' + num(r()); P.path(circle([0, 0], 1), { stroke: paint('mute'), 'stroke-width': 1.5, fill: 'var(--inset)' }); const N = n(), h = Math.PI / N, d = (1 + r() ** 2) / (2 * r() * Math.cos(h)), R = Math.sqrt(d * d - 1), C = ['yellow', 'blue', 'green', 'pink', 'violet', 'cyan'], half = Math.atan2(r() * Math.sin(h), d - r() * Math.cos(h));
        const arc = (/** @type {number} */ i) => { const t = 2 * h * i, c = pol(d, t); return Array.from({ length: 25 }, (_, k) => { const s = t + Math.PI + half * (1 - k / 12), p = pol(R, s); return /** @type {Pt} */ ([c[0] + p[0], c[1] + p[1]]); }); };
        P.path(Array.from({ length: N }, (_, i) => arc(i)).flat(), { close: 1, stroke: 'none', fill: wash('blue', 12) }); for (let i = 0; i < N; i++) { const k = 2 * Math.floor(i / 4) + (i % 2), a = arc(i), m = 2 * h * i; P.path(a, { stroke: paint(C[k]), 'stroke-width': 3 }); P.text(pol(d - R + 0.09, m), 'abcdef'[k], { ...THICK, ...mid(C[k]) }, 0, 5); P.dot(pol(r(), m + h), 3.5, paint('mute')); }
        const l = lines(fig, 310); l(56, `${N} sides, genus ${g}`, BOLD); l(92, `one angle: ${num(A(), 1)}°`); l(122, `sum of all angles: ${num(sum(), 1)}°`, bold(near() ? 'green' : 'pink')); l(152, 'one full turn: 360°'); l(192, near() ? 'the corners fit together' : sum() > 360 ? 'the corners overlap' : 'the corners leave a gap', bold(near() ? 'green' : 'pink'));
      }
      const near = () => Math.abs(sum() - 360) < 5, setup = (/** @type {number} */ k) => () => { g = k; ri.value = 50; }, now = (/** @type {number} */ k) => (g === k ? `the sum is $${num(sum(), 1)}^\\circ$.` : `choose the genus $${k}$.`);
      const goals = fig.goals({
        state: () => [g, r()],
        targets: [
          { goal: 'For genus $2$, make the sum of the angles $360^\\circ$, up to $5^\\circ$.', setup: setup(2), check: () => (g === 2 && near()) || now(2), hint: 'A larger polygon has smaller angles.', why: 'All eight corners become one point of the surface, so their angles must fill one full turn. This works for exactly one size, with angles of $45^\\circ$.' },
          { goal: 'Do the same for genus $3$.', setup: setup(3), check: () => (g === 3 && near()) || now(3), hint: 'Twelve angles of $30^\\circ$ are needed.', why: 'A polygon with more sides has a larger sum of angles, so it must be larger. In the hyperbolic plane every sum from $0^\\circ$ up to the sum of the Euclidean polygon is possible.' },
          { goal: 'Do the same for genus $1$, with an error below $0.1^\\circ$.', setup: setup(1), impossible: true, check: () => now(1), why: 'A hyperbolic quadrilateral has a sum of angles below $360^\\circ$. Only the limit of size $0$ would fit. The torus needs a Euclidean quadrilateral: it is $\\mathbb C/\\Lambda$, and its curvature is $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Zeros and poles on a torus.
  torus: {
    height: 300,
    desc: 'A torus as a square whose opposite sides are glued. Green points are the zeros, pink points the poles. A green ring shows the sum of the zeros, a pink ring the sum of the poles.',
    draw(fig) {
      const P = fig.plane(145, 142, 230, 0.58, 0.58, true); let two = 2; /** @type {Pt[]} */ let zs = [[2, 5], [5, 5]]; /** @type {Pt[]} */ let ps = [[1, 3], [3, 1]]; const change = () => { goals.update(); draw(); }, b = fig.choice('to-n', () => two, (/** @type {string} */ v) => { two = +v; change(); }), Z = () => zs.slice(0, two), O = () => ps.slice(0, two), sum = (/** @type {Pt[]} */ l) => /** @type {Pt} */ ([0, 1].map((k) => l.reduce((s, p) => s + p[k], 0) % 8)), good = () => exists(Z(), O()), at = (/** @type {Pt} */ [x, y]) => /** @type {Pt} */ ([x / 8 - 0.5, y / 8 - 0.5]), eq = (/** @type {Pt} */ p, /** @type {Pt} */ q) => p[0] === q[0] && p[1] === q[1];
      function draw() {
        b(); fig.clear(); P.path(corners(-0.5, -0.5, 1, 1), { close: 1, fill: 'var(--inset)', stroke: 'none' }); for (let i = 1; i < 8; i++) for (const s of [[[i / 8 - 0.5, -0.5], [i / 8 - 0.5, 0.5]], [[-0.5, i / 8 - 0.5], [0.5, i / 8 - 0.5]]]) P.path(s, { stroke: 'var(--line)', 'stroke-width': 0.7 });
        for (const y of [-0.5, 0.5]) { P.path([[-0.5, y], [0.5, y]], { stroke: paint('yellow'), 'stroke-width': 2.5 }); arrow(P, [-0.5, y], [0.55, 0], paint('yellow'), undefined, 2.5); } for (const x of [-0.5, 0.5]) { P.path([[x, -0.5], [x, 0.5]], { stroke: paint('blue'), 'stroke-width': 2.5 }); arrow(P, [x, -0.5], [0, 0.55], paint('blue'), undefined, 2.5); }
        P.ring(at(sum(Z())), 0.052, { stroke: paint('green'), 'stroke-width': 2.5 }); P.ring(at(sum(O())), 0.068, { stroke: paint('pink'), 'stroke-width': 2.5 });
        for (const [l, set, c, names, bad] of /** @type {[Pt[], (p: Pt[]) => void, string, string, () => Pt[]][]} */ ([[ps, (p) => { ps = p; }, 'pink', 'PQ', Z], [zs, (p) => { zs = p; }, 'green', 'AB', O]])) l.slice(0, two).forEach((p, i) => { P.drag(names[i], `the ${c === 'pink' ? 'pole' : 'zero'} ${names[i]}`, at(p), { step: 0.125, color: paint(c), r: 7, say: () => `(${p[0]}/8, ${p[1]}/8)`, ok: (v) => { const q = /** @type {Pt} */ ([Math.round((v[0] + 0.5) * 8), Math.round((v[1] + 0.5) * 8)]); return q.every((x) => x >= 0 && x < 8) && !bad().some((o) => eq(o, q)); } }, (v) => { set(l.map((o, j) => (j === i ? [Math.round((v[0] + 0.5) * 8), Math.round((v[1] + 0.5) * 8)] : o))); change(); }); });
        nameDots(P, 0.58, 0.58, [...Z(), ...O()].map((p) => [at(p), 7]), [...O().map((p, i) => [at(p), 'PQ'[i], THICK]), ...(two === 2 && eq(zs[0], zs[1]) ? [[at(zs[0]), 'A = B', THICK]] : Z().map((p, i) => [at(p), 'AB'[i], THICK]))], [circle(at(sum(Z())), 0.052, 24), circle(at(sum(O())), 0.068, 24), corners(-0.5, -0.5, 1, 1), [[-0.5, -0.5], [-0.5, 0.5]]]);
        const l = lines(fig, 310), say = (/** @type {Pt} */ [x, y]) => `(${num(x / 8, 3)}, ${num(y / 8, 3)})`; l(52, `zeros: ${two === 2 ? 'A and B' : 'A'}`, bold('green')); l(78, `their sum: ${say(sum(Z()))}`, ink('green')); l(114, `poles: ${two === 2 ? 'P and Q' : 'P'}`, bold('pink')); l(140, `their sum: ${say(sum(O()))}`, ink('pink')); l(184, good() ? 'there is such a function' : 'there is no such function', bold(good() ? 'green' : 'pink'));
      }
      const setup = (/** @type {number} */ k) => () => { two = k; zs = [[2, 5], [5, 5]]; ps = [[1, 3], [3, 1]]; }, now = () => `the two sums are ${good() ? '' : 'not '}equal.`, need = (/** @type {number} */ k) => two !== k && `choose ${k === 2 ? 'two zeros and two poles' : 'one zero and one pole'}.`;
      const goals = fig.goals({
        state: () => [two, zs, ps],
        targets: [
          { goal: 'Move the zeros and poles so that there is a function with two different zeros.', setup: setup(2), check: () => need(2) || (good() && !eq(zs[0], zs[1])) || (good() ? 'the two zeros are the same point.' : now()), hint: 'The two rings must meet. A point that leaves the square on one side comes back on the other side.', why: 'If the sums are equal in $\\mathbb C/\\Lambda$, there is such a function, and it is unique up to a constant factor. We can choose three of the four points, and the last one is then fixed.' },
          { goal: 'Find a function with a double zero, that is, with $A=B$.', setup: setup(2), check: () => need(2) || (good() && eq(zs[0], zs[1])) || (eq(zs[0], zs[1]) ? now() : '$A\\ne B$.'), hint: 'Solve $2A=P+Q$ in the torus.', why: 'For given poles the equation $2A=P+Q$ has four solutions, because we can add the points of order $2$. These four points are the ramification points of the cover with two sheets that such a function gives.' },
          { goal: 'Find a function with only one zero and only one pole.', setup: setup(1), impossible: true, check: () => need(1) || now(), why: 'Then $A=P$, but a point cannot be a zero and a pole. We can also see it in another way: such a function would be an isomorphism from the torus to the sphere.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which orders can the only pole of a function have?
  gaps: {
    height: 250,
    desc: 'A row of nine cells for the orders 0 to 8 of a pole at one point P. A green cell is an order that occurs. Below each cell stands the dimension of the space of functions with a pole of at most this order.',
    draw(fig) {
      const Q = fig.plane(290, 70, 1, 270, 62, true); let g = 2; /** @type {boolean[]} */ let on = []; const fill = (/** @type {number} */ k) => { g = k; on = Array.from({ length: 9 }, (_, n) => n === 0 || n >= 2 * k); }; fill(2); const change = () => { goals.update(); draw(); }, b = fig.choice('ga-g', () => g, (/** @type {string} */ v) => { fill(+v); change(); }), holes = () => on.filter((x) => !x).length, bad = () => missing(on), good = () => holes() === g && !bad();
      function draw() {
        b(); fig.clear(); let k = 0; on.forEach((x, n) => { const X = -261 + n * 58, box = corners(X, -14, 52, 52), free = n > 0 && n < 2 * g; k += +x; Q.path(box, { close: 1, stroke: paint(x ? 'green' : 'line'), 'stroke-width': x ? 2.5 : 1.5, fill: x ? wash('green', 20) : 'var(--inset)', ...(free ? {} : { 'stroke-dasharray': '4 4' }) }); Q.text([X + 26, 12], String(n), THICK, 0, 5); Q.text([X + 26, -36], String(k), { ...THICK, ...mid('blue') }, 0, 5); if (free) Q.tap('n' + n, `order ${n}: ${x ? 'occurs' : 'does not occur'}`, x, box, () => { on = on.map((y, j) => (j === n ? !y : y)); change(); }); });
        const m = bad(); fig.write(290, 158, 'blue: ℓ(nP), the green cells up to n', { fill: paint('blue') }); fig.write(290, 188, `missing orders: ${holes()}, needed: ${g}`, { ...THICK, ...mid(holes() === g ? 'green' : 'pink') }); fig.write(290, 218, m ? `${m[0]} and ${m[1]} occur, so ${m[0] + m[1]} must occur` : 'every sum of green orders is green', { ...THICK, ...mid(m ? 'pink' : 'green') });
      }
      const need = (/** @type {number} */ k) => g !== k && `choose the genus $${k}$.`, now = () => { const m = bad(); return m ? `the orders $${m[0]}$ and $${m[1]}$ occur, but $${m[0] + m[1]}$ does not.` : `there are $${holes()}$ missing orders.`; };
      const goals = fig.goals({
        state: () => [g, on],
        targets: [
          { goal: 'Genus $2$: choose the orders that occur, so that both conditions hold.', setup: () => fill(2), check: () => need(2) || good() || now(), hint: 'Exactly two of the orders $1,2,3$ are missing.', why: 'The missing orders are $1$ and $2$, or $1$ and $3$. Both happen: the second one at the six branch points of $w^2=P(z)$, the first one at all other points.' },
          { goal: 'Genus $3$: find a solution in which the order $2$ occurs.', setup: () => fill(3), check: () => need(3) || (good() && on[2]) || (good() ? 'the order $2$ does not occur.' : now()), hint: 'With $2$, also $4$ occurs.', why: 'The missing orders are $1,3,5$. A function with a single double pole gives a cover of the sphere with two sheets. Not every surface of genus $3$ has one.' },
          { goal: 'Genus $2$: find a solution in which the orders $2$ and $3$ occur.', setup: () => fill(2), impossible: true, check: () => need(2) || (on[2] && on[3] ? `there ${holes() === 1 ? 'is only $1$ missing order' : `are $${holes()}$ missing orders`}.` : now()), why: 'Then at most the order $1$ is missing. But the theorem of Riemann and Roch asks for exactly $g=2$ missing orders. One missing order belongs to genus $1$, with the functions $\\wp$ and $\\wp\'$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
