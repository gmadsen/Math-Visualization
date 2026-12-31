// ABOUTME: The figures of the page on characteristic classes: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/class-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { arrow } from './plane-chart.mjs';
import { num } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 }, THICK = { 'font-weight': 700 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) }), thick = (/** @type {string} */ c) => ({ ...THICK, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

const range = (/** @type {number} */ a, /** @type {number} */ b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), sum = (/** @type {number[]} */ v) => v.reduce((a, b) => a + b, 0), sq = '^{2}';
/** The signs between three pieces of a strip: f says how the arrow of each piece points, t whether the strip is twisted between piece i and piece i + 1. @param {number[]} f @param {number[]} t */
export const signs = (f, t) => t.map((s, i) => f[i] * f[(i + 1) % 3] * s);
/** The binomial number k over i, modulo 2. @param {number} k @param {number} i */
export const odd = (k, i) => +(i >= 0 && (k & i) === i);
/** For which i > 0 is the class wᵢ of k copies of the tautological line bundle on real projective n-space not zero? @param {number} k @param {number} n */
export const whitney = (k, n) => range(1, n).filter((i) => odd(k, i));
/** How often a closed curve of vectors turns around 0. @param {(t: number) => Pt} v */
export const turns = (v) => { let s = 0; for (let i = 0; i < 720; i++) { const a = v((i * Math.PI) / 360), b = v(((i + 1) * Math.PI) / 360); s += Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]); } return Math.round(s / (2 * Math.PI)) + 0; };
/** A vector field on the plane with a zero of index +1 or −1 at each given point (0: no zero there). @param {Pt[]} at @param {number[]} kind */
export const field = (at, kind) => (/** @type {Pt} */ z) => at.reduce((v, p, i) => { if (!kind[i]) return v; const x = z[0] - p[0], y = kind[i] * (z[1] - p[1]); return /** @type {Pt} */ ([v[0] * x - v[1] * y, v[0] * y + v[1] * x]); }, /** @type {Pt} */ ([1, 0]));
/** The profile of a surface of revolution as points [distance from the axis, height]: a sphere or a torus, changed by the numbers s and t. @param {string} kind @param {number} s @param {number} t @returns {Pt[]} */
export const profile = (kind, s, t) => range(0, 240).map((i) => { if (kind === 'sphere') { const a = (Math.PI * i) / 240, r = 1 + s * Math.cos(2 * a) + t * Math.cos(a); return [r * Math.sin(a), r * Math.cos(a)]; } const a = (Math.PI * i) / 120, r = 0.42 + 0.4 * s; return [1.2 + r * Math.cos(a), -r * (1 + t) * Math.sin(a)]; });
/** The curvature of the surface, added up over small bands, one number for each inner point of the profile, in units of 2π. @param {Pt[]} c @param {boolean} closed */
export function curvature(c, closed) {
  const slope = c.slice(1).map((p, i) => (p[0] - c[i][0]) / Math.hypot(p[0] - c[i][0], p[1] - c[i][1]));
  const k = slope.slice(1).map((x, i) => slope[i] - x);
  return closed ? [...k, slope[slope.length - 1] - slope[0]] : [1 - slope[0], ...k, slope[slope.length - 1] + 1];
}
/** Signature of the form ax² + 2bxy + cy², or null if it is degenerate. @param {number} a @param {number} b @param {number} c */
export const signature = (a, b, c) => { const d = a * c - b * b; return d === 0 ? null : d < 0 ? 0 : a > 0 ? 2 : -2; };
/** What each fixed point adds to the integral of the m-th power of the hyperplane class. @param {number[]} t @param {number} m */
export const parts = (t, m) => t.map((x, i) => x ** m / t.reduce((p, y, j) => (j === i ? p : p * (x - y)), 1));
/** A quadratic form as text. @param {number} a @param {number} b @param {number} c */
const formula = (a, b, c) => { let s = ''; for (const [k, m] of /** @type {[number, string][]} */ ([[a, 'x' + sq], [2 * b, 'xy'], [c, 'y' + sq]])) if (k) s += (s ? (k < 0 ? ' − ' : ' + ') : k < 0 ? '−' : '') + (Math.abs(k) === 1 ? '' : Math.abs(k)) + m; return s || '0'; };
const polar = (/** @type {number} */ r, /** @type {number} */ deg) => /** @type {Pt} */ ([r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)]);
const arc = (/** @type {number} */ r, /** @type {number} */ a, /** @type {number} */ b) => range(0, 24).map((i) => polar(r, a + ((b - a) * i) / 24));
/** The parts of a curve that lie in the frame. @param {any} P @param {Pt[]} zs @param {number} a @param {number} b @param {any} style */
function inFrame(P, zs, a, b, style) { let run = /** @type {Pt[]} */ ([]); for (const z of [...zs, null]) { if (z && Math.abs(z[0]) <= a && Math.abs(z[1]) <= b) run.push(z); else { if (run.length > 1) P.path(run, style); run = []; } } }

/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

export const FIGURES = {
  // A strip from three pieces.
  strip: {
    height: 300, last: 250,
    desc: 'Three pieces of a strip, arranged in a ring. Each piece has three arrows across the strip. Between two pieces, two lines show how the edges are joined: straight or crossed. A sign says whether the arrows of the two pieces agree.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), COL = ['yellow', 'blue', 'violet'], mid0 = (/** @type {number} */ i) => 90 - 120 * i; let f = [1, 1, 1], t = [-1, -1, 1], was = t; const change = () => { goals.update(); draw(); }, G = () => signs(f, t), prod = () => G().reduce((a, b) => a * b, 1);
      function draw() {
        fig.clear(); const g = G();
        for (const i of [0, 1, 2]) {
          const m = mid0(i), box = [...arc(100, m - 44, m + 44), ...arc(56, m + 44, m - 44)]; P.path(box, { close: 1, fill: wash(COL[i], 14), stroke: paint(COL[i]), 'stroke-width': 2 });
          for (const d of [-32, 0, 32]) { const a = polar(f[i] > 0 ? 61 : 95, m + d), b = polar(f[i] > 0 ? 95 : 61, m + d); arrow(P, a, [b[0] - a[0], b[1] - a[1]], paint(COL[i]), undefined, 3); }
          P.tap('f' + i, `piece ${i + 1}, arrows point ${f[i] > 0 ? 'out' : 'in'}`, null, box, () => { f = f.map((v, j) => (j === i ? -v : v)); change(); });
          const c = m - 60, twist = t[i] < 0; for (const [r, s] of twist ? [[100, 56], [56, 100]] : [[100, 100], [56, 56]]) P.path(range(0, 12).map((k) => polar(r + ((s - r) * k) / 12, c + 16 - (32 * k) / 12)), { stroke: paint('mute'), 'stroke-width': 2 });
          P.text(polar(118, c), g[i] > 0 ? '+' : '−', { ...thick(g[i] > 0 ? 'green' : 'pink'), 'font-size': 20 }, 0, 6);
          P.tap('t' + i, `the joint after piece ${i + 1}, ${twist ? 'crossed' : 'straight'}`, null, [...arc(108, c - 15, c + 15), ...arc(48, c + 15, c - 15)], () => { t = t.map((v, j) => (j === i ? -v : v)); change(); });
        }
        const n = t.filter((v) => v < 0).length, l = lines(fig, 312); l(48, `crossed joints: ${n}`, BOLD); l(96, `signs: ${g.map((v) => (v > 0 ? '+' : '−')).join('  ')}`); l(120, `their product: ${prod() > 0 ? '+1' : '−1'}`, bold(prod() > 0 ? 'green' : 'pink')); l(168, prod() > 0 ? 'a cylinder' : 'a Möbius strip', bold(prod() > 0 ? 'green' : 'pink')); l(216, 'tap a piece to turn its arrows'); l(240, 'tap a joint to cross it');
      }
      const goals = fig.goals({
        state: () => [f, t],
        targets: [
          { goal: 'Turn arrows only, until all three signs are $+$.', setup: () => { f = [1, 1, 1]; t = was = [-1, -1, 1]; }, check: () => (t.join() !== was.join() ? 'you changed a joint.' : G().every((v) => v > 0) || 'there is still a sign $-$.'), hint: 'Which piece lies between the two signs $-$?', why: 'If we turn the arrows of one piece, both signs at its ends change. Now the arrows fit together everywhere. The strip is a cylinder, although two joints are crossed.' },
          { goal: 'Make a Möbius strip with three signs $-$.', setup: () => { f = [1, 1, 1]; t = was = [-1, -1, 1]; }, check: () => G().every((v) => v < 0) || 'there is a sign $+$.', hint: 'The third joint is still straight.', why: 'The product of the signs is $(-1)^3=-1$. If you turn the arrows of one piece, only one sign $-$ remains, but the product stays.' },
          { goal: 'One joint is crossed. Turn arrows only, until all three signs are $+$.', setup: () => { f = [1, 1, 1]; t = was = [1, 1, -1]; }, impossible: true, check: () => (t.join() !== was.join() ? 'you changed a joint.' : 'there is a sign $-$.'), why: 'Each turn changes two signs, so the product of the three signs stays $-1$. But three signs $+$ have the product $+1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Stiefel–Whitney classes on projective space.
  pascal: {
    height: 300, last: 250,
    desc: 'The triangle of Pascal modulo 2, with the rows 0 to 8: a green cell stands for 1, a dark cell for 0. A yellow frame marks the row k up to the place n.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), K = slider(fig, 'cp-k', 3, () => change()), N = slider(fig, 'cp-n', 4, () => change()); const change = () => { goals.update(); draw(); }, W = () => whitney(K.v, N.v), w = (/** @type {number} */ i) => W().includes(i);
      function draw() {
        K.show(num(K.v)); N.show(num(N.v)); fig.clear(); const at = (/** @type {number} */ k, /** @type {number} */ i) => /** @type {Pt} */ ([(i - k / 2) * 30, 104 - 26 * k]);
        for (const k of range(0, 8)) for (const i of range(0, k)) { const [x, y] = at(k, i), on = odd(k, i), here = k === K.v && i <= N.v; P.path(corners(x - 14, y - 12, 28, 24), { close: 1, fill: on ? wash('green', here ? 40 : 16) : 'var(--inset)', stroke: paint('line'), 'stroke-width': 1 }); P.text([x, y], String(on), here ? THICK : mid('mute'), 0, 5); }
        const e = Math.min(K.v, N.v), [x, y] = at(K.v, 0); P.path(corners(x - 14, y - 12, 30 * e + 28, 24), { close: 1, stroke: paint('yellow'), 'stroke-width': 3 });
        const v = W(), l = lines(fig, 312); l(48, `${K.v} copies of γ on RP^{${N.v}}`, BOLD); l(96, v.length ? 'the class w_i is not 0 for' : 'all classes w_i are 0', bold(v.length ? 'green' : 'mute')); if (v.length) l(120, `i = ${v.join(', ')}`, bold('green')); l(168, w(1) ? 'w_1 = a: not orientable' : 'w_1 = 0: orientable'); l(192, N.v < 2 ? 'there is no w_2' : w(2) ? 'w_2 = a^{2}' : 'w_2 = 0'); l(240, K.v === N.v + 1 ? 'k = n + 1' : 'yellow frame: row k, up to n', K.v === N.v + 1 ? BOLD : bold('yellow'));
      }
      const setup = () => { K.v = 3; N.v = 4; };
      const goals = fig.goals({
        state: () => [K.v, N.v],
        targets: [
          { goal: 'Find an orientable bundle with $w_2\\ne0$.', setup, check: () => (w(1) ? '$w_1$ is not $0$.' : w(2) || '$w_2=0$.'), hint: 'The second place of the row must be $0$, and the third one $1$.', why: 'For $k=2$ and $k=6$. The numbers $\\binom21=2$ and $\\binom61=6$ are even, $\\binom22=1$ and $\\binom62=15$ are odd.' },
          { goal: 'Take $k=n+1$ and $n\\ge2$. Make all classes $w_1,w_2,\\dots$ zero.', setup, check: () => (K.v !== N.v + 1 ? '$k$ is not $n+1$.' : N.v < 2 ? 'take a larger $n$.' : W().length === 0 || 'some class is not $0$.'), hint: 'Which rows of the triangle have only zeros between the two ends?', why: 'The rows $4$ and $8$, so $n=3$ and $n=7$. In general $k$ must be a power of $2$. The theorem below says what this bundle has to do with the tangent bundle.' },
          { goal: 'Find a bundle with $w_1=0$, $w_2=0$ and $w_3\\ne0$.', setup, impossible: true, check: () => (w(1) ? '$w_1$ is not $0$.' : w(2) ? '$w_2$ is not $0$.' : '$w_3=0$.'), why: 'If $\\binom k1=k$ and $\\binom k2$ are even, then $k$ is a multiple of $4$. Then $\\binom k3$ is even too. In fact this is true for all bundles: if $w_1=w_2=0$, then $w_3=0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Line bundles on the sphere.
  wind: {
    height: 300, last: 250,
    desc: 'Twenty arrows on a circle. They show the vector z to the power d at the point z of the circle. The number of full turns of the arrow on the way around the circle is the degree.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), D = slider(fig, 'cw-a', 1, () => change()), M = slider(fig, 'cw-b', 1, () => change()); let k = 'L'; const change = () => { goals.update(); draw(); }, show = fig.choice('cw-k', () => k, (/** @type {string} */ t) => { k = t; change(); }), all = () => D.v + M.v, now = () => (k === 'L' ? D.v : k === 'M' ? M.v : all());
      function draw() {
        show(); D.show(num(D.v)); M.show(num(M.v)); fig.clear(); const d = now(), c = k === 'L' ? 'yellow' : k === 'M' ? 'blue' : 'green'; P.ring([0, 0], 88, { stroke: paint('line') });
        for (const i of range(0, 19)) { const p = polar(88, 18 * i), v = polar(26, 18 * i * d); arrow(P, p, v, paint(c), undefined, i ? 2 : 4); P.dot(p, i ? 2.5 : 5, paint(i ? 'mute' : 'pink')); }
        const n = Math.abs(d), name = k === 'T' ? 'the product' : k, l = lines(fig, 312); l(48, `the arrows of ${name}`, bold(c)); l(72, d === 0 ? 'they do not turn' : `they turn ${n} ${n === 1 ? 'time' : 'times'}`); if (d) l(96, d > 0 ? 'counterclockwise' : 'clockwise'); l(144, `degree of L: ${num(D.v)}`, bold('yellow')); l(168, `degree of M: ${num(M.v)}`, bold('blue')); l(192, `degree of the product: ${num(all())}`, bold('green')); l(240, 'pink: start of the round trip', bold('pink'));
      }
      const setup = () => { D.v = 1; M.v = 1; k = 'L'; };
      const goals = fig.goals({
        state: () => [D.v, M.v, k],
        targets: [
          { goal: 'Let $L$ have a degree that is not $0$, and let the arrows of $L\\otimes M$ not turn.', setup, check: () => (D.v === 0 ? '$L$ has the degree $0$.' : all() === 0 || `$L\\otimes M$ has the degree $${all()}$.`), hint: 'The arrows of $M$ must turn in the other direction.', why: 'If $M$ has the degree $-d$, then $z^dz^{-d}=1$. So for each $L$ there is an $M$ with a trivial product.' },
          { goal: 'The arrows of $L$ turn once clockwise, those of $L\\otimes M$ once counterclockwise.', setup, check: () => (D.v !== -1 ? '$L$ does not turn once clockwise.' : all() === 1 || `$L\\otimes M$ has the degree $${all()}$.`), hint: 'The degrees are added.', why: '$-1+2=1$. So $M$ has the degree $2$. Up to isomorphism, this is the tangent bundle of the sphere.' },
          { goal: 'Let $L$ and $M$ have the same degree, and $L\\otimes M$ the degree $3$.', setup, impossible: true, check: () => (D.v !== M.v ? 'the degrees of $L$ and $M$ are different.' : `$L\\otimes M$ has the degree $${all()}$.`), why: 'Then $2d=3$, but $d$ is a whole number. So a product $L\\otimes L$ never has an odd degree.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Sums of two line bundles.
  split: {
    height: 300, last: 250,
    desc: 'A plane with the axes a and b. The yellow point stands for the sum of the line bundles of the degrees a and b. A blue line shows the points with the same sum, a violet hyperbola those with the same product.',
    draw(fig) {
      const A = 142 / 28, B = 126 / 28, P = fig.plane(152, 140, 28, A, B); let z = /** @type {Pt} */ ([1, 2]); const change = () => { goals.update(); draw(); }; const c1 = () => z[0] + z[1], c2 = () => z[0] * z[1];
      function draw() {
        fig.clear(); inFrame(P, range(-100, 100).map((i) => [i / 20, c1() - i / 20]), A, B, { stroke: paint('blue') }); if (c2()) for (const s of [1, -1]) inFrame(P, range(1, 250).map((i) => [(s * i) / 50, (s * 50 * c2()) / i]), A, B, { stroke: paint('violet') }); else for (const v of [[[-A, 0], [A, 0]], [[0, -B], [0, B]]]) P.path(v, { stroke: paint('violet') }); const low = z[0] * z[1] > 0; P.text([A - 0.3, 0], 'a', { ...mid('mute'), class: 'halo' }, 0, low ? 16 : -7); P.text([0, B - 0.5], 'b', { ...mid('mute'), class: 'halo' }, low ? -11 : 11, 5); if (z[0] !== z[1]) P.dot([z[1], z[0]], 7, 'var(--inset)', { stroke: paint('yellow'), 'stroke-width': 2.5 });
        P.drag('z', 'the degrees a and b', z, { step: 1, ok: (w) => Math.abs(w[0]) <= 3 && Math.abs(w[1]) <= 3 }, (w) => { z = w; change(); });
        const l = lines(fig, 312); l(48, `a = ${num(z[0])},  b = ${num(z[1])}`, BOLD); l(96, `blue: a + b = ${num(c1())}`, bold('blue')); l(120, 'this is the class c_1'); l(168, `violet: ab = ${num(c2())}`, bold('violet')); l(192, 'this is the class c_2'); l(240, 'drag the yellow point');
      }
      const setup = () => { z = [1, 2]; };
      const goals = fig.goals({
        state: () => z,
        targets: [
          { goal: 'Find a sum with $c_1=1$ and $c_2=-6$.', setup, check: () => (c1() === 1 && c2() === -6) || `now $c_1=${c1()}$ and $c_2=${c2()}$.`, hint: 'Two numbers with the sum $1$ and the product $-6$.', why: '$a$ and $b$ are the roots of $t^2-c_1t+c_2=t^2-t-6$. They are $3$ and $-2$.' },
          { goal: 'Find a sum with $c_1=0$ that is not trivial.', setup, check: () => (c1() !== 0 ? `now $c_1=${c1()}$.` : c2() !== 0 || 'this is the trivial bundle.'), hint: 'Stay on the line $a+b=0$.', why: '$\\mathcal O(a)\\oplus\\mathcal O(-a)$ has $c_1=0$, but $c_2=-a^2$. So $c_1$ alone does not see everything.' },
          { goal: 'Find a sum with $c_1=3$ and $c_2=3$. These are the classes of the tangent bundle of $\\mathbb P^2$.', setup, impossible: true, check: () => `now $c_1=${c1()}$ and $c_2=${c2()}$.`, why: '$a$ and $b$ would be roots of $t^2-3t+3$. But $9-12<0$, so there are no real roots. The tangent bundle of $\\mathbb P^2$ is not a sum of two line bundles.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The first Pontryagin class of such a sum.
  circle: {
    height: 300, last: 250,
    desc: 'A plane with the axes a and b. The yellow point stands for the sum of the line bundles of the degrees a and b. A green circle around 0 goes through it. White points show the sums that we get by changing the sign of a or b. They are the same real bundle.',
    draw(fig) {
      const A = 142 / 28, B = 126 / 28, P = fig.plane(152, 140, 28, A, B); let z = /** @type {Pt} */ ([1, 1]); const change = () => { goals.update(); draw(); }; const p1 = () => z[0] ** 2 + z[1] ** 2;
      function draw() {
        fig.clear(); P.ring([0, 0], Math.sqrt(p1()), { stroke: paint('green'), 'stroke-width': 2.5 }); const low = z[0] * z[1] > 0; P.text([A - 0.3, 0], 'a', { ...mid('mute'), class: 'halo' }, 0, low ? 16 : -7); P.text([0, B - 0.5], 'b', { ...mid('mute'), class: 'halo' }, low ? -11 : 11, 5); for (const w of [[-z[0], z[1]], [z[0], -z[1]], [-z[0], -z[1]]]) if (w[0] !== z[0] || w[1] !== z[1]) P.dot(w, 6, 'var(--inset)', { stroke: paint('green'), 'stroke-width': 2.5 });
        P.drag('z', 'the degrees a and b', z, { step: 1, ok: (w) => Math.abs(w[0]) <= 3 && Math.abs(w[1]) <= 3 }, (w) => { z = w; change(); });
        const l = lines(fig, 312); l(48, `a = ${num(z[0])},  b = ${num(z[1])}`, BOLD); l(96, `green: p_1 = ${num(p1())}`, bold('green')); l(120, 'the square of the radius'); l(168, `c_1 = ${num(z[0] + z[1])}`); l(192, `c_2 = ${num(z[0] * z[1])}`); l(240, 'drag the yellow point');
      }
      const setup = () => { z = [1, 1]; };
      const goals = fig.goals({
        state: () => z,
        targets: [
          { goal: 'Find a sum with $p_1=5$ and $c_1=1$.', setup, check: () => (p1() === 5 && z[0] + z[1] === 1) || `now $p_1=${p1()}$ and $c_1=${z[0] + z[1]}$.`, hint: 'Which points with whole numbers lie on the circle with the radius $\\sqrt5$?', why: 'The points are $(2,-1)$ and $(-1,2)$. On the same circle are $(1,2)$ with $c_1=3$ and $(-1,-2)$ with $c_1=-3$.' },
          { goal: 'Find a sum with $p_1=8$ and $c_1=0$.', setup, check: () => (p1() === 8 && z[0] + z[1] === 0) || `now $p_1=${p1()}$ and $c_1=${z[0] + z[1]}$.`, hint: '$b=-a$.', why: 'The points $(2,-2)$ and $(-2,2)$. The bundle with $(2,2)$ has the same $p_1$, since $\\mathcal O(-2)$ and $\\mathcal O(2)$ are the same real bundle.' },
          { goal: 'Find a sum with $p_1=3$. This is the class of the tangent bundle of $\\mathbb P^2$.', setup, impossible: true, check: () => `now $p_1=${p1()}$.`, why: '$3$ is not a sum of two squares of whole numbers. So even as a real bundle, the tangent bundle of $\\mathbb P^2$ is not a sum of two oriented bundles of rank $2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A vector field on the sphere.
  field: {
    height: 300, last: 250,
    desc: 'Arrows of a vector field on the plane, all drawn with the same length. At the points A and B the field can have a zero of index 1, a zero of index minus 1, or no zero. The sphere is the plane with one more point, called infinity.',
    draw(fig) {
      const U = 36, P = fig.plane(152, 140, U, 142 / U, 126 / U, true); let z = /** @type {Pt[]} */ ([[-1, 0], [1, 0]]), k = [1, -1]; const change = () => { goals.update(); draw(); };
      const showA = fig.choice('cf-a', () => String(k[0]), (/** @type {string} */ t) => { k = [+t, k[1]]; change(); }), showB = fig.choice('cf-b', () => String(k[1]), (/** @type {string} */ t) => { k = [k[0], +t]; change(); }), inner = () => sum(k), far = () => 2 - inner(), zeros = () => k.filter((v) => v).length;
      function draw() {
        showA(); showB(); fig.clear(); const v = field(z, k);
        for (const i of range(-5, 5)) for (const j of range(-4, 4)) { const p = /** @type {Pt} */ ([0.7 * i, 0.75 * j]); if (z.some((a, q) => k[q] && Math.hypot(a[0] - p[0], a[1] - p[1]) < 0.45)) continue; const w = v(p), n = Math.hypot(w[0], w[1]), d = /** @type {Pt} */ ([(0.5 * w[0]) / n, (0.5 * w[1]) / n]); arrow(P, [p[0] - d[0] / 2, p[1] - d[1] / 2], d, paint('blue'), undefined, 2); }
        z.forEach((a, q) => { if (!k[q]) return; P.drag('AB'[q], 'the zero ' + 'AB'[q], a, { step: 0.5, color: paint(k[q] > 0 ? 'green' : 'pink'), r: 10, ok: (w) => Math.abs(w[0]) <= 2.5 && Math.abs(w[1]) <= 2 && (w[0] !== z[1 - q][0] || w[1] !== z[1 - q][1]) }, (w) => { z = z.map((b, i) => (i === q ? w : b)); change(); }); });
        const l = lines(fig, 312), s = (/** @type {number} */ x) => (x > 0 ? '+' + x : num(x)); k.forEach((x, q) => l(48 + 24 * q, `${'AB'[q]}: ${x ? 'index ' + s(x) : 'no zero'}`, bold(x > 0 ? 'green' : x ? 'pink' : 'mute'))); l(120, 'on a large circle the arrows'); l(144, `turn ${num(inner())} ${Math.abs(inner()) === 1 ? 'time' : 'times'}`); l(192, far() ? `at infinity: index ${s(far())}` : 'at infinity: no zero', BOLD); l(216, `sum on the sphere: ${num(inner() + far())}`, bold('green'));
      }
      const setup = () => { z = [[-1, 0], [1, 0]]; k = [1, -1]; };
      const goals = fig.goals({
        state: () => [z, k],
        targets: [
          { goal: 'Make a field on the sphere without a zero at infinity.', setup, check: () => far() === 0 || `at infinity there is a zero of index $${far()}$.`, hint: 'The indices at $A$ and $B$ must already have the sum $2$.', why: 'Two zeros of index $1$. A sphere that turns around an axis has such a field: the zeros are the two poles.' },
          { goal: 'Make a field on the sphere with exactly one zero.', setup, check: () => (zeros() + (far() ? 1 : 0) === 1) || `there are $${zeros() + (far() ? 1 : 0)}$ zeros.`, hint: 'No zero at $A$ and at $B$.', why: 'The constant field on the plane. Its only zero is at infinity, and it has the index $2$.' },
          { goal: 'Make a field on the sphere without any zero.', setup, impossible: true, check: () => `there ${zeros() + (far() ? 1 : 0) === 1 ? 'is $1$ zero' : `are $${zeros() + (far() ? 1 : 0)}$ zeros`}.`, why: 'The sum of all indices is $2$ for each field. Without zeros it would be $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The theorem of Gauss and Bonnet.
  surface: {
    height: 300, last: 250,
    desc: 'The outline of a surface that is symmetric around a vertical axis. Green parts of the outline have positive curvature, pink parts negative curvature.',
    draw(fig) {
      const U = 60, P = fig.plane(152, 140, U, 142 / U, 126 / U, true), Sx = slider(fig, 'cs-s', 0, () => change()), T = slider(fig, 'cs-t', 0, () => change()); let kind = 'sphere'; const change = () => { goals.update(); draw(); }, show = fig.choice('cs-k', () => kind, (/** @type {string} */ x) => { kind = x; change(); }), C = () => profile(kind, Sx.v / 10, T.v / 10), K = () => curvature(C(), kind !== 'sphere');
      const plus = () => sum(K().filter((x) => x > 0)), minus = () => sum(K().filter((x) => x < 0)), dents = () => minus() < -0.005, two = (/** @type {number} */ x) => num(Math.round(100 * x) / 100);
      function draw() {
        show(); Sx.show(num(Sx.v)); T.show(num(T.v)); fig.clear(); const c = C(), kk = K();
        const belt = (/** @type {Pt} */ p) => P.path(range(0, 48).map((i) => { const a = (Math.PI * i) / 24; return [p[0] * Math.cos(a), p[1] + 0.16 * p[0] * Math.sin(a)]; }), { stroke: paint('line'), 'stroke-width': 1.5, close: 1 });
        for (const i of kind === 'sphere' ? [40, 80, 120, 160, 200] : [0, 60, 120, 180]) belt(c[i]);
        for (const s of [1, -1]) { let from = 0; const col = (/** @type {number} */ i) => (kk[Math.min(i, kk.length - 1)] < -1e-9 ? 'pink' : 'green'); for (let i = 1; i < c.length; i++) if (i === c.length - 1 || col(i) !== col(from + 1)) { P.path(c.slice(from, i + 1).map((p) => [s * p[0], p[1]]), { stroke: paint(col(from + 1)), 'stroke-width': 4 }); from = i; } }
        const l = lines(fig, 312); l(48, kind === 'sphere' ? 'a surface like a sphere' : 'a surface like a torus', BOLD); l(96, 'curvature, added up:'); l(120, `positive parts: ${two(plus())} · 2π`, bold('green')); l(144, `negative parts: ${two(minus())} · 2π`, bold(dents() ? 'pink' : 'mute')); l(192, `in total: ${two(sum(K()))} · 2π`, BOLD); l(240, dents() ? 'pink: curved like a saddle' : 'no part is curved like a saddle', bold(dents() ? 'pink' : 'green'));
      }
      const setup = () => { kind = 'sphere'; Sx.v = 0; T.v = 0; };
      const goals = fig.goals({
        state: () => [kind, Sx.v, T.v],
        targets: [
          { goal: 'Take the sphere. Change its form, until some part has negative curvature.', setup, check: () => (kind !== 'sphere' ? 'choose the sphere.' : dents() || 'the curvature is positive everywhere.'), hint: 'Make a waist in the middle.', why: 'At a waist, or around a dent, the surface is curved like a saddle. The positive parts have grown by the same amount, and the total is still $2\\cdot2\\pi$.' },
          { goal: 'Find a surface with the total curvature $0$.', setup, check: () => Math.abs(sum(K())) < 0.01 || 'the total is not $0$.', hint: 'Its Euler characteristic must be $0$.', why: 'On the torus the outer side has positive curvature and the inner side negative curvature. Together they give $0$, for every form of the tube.' },
          { goal: 'Take the sphere. Change its form, until the total curvature is less than $2\\cdot2\\pi$.', setup, impossible: true, check: () => (kind !== 'sphere' ? 'choose the sphere.' : 'the total is $2\\cdot2\\pi$.'), why: 'The total is $2\\pi\\chi$, and the Euler characteristic $\\chi=2$ does not depend on the form. Every new dent brings as much negative curvature as positive curvature.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Lines in the plane, one for each point of a circle.
  lines: {
    height: 300, last: 250,
    desc: 'Sixteen points on a circle, each with a short line through it. On the way around the circle the line makes k half turns. Yellow arrows show a direction on the line that is carried around; the pink or green arrow at the right shows how it comes back.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), K = slider(fig, 'cl-k', 0, () => change()); const change = () => { goals.update(); draw(); }, even = () => K.v % 2 === 0;
      function draw() {
        K.show(num(K.v)); fig.clear(); const k = K.v, n = Math.abs(k); P.ring([0, 0], 92, { stroke: paint('line') });
        for (const i of range(0, 15)) { const p = polar(92, 22.5 * i), v = polar(20, 90 + (22.5 * i * k) / 2); P.path([[p[0] - v[0], p[1] - v[1]], [p[0] + v[0], p[1] + v[1]]], { stroke: paint('mute'), 'stroke-width': 2 }); arrow(P, p, i ? v : polar(30, 90), paint('yellow'), undefined, i ? 3 : 4); P.dot(p, 3, paint('mute')); }
        const e = polar(30, 90 + 180 * k), q = /** @type {Pt} */ ([92 + 11, 0]); arrow(P, q, e, paint(even() ? 'green' : 'pink'), undefined, 4);
        const l = lines(fig, 312); l(48, k === 0 ? 'the line does not turn' : `the line makes ${n} half ${n === 1 ? 'turn' : 'turns'}`, BOLD); l(96, 'yellow: a direction, carried round', bold('yellow')); l(120, even() ? 'it comes back as it was' : 'it comes back reversed', bold(even() ? 'green' : 'pink')); l(168, 'the bundle is'); l(192, even() ? 'the cylinder' : 'the Möbius strip', bold(even() ? 'green' : 'pink'));
      }
      const setup = () => { K.v = 0; };
      const goals = fig.goals({
        state: () => K.v,
        targets: [
          { goal: 'Make the Möbius strip with more than one half turn.', setup, check: () => (even() ? 'this is a cylinder.' : Math.abs(K.v) > 1 || 'there is only one half turn.'), hint: 'The direction must come back reversed.', why: 'With $3$ half turns we get the Möbius strip again, as an abstract bundle. In the plane the two families of lines are different.' },
          { goal: 'Make the cylinder with lines that turn.', setup, check: () => (K.v === 0 ? 'the line does not turn.' : even() || 'this is a Möbius strip.'), hint: 'A full turn brings the direction back.', why: 'The map to the lines in the plane is not constant. But if we allow lines in $\\mathbb R^3$, we can deform it into a constant map.' },
          { goal: 'Make the Möbius strip with an even number of half turns.', setup, impossible: true, check: () => (even() ? 'this is a cylinder.' : 'the number of half turns is odd.'), why: 'After an even number of half turns, each direction comes back as it was. Then the direction gives a section without zeros, and the bundle is trivial.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Quadratic forms in two variables.
  form: {
    height: 300, last: 250,
    desc: 'The points with whole coordinates in a plane. Green points have a positive value of the form, pink ones a negative value, grey ones the value 0. Two grey lines show where the form is 0.',
    draw(fig) {
      const U = 36, A = 142 / U, B = 126 / U, P = fig.plane(152, 140, U, A, B, true), S = ['cq-a', 'cq-b', 'cq-c'].map((id, i) => slider(fig, id, [1, 0, 1][i], () => change())); const change = () => { goals.update(); draw(); }, V = () => S.map((s) => s.v), det = () => { const [a, b, c] = V(); return a * c - b * b; }, sig = () => { const [a, b, c] = V(); return signature(a, b, c); }, one = () => Math.abs(det()) === 1, even = () => V()[0] % 2 === 0 && V()[2] % 2 === 0;
      function draw() {
        S.forEach((s) => s.show(num(s.v))); fig.clear(); const [a, b, c] = V(), s = sig();
        if (det() < 0) { const r = Math.sqrt(-det()), dirs = a ? [[-b + r, a], [-b - r, a]] : [[1, 0], [-c, 2 * b]]; for (const [x, y] of dirs) { const m = Math.min(x ? A / Math.abs(x) : 1e9, y ? B / Math.abs(y) : 1e9); P.path([[-m * x, -m * y], [m * x, m * y]], { stroke: paint('mute'), 'stroke-width': 1.5 }); } }
        for (const x of range(-3, 3)) for (const y of range(-3, 3)) { const q = a * x * x + 2 * b * x * y + c * y * y; P.dot([x, y], x || y ? 6 : 4, q ? paint(q > 0 ? 'green' : 'pink') : 'var(--inset)', { stroke: paint(q > 0 ? 'green' : q ? 'pink' : 'mute'), 'stroke-width': 2 }); }
        const l = lines(fig, 312); l(48, `Q = ${formula(a, b, c)}`, BOLD); l(96, `determinant: ${num(det())}`, one() ? START : bold('pink')); l(120, one() ? 'it is 1 or −1, as we need' : 'it is not 1 or −1', bold(one() ? 'green' : 'pink')); l(168, s === null ? 'no signature' : `signature: ${num(s)}`, BOLD); if (s !== null && one()) l(192, `p_1 would be ${num(3 * s)}`); l(240, even() ? 'all values are even' : 'some values are odd');
      }
      const setup = () => { [1, 0, 1].forEach((v, i) => { S[i].v = v; }); };
      const goals = fig.goals({
        state: () => V(),
        targets: [
          { goal: 'Find a form with the determinant $\\pm1$ and the signature $0$.', setup, check: () => (!one() ? 'the determinant is not $1$ or $-1$.' : sig() === 0 || `the signature is $${sig()}$.`), hint: 'The values must have both signs.', why: 'For example $x^2-y^2$ or $2xy$. If the determinant is negative, there is one positive and one negative direction.' },
          { goal: 'Now all values must be even too: determinant $\\pm1$, signature $0$, only even values.', setup, check: () => (!one() ? 'the determinant is not $1$ or $-1$.' : sig() !== 0 ? `the signature is $${sig()}$.` : even() || 'some values are odd.'), hint: 'Take $a=c=0$.', why: '$2xy$ is the form of $S^2\\times S^2$. The two spheres do not meet a shifted copy of themselves, and they meet each other in one point.' },
          { goal: 'Find a form with the determinant $\\pm1$, the signature $2$ and only even values.', setup, impossible: true, check: () => (!one() ? 'the determinant is not $1$ or $-1$.' : sig() !== 2 ? `the signature is $${sig()}$.` : 'some values are odd.'), why: 'The signature $2$ needs the determinant $ac-b^2=1$. If $a$ and $c$ are even, then $b^2=ac-1$ has the remainder $3$ after division by $4$. No square has this remainder.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Localisation on the projective plane.
  fixed: {
    height: 300, last: 250,
    desc: 'A number line with the three weights, which the reader can move. Below it four bars: what each of the three fixed points adds, and the sum.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), U = 28; let t = [-1, 1, 2], m = 2; const change = () => { goals.update(); draw(); }, show = fig.choice('cx-m', () => String(m), (/** @type {string} */ s) => { m = +s; change(); }), V = () => parts(t, m), all = () => Math.round(sum(V())), COL = ['yellow', 'blue', 'violet'], two = (/** @type {number} */ x) => num(Math.round(100 * x) / 100);
      function draw() {
        show(); fig.clear(); P.path([[-138, 70], [138, 70]], { stroke: paint('mute') }); for (const i of range(-4, 4)) { P.path([[U * i, 64], [U * i, 76]], { stroke: paint('mute') }); P.text([U * i, 44], num(i), mid('mute'), 0, 5); }
        t.forEach((x, i) => { P.text([U * x, 96], `t_${i}`, thick(COL[i]), 0, 5); P.drag('t' + i, `the weight t${i}`, [U * x, 70], { step: U, flat: true, color: paint(COL[i]), say: (z) => num(Math.round(z[0] / U)), ok: (z) => Math.abs(z[0]) <= 4 * U && t.every((y, j) => j === i || y * U !== z[0]) }, (z) => { t = t.map((y, j) => (j === i ? Math.round(z[0] / U) : y)); change(); }); });
        const v = V(), top = Math.max(1, ...v.map(Math.abs), Math.abs(all())); P.path([[14, 18], [14, -120]], { stroke: paint('mute'), 'stroke-width': 1.5 });
        [...v, all()].forEach((x, i) => { const y = 2 - 34 * i, c = i < 3 ? COL[i] : 'green'; P.text([-124, y], i < 3 ? `p_${i}` : 'sum', thick(c), 0, 5); if (x) P.path(corners(Math.min(14, 14 + (108 * x) / top), y - 10, Math.abs((108 * x) / top), 20), { close: 1, fill: wash(c, 45), stroke: paint(c) }); });
        const l = lines(fig, 312); l(48, m === 0 ? 'integral of 1' : m === 1 ? 'integral of x' : `integral of x^{${m}}`, BOLD); v.forEach((x, i) => l(96 + 24 * i, `p_${i} adds ${two(x)}`, bold(COL[i]))); l(192, `sum: ${num(all())}`, bold('green')); l(240, 'drag the weights');
      }
      const setup = () => { t = [-1, 1, 2]; m = 2; };
      const goals = fig.goals({
        state: () => [t, m],
        targets: [
          { goal: 'Take $x^2$. Let one of the three points add more than $4$.', setup, check: () => (m !== 2 ? 'choose $x^2$.' : V().some((x) => x > 4) || 'every point adds $4$ or less.'), hint: 'Large weights that are close together.', why: 'For example $9/((3-2)(3-1))=4.5$ for the weights $1,2,3$. The other two points repair this, and the sum is $1$ again.' },
          { goal: 'Take $x^3$. Make the sum $0$.', setup, check: () => (m !== 3 ? 'choose $x^3$.' : all() === 0 || `the sum is $${all()}$.`), hint: 'Compare the sum with $t_0+t_1+t_2$.', why: 'For $x^3$ the result is $t_0+t_1+t_2$. The degree is now higher than the dimension, so the integral is not a number but a polynomial in the weights.' },
          { goal: 'Take $x$. Make the sum different from $0$.', setup, impossible: true, check: () => (m !== 1 ? 'choose $x$.' : 'the sum is $0$.'), why: 'The class $x$ has the degree $2$, and $\\mathbb P^2$ has the real dimension $4$. The integral of a form of too low degree is $0$, and the three numbers must respect this.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
