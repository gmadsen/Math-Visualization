// ABOUTME: The figures of the page on motives: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/motive-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.


/** @typedef {[number, number]} Pt */

const START = { 'text-anchor': 'start' }, BOLD = { ...START, 'font-weight': 700 };
const paint = (/** @type {string} */ c) => `var(--${c})`, mid = (/** @type {string} */ c) => ({ fill: paint(c) }), bold = (/** @type {string} */ c) => ({ ...BOLD, ...mid(c) });
const wash = (/** @type {string} */ c, /** @type {number} */ k) => `color-mix(in srgb, var(--${c}) ${k}%, transparent)`;
/** Lines of text beside a figure from the pixel x on. @param {any} fig @param {number} x */
const lines = (fig, x) => (/** @type {number} */ y, /** @type {string} */ s, /** @type {any} */ style = START) => fig.write(x, y, s, style);
/** The four corners of a box. @param {number} x @param {number} y @param {number} w @param {number} h @returns {Pt[]} */
const corners = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

const range = (/** @type {number} */ a, /** @type {number} */ b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
/** The four theories: name, coefficients, extra structure, place in the picture. */
export const THEORY = /** @type {Record<string, [string, string, string, Pt]>} */ ({ B: ['Betti', 'ℚ', '', [-78, 66]], D: ['de Rham', 'ℚ', 'a filtration', [78, 66]], E: ['étale', 'ℚₗ', 'a Galois group', [-78, -66]], C: ['crystalline', 'ℚₚ', 'a Frobenius map', [78, -66]] });
/** The coefficients over which two theories agree. @type {Record<string, string>} */
export const OVER = { BD: 'ℂ', BE: 'ℚₗ', CD: 'ℚₚ', CE: 'a ring of Fontaine', DE: 'a ring of Fontaine', BC: '' };
/** The fixed points of the multiplication by n on a torus, as pairs of numbers from 0 to 1, for n ≠ 1. @param {number} n @returns {Pt[]} */
export const fixed = (n) => { const m = Math.abs(n - 1); return range(0, m - 1).flatMap((i) => range(0, m - 1).map((j) => /** @type {Pt} */ ([i / m, j / m]))); };
/** The curves y² = x³ + ax + b, one with extra symmetries and one without. */
export const CURVE = /** @type {Record<string, Pt>} */ ({ c: [-1, 0], g: [-1, 1] });
export const PRIMES = range(5, 180).filter((n) => n !== 23 && range(2, Math.floor(Math.sqrt(n))).every((d) => n % d));
/** p + 1 minus the number of points modulo p. @param {string} k @param {number} p */
export const trace = (k, p) => { const [a, b] = CURVE[k], n = new Array(p).fill(0); for (const y of range(0, p - 1)) n[(y * y) % p]++; return -range(0, p - 1).reduce((s, x) => s + n[(((x * x * x + a * x + b) % p) + p) % p] - 1, 0); };
/** The complete elliptic integrals K and E for the parameter m = k². @param {number} m @returns {Pt} */
export const elliptic = (m) => { let a = 1, b = Math.sqrt(1 - m), s = m / 2, w = 1; for (let i = 0; i < 8; i++) { const c = (a - b) / 2; s += w * c * c; w *= 2; [a, b] = [(a + b) / 2, Math.sqrt(a * b)]; } const K = Math.PI / (2 * a); return [K, K * (1 - s)]; };
/** Legendre's combination of the four periods. @param {number} m */
export const legendre = (m) => { const [K, E] = elliptic(m), [L, F] = elliptic(1 - m); return K * F + E * L - K * L; };
/** The degree and the self-intersection of x·(E × 0) + y·(0 × E) + z·δ on E × E. @param {number} x @param {number} y @param {number} z @returns {Pt} */
export const cycle = (x, y, z) => [x + y, 2 * x * y - 2 * z * z];

const WHITE = { stroke: 'var(--inset)', 'stroke-width': 1.5 }, NUM = { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700 };
const neg = (/** @type {number} */ x) => String(x).replace('-', '−');
/** The frame of a plane. @param {any} P @param {number} w @param {number} h  half width and half height in units */
const frame = (P, w, h) => P.path(corners(-w, -h, 2 * w, 2 * h), { close: 1, fill: 'var(--inset)', stroke: paint('line') });
/** A line from p to q that stops r pixels before both ends, with a head at q. @param {any} P @param {Pt} p @param {Pt} q @param {number} r @param {string} color @param {number} [w] */
const go = (P, p, q, r, color, w = 1.8) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], a = /** @type {Pt} */ ([p[0] + r * u[0], p[1] + r * u[1]]), b = /** @type {Pt} */ ([q[0] - (r + 2) * u[0], q[1] - (r + 2) * u[1]]), h = /** @type {Pt} */ ([b[0] - 9 * u[0], b[1] - 9 * u[1]]); P.path([a, h], { stroke: paint(color), 'stroke-width': w }); P.path([b, [h[0] - 5 * u[1], h[1] + 5 * u[0]], [h[0] + 5 * u[1], h[1] - 5 * u[0]]], { close: 1, fill: paint(color), stroke: 'none' }); };
/** A circle of radius r. @param {any} P @param {Pt} z @param {number} r @param {any} style */
const ring = (P, z, r, style) => P.path(Array.from({ length: r > 20 ? 72 : 28 }, (_, i, n = r > 20 ? 36 : 14) => /** @type {Pt} */ ([z[0] + r * Math.cos((Math.PI * i) / n), z[1] + r * Math.sin((Math.PI * i) / n)])), { close: 1, ...style });
/** A point with a letter in it: filled if it is in the set. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const knob = (P, z, t, on, color) => { ring(P, z, 12, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 2, 'pointer-events': 'none' }); if (t) P.text(z, t, { ...NUM, fill: on ? 'var(--on-accent)' : 'var(--ink)', 'pointer-events': 'none' }, 0, 5); };
const SMALL = { ...NUM, 'font-size': 12, 'font-weight': 400, ...mid('mute') };
/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
const big = (/** @type {number | bigint} */ x) => String(x).replace('-', '−').replace(/\B(?=(\d{3})+$)/g, ' '), frac = (/** @type {number} */ a, /** @type {number} */ b) => { let [x, y] = [a, b]; while (y) [x, y] = [y, x % y]; return a === 0 ? '0' : b / x === 1 ? String(a / x) : `${a / x}/${b / x}`; };
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, set max(/** @type {number} */ x) { s.max = String(x); }, show(/** @type {string} */ t) { o.textContent = t; } }; }

const dec = (/** @type {number} */ x, /** @type {number} */ k = 3) => neg(+x.toFixed(k)), pts = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const disk = (P, z, t, on, color) => { ring(P, z, 10.5, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 1.6 }); P.text(z, t, { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); };

/** The axes of a plane. @param {any} P @param {number} w @param {number} h */
const axes = (P, w, h) => { P.path([[-w, 0], [w, 0]], { stroke: paint('line') }); P.path([[0, -h], [0, h]], { stroke: paint('line') }); };
const sup = (/** @type {number | string} */ n) => [...String(n)].map((c) => (c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c])).join('');
export const FIGURES = {
  // Over which numbers do two theories agree?
  compare: {
    height: 300, last: 250,
    desc: 'Four cohomology theories at the corners of a square, with lines for the comparisons.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let on = /** @type {string[]} */ ([]); const change = () => { goals.update(); draw(); }, key = () => [...on].sort().join(''); fig.press('mv-t', (/** @type {string} */ v) => { on = on.includes(v) ? on.filter((x) => x !== v) : [...on, v].slice(-2); change(); });
      function draw() {
        fig.clear(); frame(P, 142, 126); for (const [k, c] of Object.entries(OVER)) if (c) { const s = k === key(); P.path([THEORY[k[0]][3], THEORY[k[1]][3]], { stroke: paint(s ? 'yellow' : 'line'), 'stroke-width': s ? 3.2 : 1.6 }); } for (const [k, [n, , , z]] of Object.entries(THEORY)) { knob(P, z, k, on.includes(k), 'blue'); P.text([z[0], z[1] + (z[1] > 0 ? 24 : -26)], n, { ...SMALL, 'font-size': 13 }, 0, 4); }
        const l = lines(fig, 312); on.forEach((k, i) => { const [n, c, e] = THEORY[k]; l(48 + 44 * i, `${n}: numbers in ${c}`, bold('blue')); if (e) l(68 + 44 * i, `with ${e}`, START); }); if (on.length === 2) { l(136, OVER[key()] ? 'they agree over' : 'no direct comparison', bold(OVER[key()] ? 'yellow' : 'pink')); if (OVER[key()]) l(156, OVER[key()], bold('yellow')); } else l(on.length ? 136 : 48, on.length ? 'choose another one' : 'choose two theories', bold('mute'));
      }
      const start = () => { on = []; };
      const goals = fig.goals({
        state: () => [...Object.keys(THEORY).map((x) => on.indexOf(x) + 1)],
        targets: [
          { goal: 'Find two theories that agree over $\\mathbb C$.', setup: start, check: () => (on.length < 2 ? 'choose two theories.' : key() === 'BD' || (OVER[key()] ? 'these two need other numbers.' : 'these two have no direct comparison.')), why: 'Betti and de Rham. The comparison takes the integral of a form over a cycle, and such integrals are complex numbers.' },
          { goal: 'Find two theories that agree over $\\mathbb Q_p$.', setup: start, check: () => (on.length < 2 ? 'choose two theories.' : key() === 'CD' || (OVER[key()] ? 'these two need other numbers.' : 'these two have no direct comparison.')), why: 'De Rham and crystalline. Here $X$ must have good reduction modulo $p$.' },
          { goal: 'Find two theories that agree over $\\mathbb Q$.', setup: start, impossible: true, check: () => (on.length < 2 ? 'choose two theories.' : OVER[key()] ? 'the comparison needs more numbers.' : 'these two have no direct comparison.'), why: 'Betti and de Rham cohomology both have coefficients in $\\mathbb Q$. But the comparison between them contains integrals such as $2\\pi i$, and they are not in $\\mathbb Q$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many points stay fixed?
  fix: {
    height: 300, last: 250,
    desc: 'A square that stands for a torus, with the fixed points of a map.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'mv-n', 3, () => change()); const change = () => { goals.update(); draw(); }, n = () => S.v, c = () => (n() - 1) ** 2;
      function draw() {
        S.show(neg(n())); fig.clear(); frame(P, 142, 126); P.path(corners(-96, -96, 192, 192), { close: 1, fill: n() === 1 ? wash('yellow', 40) : wash('blue', 14), stroke: paint('blue'), 'stroke-width': 1.6 }); if (n() !== 1) for (const [x, y] of fixed(n())) P.dot([-84 + 192 * x, -84 + 192 * y], 6, paint('yellow'));
        const l = lines(fig, 312); l(48, `on H⁰: 1`, bold('blue')); l(72, `on H¹: trace ${neg(2 * n())}`, bold('blue')); l(96, `on H²: ${n() ** 2}`, bold('blue')); l(132, `1 − ${n() < 0 ? `(${neg(2 * n())})` : 2 * n()} + ${n() ** 2} = ${c()}`, BOLD); l(168, n() === 1 ? 'every point is fixed' : pts(c(), 'fixed point'), bold('yellow'));
      }
      const start = () => { S.v = 3; };
      const goals = fig.goals({
        state: () => [n()],
        targets: [
          { goal: 'Find a map with exactly $9$ fixed points.', setup: start, check: () => (c() === 9 || (n() === 1 ? 'here every point is fixed.' : `it has $${c()}$ fixed points.`)), why: '$n=4$ or $n=-2$. A point is fixed if $(n-1)P=0$, and there are $(n-1)^2$ such points.' },
          { goal: 'Find the map with trace $-6$ on $H^1$.', setup: start, check: () => (n() === -3 || `the trace is $${2 * n()}$.`), why: '$n=-3$. On $H^1$, which has dimension $2$, the map multiplies by $n$. So the trace is $2n$.' },
          { goal: 'Find a map with exactly $8$ fixed points.', setup: start, impossible: true, check: () => (n() === 1 ? 'here every point is fixed.' : `it has $${c()}$ fixed points.`), why: 'The number is $(n-1)^2$, a square. But $8$ is not a square.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which correspondences are projectors?
  project: {
    height: 300, last: 250,
    desc: 'A square with some vertical and horizontal lines.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'mv-a', 2, () => change()), T = slider(fig, 'mv-b', -1, () => change()); const change = () => { goals.update(); draw(); }, a = () => S.v, b = () => T.v, same = () => a() * a() === a() && b() * b() === b();
      function draw() {
        S.show(neg(a())); T.show(neg(b())); fig.clear(); frame(P, 142, 126); P.path(corners(-96, -96, 192, 192), { close: 1, fill: 'none', stroke: paint('mute'), 'stroke-width': 1.4 }); const L = (/** @type {number} */ k) => (Math.abs(k) === 2 ? [-24, 24] : k ? [0] : []), st = (/** @type {number} */ k, /** @type {string} */ c) => ({ stroke: paint(c), 'stroke-width': 3, ...(k < 0 ? { 'stroke-dasharray': '7 6' } : {}) }); for (const x of L(a())) P.path([[x, -96], [x, 96]], st(a(), 'blue')); for (const y of L(b())) P.path([[-96, y], [96, y]], st(b(), 'green'));
        const l = lines(fig, 312), c = (/** @type {number} */ k) => (k === 1 ? 'does not change it' : k ? `multiplies by ${neg(k)}` : 'gives 0'); l(48, `on H⁰: ${c(a())}`, bold('blue')); l(72, `on H²: ${c(b())}`, bold('green')); l(108, `Z∘Z: a = ${a() ** 2}, b = ${b() ** 2}`, BOLD); l(144, same() ? 'Z∘Z = Z: a projector' : 'not a projector', bold(same() ? 'yellow' : 'pink'));
      }
      const start = () => { S.v = 2; T.v = -1; };
      const goals = fig.goals({
        state: () => [a(), b()],
        targets: [
          { goal: 'Find a projector that keeps $H^2$ and sends $H^0$ to $0$.', setup: start, check: () => (a() === 0 && b() === 1 || (same() ? 'this projector does something else.' : 'this is not a projector.')), why: '$a=0$, $b=1$. It cuts the motive $\\mathbb L$ out of $\\mathbb P^1$.' },
          { goal: 'Find a $Z$ that is not a projector, but for which $Z\\circ Z$ is the diagonal.', setup: start, check: () => (same() ? 'this is a projector.' : a() ** 2 === 1 && b() ** 2 === 1 || 'here $Z\\circ Z$ is another class.'), why: 'For example $a=1$, $b=-1$. The diagonal has the class $a=b=1$.' },
          { goal: 'Find a projector with $b=-1$.', setup: start, impossible: true, check: () => (b() !== -1 ? 'take $b=-1$.' : 'this is not a projector.'), why: 'For a projector $b^2=b$, so $b$ is $0$ or $1$. So $\\mathbb P^1$ has only four projectors: $0$, the diagonal, and one for each of the two parts.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How does a twist change the weight?
  twist: {
    height: 300, last: 250,
    desc: 'A line of weights with an arrow from one weight to another.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'mv-i', 2, () => change()), T = slider(fig, 'mv-w', 0, () => change()); const change = () => { goals.update(); draw(); }, i = () => S.v, n = () => T.v, w = () => i() - 2 * n();
      function draw() {
        S.show(String(i())); T.show(neg(n())); fig.clear(); frame(P, 142, 126); const X = (/** @type {number} */ v) => 16 * (v - 2); P.path([[-134, 0], [134, 0]], { stroke: paint('mute'), 'stroke-width': 1.4 }); for (const v of range(-6, 10)) { P.path([[X(v), -4], [X(v), 4]], { stroke: paint('mute'), 'stroke-width': 1.2 }); if (v % 2 === 0) P.text([X(v), -20], neg(v), { ...SMALL }, 0, 4); } if (n()) { const s = Math.sign(X(w()) - X(i())); P.path([[X(i()), 0], [X(i()), 48], [X(w()), 48]], { stroke: paint('blue'), 'stroke-width': 2 }); go(P, [X(w()), 48], [X(w()), 0], 0.1, 'blue', 2); P.text([(X(i()) + X(w())) / 2 + 0 * s, 62], `${n() > 0 ? '−' : '+'}${2 * Math.abs(n())}`, { ...SMALL, 'font-size': 14 }, 0, 4); } P.dot([X(i()), 0], 5, paint('blue')); P.dot([X(w()), 0], 6.5, paint('yellow'));
        const l = lines(fig, 312), e = w() / 2; l(48, `H${sup(i())}(X)${n() ? `(${neg(n())})` : ''}`, BOLD); l(84, `weight: ${neg(w())}`, bold('yellow')); l(120, 'Frobenius eigenvalues:', START); l(144, `absolute value ${e === 0 ? '1' : e === 1 ? 'p' : e === 0.5 ? '√p' : Number.isInteger(e) ? `p${sup(e)}` : `√p${sup(w())}`}`, bold('blue'));
      }
      const start = () => { S.v = 2; T.v = 0; };
      const goals = fig.goals({
        state: () => [i(), n()],
        targets: [
          { goal: 'Find a twist of $H^4$ that has weight $0$.', setup: start, check: () => (i() !== 4 ? 'take $H^4$.' : w() === 0 || `the weight is $${w()}$.`), why: '$H^4(X)(2)$. Curves in a fourfold have their classes in a twist of $H^6$, but surfaces in it have theirs here.' },
          { goal: 'Make weight $-2$ out of $H^0$.', setup: start, check: () => (i() !== 0 ? 'take $H^0$.' : w() === -2 || `the weight is $${w()}$.`), why: '$H^0(1)=\\mathbb Q(1)$, the Tate motive itself.' },
          { goal: 'Find a twist of $H^3$ that has weight $0$.', setup: start, impossible: true, check: () => (i() !== 3 ? 'take $H^3$.' : `the weight is $${w()}$.`), why: 'A twist changes the weight by an even number. So $H^3$ never gets weight $0$. No subvariety has its class in a cohomology group of odd degree.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which scalings respect tensor products?
  invisible: {
    height: 300, last: 250,
    desc: 'Three points over the weights 1, 2 and 3, and the line on which they should lie.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = [1, 2, 3].map((k) => slider(fig, `mv-l${k}`, k === 1 ? 0 : 1, () => change())); const change = () => { goals.update(); draw(); }, e = () => S.map((s) => s.v), ok = () => e()[1] === 2 * e()[0] && e()[2] === 3 * e()[0], val = (/** @type {number} */ x) => (x < 0 ? `1/${2 ** -x}` : String(2 ** x));
      function draw() {
        S.forEach((s) => s.show(val(s.v))); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ w, /** @type {number} */ v) => /** @type {Pt} */ ([-90 + 62 * w, -28 + 20 * v]), m = e()[0]; P.path([at(0, 0), at(3.5, 0)], { stroke: paint('mute'), 'stroke-width': 1.3 }); const E = [0, 3.5].map((w) => at(w, m * w)), t = Math.min(1, m > 0 ? 146 / (20 * m * 3.5) : m < 0 ? 88 / (-20 * m * 3.5) : 1); P.path([E[0], [E[0][0] + t * (E[1][0] - E[0][0]), E[0][1] + t * (E[1][1] - E[0][1])]], { stroke: paint('yellow'), 'stroke-width': 1.8, 'stroke-dasharray': '5 4' }); P.dot(at(0, 0), 4, paint('mute')); e().forEach((v, i) => { P.dot(at(i + 1, v), 7, paint(v === (i + 1) * m ? 'green' : 'pink')); P.text([at(i + 1, 0)[0], -112], `V${'₁₂₃'[i]}`, { ...SMALL, 'font-size': 14 }, 0, 4); });
        const l = lines(fig, 312), [a, b, c] = e(); l(48, `λ₁ · λ₁ = ${val(2 * a)}, λ₂ = ${val(b)}`, bold(2 * a === b ? 'green' : 'pink')); l(78, `λ₁ · λ₂ = ${val(a + b)}, λ₃ = ${val(c)}`, bold(a + b === c ? 'green' : 'pink')); l(120, ok() ? 'it comes from one number t' : 'it breaks a rule', bold(ok() ? 'yellow' : 'pink')); if (ok()) l(144, `t = ${val(a)}`, bold('yellow'));
      }
      const start = () => { [0, 1, 1].forEach((v, i) => { S[i].v = v; }); };
      const goals = fig.goals({
        state: () => e(),
        targets: [
          { goal: 'Take $\\lambda_1=2$ and make the scaling respect tensor products.', setup: start, check: () => (e()[0] !== 1 ? 'take $\\lambda_1=2$.' : ok() || 'a rule is broken.'), why: '$\\lambda_2=4$ and $\\lambda_3=8$. The whole family is determined by the number $t=2$.' },
          { goal: 'Take $\\lambda_2=\\frac14$ and make the scaling respect tensor products.', setup: start, check: () => (e()[1] !== -2 ? 'take $\\lambda_2=\\frac14$.' : ok() || 'a rule is broken.'), why: 'Here $t=\\frac12$. With $t=-\\frac12$ we get $\\lambda_2=\\frac14$ too, but $\\lambda_1$ and $\\lambda_3$ are negative. This is another element of the group.' },
          { goal: 'Take $\\lambda_1=2$ and $\\lambda_3=4$ and make the scaling respect tensor products.', setup: start, impossible: true, check: () => (e()[0] !== 1 || e()[2] !== 2 ? 'take $\\lambda_1=2$ and $\\lambda_3=4$.' : 'a rule is broken.'), why: 'From $\\lambda_1=2$ we get $\\lambda_2=4$ and then $\\lambda_3=8$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can you see the group in the numbers?
  frobenius: {
    height: 300, last: 250,
    desc: 'Points between two lines, one for each prime number.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'mv-p', 2, () => change()); let k = 'g'; const change = () => { goals.update(); draw(); }, L = () => PRIMES.slice(0, 5 * S.v), z = () => L().filter((p) => trace(k, p) === 0).length, share = () => z() / L().length, showK = fig.choice('mv-c', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(String(L()[L().length - 1])); showK(); fig.clear(); frame(P, 142, 126); for (const s of [1, -1]) P.path([[-134, 104 * s], [134, 104 * s]], { stroke: paint('pink'), 'stroke-width': 1.6 }); P.path([[-134, 0], [134, 0]], { stroke: paint('line') }); L().forEach((p) => { const t = trace(k, p); P.dot([-134 + 1.48 * p, (104 * t) / (2 * Math.sqrt(p))], t ? 4 : 5, paint(t ? 'blue' : 'yellow')); }); for (const p of [50, 100, 150]) P.text([-134 + 1.48 * p, -118], String(p), { ...SMALL }, 0, 4);
        const l = lines(fig, 312); l(48, `primes: ${L().length}`, BOLD); l(84, `with trace 0: ${z()}`, bold('yellow')); l(108, `share: ${Math.round(100 * share())}%`, bold('yellow')); l(144, 'pink: ±2√p', { ...START, ...mid('pink') });
      }
      const start = () => { S.v = 2; k = 'g'; };
      const goals = fig.goals({
        state: () => [S.v, k.charCodeAt(0)],
        targets: [
          { goal: 'Take at least $30$ primes and find a curve with trace $0$ for more than $40\\%$ of them.', setup: start, check: () => (L().length < 30 ? 'take more primes.' : share() > 0.4 || `the share is $${Math.round(100 * share())}\\%$.`), why: 'The curve $y^2=x^3-x$. It has an extra symmetry $(x,y)\\mapsto(-x,iy)$. The trace is $0$ for every prime $p\\equiv3$ mod $4$.' },
          { goal: 'Take $y^2=x^3-x+1$ and find a bound for which exactly one of the primes has trace $0$.', setup: start, check: () => (k !== 'g' ? 'take the other curve.' : z() === 1 || `there are $${z()}$ such primes.`), why: 'This curve has no extra symmetry. Its Galois group is as large as possible, and trace $0$ is rare.' },
          { goal: 'Find a prime whose point lies outside of the two pink lines.', setup: start, impossible: true, check: () => 'all points lie between the lines.', why: 'By Hasse’s theorem the trace is at most $2\\sqrt p$ in absolute value. In the language of section 4: $H^1$ has weight $1$, so each of the two eigenvalues has the absolute value $\\sqrt p$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What do the four periods have in common?
  periods: {
    height: 300, last: 250,
    desc: 'A rectangle whose sides are two periods.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'mv-m', 4, () => change()); const change = () => { goals.update(); draw(); }, m = () => S.v / 20, A = () => elliptic(m()), B = () => elliptic(1 - m());
      function draw() {
        S.show(dec(m(), 2)); fig.clear(); frame(P, 142, 126); const u = 80, [K, E] = A(), [L, F] = B(), w = u * K, h = u * L, s = Math.min(1, 236 / w, 206 / h); P.path(corners((-w * s) / 2 + 8, (-h * s) / 2 + 6, w * s, h * s), { close: 1, fill: wash('blue', 22), stroke: paint('blue'), 'stroke-width': 2 }); P.text([8, (-h * s) / 2 - 8], 'K', { ...NUM, fill: paint('yellow') }, 0, 5); P.text([(-w * s) / 2 - 6, 6], 'K′', { ...NUM, fill: paint('yellow') }, 0, 5);
        const l = lines(fig, 312); l(48, `K = ${dec(K)}`, bold('yellow')); l(70, `K′ = ${dec(L)}`, bold('yellow')); l(98, `E = ${dec(E)}`, bold('blue')); l(120, `E′ = ${dec(F)}`, bold('blue')); l(156, `K E′ + E K′ − K K′ = ${dec(legendre(m()), 4)}`, bold('green'));
      }
      const start = () => { S.v = 4; };
      const goals = fig.goals({
        state: () => [S.v],
        targets: [
          { goal: 'Find the parameter for which the rectangle is a square.', setup: start, check: () => (Math.abs(m() - 0.5) < 1e-9 || 'the sides are different.'), why: '$k^2=\\frac12$. This curve has an extra symmetry: the rotation of the square by $90^\\circ$.' },
          { goal: 'Find a parameter for which $K$ is more than $1.5$ times as long as $K’$.', setup: start, check: () => (A()[0] > 1.5 * B()[0] || `the quotient is $${(A()[0] / B()[0]).toFixed(2)}$.`), why: '$k^2\\ge0.9$. For $k\\to1$ the length of $K$ grows without bound.' },
          { goal: 'Find a parameter for which the last line shows another number.', setup: start, impossible: true, check: () => 'it is $1.5708$ again.', why: 'It is always $\\frac\\pi2$. Adrien-Marie Legendre found this equation. The four periods depend on the curve, but this combination does not.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which signs can a self-intersection have?
  index: {
    height: 300, last: 250,
    desc: 'A point in a plane with two diagonal lines.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = ['x', 'y', 'z'].map((k, i) => slider(fig, `mv-${k}`, i ? 0 : 1, () => change())); const change = () => { goals.update(); draw(); }, v = () => S.map((s) => s.v), D = () => cycle(v()[0], v()[1], v()[2]);
      function draw() {
        S.forEach((s) => s.show(neg(s.v))); fig.clear(); frame(P, 142, 126); const [x, y, z] = v(), [d, q] = D(), u = 17, at = (/** @type {number} */ r, /** @type {number} */ t) => /** @type {Pt} */ ([-84 + u * r, u * t]), C = q > 0 ? 'green' : q < 0 ? 'pink' : 'yellow'; P.path([at(0, 0), at(6.6, 6.6), at(0, 6.6)], { close: 1, fill: wash('green', 16), stroke: 'none' }); P.path([at(0, 0), at(6.6, -6.6), at(0, -6.6)], { close: 1, fill: wash('green', 16), stroke: 'none' }); P.path([at(0, -7), at(0, 7)], { stroke: paint('line') }); P.path([at(0, 0), at(12, 0)], { stroke: paint('mute'), 'stroke-width': 1.3 }); for (const s of [1, -1]) P.path([at(0, 0), at(6.6, 6.6 * s)], { stroke: paint('yellow'), 'stroke-width': 1.8 }); P.dot(at(Math.hypot(x - y, 2 * z), d), 7, paint(C));
        const l = lines(fig, 312); l(48, `degree D · H = ${neg(d)}`, BOLD); l(84, `D · D = ${neg(q)}`, bold(C)); if (!x && !y && !z) l(120, 'this is the class 0', bold('mute'));
      }
      const start = () => { [1, 0, 0].forEach((k, i) => { S[i].v = k; }); };
      const goals = fig.goals({
        state: () => v(),
        targets: [
          { goal: 'Find a class of degree $0$ with $D\\cdot D=-4$.', setup: start, check: () => (D()[0] ? `the degree is $${D()[0]}$.` : D()[1] === -4 || `$D\\cdot D=${D()[1]}$.`), why: 'For example $x=1$, $y=-1$, $z=1$.' },
          { goal: 'Find a class with $D\\cdot D=0$ for which $x$, $y$ and $z$ are all different from $0$.', setup: start, check: () => (!v().every(Boolean) ? 'one of the numbers is $0$.' : D()[1] === 0 || `$D\\cdot D=${D()[1]}$.`), why: '$x=y=z=1$ is the diagonal. A copy of it, moved by a point of $E$, does not meet it. So the number is $0$.' },
          { goal: 'Find a class of degree $0$ with $D\\cdot D\\ge0$, other than the class $0$.', setup: start, impossible: true, check: () => (!v().some(Boolean) ? 'this is the class $0$.' : D()[0] ? `the degree is $${D()[0]}$.` : `$D\\cdot D=${D()[1]}$.`), why: 'For $y=-x$ we get $D\\cdot D=-2x^2-2z^2$. This is negative. It is a case of the Hodge index theorem.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
