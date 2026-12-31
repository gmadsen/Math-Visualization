// ABOUTME: The figures of the page on Calabi–Yau manifolds: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/calabi-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { num } from './plane-scene.mjs';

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
/** The orders of zᵃ(z − 1)ᵇ dz at 0, 1 and ∞. @param {number} a @param {number} b */
export const orders = (a, b) => [a, b, -a - b - 2];
/** The binomial coefficient. @param {number} n @param {number} k @returns {number} */
export const choose = (n, k) => { if (k < 0 || n < k) return 0; let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return Math.round(r); };
/** The Chern numbers c₀, …, c_dim in (1 + h)^(N+1) / Π(1 + d h), for equations of the degrees D in P^N. @param {number} N @param {number[]} D */
export const chern = (N, D) => D.reduce((c, d) => { const r = /** @type {number[]} */ ([]); c.forEach((x, k) => r.push(x - (k ? d * r[k - 1] : 0))); return r; }, Array.from({ length: N + 1 }, (_, k) => choose(N + 1, k))).slice(0, N + 1 - D.length);
/** The Euler characteristic of such a manifold. @param {number} N @param {number[]} D */
export const euler = (N, D) => D.reduce((x, d) => x * d, 1) * chern(N, D)[N - D.length];
/** The Hodge number h^{p,q} of a threefold with h^{1,0} = 0 and trivial canonical bundle. @param {number} a  h^{1,1} @param {number} b  h^{2,1} @param {number} p @param {number} q */
export const hodge = (a, b, p, q) => ((p === q && (p === 0 || p === 3)) || (p + q === 3 && p * q === 0) ? 1 : p === q ? a : p + q === 3 ? b : 0);
/** The entries that are equal to h^{p,q} on each threefold of this kind by the two symmetries. @param {number} p @param {number} q @returns {number[][]} */
export const orbit = (p, q) => { const out = /** @type {number[][]} */ ([]); for (const z of [[p, q], [q, p], [3 - p, 3 - q], [3 - q, 3 - p]]) if (!out.some((w) => w[0] === z[0] && w[1] === z[1])) out.push(z); return out; };
/** τ for the curve y² = x(x − 1)(x − λ) on the disk |λ| < 1, with the angle t of λ = r e^{it} followed along the path. @param {number} r @param {number} t @returns {Pt} */
export function tau(r, t) {
  const mul = (/** @type {Pt} */ a, /** @type {Pt} */ b) => /** @type {Pt} */ ([a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]), inv = (/** @type {Pt} */ a) => { const n = a[0] ** 2 + a[1] ** 2; return /** @type {Pt} */ ([a[0] / n, -a[1] / n]); }, root = (/** @type {Pt} */ a) => { const m = Math.sqrt(Math.hypot(...a)), u = Math.atan2(a[1], a[0]) / 2; return /** @type {Pt} */ ([m * Math.cos(u), m * Math.sin(u)]); };
  // The nome q = e^{iπτ}: with s⁴ = 1 − λ and e = (1 − s)/(2(1 + s)) it is e + 2e⁵ + 15e⁹ + …
  const s = root(root([1 - r * Math.cos(t), -r * Math.sin(t)])), e = mul([(1 - s[0]) / 2, -s[1] / 2], inv([1 + s[0], s[1]])), e2 = mul(e, e), e4 = mul(e2, e2), e8 = mul(e4, e4), g = [1 + 2 * e4[0] + 15 * e8[0], 2 * e4[1] + 15 * e8[1]], q = mul(e, /** @type {Pt} */ (g));
  // log q = log(q/λ) + log r + it, and q/λ stays near 1/16.
  const u = mul(q, [Math.cos(t) / r, -Math.sin(t) / r]); return [(Math.atan2(u[1], u[0]) + t) / PI, -(Math.log(Math.hypot(...u)) + Math.log(r)) / PI];
}
/** τ after w turns of λ around 0 (from λ = 1/4) or around 1 (from λ = 3/4). @param {number} o @param {number} w @returns {Pt} */
export const turn = (o, w) => { const z = tau(0.25, 2 * PI * w); if (!o) return z; const n = z[0] ** 2 + z[1] ** 2; return [-z[0] / n, z[1] / n]; };
/** Threefolds with trivial canonical bundle: their name and h^{1,1}, h^{2,1}. */
export const ZOO = /** @type {Record<string, { name: string, a: number, b: number }>} */ ({ q: { name: 'the quintic', a: 1, b: 101 }, u: { name: 'degrees 2 and 4 in P^{5}', a: 1, b: 89 }, v: { name: 'two cubics in P^{5}', a: 1, b: 73 }, w: { name: 'four quadrics in P^{7}', a: 1, b: 65 }, s: { name: 'the manifold S', a: 19, b: 19 }, z: { name: 'the manifold Z', a: 36, b: 0 } });
/** A fraction as text. @param {number} n @param {number} d */
export const ratio = (n, d) => { let a = n, b = d; while (b) [a, b] = [b, a % b]; return d / a === 1 ? String(n / a) : `${n / a}/${d / a}`; };

const WHITE = { stroke: 'var(--inset)', 'stroke-width': 1.5 }, NUM = { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700 };
const neg = (/** @type {number} */ x) => String(x).replace('-', '−');
/** The frame of a plane. @param {any} P @param {number} w @param {number} h  half width and half height in units */
const frame = (P, w, h) => P.path(corners(-w, -h, 2 * w, 2 * h), { close: 1, fill: 'var(--inset)', stroke: paint('line') });
/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

export const FIGURES = {
  // Zeros and poles of a form on the sphere.
  poles: {
    height: 300, last: 250,
    desc: 'The sphere of the complex numbers and infinity. At the points 0, 1 and infinity a number shows the order of the form: positive for a zero, negative for a pole.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'cy-a', 1, () => change()), B = slider(fig, 'cy-b', 0, () => change()), change = () => { goals.update(); draw(); }, O = () => orders(A.v, B.v), R = 96, AT = /** @type {Pt[]} */ ([[0, -72], [62, -8], [0, 72]]), NAME = ['0', '1', '∞'], hue = (/** @type {number} */ k) => (k > 0 ? 'green' : k < 0 ? 'pink' : 'mute'), what = (/** @type {number} */ k) => (k > 0 ? `zero of order ${k}` : k < 0 ? `pole of order ${-k}` : 'no zero, no pole');
      function draw() {
        A.show(neg(A.v)); B.show(neg(B.v)); fig.clear(); frame(P, 142, 126); P.dot([0, 0], R, wash('blue', 16), { stroke: paint('blue'), 'stroke-width': 2 });
        P.path(span(0, 2 * PI, 60).map((t) => /** @type {Pt} */ ([R * Math.cos(t), -8 + 26 * Math.sin(t)])), { stroke: paint('line'), 'stroke-width': 1 });
        O().forEach((k, i) => { P.dot(AT[i], 15, `color-mix(in srgb, var(--${hue(k)}) 22%, var(--inset))`, { stroke: paint(hue(k)), 'stroke-width': 2 }); P.text(AT[i], neg(k), { ...NUM, ...mid('ink') }, 0, 5); P.text(AT[i], NAME[i], { ...NUM, ...mid('mute') }, -28, 5); });
        const l = lines(fig, 312), o = O(); l(48, `ω = z^{${neg(A.v)}} (z − 1)^{${neg(B.v)}} dz`, BOLD); o.forEach((k, i) => l(84 + 24 * i, `at ${NAME[i]}: ${what(k)}`, { ...START, ...mid(k ? hue(k) : 'ink') })); l(168, 'sum of the orders:'); l(192, `${o.map((k, i) => (i && k >= 0 ? `+ ${k}` : i ? `− ${-k}` : neg(k))).join(' ')} = −2`, bold('blue')); l(228, 'green: zero, pink: pole');
      }
      const start = () => { A.v = 1; B.v = 0; };
      const goals = fig.goals({
        state: () => [A.v, B.v],
        targets: [
          { goal: 'Make a form without zeros whose only pole is at $\\infty$.', setup: start, check: () => (O()[0] === 0 && O()[1] === 0) || 'at $0$ and at $1$ there must be neither a zero nor a pole.', hint: 'The function in front of $dz$ must be constant.', why: 'The form $dz$ looks harmless, but it has a pole of order $2$ at $\\infty$. With $u=1/z$ we get $dz=-u^{-2}\\,du$.' },
          { goal: 'Make a form that has neither a zero nor a pole at $\\infty$.', setup: start, check: () => O()[2] === 0 || `at $\\infty$ there is a ${what(O()[2])}.`, hint: 'The three orders have the sum $-2$.', why: 'Then the poles have moved to $0$ and $1$. For example $\\frac{dz}{z(z-1)}$ has two simple poles.' },
          { goal: 'Make a form that has no pole at all.', setup: start, impossible: true, check: () => { const k = O().findIndex((x) => x < 0); return `at $${['0', '1', '\\infty'][k]}$ there is a ${what(O()[k])}.`; }, why: 'The sum of the three orders is always $-2$. So at least one of them is negative.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The canonical degree of a hypersurface.
  degree: {
    height: 300, last: 250,
    desc: 'A table. The columns belong to the projective spaces of dimension 2 to 6, the rows to the degrees 1 to 8. Each cell shows the number k for which the canonical bundle is O(k).',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), SN = slider(fig, 'cy-n', 2, () => change()), SD = slider(fig, 'cy-d', 2, () => change()), change = () => { goals.update(); draw(); }, k = (N = SN.v, d = SD.v) => d - N - 1, w = 46, h = 24, l0 = -96, b0 = -92, hue = (/** @type {number} */ x) => (x < 0 ? 'blue' : x ? 'orange' : 'green'), KIND = ['a curve', 'a surface', 'a threefold', 'of dimension 4', 'of dimension 5'];
      function draw() {
        SN.show(num(SN.v)); SD.show(num(SD.v)); fig.clear(); frame(P, 142, 126);
        for (let N = 2; N <= 6; N++) { P.text([l0 + (N - 1.5) * w, b0], String(N), { ...NUM, 'font-size': 13, ...mid('mute') }, 0, 18); for (let d = 1; d <= 8; d++) { const z = k(N, d), c = [l0 + (N - 2) * w, b0 + (d - 1) * h]; P.path(corners(c[0], c[1], w, h), { close: 1, fill: z ? `color-mix(in srgb, var(--${hue(z)}) 20%, var(--inset))` : paint('green'), stroke: paint('line') }); P.text([c[0] + w / 2, c[1] + h / 2], neg(z), { ...NUM, 'font-size': 13, fill: z ? 'var(--ink)' : 'var(--on-accent)' }, 0, 5); } }
        for (let d = 1; d <= 8; d++) P.text([l0, b0 + (d - 0.5) * h], String(d), { ...NUM, 'font-size': 13, ...mid('mute') }, -14, 5); P.text([l0 + 2.5 * w, b0], 'N', { ...NUM, 'font-size': 13, ...mid('mute') }, -128, 18); P.text([l0, b0 + 8 * h], 'd', { ...NUM, 'font-size': 13, ...mid('mute') }, -14, -4);
        P.path(corners(l0 + (SN.v - 2) * w, b0 + (SD.v - 1) * h, w, h), { close: 1, fill: 'none', stroke: paint('ink'), 'stroke-width': 3 });
        const l = lines(fig, 312), z = k(), g = choose(SD.v - 1, SN.v); l(48, `X: degree ${SD.v} in P^{${SN.v}}`, BOLD); l(72, `X is ${KIND[SN.v - 2]}`); l(108, `K = O(${SD.v} − ${SN.v + 1}) = O(${neg(z)})`, bold(hue(z))); l(144, 'forms of top degree'); l(168, `without poles: ${g}`); l(204, 'blue: K is negative', { ...START, ...mid('blue') }); l(228, 'green: K is trivial', { ...START, ...mid('green') }); l(250, 'orange: K is positive', { ...START, ...mid('orange') });
      }
      const start = () => { SN.v = 2; SD.v = 2; };
      const goals = fig.goals({
        state: () => [SN.v, SD.v],
        targets: [
          { goal: 'Find a threefold with trivial $K$.', setup: start, check: () => (SN.v !== 4 ? `$X$ has the dimension $${SN.v - 1}$.` : !k() || `$K$ is $\\mathcal O(${k()})$.`), hint: 'A hypersurface has one dimension less than the space around it.', why: 'This is the <strong>quintic threefold</strong>, of degree $5$ in $\\mathbb P^4$. It is the most famous manifold on this page.' },
          { goal: 'Find a curve with three independent forms without poles.', setup: start, check: () => (SN.v !== 2 ? '$X$ is not a curve.' : choose(SD.v - 1, 2) === 3 || `there ${choose(SD.v - 1, 2) === 1 ? 'is $1$ form' : `are $${choose(SD.v - 1, 2)}$ forms`}.`), hint: 'Stay in the first column and increase the degree.', why: 'A plane curve of degree $4$ has the genus $3$, and the genus is the number of independent forms. For degree $3$ there is one form, and it has no zeros. For degree $4$ each form has $2g-2=4$ zeros.' },
          { goal: 'Find a surface of degree $5$ with trivial $K$.', setup: start, impossible: true, check: () => (SN.v !== 3 ? '$X$ is not a surface.' : SD.v !== 5 ? `the degree is $${SD.v}$.` : '$K$ is $\\mathcal O(1)$.'), why: 'In $\\mathbb P^3$ we have $K=\\mathcal O(d-4)$. So only the degree $4$ is possible. In each column there is exactly one green cell.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The Hodge diamond of a threefold.
  diamond: {
    height: 300, last: 250,
    desc: 'The Hodge numbers of a threefold, arranged as a diamond with seven rows. A tap on a number marks all numbers that must be equal to it.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), SA = slider(fig, 'cy-ha', 1, () => change()), SB = slider(fig, 'cy-hb', 2, () => change()); let pick = [2, 1]; const change = () => { goals.update(); draw(); }, at = (/** @type {number} */ p, /** @type {number} */ q) => /** @type {Pt} */ ([(q - p) * 40, (p + q - 3) * -34]), b = () => [1, 0, SA.v, 2 + 2 * SB.v, SA.v, 0, 1], chi = () => 2 * (SA.v - SB.v), up = (/** @type {number[]} */ z) => `h^{${z[0]},${z[1]}}`;
      function draw() {
        SA.show(num(SA.v)); SB.show(num(SB.v)); fig.clear(); frame(P, 142, 126); const on = orbit(pick[0], pick[1]);
        for (let p = 0; p < 4; p++) for (let q = 0; q < 4; q++) { const z = at(p, q), v = hodge(SA.v, SB.v, p, q), y = on.some((o) => o[0] === p && o[1] === q); P.tap(`h${p}${q}`, `h ${p},${q} is ${v}`, y, corners(z[0] - 19, z[1] - 15, 38, 30), () => { pick = [p, q]; draw(); }); P.dot(z, 14, y ? paint('yellow') : `color-mix(in srgb, var(--${p === q ? 'blue' : p + q === 3 ? 'violet' : 'mute'}) 20%, var(--inset))`, { stroke: paint(p === q ? 'blue' : p + q === 3 ? 'violet' : 'line'), 'stroke-width': 1.5, 'pointer-events': 'none' }); P.text(z, String(v), { ...NUM, fill: y ? 'var(--on-accent)' : 'var(--ink)', 'pointer-events': 'none' }, 0, 5); }
        const l = lines(fig, 312); l(48, on.length > 2 ? `${on.slice(0, 2).map(up).join(' = ')} =` : on.map(up).join(' = '), bold('yellow')); l(72, `${on.length > 2 ? `${on.slice(2).map(up).join(' = ')} ` : ''}= ${hodge(SA.v, SB.v, pick[0], pick[1])}`, bold('yellow')); l(120, 'sums of the rows:'); l(144, b().join(', '), BOLD); l(180, 'with alternating signs:'); l(204, `χ = 2 · (${SA.v} − ${SB.v}) = ${neg(chi())}`, bold('blue')); l(240, 'tap a number');
      }
      const start = () => { SA.v = 1; SB.v = 2; };
      const goals = fig.goals({
        state: () => [SA.v, SB.v],
        targets: [
          { goal: 'Make a diamond with $h^{1,1}=2$ and $\\chi=-4$.', setup: start, check: () => (SA.v !== 2 ? `$h^{1,1}$ is $${SA.v}$.` : chi() === -4 || `$\\chi$ is $${chi()}$.`), hint: 'The number $\\chi$ is twice the difference of $h^{1,1}$ and $h^{2,1}$.', why: 'Here $h^{2,1}=4$, and the rows have the sums $1,0,2,10,2,0,1$.' },
          { goal: 'Make a diamond with $b_3=8$ and $\\chi=0$.', setup: start, check: () => (b()[3] !== 8 ? `$b_3$ is $${b()[3]}$.` : chi() === 0 || `$\\chi$ is $${chi()}$.`), hint: 'The middle row is $1,h^{2,1},h^{2,1},1$.', why: 'From $2+2h^{2,1}=8$ we get $h^{2,1}=3$, and then $h^{1,1}=3$ too. The diamond does not change if we exchange the two numbers.' },
          { goal: 'Make a diamond for which $\\chi$ is odd.', setup: start, impossible: true, check: () => `$\\chi$ is $${chi()}$.`, why: 'The two symmetries bring almost all numbers together in pairs. What remains is $\\chi=2(h^{1,1}-h^{2,1})$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Chern classes and the Euler characteristic.
  chern: {
    height: 300, last: 250,
    desc: 'The coefficients of a power series, one row for each power of h. The first one belongs to the first Chern class, and the last one gives the Euler characteristic.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), SN = slider(fig, 'cy-cn', 2, () => change()), SD = slider(fig, 'cy-cd', 2, () => change()), change = () => { goals.update(); draw(); }, C = () => chern(SN.v, [SD.v]), chi = () => euler(SN.v, [SD.v]);
      function draw() {
        SN.show(num(SN.v)); SD.show(num(SD.v)); fig.clear(); frame(P, 142, 126); const c = C(), n = c.length, h = 42, t = (n * h) / 2;
        c.forEach((v, k) => { const y = t - (k + 1) * h, last = k === n - 1, zero = k === 1 && !v, on = zero ? 'green' : last ? 'yellow' : ''; P.path(corners(-20, y + 4, 110, h - 8), { close: 1, fill: on ? paint(on) : 'var(--panel)', stroke: paint('line') }); P.text([35, y + h / 2], neg(v), { ...NUM, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); P.text([-64, y + h / 2], k > 1 ? `h^{${k}}` : k ? 'h' : '1', { ...NUM, ...mid('mute') }, 0, 5); });
        const l = lines(fig, 312), m = SN.v - 1; l(48, `X: degree ${SD.v} in P^{${SN.v}}`, BOLD); l(84, 'the coefficients of'); l(108, `(1 + h)^{${SN.v + 1}} / (1 + ${SD.v === 1 ? '' : SD.v}h)`); l(144, c[1] ? 'c₁ is not 0' : 'c₁ is 0', bold(c[1] ? 'ink' : 'green')); l(180, `${m > 1 ? `h^{${m}}` : 'h'} has the value ${SD.v} on X`); l(204, `χ(X) = ${SD.v} · ${c[m] < 0 ? `(${neg(c[m])})` : c[m]} = ${neg(chi())}`, bold('yellow'));
      }
      const start = () => { SN.v = 2; SD.v = 2; };
      const goals = fig.goals({
        state: () => [SN.v, SD.v],
        targets: [
          { goal: 'Find a surface with $\\chi=24$.', setup: start, check: () => (SN.v !== 3 ? `$X$ has the dimension $${SN.v - 1}$.` : chi() === 24 || `$\\chi$ is $${chi()}$.`), hint: 'Take $N=3$ and look for the degree with $c_1=0$.', why: 'This is a quartic, a <strong>K3 surface</strong>. The coefficients are $1,0,6$, and $4\\cdot6=24$.' },
          { goal: 'Find a threefold with $c_1=0$.', setup: start, check: () => (SN.v !== 4 ? `$X$ has the dimension $${SN.v - 1}$.` : C()[1] === 0 || '$c_1$ is not $0$.'), hint: 'The coefficient of $h$ is $N+1-d$.', why: 'For the quintic the coefficients are $1,0,10,-40$. So $\\chi=5\\cdot(-40)=-200$.' },
          { goal: 'Find a curve for which $\\chi$ is odd.', setup: start, impossible: true, check: () => (SN.v !== 2 ? '$X$ is not a curve.' : `$\\chi$ is $${chi()}$.`), why: 'For a curve in the plane $\\chi=d(3-d)$. One of the two factors is even. This agrees with $\\chi=2-2g$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The Kummer surface.
  kummer: {
    height: 300, last: 250,
    desc: 'Sixteen points in four rows: the singular points of the quotient of a complex torus of dimension 2 by the map z to −z. Each of them can be replaced by a sphere.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let S = new Set(/** @type {number[]} */ ([])), note = ''; const change = () => { goals.update(); draw(); }, row = ['first', 'second', 'third', 'fourth'], n = () => S.size, left = () => 16 - n();
      fig.press('cy-all', (/** @type {string} */ v) => { const T = new Set(v === 'all' ? Array.from({ length: 16 }, (_, i) => i) : []); note = T.size === S.size ? (v === 'all' ? 'all points are already replaced' : 'there is no sphere to remove') : ''; S = T; change(); });
      function draw() {
        fig.clear(); frame(P, 142, 126);
        for (let i = 0; i < 16; i++) { const z = /** @type {Pt} */ ([((i % 4) - 1.5) * 62, (1.5 - Math.floor(i / 4)) * 56]), on = S.has(i); P.tap(`k${i}`, `${row[i % 4]} point in the ${row[Math.floor(i / 4)]} row`, on, corners(z[0] - 25, z[1] - 24, 50, 48), () => { S = new Set(S); if (!S.delete(i)) S.add(i); note = ''; change(); }); if (on) { P.dot(z, 17, wash('green', 34), { stroke: paint('green'), 'stroke-width': 2, 'pointer-events': 'none' }); P.path(span(0, 2 * PI, 24).map((t) => /** @type {Pt} */ ([z[0] + 17 * Math.cos(t), z[1] + 5 * Math.sin(t)])), { stroke: paint('green'), 'stroke-width': 1, 'pointer-events': 'none' }); } else { const X = { stroke: paint('pink'), 'stroke-width': 3, 'pointer-events': 'none' }; P.path([[z[0] - 8, z[1] - 8], [z[0] + 8, z[1] + 8]], X); P.path([[z[0] - 8, z[1] + 8], [z[0] + 8, z[1] - 8]], X); } }
        const l = lines(fig, 312); l(48, `singular points: ${left()}`, bold(left() ? 'pink' : 'green')); l(72, `spheres: ${n()}`, bold('green')); l(108, `χ = 8 + ${n()} = ${8 + n()}`, BOLD); l(132, `b_{2} = 6 + ${n()} = ${6 + n()}`, BOLD); l(168, left() ? 'the surface is singular' : 'a smooth K3 surface', left() ? START : bold('green')); l(204, 'pink: singular point', { ...START, ...mid('pink') }); l(228, 'green: sphere', { ...START, ...mid('green') }); if (note) l(250, note);
      }
      const start = () => { S = new Set(); note = ''; };
      const goals = fig.goals({
        state: () => [n()],
        targets: [
          { goal: 'Make a surface with $\\chi=12$.', setup: start, check: () => n() === 4 || `$\\chi$ is $${8 + n()}$.`, hint: 'Each tap replaces a point by a sphere.', why: 'A point has $\\chi=1$ and a sphere $\\chi=2$. So each step adds $1$.' },
          { goal: 'Make a surface without singular points.', setup: start, check: () => !left() || `there ${left() === 1 ? 'is $1$ singular point' : `are $${left()}$ singular points`}.`, hint: 'All sixteen points must be replaced. There is a button for it.', why: 'Now $\\chi=24$ and $b_2=22$. These are the numbers of the quartic surface, and in fact the two are diffeomorphic.' },
          { goal: 'Make a surface without singular points that has $b_2=20$.', setup: start, impossible: true, check: () => (left() ? `there ${left() === 1 ? 'is $1$ singular point' : `are $${left()}$ singular points`}.` : '$b_2$ is $22$.'), why: 'With $b_2=20$ there are only $14$ spheres, and two singular points are left. A smooth surface needs all $16$ spheres.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Periods of an elliptic curve that follow a loop.
  period: {
    height: 300, last: 250,
    desc: 'Left: the plane of the parameter λ with the points 0 and 1, and a circle around one of them. Right: the upper half-plane with the path of τ, while λ moves on the circle.',
    draw(fig) {
      const U = 104, L = fig.plane(152, 140, U, 142 / U, 126 / U), V = 48, Q = fig.plane(430, 90, V, 118 / V, 76 / V, true), S = slider(fig, 'cy-w', 0, () => change()); let o = 0; const change = () => { goals.update(); draw(); }, show = fig.choice('cy-o', () => String(o), (/** @type {string} */ v) => { o = +v; S.v = 0; change(); }), w = () => S.v / 8, at = (/** @type {number} */ t) => /** @type {Pt} */ (o ? [0.5 - 0.25 * Math.cos(2 * PI * t), -0.25 * Math.sin(2 * PI * t)] : [0.25 * Math.cos(2 * PI * t) - 0.5, 0.25 * Math.sin(2 * PI * t)]), up = (/** @type {Pt} */ z) => /** @type {Pt} */ ([z[0], z[1] - 1.45]), d = (/** @type {number} */ x) => neg(+x.toFixed(2) + 0);
      function draw() {
        show(); S.show(`${neg(S.v)}/8`); fig.clear(); frame(L, 142 / U, 126 / U); frame(Q, 118 / V, 76 / V);
        L.path([[-142 / U, 0], [142 / U, 0]], { stroke: paint('line'), 'stroke-width': 1 }); L.path(span(0, 1, 60).map(at), { stroke: paint('mute'), 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }); if (S.v) L.path(span(0, w(), 60).map(at), { stroke: paint('yellow'), 'stroke-width': 3 }); for (const x of [0, 1]) { L.dot([x - 0.5, 0], 5, paint('pink')); L.text([x - 0.5, 0], String(x), { ...NUM, ...mid('pink') }, 0, 46); } L.dot(at(w()), 7, paint('yellow'), WHITE); const a = 2 * PI * w(), out = o ? [-Math.cos(a), -Math.sin(a)] : [Math.cos(a), Math.sin(a)]; L.text(at(w()), 'λ', { ...NUM, ...mid('yellow'), class: 'halo' }, out[1] < -0.3 ? (out[0] < -0.1 ? -17 : 17) : 17 * out[0], out[1] < -0.3 ? 11 : (out[1] < 0.3 ? -13 : -17 * out[1]) + 5);
        Q.path([up([-118 / V, 0]), up([118 / V, 0])], { stroke: paint('mute'), 'stroke-width': 1.2 }); for (const x of [-2, -1, 1, 2]) Q.path([up([x, 0]), up([x, 0.08])], { stroke: paint('mute'), 'stroke-width': 1.2 }); if (S.v) { Q.path(span(0, w(), 60).map((t) => up(turn(o, t))), { stroke: paint('green'), 'stroke-width': 3 }); Q.dot(up(turn(o, 0)), 4, paint('mute')); } const z = turn(o, w()); Q.dot(up(z), 6, paint('green'), WHITE); Q.text(up(z), 'τ', { ...NUM, ...mid('green'), class: 'halo' }, 0, -13);
        const l = lines(fig, 312); l(192, `τ = ${z[0] < -0.005 ? `${d(z[0])}` : d(z[0])} + ${d(z[1])}i`, bold('green')); l(216, !S.v ? 'λ is at the start' : Math.abs(S.v) < 8 ? `λ is on its way around ${o}` : 'λ is back at the start'); if (Math.abs(S.v) === 8) l(240, o ? `τ has become τ/(1 ${S.v > 0 ? '−' : '+'} 2τ)` : `τ has become τ ${S.v > 0 ? '+' : '−'} 2`, bold('yellow'));
      }
      const start = () => { o = 0; S.v = 0; }, back = () => Math.abs(S.v) === 8;
      const goals = fig.goals({
        state: () => [o, S.v],
        targets: [
          { goal: 'Move $\\lambda$ around $0$ until the real part of $\\tau$ is $2$.', setup: start, check: () => (o ? 'go around $0$.' : S.v === 8 || `the real part is $${+turn(o, w())[0].toFixed(2) + 0}$.`), hint: 'One whole turn against the clock.', why: 'The curve is the same as at the start, but one of the two loops has changed: $\\gamma_2$ has become $\\gamma_2+2\\gamma_1$.' },
          { goal: 'Move $\\lambda$ around $1$ and back to the start.', setup: start, check: () => (!o ? 'choose the circle around $1$.' : back() || '$\\lambda$ is not back at the start.'), hint: 'Choose the other circle first.', why: 'Now $\\gamma_1$ has changed: it has become $\\gamma_1-2\\gamma_2$ or $\\gamma_1+2\\gamma_2$. The two matrices $\\begin{pmatrix}1&2\\\\0&1\\end{pmatrix}$ and $\\begin{pmatrix}1&0\\\\-2&1\\end{pmatrix}$ do not commute.' },
          { goal: 'Go once around one of the points so that $\\tau$ is the same as before.', setup: start, impossible: true, check: () => (!S.v ? '$\\lambda$ has not moved.' : back() ? '$\\tau$ has changed.' : '$\\lambda$ is not back at the start.'), why: 'At $\\lambda=0$ and at $\\lambda=1$ the curve becomes singular. A loop around such a point changes the basis of the homology.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Mirror pairs in the plane of Hodge numbers.
  mirror: {
    height: 300, last: 250,
    desc: 'A chart of threefolds. To the right is the Euler characteristic, upwards the sum of the two Hodge numbers. A dashed line connects a manifold with its mirror.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'q', m = '0'; const change = () => { goals.update(); draw(); }, showK = fig.choice('cy-z', () => k, (/** @type {string} */ v) => { k = v; change(); }), showM = fig.choice('cy-m', () => m, (/** @type {string} */ v) => { m = v; change(); }), at = (/** @type {number} */ a, /** @type {number} */ b) => /** @type {Pt} */ ([(a - b) * 1.2, (a + b) * 1.95 - 104]), none = () => k === 'z' && m === '1', now = () => (m === '1' ? [ZOO[k].b, ZOO[k].a] : [ZOO[k].a, ZOO[k].b]), chi = () => 2 * (now()[0] - now()[1]);
      function draw() {
        showK(); showM(); fig.clear(); frame(P, 142, 126); P.path([at(0, 0), [0, 126]], { stroke: paint('line'), 'stroke-width': 1.2 }); P.path([[-142, at(0, 0)[1]], [142, at(0, 0)[1]]], { stroke: paint('line'), 'stroke-width': 1.2 }); for (const x of [-100, 100]) P.text([x * 1.2, -104], neg(2 * x), { ...NUM, 'font-size': 12, 'font-weight': 400, ...mid('mute') }, 0, 16); P.text([0, -104], 'χ = 0', { ...NUM, 'font-size': 12, 'font-weight': 400, ...mid('mute') }, 0, 16);
        const { a, b } = ZOO[k]; if (a !== b && k !== 'z') P.path([at(a, b), at(b, a)], { stroke: paint('yellow'), 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }); for (const [q, z] of Object.entries(ZOO)) { P.dot(at(z.a, z.b), 5, paint('blue')); if (q !== 'z') P.dot(at(z.b, z.a), 5, paint(z.a === z.b ? 'blue' : 'green')); } if (!none()) P.dot(at(now()[0], now()[1]), 8, paint('yellow'), WHITE);
        const l = lines(fig, 312), [x, y] = now(); l(48, m === '1' ? 'the mirror of' : 'the manifold:'); l(72, ZOO[k].name, BOLD); if (none()) { l(108, 'h^{1,1} would be 0:', bold('pink')); l(132, 'there is no such manifold', bold('pink')); } else { l(108, `h^{1,1} = ${x},  h^{2,1} = ${y}`, bold('yellow')); l(132, `χ = ${neg(chi())}`, bold('yellow')); } l(180, 'to the right: χ'); l(204, 'upwards: h^{1,1} + h^{2,1}'); l(228, 'green: mirrors', { ...START, ...mid('green') });
      }
      const start = () => { k = 'q'; m = '0'; };
      const goals = fig.goals({
        state: () => [k, m],
        targets: [
          { goal: 'Find a manifold with $\\chi=144$.', setup: start, check: () => (none() ? 'there is no such mirror.' : chi() === 144 || `$\\chi$ is $${chi()}$.`), hint: 'First find one with $\\chi=-144$.', why: 'The intersection of two cubics in $\\mathbb P^5$ has $\\chi=-144$. Its mirror has the opposite sign.' },
          { goal: 'Find a manifold with the same Hodge numbers as its mirror.', setup: start, check: () => ZOO[k].a === ZOO[k].b || 'the two pairs of numbers are different.', hint: 'The point must lie on the vertical line in the middle.', why: 'For $S$ both numbers are $19$, so $\\chi=0$. It lies on the axis of the chart, and the reflection does not move it.' },
          { goal: 'Find the mirror of $Z$.', setup: start, impossible: true, check: () => (k !== 'z' ? 'choose $Z$.' : m === '0' ? 'this is $Z$ itself.' : 'there is no such manifold.'), why: 'For $Z$ we have $h^{2,1}=0$, so the mirror would have $h^{1,1}=0$. But the class of a Kähler form is not $0$, and so $h^{1,1}\\ge1$ for each Kähler manifold.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Dual circles.
  torus: {
    height: 300, last: 250,
    desc: 'Two rectangles, each with opposite sides glued. They have the same base. The height of the right one is one divided by the height of the left one.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), SA = slider(fig, 'cy-ta', 2, () => change()), SB = slider(fig, 'cy-tb', 1, () => change()), F = /** @type {Pt[]} */ ([[1, 3], [1, 2], [1, 1], [2, 1], [3, 1]]), change = () => { goals.update(); draw(); }, a = () => SA.v, b = () => F[SB.v + 2], area = () => ratio(a() * b()[0], b()[1]), shape = () => ratio(a() * b()[1], b()[0]);
      function draw() {
        SA.show(num(a())); SB.show(ratio(...b())); fig.clear(); frame(P, 142, 126); const [n, d] = b(), u = 38;
        for (const [s, x, h, c, name] of /** @type {[string, number, number, string, string][]} */ ([['X', -70, n / d, 'blue', 'X'], ['Y', 70, d / n, 'green', 'Y']])) { const w = a() * u, H = h * u, l = x - w / 2, y = -78; P.path(corners(l, y, w, H), { close: 1, fill: wash(c, 24), stroke: paint(c), 'stroke-width': 2 }); for (let i = 1; i < 2 * a(); i++) P.path([[l + (i * w) / (2 * a()), y], [l + (i * w) / (2 * a()), y + H]], { stroke: paint(c), 'stroke-width': 1 }); P.text([x, y], name, { ...NUM, ...mid(c), key: s }, 0, 24); }
        const l = lines(fig, 312); l(48, `X: base ${a()}, circles ${ratio(n, d)}`, bold('blue')); l(72, `area ${area()}, shape ${shape()}`); l(108, `Y: base ${a()}, circles ${ratio(d, n)}`, bold('green')); l(132, `area ${shape()}, shape ${area()}`); l(180, 'shape: base divided by circle'); l(216, 'vertical lines: the circles');
      }
      const start = () => { SA.v = 2; SB.v = 1; };
      const goals = fig.goals({
        state: () => [a(), SB.v],
        targets: [
          { goal: 'Make a torus $X$ with area $1$ and shape $4$.', setup: start, check: () => (area() === '1' && shape() === '4') || `$X$ has the area $${area()}$ and the shape $${shape()}$.`, hint: 'The circles must be shorter than $1$.', why: 'The base is $2$ and the circles have the length $\\frac12$. The mirror $Y$ has the area $4$ and the shape $1$: it is a square.' },
          { goal: 'Make a torus $X$ that is equal to its mirror $Y$.', setup: start, check: () => area() === shape() || 'the two rectangles are different.', hint: 'A circle must be equal to its dual circle.', why: 'A circle of length $1$ is dual to itself. Then area and shape are the same number.' },
          { goal: 'Make $X$ and $Y$ with the same area but different shapes.', setup: start, impossible: true, check: () => (area() === shape() ? 'the shapes are equal too.' : 'the areas are different.'), why: 'The area of $Y$ is the shape of $X$, and the shape of $Y$ is the area of $X$. If the areas are equal, then all four numbers are equal.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
