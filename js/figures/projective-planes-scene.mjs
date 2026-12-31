// ABOUTME: The figures of the projective plane page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/projective-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { circle, num } from './plane-scene.mjs';
import { nameDots } from './plane-chart.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, THICK = { 'font-weight': 700 }, mute = { ...START, fill: 'var(--mute)' };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const near = (/** @type {number} */ x, /** @type {number} */ y) => Math.abs(x - y) < 1e-6;
const HALO = { 'font-weight': 700, class: 'halo' };

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The part of the line ax + by = c inside the box |x| ≤ m, |y| ≤ n, or nothing. @param {number} a @param {number} b @param {number} c @param {number} m @param {number} n @returns {Pt[] | null} */
export function chord(a, b, c, m, n = m) {
  const d = a * a + b * b; if (d < 1e-12) return null;
  const p = [(a * c) / d, (b * c) / d], v = [-b, a]; let lo = -Infinity, hi = Infinity;
  for (const [k, r] of [[0, m], [1, n]]) { if (Math.abs(v[k]) < 1e-12) { if (Math.abs(p[k]) > r) return null; continue; } const s = (-r - p[k]) / v[k], t = (r - p[k]) / v[k]; lo = Math.max(lo, Math.min(s, t)); hi = Math.min(hi, Math.max(s, t)); }
  return lo < hi ? [[p[0] + lo * v[0], p[1] + lo * v[1]], [p[0] + hi * v[0], p[1] + hi * v[1]]] : null;
}
/** The cross-ratio [A, B; C, D] of four points of the line with ∞, as pairs [p, q] for p/q. @param {Pt} A @param {Pt} B @param {Pt} C @param {Pt} D */
export function crossRatio(A, B, C, D) { const d = (/** @type {Pt} */ x, /** @type {Pt} */ y) => x[0] * y[1] - x[1] * y[0]; return (d(A, C) * d(B, D)) / (d(A, D) * d(B, C)); }
/** The seven points of the plane over the field with two elements. */
export const FANO = /** @type {[number, number, number][]} */ ([[1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]]);
/** Whether three different points of FANO lie on a line. @param {number} i @param {number} j @param {number} k */
export const collinear = (i, j, k) => FANO[i].every((x, t) => (x + FANO[j][t] + FANO[k][t]) % 2 === 0);
/** The triples of chosen points that lie on a line. @param {number[]} s */
export const triples = (s) => s.flatMap((i, a) => s.slice(a + 1).flatMap((j, b) => s.slice(a + b + 2).filter((k) => collinear(i, j, k)).map((k) => [i, j, k])));
/** The points of xy = 1 on the line y = mx + b. @param {number} m @param {number} b */
export function meetings(m, b) {
  if (!m) return b ? { plane: 1, real: 1, infinity: 1, xs: [1 / b] } : { plane: 0, real: 0, infinity: 2, xs: [] };
  const D = b * b + 4 * m, xs = D > 1e-9 ? [(-b + Math.sqrt(D)) / (2 * m), (-b - Math.sqrt(D)) / (2 * m)] : D > -1e-9 ? [-b / (2 * m)] : [];
  return { plane: 2, real: xs.length, infinity: 0, xs };
}

/** Curves by name: equation, the terms of the highest degree on the direction (a, b), and pieces for drawing. */
const T = (/** @type {number} */ a, /** @type {number} */ b, /** @type {(t: number) => Pt} */ f, n = 120) => Array.from({ length: n + 1 }, (_, i) => f(a + ((b - a) * i) / n));
export const CURVES = {
  circle: { name: 'x^2 + y^2 = 1', top: 'a^2 + b^2', at: (/** @type {number} */ a, /** @type {number} */ b) => a * a + b * b, runs: [T(0, 2 * Math.PI, (t) => [Math.cos(t), Math.sin(t)])] },
  parabola: { name: 'y = x^2', top: '−a^2', at: (/** @type {number} */ a) => -a * a, runs: [T(-1.72, 1.72, (t) => [t, t * t])] },
  hyperbola: { name: 'x^2 − y^2 = 1', top: 'a^2 − b^2', at: (/** @type {number} */ a, /** @type {number} */ b) => a * a - b * b, runs: [1, -1].map((s) => T(-1.75, 1.75, (t) => [s * Math.cosh(t), Math.sinh(t)])) },
  cubic: { name: 'y^2 = x^3 + 1', top: '−a^3', at: (/** @type {number} */ a) => -(a ** 3), runs: [T(-Math.sqrt(3), Math.sqrt(3), (t) => [t * t - 1, t * Math.sqrt(3 - 3 * t * t + t ** 4)], 160)] },
};
const FPOS = /** @type {Pt[]} */ ([[-104, -78], [104, -78], [0, -78], [0, 102], [-52, 12], [52, 12], [0, -18]]);
const FLINES = [[0, 1, 2], [0, 3, 4], [1, 3, 5], [0, 5, 6], [1, 4, 6], [2, 3, 6], [2, 4, 5]];

export const FIGURES = {
  // Two lines on the ground and their picture.
  horizon: {
    height: 290,
    desc: 'Left: the ground from above, with your eye at the bottom and two straight lines. Right: what you see. The horizon is a horizontal line, and both lines are straight in the picture too. Parallel lines on the ground meet on the horizon.',
    draw(fig) {
      const G = fig.plane(150, 126, 22, 5, 5, true), V = fig.plane(440, 126, 55, 2, 2, true); const m = fig.control('ho-m', 1), a = fig.control('ho-a', -2), mv = fig.control('ho-m-v'), av = fig.control('ho-a-v'), M = () => +m.value / 2, A = () => +a.value / 2, change = () => { goals.update(); draw(); }; m.addEventListener('input', change); a.addEventListener('input', change);
      // Ground: x = a + m z with the depth z. Picture: u = x/z = m − a v with v = −1/z, moved up so that the horizon is at 1.
      const M0 = -0.5, A0 = 1, H = 1, same = () => near(M(), M0) && near(A(), A0), par = () => near(M(), M0), side = () => near(A(), A0), meet = () => { const v = (M() - M0) / (A() - A0); return /** @type {Pt} */ ([M0 - A0 * v, v]); };
      function draw() {
        mv.textContent = num(M()); av.textContent = num(A()); fig.clear(); G.path(corners(-5, -5, 10, 10), { close: 1, stroke: paint('line'), fill: 'var(--inset)' }); V.path(corners(-2, -2, 4, 4), { close: 1, stroke: paint('line'), fill: 'var(--inset)' }); V.path(corners(-2, -2, 4, 2 + H), { close: 1, stroke: 'none', fill: wash('green', 10) });
        V.path([[-2, H], [2, H]], { stroke: paint('green'), 'stroke-width': 2 });
        /** @type {Pt[][]} */ const ground = [];
        for (const [s, b, c] of /** @type {[number, number, string][]} */ ([[M0, A0, 'blue'], [M(), A(), 'yellow']])) {
          const g = chord(1, -s, b + 4.4 * s, 5), w = chord(1, b, s + b * H, 2); // the eye is at (0, −4.4)
          if (g) ground.push(g);
          if (g) G.path(g.map((z) => /** @type {Pt} */ (z)), { stroke: paint(c), 'stroke-width': 2.5 });
          if (w) { const [p, q] = w[0][1] < w[1][1] ? w : [w[1], w[0]], cut = (/** @type {Pt} */ z) => (z[1] <= H ? z : /** @type {Pt} */ ([s, H])); if (p[1] < H) V.path([p, cut(q)], { stroke: paint(c), 'stroke-width': 2.5 }); }
        }
        G.dot([0, -4.4], 5, paint('ink')); nameDots(G, 5, 5, [[[0, -4.4], 6]], [[[0, -4.4], 'you', HALO]], ground); V.text([-2, H], 'horizon', { ...START, ...mid('green') }, 6, -7);
        if (!same()) { if (par()) { V.dot([M0, H], 7, paint('pink')); } else if (!side()) { const [u, v] = meet(); if (v < 0 && Math.abs(u) <= 1.85 && v + H >= -1.85) V.dot([u, v + H], 7, paint('pink')); } }
        fig.write(295, 260, 'left: from above, right: what you see'); fig.write(295, 284, same() ? 'the two lines are equal' : par() ? 'parallel: they meet on the horizon' : side() ? 'parallel only in the picture' : meet()[1] < 0 ? 'they meet in front of you' : 'they meet behind you', { ...THICK, ...mid('pink') });
      }
      const setup = () => { m.value = 1; a.value = -2; }, no = () => same() && 'the two lines are equal.';
      const goals = fig.goals({
        state: () => [M(), A()],
        targets: [
          { goal: 'Make the two lines meet on the horizon.', setup, check: () => no() || par() || 'they do not meet on the horizon.', hint: 'Give the yellow line the direction of the blue one.', why: 'On the ground these lines are parallel, and they never meet. In the picture they meet in one point, and this point depends only on the direction.' },
          { goal: 'Make the two lines parallel in the picture.', setup, check: () => no() || side() || 'they are not parallel in the picture.', hint: 'Both lines must pass through the same point beside you.', why: 'On the ground they meet beside you, at the depth $0$. There the picture has no point. For the picture this point lies at infinity.' },
          { goal: 'Find two different parallel lines on the ground that meet below the horizon in the picture.', setup, impossible: true, check: () => no() || (par() ? 'they meet on the horizon.' : 'the lines are not parallel on the ground.'), why: 'A line with direction $m$ is seen as $u=m-av$, where $v$ is the height above the horizon. Two of them with the same $m$ and different $a$ meet only where $v=0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Homogeneous coordinates of a point.
  coords: {
    height: 290, last: 104,
    desc: 'The plane with the point (X/Z, Y/Z) for three chosen numbers X, Y, Z. For Z = 0 there is no such point. Then an arrow shows the direction (X, Y).',
    draw(fig) {
      const P = fig.plane(145, 145, 30, 4.4); const x = fig.control('co-x', 1), y = fig.control('co-y', 2), z = fig.control('co-z', 1), out = ['x', 'y', 'z'].map((k) => fig.control(`co-${k}-v`)), v = () => [+x.value, +y.value, +z.value], change = () => { goals.update(); draw(); }; for (const c of [x, y, z]) c.addEventListener('input', change);
      const none = () => v().every((t) => !t), at = () => /** @type {Pt} */ ([v()[0] / v()[2], v()[1] / v()[2]]);
      const same = (/** @type {number[]} */ w) => { const [a, b, c] = v(), [d, e, f] = w; return !none() && near(a * e, b * d) && near(a * f, c * d) && near(b * f, c * e); };
      function draw() {
        const [X, Y, Z] = v(); [X, Y, Z].forEach((t, i) => { out[i].textContent = num(t); }); fig.clear(); const l = lines(fig, 312); l(46, `[X : Y : Z] = [${num(X)} : ${num(Y)} : ${num(Z)}]`, bold('yellow'));
        if (none()) { l(80, 'this is not a point', bold('pink')); return; }
        const seg = chord(Y, -X, 0, 4.3); if (!Z && seg) { const [p, q] = seg, up = p[0] * X + p[1] * Y > 0 ? p : q, n = Math.hypot(up[0], up[1]), e = [up[0] / n, up[1] / n]; P.path([[-up[0], -up[1]], up], { stroke: paint('pink'), 'stroke-width': 3 }); P.path([up, [up[0] - 0.4 * e[0] - 0.2 * e[1], up[1] - 0.4 * e[1] + 0.2 * e[0]], [up[0] - 0.4 * e[0] + 0.2 * e[1], up[1] - 0.4 * e[1] - 0.2 * e[0]]], { close: 1, stroke: 'none', fill: paint('pink') }); l(80, 'a point at infinity', bold('pink')); l(104, `direction (${num(X)}, ${num(Y)})`); }
        if (Z) { const p = at(), inside = Math.abs(p[0]) <= 4.05 && Math.abs(p[1]) <= 4.05; if (inside) P.dot(p, 8, paint('yellow')); l(80, `the point (${num(p[0])}, ${num(p[1])})`, BOLD); if (!inside) l(104, 'outside the picture'); }
      }
      const setup = () => { x.value = 1; y.value = 2; z.value = 1; };
      const goals = fig.goals({
        state: () => v(),
        targets: [
          { goal: 'Find whole numbers for the point $(\\frac12,\\frac32)$.', setup, check: () => same([1, 3, 2]) || (none() ? 'this is not a point.' : 'this is another point.'), hint: 'Use a common denominator.', why: 'For example $[1:3:2]$ or $[-1:-3:-2]$. A point of the plane with fractions gets whole numbers.' },
          { goal: 'Find the point in which all lines with slope $2$ meet.', setup, check: () => same([1, 2, 0]) || (none() ? 'this is not a point.' : v()[2] ? 'this point lies in the plane.' : 'this is another direction.'), hint: 'It lies at infinity. Which direction has the slope $2$?', why: '$[1:2:0]$. The points $(t,2t+b)$ have the coordinates $[1:2+\\frac bt:\\frac1t]$. For large $t$ this comes close to $[1:2:0]$, whatever $b$ is.' },
          { goal: 'Find a point with $X=Y=Z=0$.', setup, impossible: true, check: () => (none() ? 'this is not a point.' : 'one of the numbers is not $0$.'), why: 'Points are lines through the origin of $K^3$, and $(0,0,0)$ does not span a line. At least one of the three numbers must be different from $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // One conic in three charts.
  charts: {
    height: 290,
    desc: 'The curve X squared = Y Z in one of three charts, where Z, Y or X is set to 1. In the first two it is a parabola, in the third a hyperbola with two pieces. A point runs along the curve and can leave a chart.',
    draw(fig) {
      const P = fig.plane(145, 145, 36, 3.6); const s = fig.control('cx-s', 7), out = fig.control('cx-s-v'); let c = 'Z'; const change = () => { goals.update(); draw(); }, b = fig.choice('cx-c', () => c, (/** @type {string} */ v) => { c = v; change(); }); s.addEventListener('input', change);
      // The points [ab : a² : b²] with small whole numbers a, b.
      const AB = /** @type {Pt[]} */ ([[-3, 1], [-2, 1], [-3, 2], [-1, 1], [-1, 2], [0, 1], [1, 2], [1, 1], [3, 2], [2, 1], [3, 1], [1, 0]]), ab = () => AB[+s.value], X = () => { const [u, v] = ab(); return [u * v, u * u, v * v]; };
      const seen = (/** @type {string} */ k) => X()['XYZ'.indexOf(k)] !== 0, at = (/** @type {string} */ k) => { const w = X(), i = 'XYZ'.indexOf(k), r = w.map((t) => t / w[i]).filter((_, j) => j !== i); return /** @type {Pt} */ ([r[0], r[1]]); };
      const names = /** @type {Record<string, string[]>} */ ({ Z: ['x = X/Z, y = Y/Z', 'y = x^2'], Y: ['x = X/Y, z = Z/Y', 'z = x^2'], X: ['y = Y/X, z = Z/X', 'y z = 1'] });
      function draw() {
        b(); out.textContent = `[${X().map((t) => num(t)).join(' : ')}]`; fig.clear(); const R = 3.5; if (c === 'X') for (const g of [1, -1]) P.path(T(1 / R, R, (t) => [g * t, g / t]), { stroke: paint('blue'), 'stroke-width': 3 }); else P.path(T(-Math.sqrt(R), Math.sqrt(R), (t) => [t, t * t]), { stroke: paint('blue'), 'stroke-width': 3 });
        const l = lines(fig, 312), w = 'XYZ'.replace(c, ''); l(46, `chart ${c} = 1`, BOLD); l(70, names[c][0]); l(94, names[c][1], bold('blue')); l(136, `the point [${X().map((t) => num(t)).join(' : ')}]`, bold('yellow'));
        if (seen(c)) { const p = at(c), inside = Math.abs(p[0]) <= 3.36 && Math.abs(p[1]) <= 3.36; if (inside) P.dot(p, 8, paint('yellow')); l(160, `here: (${num(p[0])}, ${num(p[1])})`); if (!inside) l(184, 'outside the picture', mute); } else { l(160, 'is not in this chart', bold('pink')); }
        l(226, `across: ${w[0].toLowerCase()}, up: ${w[1].toLowerCase()}`, mute);
      }
      const setup = (k = 7) => () => { c = 'Z'; s.value = k; }, now = () => 'the point is in this chart.';
      const goals = fig.goals({
        state: () => [c, +s.value],
        targets: [
          { goal: 'In the chart $Z=1$, move the point until it is no longer in the chart.', setup: setup(), check: () => (c !== 'Z' ? 'this is another chart.' : !seen('Z') || now()), hint: 'Follow the parabola to the end.', why: 'It is $[0:1:0]$. The two arms of the parabola $y=x^2$ meet there. In the chart $Y=1$ this is the ordinary point $(0,0)$.' },
          { goal: 'Find a chart in which the curve has two pieces, and a point of the curve that lies in this chart and has equal coordinates there.', setup: setup(10), check: () => (c !== 'X' ? 'here the curve has one piece.' : seen('X') && near(at('X')[0], at('X')[1]) ? true : 'the two coordinates are not equal.'), hint: 'Look at $yz=1$ with $y=z$.', why: 'The points $[1:1:1]$ and $[-1:1:1]=[1:-1:-1]$ are $(1,1)$ and $(-1,-1)$ in this chart. The curve $yz=1$ is a hyperbola. So a parabola and a hyperbola are the same projective curve.' },
          { goal: 'Find a point of the curve that lies in none of the three charts.', setup: setup(), impossible: true, check: () => (seen(c) ? now() : 'it is not in this chart, but in another one.'), why: 'A point has at least one coordinate that is not $0$. If $X\\ne0$, for example, it lies in the chart $X=1$. So the three charts cover the whole plane.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The plane with seven points.
  seven: {
    height: 290,
    desc: 'The projective plane over the field with two elements: seven points with coordinates 0 and 1, and seven lines with three points each. Six lines are drawn as segments and one as a circle. Three of the points lie at infinity.',
    draw(fig) {
      const P = fig.plane(150, 134, 1, 135, 128, true); /** @type {number[]} */ let s = []; const change = () => { goals.update(); draw(); }, on = () => triples([...s].sort());
      function draw() {
        fig.clear(); const hit = on().map((t) => t.join()), look = (/** @type {number[]} */ l) => (hit.includes([...l].sort().join()) ? { stroke: paint('yellow'), 'stroke-width': 4 } : { stroke: paint(l.join() === '0,1,2' ? 'pink' : 'mute'), 'stroke-width': 2 }), draw3 = (/** @type {number[]} */ l) => { const [i, j] = l.reduce((m, a) => l.reduce((n, d) => (Math.hypot(FPOS[a][0] - FPOS[d][0], FPOS[a][1] - FPOS[d][1]) > Math.hypot(FPOS[n[0]][0] - FPOS[n[1]][0], FPOS[n[0]][1] - FPOS[n[1]][1]) ? [a, d] : n), m), [l[0], l[1]]); P.path([FPOS[i], FPOS[j]], look(l)); };
        FLINES.slice(0, 6).forEach(draw3); P.ring([0, -18], 60, look(FLINES[6])); FPOS.forEach((z, i) => { const inf = !FANO[i][2], me = s.includes(i); P.dot(z, 17, me ? paint('yellow') : 'var(--panel2)', { stroke: paint(inf ? 'pink' : 'blue'), 'stroke-width': 2 }); P.text(z, FANO[i].join(''), { 'font-size': 13, 'font-weight': 700, fill: me ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); P.tap(`p${i}`, `point ${FANO[i].join(' : ')}${me ? ', chosen' : ''}`, me, T(0, 2 * Math.PI, (t) => [z[0] + 17 * Math.cos(t), z[1] + 17 * Math.sin(t)], 16), () => { s = me ? s.filter((k) => k !== i) : [...s, i]; change(); }); });
        const l = lines(fig, 312); l(46, '011 stands for [0 : 1 : 1]'); l(82, 'pink: at infinity', bold('pink')); l(106, 'blue: in the plane', bold('blue')); l(146, `chosen: ${s.length}`, bold('yellow')); l(170, `full lines among them: ${on().length}`, bold('yellow'));
      }
      const setup = () => { s = []; }, now = () => `${s.length} chosen, ${on().length ? `with ${on().length === 1 ? 'a full line' : `${on().length} full lines`}` : 'without a full line'}.`;
      const goals = fig.goals({
        state: () => s,
        targets: [
          { goal: 'Choose the three points of a line that contains only one point at infinity.', setup, check: () => (s.length === 3 && on().length === 1 && s.filter((i) => !FANO[i][2]).length === 1) || (s.length === 3 && on().length === 1 ? 'this is the line at infinity.' : now()), hint: 'For three points of a line the coordinates add up to $000$ modulo $2$.', why: 'There are six such lines. Each is a line of the small plane $\\mathbb F_2^2$, which has two points, with the point at infinity of its direction.' },
          { goal: 'Choose four points such that no three of them lie on a line.', setup, check: () => (s.length === 4 && !on().length) || now(), hint: 'Leave out the three points of one line.', why: 'The remaining four points always work. For example $100,010,001,111$. We will need such quadruples in section 6.' },
          { goal: 'Choose five points such that no three of them lie on a line.', setup, impossible: true, check: now, why: 'Take one of the points. The other four would lie on four different lines through it. But only three lines pass through each point.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Points at infinity of a curve.
  infinity: {
    height: 290,
    desc: 'A curve in the plane and a line through the origin with a chosen direction (a, b). The terms of highest degree of the equation, evaluated at (a, b), tell whether the curve has a point at infinity in this direction.',
    draw(fig) {
      const P = fig.plane(145, 145, 42, 3.05); let c = 'hyperbola'; const s = fig.control('in-s', 2), out = fig.control('in-s-v'), change = () => { goals.update(); draw(); }, b = fig.choice('in-c', () => c, (/** @type {string} */ v) => { c = v; change(); }); s.addEventListener('input', change);
      const DIRS = /** @type {Pt[]} */ ([[1, 0], [3, 1], [2, 1], [1, 1], [1, 2], [1, 3], [0, 1], [-1, 3], [-1, 2], [-1, 1], [-2, 1], [-3, 1]]), d = () => DIRS[+s.value], K = () => CURVES[/** @type {'circle'} */ (c)], v = () => K().at(...d());
      function draw() {
        b(); const [p, q] = d(); out.textContent = `(${num(p)}, ${num(q)})`; fig.clear(); const seg = chord(q, -p, 0, 3); if (seg) P.path(seg, { stroke: paint(v() ? 'mute' : 'yellow'), 'stroke-width': v() ? 2 : 3, 'stroke-dasharray': v() ? '6 5' : 'none' });
        for (const r of K().runs) P.path(r.filter(([x, y]) => Math.abs(x) <= 3 && Math.abs(y) <= 3), { stroke: paint('blue'), 'stroke-width': 3 });
        const l = lines(fig, 312); l(46, K().name, bold('blue')); l(70, `highest terms: ${K().top}`); l(110, `direction (a, b) = (${num(p)}, ${num(q)})`, BOLD); l(134, `highest terms there: ${num(v())}`, bold(v() ? 'pink' : 'yellow')); l(174, v() ? 'the curve does not contain' : 'the curve contains', START); l(196, `the point [${num(p)} : ${num(q)} : 0]`, START);
      }
      const setup = (/** @type {string} */ k) => () => { c = k; s.value = 2; };
      const goals = fig.goals({
        state: () => [c, +s.value],
        targets: [
          { goal: 'Find a point at infinity of the hyperbola $x^2-y^2=1$.', setup: setup('hyperbola'), check: () => (c !== 'hyperbola' ? 'this is another curve.' : !v() || 'not in this direction.'), hint: 'The curve comes closer and closer to two lines.', why: 'The highest terms are $a^2-b^2=(a-b)(a+b)$. So there are two points, $[1:1:0]$ and $[1:-1:0]$. They belong to the asymptotes.' },
          { goal: 'Find the point at infinity of $y^2=x^3+1$.', setup: setup('cubic'), check: () => (c !== 'cubic' ? 'this is another curve.' : !v() || 'not in this direction.'), hint: 'When is $-a^3=0$?', why: 'It is $[0:1:0]$, the direction of the vertical lines. The curve gets steeper and steeper. On an elliptic curve this point is usually the neutral element of the group.' },
          { goal: 'Find a point at infinity of the circle with real coordinates.', setup: setup('circle'), impossible: true, check: () => (c !== 'circle' ? 'this is another curve.' : 'not in this direction.'), why: '$a^2+b^2=0$ holds for real numbers only if $a=b=0$. With complex numbers there are two points, $[1:i:0]$ and $[1:-i:0]$. Every circle contains them.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A projective map of the circle.
  conic: {
    height: 290,
    desc: 'Left: a circle, a green line with three points, and the pink line that goes to infinity. Right: the image under the map (x, y) to (x, y) divided by 1 + cx. The circle becomes an ellipse, a parabola or a hyperbola. The three points stay on a line.',
    draw(fig) {
      const A = fig.plane(150, 126, 36, 3.1), B = fig.plane(440, 126, 36, 3.1); const s = fig.control('cn-c', 5), out = fig.control('cn-c-v'), c = () => +s.value / 10, change = () => { goals.update(); draw(); }; s.addEventListener('input', change);
      const f = (/** @type {Pt} */ [x, y]) => /** @type {Pt} */ ([x / (1 + c() * x), y / (1 + c() * x)]), PTS = /** @type {Pt[]} */ ([[-0.25, -0.375], [0.5, 0], [1.5, 0.5]]), kind = () => (near(c(), 1) ? 'a parabola' : c() > 1 ? 'a hyperbola' : c() ? 'an ellipse' : 'the circle');
      function draw() {
        out.textContent = `c = ${num(c())}`; fig.clear(); if (c() && 1 / c() <= 3) A.path([[-1 / c(), -3], [-1 / c(), 3]], { stroke: paint('pink'), 'stroke-width': 2.5, 'stroke-dasharray': '6 5' }); A.ring([0, 0], 1, { stroke: paint('blue'), 'stroke-width': 3 }); const g = chord(1, -2, 0.5, 3); if (g) A.path(g, { stroke: paint('green'), 'stroke-width': 2 });
        // The green line x − 2y = 1/2 goes to x − 2y = (1 + cx)/2 with the old x; in the new coordinates X − 2Y = (1 − cX)/2.
        const h = chord(1 + c() / 2, -2, 0.5, 3); if (h) B.path(h, { stroke: paint('green'), 'stroke-width': 2 });
        /** @type {Pt[]} */ let run = []; const flush = () => { if (run.length > 1) B.path(run, { stroke: paint('blue'), 'stroke-width': 3 }); run = []; }; for (let i = 0; i <= 720; i++) { const t = (i * Math.PI) / 360, z = /** @type {Pt} */ ([Math.cos(t), Math.sin(t)]); if (Math.abs(1 + c() * z[0]) < 1e-6) { flush(); continue; } const w = f(z); if (Math.abs(w[0]) <= 3 && Math.abs(w[1]) <= 3) run.push(w); else flush(); } flush();
        PTS.forEach((p) => { A.dot(p, 6, paint('green')); const w = f(p); if (Math.abs(w[0]) <= 2.9 && Math.abs(w[1]) <= 2.9) B.dot(w, 6, paint('green')); });
        fig.write(295, 260, 'left: before, right: after'); fig.write(295, 284, `the circle becomes ${kind()}`.replace('becomes the circle', 'stays a circle'), { ...THICK, ...mid('blue') });
      }
      const setup = () => { s.value = 5; }, now = () => `now it is ${kind()}.`;
      const goals = fig.goals({
        state: () => c(),
        targets: [
          { goal: 'Turn the circle into a parabola.', setup, check: () => near(c(), 1) || now(), hint: 'The pink line must touch the circle.', why: 'The pink line $1+cx=0$ goes to infinity. For $c=1$ it is a tangent. So exactly one point of the circle goes to infinity, and the image is a parabola.' },
          { goal: 'Turn the circle into a hyperbola.', setup, check: () => c() > 1 + 1e-9 || now(), hint: 'Two points of the circle must go to infinity.', why: 'For $c\\gt1$ the pink line meets the circle in two points. The circle is cut there into two arcs, and each becomes a branch of the hyperbola.' },
          { goal: 'Find a $c$ for which the images of the three green points do not lie on a line.', setup, impossible: true, check: () => 'they lie on the green line.', why: 'The map comes from the matrix with $X\\mapsto X$, $Y\\mapsto Y$, $Z\\mapsto Z+cX$. An invertible matrix maps planes through the origin of $K^3$ to planes through the origin, and these are the lines of $\\mathbb P^2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Pole and polar.
  polar: {
    height: 290,
    desc: 'The unit circle, a movable point P = (a, b) and its line ax + by = 1, and a fixed point Q with its line. P lies on the line of Q exactly if Q lies on the line of P.',
    draw(fig) {
      const P = fig.plane(145, 145, 47, 2.75); let p = /** @type {Pt} */ ([1.5, 1.5]); const Q = /** @type {Pt} */ ([1.5, 0.5]), change = () => { goals.update(); draw(); }, dot = () => p[0] * Q[0] + p[1] * Q[1], self = () => p[0] ** 2 + p[1] ** 2;
      function draw() {
        fig.clear(); P.ring([0, 0], 1, { stroke: paint('mute'), 'stroke-width': 2 }); const g = chord(...Q, 1, 2.7), h = chord(...p, 1, 2.7); if (g) P.path(g, { stroke: paint('green'), 'stroke-width': 2.5 }); if (h) P.path(h, { stroke: paint('yellow'), 'stroke-width': 2.5 }); P.dot(Q, 7, paint('green')); const same = near(p[0], Q[0]) && near(p[1], Q[1]);
        P.drag('P', 'the point P', p, { step: 0.5, r: 9, ok: (/** @type {Pt} */ z) => Math.abs(z[0]) <= 2.5 && Math.abs(z[1]) <= 2.5 }, (/** @type {Pt} */ z) => { p = z; change(); }); nameDots(P, 2.75, 2.75, [[Q, 7], [p, 10]], [[p, 'P', { ...HALO, ...mid('yellow') }], ...(same ? [] : [/** @type {[Pt, string, any]} */ ([Q, 'Q', { ...HALO, ...mid('green') }])])], [circle([0, 0], 1), ...(g ? [g] : []), ...(h ? [h] : []), [[-2.75, 0], [2.75, 0]], [[0, -2.75], [0, 2.75]]]);
        const sum = (/** @type {Pt} */ [a, b]) => { const t = [a ? `${a === 1 ? '' : a === -1 ? '−' : num(a)}x` : '', b ? `${b === 1 ? '' : b === -1 ? '−' : num(b)}y` : ''].filter(Boolean).join(' + ').replace('+ −', '− '); return t ? `${t} = 1` : '0 = 1'; };
        const l = lines(fig, 312); l(46, `P = (${num(p[0])}, ${num(p[1])})`, bold('yellow')); l(70, `its line: ${self() ? sum(p) : 'at infinity'}`, bold('yellow')); l(110, 'Q = (1.5, 0.5)', bold('green')); l(134, `its line: ${sum(Q)}`, bold('green')); l(174, `P lies on Q’s line: ${near(dot(), 1) ? 'yes' : 'no'}`); l(198, `Q lies on P’s line: ${near(dot(), 1) ? 'yes' : 'no'}`); l(222, `P lies on its own line: ${near(self(), 1) ? 'yes' : 'no'}`);
      }
      const setup = () => { p = [1.5, 1.5]; };
      const goals = fig.goals({
        state: () => p,
        targets: [
          { goal: 'Move $P$ until its line goes through $Q$.', setup, check: () => near(dot(), 1) || 'the line of $P$ does not contain $Q$.', hint: 'Move $P$ to a point of the green line.', why: 'Both statements mean $1.5a+0.5b=1$. For example $P=(\\frac12,\\frac12)$ or $P=(1,-1)$.' },
          { goal: 'Find a point $P$ that lies on its own line.', setup, check: () => near(self(), 1) || '$a^2+b^2$ is not $1$.', hint: 'Put $(a,b)$ into $ax+by=1$.', why: 'It lies on the circle, and its line is the tangent there.' },
          { goal: 'Make $P$ lie on the line of $Q$, but $Q$ not on the line of $P$.', setup, impossible: true, check: () => (near(dot(), 1) ? 'both statements are true.' : 'both statements are false.'), why: 'For $P=[a:b:c]$ and $Q=[a\':b\':c\']$ both statements are the equation $aa\'+bb\'-cc\'=0$. It does not change if $P$ and $Q$ exchange their roles.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Four points of a line under a projective map.
  ratio: {
    height: 290,
    desc: 'Two number lines. On the upper one there are the points A = 0, B = 3, C = 1 and a movable point D. The lower one shows their images under the map x to x/(1 − sx). An image can go to infinity and come back from the other side. The cross-ratio stays the same.',
    draw(fig) {
      const U = fig.plane(290, 60, 41, 6.6, 1.1, true), L = fig.plane(290, 156, 41, 6.6, 1.1, true); let D = 2; const s = fig.control('cr-s', 1), out = fig.control('cr-s-v'), k = () => +s.value / 6, change = () => { goals.update(); draw(); }; s.addEventListener('input', change);
      const PT = () => /** @type {[string, number, string][]} */ ([['A', 0, 'blue'], ['B', 3, 'violet'], ['C', 1, 'green'], ['D', D, 'yellow']]), img = (/** @type {number} */ x) => /** @type {Pt} */ ([x, 1 - k() * x]), gone = (/** @type {number} */ x) => near(1 - k() * x, 0), cr = () => crossRatio([0, 1], [3, 1], [1, 1], [D, 1]), SIX = ['−1', '−5/6', '−2/3', '−1/2', '−1/3', '−1/6', '0', '1/6', '1/3', '1/2', '2/3', '5/6', '1'];
      const axis = (/** @type {any} */ P) => { P.path([[-6.5, 0], [6.5, 0]], { stroke: paint('mute'), 'stroke-width': 2 }); for (let i = -6; i <= 6; i++) { P.path([[i, -0.12], [i, 0.12]], { stroke: paint('mute'), 'stroke-width': 1.5 }); if (i % 2 === 0) P.text([i, 0], num(i), { fill: 'var(--mute)', 'font-size': 12 }, 0, 27); } };
      function draw() {
        out.textContent = `s = ${SIX[+s.value + 6]}`; fig.clear(); axis(U); axis(L); for (const [n, x, c] of PT()) { if (n === 'D') U.drag('D', 'the point D', [x, 0], { step: 1, flat: true, r: 9, ok: (/** @type {Pt} */ z) => Math.abs(z[0]) <= 3, by: (/** @type {Pt} */ d) => { let t = D + d[0]; while ([0, 1, 3].includes(t)) t += d[0]; return /** @type {Pt} */ ([Math.abs(t) <= 3 && d[0] ? t : D, 0]); } }, (/** @type {Pt} */ z) => { if (![0, 1, 3].includes(z[0]) && z[0] !== D) { D = z[0]; change(); } }); else U.dot([x, 0], 7, paint(c)); U.text([x, 0], n, { ...THICK, ...mid(c) }, 0, -14); }
        const far = PT().filter(([, x]) => gone(x)), at = PT().filter(([, x]) => !gone(x)).map(([n, x, c]) => /** @type {[string, number, string]} */ ([n, img(x)[0] / img(x)[1], c])); const side = at.map(([, x]) => x), order = at.map((_, i) => i).sort((i, j) => side[i] - side[j]); for (let n = 0; n < 40; n++) order.forEach((j, i) => { const o = order[i - 1], gap = i ? 0.8 - side[j] + side[o] : 0; if (gap > 0) { side[o] -= gap / 2; side[j] += gap / 2; } }); at.forEach(([n, x, c], i) => { L.dot([x, 0], 7, paint(c)); L.text([side[i], 0], `${n}′`, { ...THICK, ...mid(c) }, 0, -14); });
        fig.write(290, 218, far.length ? `${far[0][0]}′ is at infinity` : at.map(([n, x]) => `${n}′ = ${num(x)}`).join(', '), mid(far.length ? 'pink' : 'ink')); fig.write(290, 244, `before: [A, B; C, D] = ${num(cr())}`, { ...THICK, ...mid('yellow') }); fig.write(290, 270, `after: [A′, B′; C′, D′] = ${num(crossRatio(img(0), img(3), img(1), img(D)))}`, { ...THICK, ...mid('yellow') });
      }
      const setup = () => { D = 2; s.value = 1; }, now = () => `the cross-ratio is $${num(cr())}$.`;
      const goals = fig.goals({
        state: () => [D, k()],
        targets: [
          { goal: 'Leave $D=2$ and send it to infinity.', setup, check: () => (D !== 2 ? '$D$ is not $2$.' : gone(2) || `$D'=${num(img(2)[0] / img(2)[1])}$.`), hint: 'Which $x$ makes $1-sx$ equal to $0$?', why: 'For $s=\\frac12$ the image of $2$ is $\\infty$. The two factors with $D$ in the formula are then left out, because their quotient tends to $1$. The value is still $\\frac14$. If $s$ is a little larger, $D\'$ comes back from the left.' },
          { goal: 'Move $D$ until the cross-ratio is $-1$.', setup, check: () => near(cr(), -1) || now(), hint: 'Solve $\\frac{(0-1)(3-D)}{(0-D)(3-1)}=-1$.', why: 'For $D=-3$. Four such points are called harmonic: $C$ divides the segment from $A$ to $B$ inside in the ratio $1:2$, and $D$ divides it outside in the same ratio.' },
          { goal: 'Leave $D=2$ and change the cross-ratio with $s$.', setup, impossible: true, check: () => (D !== 2 ? '$D$ is not $2$.' : 'the cross-ratio is still $0.25$.'), why: 'The difference of two images is $\\frac{x-y}{(1-sx)(1-sy)}$. In the cross-ratio each point appears once above and once below, so the denominators cancel.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A line and a hyperbola.
  bezout: {
    height: 290,
    desc: 'The hyperbola xy = 1 and the line y = mx + b. The number of common points in the plane and at infinity is shown. Counted with complex numbers and with multiplicity it is always 2.',
    draw(fig) {
      const P = fig.plane(145, 145, 36, 3.6); const m = fig.control('be-m', 2), b = fig.control('be-b', 1), mv = fig.control('be-m-v'), bv = fig.control('be-b-v'), M = () => +m.value / 2, B = () => +b.value / 2, V = () => meetings(M(), B()), change = () => { goals.update(); draw(); }; m.addEventListener('input', change); b.addEventListener('input', change);
      function draw() {
        mv.textContent = num(M()); bv.textContent = num(B()); fig.clear(); for (const g of [1, -1]) P.path(T(1 / 3.5, 3.5, (t) => [g * t, g / t]), { stroke: paint('blue'), 'stroke-width': 3 }); const h = chord(M(), -1, -B(), 3.5); if (h) P.path(h, { stroke: paint('green'), 'stroke-width': 2.5 }); const v = V(); for (const x of v.xs) { const y = 1 / x; if (Math.abs(x) <= 3.36 && Math.abs(y) <= 3.36) P.dot([x, y], 8, paint('yellow')); }
        const l = lines(fig, 312), eq = `y = ${M() ? `${M() === 1 ? '' : M() === -1 ? '−' : num(M())}x` : ''}${B() ? `${M() ? (B() > 0 ? ' + ' : ' − ') : B() < 0 ? '−' : ''}${num(Math.abs(B()))}` : M() ? '' : '0'}`; l(46, 'x y = 1', bold('blue')); l(70, eq, bold('green')); l(110, `in the plane: ${v.plane}`, bold('yellow')); l(134, v.plane === 2 ? (v.real === 2 ? 'both real' : v.real ? 'one point, counted twice' : 'both not real') : v.plane ? 'one real point' : 'none, not even complex'); l(174, `at infinity: ${v.infinity}`, bold('pink')); l(198, v.infinity === 2 ? '[1 : 0 : 0], counted twice' : v.infinity ? '[1 : 0 : 0]' : 'none');
      }
      const setup = () => { m.value = 2; b.value = 1; }, now = () => `there ${V().plane === 1 ? 'is' : 'are'} $${V().plane}$ in the plane and $${V().infinity}$ at infinity.`;
      const goals = fig.goals({
        state: () => [M(), B()],
        targets: [
          { goal: 'Find a line with one common point in the plane and one at infinity.', setup, check: () => V().infinity === 1 || now(), hint: 'The hyperbola has the points $[1:0:0]$ and $[0:1:0]$ at infinity. Which lines contain the first one?', why: 'The horizontal lines $y=b$ with $b\\ne0$. They have the direction of an asymptote.' },
          { goal: 'Find a line without a common point in the plane, also with complex numbers.', setup, check: () => !V().plane || now(), hint: 'Use an asymptote.', why: 'For $y=0$ the equation $xy=1$ becomes $0=1$. The line touches the hyperbola at infinity, in $[1:0:0]$, and this counts twice.' },
          { goal: 'Find a line with more or fewer than $2$ common points, counted in this way.', setup, impossible: true, check: now, why: 'On a line the equation of degree $2$ becomes a homogeneous equation of degree $2$ in two unknowns. Over $\\mathbb C$ it has exactly two solutions, counted with multiplicity. This is the first case of the theorem below.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
