// ABOUTME: The figures of the page on the Schrödinger equation: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/quantum-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.
// The units are chosen so that the energy is −d²/dx² + V and Planck's constant ħ is 1.

import { bold, curve, lines, mid, near, num, paint, plot, tex, THICK, view, wash } from './plane-view.mjs';

/** @typedef {[number, number]} Pt */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The width of the free packet at the time t if it is s at the start. @param {number} s @param {number} t */
export const width = (s, t) => Math.sqrt(s * s + (t * t) / (s * s));
/** The free packet with the width s and the wave number k, as real and imaginary part. @param {number} s @param {number} k @param {number} t @param {number} x @returns {Pt} */
export function packet(s, k, t, x) {
  // (2πs²)^(-1/4) (1+iq)^(-1/2) exp(−(x−2kt)²/(4s²(1+iq)) + ikx − ik²t) with q = t/s²
  const q = t / (s * s), d = 1 + q * q, y = x - 2 * k * t, e = -(y * y) / (4 * s * s * d), size = (2 * Math.PI * s * s * d) ** -0.25 * Math.exp(e), a = -e * q + k * x - k * k * t - Math.atan(q) / 2;
  return [size * Math.cos(a), size * Math.sin(a)];
}
/** The density in the box from 0 to π at the time t for the numbers ns in equal parts. @param {number[]} ns @param {number} t @param {number} x */
export function density(ns, t, x) { let a = 0, b = 0; for (const n of ns) { const f = Math.sqrt(2 / Math.PI / ns.length) * Math.sin(n * x); a += f * Math.cos(n * n * t); b -= f * Math.sin(n * n * t); } return a * a + b * b; }
/** The chance to find the particle in the left half of the box. @param {number[]} ns @param {number} t */
export function left(ns, t) { const N = 400, h = Math.PI / 2 / N; let s = 0; for (let i = 0; i <= N; i++) s += density(ns, t, i * h) * (i === 0 || i === N ? 1 : i % 2 ? 4 : 2); return (s * h) / 3; }

/** The solution of −φ'' + x²φ = Eφ that is small on the left, from −5 on, with its largest value 1 between −2 and 2. @param {number} E @returns {Pt[]} */
export function shoot(E) {
  const h = 0.01, f = (/** @type {number} */ x, /** @type {Pt} */ [y, d]) => /** @type {Pt} */ ([d, (x * x - E) * y]), go = (/** @type {Pt} */ a, /** @type {Pt} */ b, /** @type {number} */ k) => /** @type {Pt} */ ([a[0] + k * b[0], a[1] + k * b[1]]);
  let y = /** @type {Pt} */ ([1e-5, 5e-5]); /** @type {Pt[]} */ const out = [[-5, y[0]]];
  for (let i = 0; i < 1000; i++) { const x = -5 + i * h, a = f(x, y), b = f(x + h / 2, go(y, a, h / 2)), c = f(x + h / 2, go(y, b, h / 2)), d = f(x + h, go(y, c, h)); y = [y[0] + (h * (a[0] + 2 * b[0] + 2 * c[0] + d[0])) / 6, y[1] + (h * (a[1] + 2 * b[1] + 2 * c[1] + d[1])) / 6]; out.push([x + h, y[0]]); }
  const m = Math.max(...out.filter(([x]) => Math.abs(x) <= 2).map(([, v]) => Math.abs(v))); return out.map(([x, v]) => [x, v / m]);
}
/** The number of zeros of a solution between −4 and 4. @param {Pt[]} zs */
export const zeros = (zs) => zs.filter(([x, y], i) => i > 0 && Math.abs(x) < 4 && y * zs[i - 1][1] < 0).length;

/** The state number n of the oscillator −d²/dx² + x², with length 1. @param {number} n @param {number} x */
export function hermite(n, x) { let a = 0, b = Math.PI ** -0.25 * Math.exp((-x * x) / 2); for (let k = 0; k < n; k++) [a, b] = [b, Math.sqrt(2 / (k + 1)) * x * b - Math.sqrt(k / (k + 1)) * a]; return b; }

const fact = (/** @type {number} */ n) => { let p = 1; for (let i = 2; i <= n; i++) p *= i; return p; };
/** The function u(r) = rR(r) of the state with the numbers n and l of the hydrogen atom −Δ − 2/r. @param {number} n @param {number} l @param {number} r */
export function radial(n, l, r) {
  const z = (2 * r) / n, m = n - l - 1, a = 2 * l + 1; let p = 0; for (let i = 0; i <= m; i++) p += ((-1) ** i * fact(m + a) * z ** i) / (fact(m - i) * fact(a + i) * fact(i));
  return Math.sqrt((2 / n) ** 3 * (fact(m) / (2 * n * fact(n + l)))) * r * z ** l * Math.exp(-z / 2) * p;
}
export const distance = (/** @type {number} */ n, /** @type {number} */ l) => (3 * n * n - l * (l + 1)) / 2;

export const WALL = 4;
/** A wave with the energy E comes from the left to a wall of the height 4 from 0 to a; behind it the potential is U. The numbers r and t, the chances R and T, and the wave as a function. @param {number} E @param {number} a @param {number} U */
export function scatter(E, a, U) {
  const k = Math.sqrt(E), q = Math.sqrt(Math.abs(E - U)), open = E > U, w = E - WALL, K = Math.sqrt(Math.abs(w)), mul = (/** @type {Pt} */ [x, y], /** @type {Pt} */ [u, v]) => /** @type {Pt} */ ([x * u - y * v, x * v + y * u]), inv = (/** @type {Pt} */ [x, y]) => /** @type {Pt} */ ([x / (x * x + y * y), -y / (x * x + y * y)]);
  const C = (/** @type {number} */ s) => (w >= 0 ? Math.cos(K * s) : Math.cosh(K * s)), D = (/** @type {number} */ s) => (K < 1e-9 ? s : (w >= 0 ? Math.sin(K * s) : Math.sinh(K * s)) / K);
  // With the value 1 at a the slope there is iq or −q; from this go back through the wall.
  /** @type {Pt} */ const slope = open ? [0, q] : [-q, 0], back = (/** @type {number} */ s) => /** @type {Pt} */ ([C(s) - slope[0] * D(s), -slope[1] * D(s)]), y = back(a), dy = /** @type {Pt} */ ([w * D(a) + slope[0] * C(a), slope[1] * C(a)]);
  const come = /** @type {Pt} */ ([(y[0] + dy[1] / k) / 2, (y[1] - dy[0] / k) / 2]), go = /** @type {Pt} */ ([(y[0] - dy[1] / k) / 2, (y[1] + dy[0] / k) / 2]), t = inv(come), r = mul(go, t), size = (/** @type {Pt} */ z) => z[0] ** 2 + z[1] ** 2;
  const turn = (/** @type {number} */ p) => /** @type {Pt} */ ([Math.cos(p), Math.sin(p)]);
  const wave = (/** @type {number} */ x) => { if (x < 0) { const i = turn(k * x), o = mul(r, turn(-k * x)); return /** @type {Pt} */ ([i[0] + o[0], i[1] + o[1]]); } return mul(t, x < a ? back(a - x) : open ? turn(q * (x - a)) : [Math.exp(-q * (x - a)), 0]); };
  return { r, t, tt: size(t), R: size(r), T: open ? (q / k) * size(t) : 0, wave };
}

/** The sum of the arrows exp(iy²/h) dy for the middle points y between −a and a: the ends after each step. @param {number} h @param {number} a @param {number} [d] @returns {Pt[]} */
export function chain(h, a, d = 0.02) { const n = Math.round(a / d); /** @type {Pt} */ let z = [0, 0]; const out = [z]; for (let i = -n; i < n; i++) { const y = (i + 0.5) * d; z = [z[0] + d * Math.cos((y * y) / h), z[1] + d * Math.sin((y * y) / h)]; out.push(z); } return out; }
export const all = (/** @type {number} */ h) => Math.sqrt(Math.PI * h);

// ---- figures ----

const area = (/** @type {any} */ C, /** @type {Pt[]} */ zs, /** @type {any} */ style) => C.line(zs, { close: 1, ...style });

export const FIGURES = {
  // A free packet: its real part and its density.
  packet: {
    height: 324,
    desc: 'A wave on a line. The thin curve is the real part of the wave, and the filled hill is the density of the chance to find the particle. A pink bar shows the width of the hill.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [-6, 16], [-0.75, 0.95]), s = fig.control('pa-s', 4), k = fig.control('pa-k', 2), q = fig.control('pa-t', 0), so = fig.control('pa-s-v'), ko = fig.control('pa-k-v'), qo = fig.control('pa-t-v'), S = () => +s.value / 4, K = () => +k.value / 2, t = () => +q.value / 4, change = () => { goals.update(); draw(); }; for (const i of [s, k, q]) i.addEventListener('input', change);
      function draw() {
        fig.clear(); so.textContent = num(S()); ko.textContent = num(K()); qo.textContent = num(t()); C.frame([-4, 0, 4, 8, 12, 16], [-0.5, 0, 0.5]); const w = width(S(), t()), m = 2 * K() * t(), psi = (/** @type {number} */ x) => packet(S(), K(), t(), x), d = (/** @type {number} */ x) => { const [a, b] = psi(x); return a * a + b * b; };
        area(C, [[-6, 0], ...curve(-6, 16, (x) => [x, d(x)], 440), [16, 0]], { fill: wash('green', 25), stroke: 'none' }); C.graph(d, { stroke: paint('green'), 'stroke-width': 2.5 }, 440); C.graph((x) => psi(x)[0], { stroke: paint('blue'), 'stroke-width': 1.5 }, 660);
        C.path([[m - w, -0.6], [m + w, -0.6]], { stroke: paint('pink'), 'stroke-width': 4 }); C.dot([m, -0.6], 5, paint('pink')); C.names('place', 'density', [0.5, -0.5]);
        fig.write(290, 258, `middle at ${num(m)}`, mid('pink')); fig.write(290, 282, `width ${num(w)}, at the start ${num(S())}`, mid('pink')); fig.write(290, 306, 'whole area of the green hill: 1', mid('green'));
      }
      const start = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => () => { s.value = a; k.value = b; q.value = c; }, W = () => width(S(), t());
      const goals = fig.goals({
        state: () => [S(), K(), t()],
        targets: [
          { goal: 'At the time $1$, let the middle of the hill be at $4$.', setup: start(4, 2, 4), check: () => (t() !== 1 ? 'this is another time.' : near(2 * K() * t(), 4) || `the middle is at $${tex(2 * K() * t())}$.`), hint: 'The number $k$ says how fast the wave goes up and down in space.', why: 'With $k=2$ the hill moves with the speed $2k=4$. So more waves per length mean a faster particle.' },
          { goal: 'At the time $1$, make the hill as narrow as possible.', setup: start(3, 2, 4), check: () => (t() !== 1 ? 'this is another time.' : near(W(), Math.SQRT2) || `the width is $${tex(W())}$, but there is a smaller one.`), hint: 'Do not start with the narrowest hill.', why: 'The width $1$ at the start gives $\\sqrt2$ at the time $1$. A narrower hill at the start contains a larger mix of speeds, so it runs apart faster.' },
          { goal: 'Find a time after $0$ at which the hill is narrower than at the start.', setup: start(4, 2, 4), impossible: true, check: () => (t() === 0 ? 'this is the start.' : W() < S() - 1e-9 || `the width is $${tex(W())}$, and it was $${tex(S())}$ at the start.`), why: 'If the width is $s$ at the start, it is $\\sqrt{s^2+t^2/s^2}$ at the time $t$. This grows with $t$ for every $s$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // States in a box between two walls.
  box: {
    height: 290, last: 214,
    desc: 'A box from 0 to pi. The hill over it is the density of the chance to find the particle, and its part over the left half is yellow.',
    draw(fig) {
      const C = plot(fig, 145, 140, 264, 240, [0, Math.PI], [-0.1, 1.6]), q = fig.control('bx-t', 0), qo = fig.control('bx-t-v'); let k = 'one'; const N = /** @type {Record<string, number[]>} */ ({ one: [1], two: [2], both: [1, 2], far: [1, 3] }), t = () => (+q.value * Math.PI) / 24, change = () => { goals.update(); draw(); }, show = fig.choice('bx-k', () => k, (/** @type {string} */ x) => { k = x; change(); }); q.addEventListener('input', change); const L = () => left(N[k], t());
      function draw() {
        fig.clear(); show(); qo.textContent = num(t()); C.frame([Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4], [0, 0.5, 1]); const f = (/** @type {number} */ x) => density(N[k], t(), x);
        area(C, [[0, 0], ...curve(0, Math.PI / 2, (x) => [x, f(x)], 80), [Math.PI / 2, 0]], { fill: wash('yellow', 28), stroke: 'none' }); area(C, [[Math.PI / 2, 0], ...curve(Math.PI / 2, Math.PI, (x) => [x, f(x)], 80), [Math.PI, 0]], { fill: wash('green', 22), stroke: 'none' }); C.graph(f, { stroke: paint('green'), 'stroke-width': 2.5 });
        for (const x of [0, Math.PI]) C.path([[x, 0], [x, 1.6]], { stroke: paint('ink'), 'stroke-width': 3 }); C.names('place', '', [0.5, 1]); C.small([Math.PI / 2, 1.6], 'density', 0, 16);
        const l = lines(fig, 312); l(46, `state: ${N[k].map((n) => 'φ' + '₀₁₂₃'[n]).join(' and ')}`, bold('green')); l(70, `energies: ${N[k].map((n) => n * n).join(' and ')}`); l(118, 'chance to find the particle'); l(142, `in the left half: ${num(L(), 3)}`, bold('yellow')); l(166, `in the right half: ${num(1 - L(), 3)}`, bold('green')); l(190, `time ${num(t())}`);
      }
      const start = (/** @type {string} */ a, b = 0) => () => { k = a; q.value = b; }, now = () => `the chance is $${tex(L(), 3)}$.`;
      const same = () => Math.max(...curve(0, Math.PI, (x) => [x, Math.abs(density(N[k], t(), x) - density(N[k], 0, x))], 40).map((z) => z[1])) < 1e-9;
      const goals = fig.goals({
        state: () => [k, t()],
        targets: [
          { goal: 'Find a state and a time at which the particle is in the right half with a chance above $0.9$.', setup: start('one'), check: () => 1 - L() > 0.9 || `the chance for the right half is $${tex(1 - L(), 3)}$.`, hint: 'Take two states together, and wait.', why: 'The two waves turn at different speeds. At the time $\\frac\\pi3$ they work against each other on the left and help each other on the right.' },
          { goal: 'Take $\\varphi_1$ and $\\varphi_3$ together. Find a time after $0$ at which the density is again the same as at the time $0$.', setup: start('far'), check: () => (k !== 'far' ? 'this is another state.' : t() === 0 ? 'this is the time $0$.' : same() || 'the density is different.'), hint: 'The energies are $1$ and $9$. The picture depends only on their difference.', why: 'The angle between the two arrows grows with the speed $9-1=8$. After the time $\\frac{2\\pi}8=\\frac\\pi4$ it is a full turn.' },
          { goal: 'Take $\\varphi_2$ alone. Find a time at which the density is not the same as at the time $0$.', setup: start('two', 6), impossible: true, check: () => (k !== 'two' ? 'this is another state.' : !same() || 'the density is the same.'), why: 'The whole wave is multiplied by one number of size $1$. This turns all arrows by the same angle and changes no size.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The oscillator, solved from the left for any energy.
  shoot: {
    height: 290, last: 238,
    desc: 'The solution of an equation that is small on the left. For most energies it runs away on the right, upwards or downwards. The part where the energy is greater than the potential is shaded.',
    draw(fig) {
      const C = plot(fig, 145, 140, 264, 240, [-4.4, 4.4], [-2, 2], 0, 0), q = fig.control('so-e', 2), qo = fig.control('so-e-v'), E = () => +q.value / 4, change = () => { goals.update(); draw(); }; q.addEventListener('input', change); const good = () => Number.isInteger((E() - 1) / 2), Z = () => zeros(shoot(E()));
      function draw() {
        fig.clear(); qo.textContent = num(E()); const r = Math.sqrt(E()); C.frame([-4, -3, -2, -1, 0, 1, 2, 3, 4], [-1, 0, 1]); area(C, [[-r, -2], [r, -2], [r, 2], [-r, 2]], { fill: wash('blue', 12), stroke: 'none' });
        C.path(shoot(E()), { stroke: paint(good() ? 'green' : 'pink'), 'stroke-width': 3 }); C.names('x', 'φ', []);
        const l = lines(fig, 312), end = shoot(E())[1000][1]; l(46, `energy E = ${num(E())}`, bold('blue')); l(94, good() ? 'the curve goes back to 0' : `the curve runs away ${end > 0 ? 'upwards' : 'downwards'}`, bold(good() ? 'green' : 'pink')); l(118, good() ? 'E is allowed' : 'E is not allowed'); l(166, `zeros in the picture: ${Z()}`); l(214, 'blue part: E is above x²', bold('blue'));
      }
      const start = (/** @type {number} */ a) => () => { q.value = a; }, runs = 'the curve runs away.';
      const goals = fig.goals({
        state: () => [E()],
        targets: [
          { goal: 'Find the smallest energy for which the curve goes back to $0$ on the right.', setup: start(2), check: () => (!good() ? runs : E() === 1 || 'there is a smaller one.'), hint: 'For a small energy the curve runs away upwards. When does this change?', why: 'For $E=1$ the solution is $e^{-x^2/2}$. The smallest energy is not $0$: a particle at rest at the lowest point is not possible.' },
          { goal: 'Find an energy for which the curve goes back to $0$ and has exactly two zeros.', setup: start(6), check: () => (!good() ? runs : Z() === 2 || `the curve has $${Z()}$ ${Z() === 1 ? 'zero' : 'zeros'}.`), hint: 'Each allowed energy has one more zero than the one before.', why: 'For $E=5$ the solution is $(2x^2-1)e^{-x^2/2}$. The allowed energies are $1,3,5,7,\\dots$' },
          { goal: 'Find an energy between $3$ and $5$, not one of the two, for which the curve goes back to $0$.', setup: start(15), impossible: true, check: () => (E() <= 3 || E() >= 5 ? 'this is not between $3$ and $5$.' : good() || runs), why: 'From $3$ to $5$ the curve runs away upwards, and at $5$ it changes to downwards. In section 3 we prove that only the odd numbers are allowed.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Up and down the ladder.
  ladder: {
    height: 324,
    desc: 'On the left a state of the oscillator as a curve. On the right its place on a ladder of energies 1, 3, 5 and so on.',
    draw(fig) {
      const C = plot(fig, 145, 118, 264, 210, [-4.6, 4.6], [-0.95, 0.95], 0, 0), D = plot(fig, 440, 118, 240, 210, [0, 1], [-1.5, 18], 40, 12); let n = 0, c2 = 1, said = 'the start: φ₀'; const change = () => { goals.update(); draw(); };
      const go = (/** @type {string} */ p) => { if (p === 'new') { n = 0; c2 = 1; said = 'the start: φ₀'; } else if (p === 'up') { if (c2 === 0) said = 'a† makes 0 out of 0'; else if (n === 6) said = 'the figure ends here: no step up'; else { n++; c2 *= n; said = `a† has made one step up, times ${root(n)}`; } } else if (c2 === 0) said = 'a makes 0 out of 0'; else if (n === 0) { c2 = 0; said = 'a has made 0 out of the lowest state'; } else { c2 *= n; said = `a has made one step down, times ${root(n)}`; n--; } change(); };
      fig.press('la-p', go);
      function root(/** @type {number} */ x) { const r = Math.sqrt(x); return Number.isInteger(r) ? num(r) : `√${x}`; }
      const name = () => (c2 === 0 ? '0' : `${c2 === 1 ? '' : root(c2) + ' '}φ${'₀₁₂₃₄₅₆'[n]}`);
      function draw() {
        fig.clear(); C.frame([-4, -3, -2, -1, 0, 1, 2, 3, 4], [-0.5, 0, 0.5]); if (c2) C.graph((x) => hermite(n, x), { stroke: paint('yellow'), 'stroke-width': 3 }); else C.path([[-4.6, 0], [4.6, 0]], { stroke: paint('yellow'), 'stroke-width': 3 }); C.names('x', c2 ? `φ${'₀₁₂₃₄₅₆'[n]}` : 'the function 0', []);
        D.frame([], [0]); for (let i = 0; i <= 6; i++) D.path([[0, 2 * i + 1], [1, 2 * i + 1]], { stroke: paint(c2 && i === n ? 'yellow' : 'mute'), 'stroke-width': c2 && i === n ? 4 : 1.5 }); if (c2) D.dot([0.5, 2 * n + 1], 8, paint('yellow')); for (let i = 0; i <= 6; i++) D.small([0, 2 * i + 1], num(2 * i + 1), -16, 0); D.small([0.5, 18], 'energy', 0, 15);
        fig.write(290, 258, `vector: ${name()}`, mid('yellow')); fig.write(290, 282, c2 ? `energy ${2 * n + 1}` : 'no state: the vector is 0', c2 ? { ...THICK } : mid('pink')); fig.write(290, 306, said, { fill: paint('mute') });
      }
      const start = () => { n = 0; c2 = 1; said = 'the start: φ₀'; };
      const goals = fig.goals({
        state: () => [n, c2],
        targets: [
          { goal: 'Go to the energy $7$.', setup: start, check: () => (c2 === 0 ? 'the vector is $0$.' : n === 3 || `the energy is $${2 * n + 1}$.`), hint: 'Each step changes the energy by $2$.', why: 'Three steps lead from $1$ to $7$. If you go there directly, the vector is $\\sqrt1\\cdot\\sqrt2\\cdot\\sqrt3\\,\\varphi_3=\\sqrt6\\,\\varphi_3$.' },
          { goal: 'Make the vector $2\\varphi_1$.', setup: start, check: () => (c2 === 0 ? 'the vector is $0$.' : n !== 1 ? 'this is not a multiple of $\\varphi_1$.' : c2 === 4 || `the number is $${Number.isInteger(Math.sqrt(c2)) ? Math.sqrt(c2) : `\\sqrt{${c2}}`}$.`), hint: 'A step up to $\\varphi_n$ gives the number $\\sqrt n$. The step back gives it again.', why: 'Up, up, down gives $1\\cdot\\sqrt2\\cdot\\sqrt2=2$. A step up and the same step down together multiply by $n$.' },
          { goal: 'Make a vector that is not $0$ with an energy below $1$.', setup: start, impossible: true, check: () => (c2 === 0 ? 'the vector is $0$, and it has no energy.' : 2 * n + 1 < 1 || `the energy is $${2 * n + 1}$.`), why: 'The energy of a state $\\psi$ of length $1$ is $2\\|a\\psi\\|^2+1$. This is never below $1$. So the ladder must end, and it ends because $a\\varphi_0=0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How far the electron is from the nucleus.
  atom: {
    height: 324,
    desc: 'The density of the chance to find the electron at each distance from the nucleus. A pink line is the mean distance.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0, 48], [-0.11, 0.6]); let n = '1', l = '0'; const change = () => { goals.update(); draw(); }, showN = fig.choice('at-n', () => n, (/** @type {string} */ x) => { n = x; change(); }), showL = fig.choice('at-l', () => l, (/** @type {string} */ x) => { l = x; change(); }), ok = () => +l < +n, zs = () => +n - +l - 1;
      function draw() {
        fig.clear(); showN(); showL(); C.frame([10, 20, 30, 40], [0, 0.2, 0.4]);
        if (ok()) { const f = (/** @type {number} */ r) => radial(+n, +l, r) ** 2, m = distance(+n, +l); area(C, [[0, 0], ...curve(0, 48, (r) => [r, f(r)], 480), [48, 0]], { fill: wash('green', 22), stroke: 'none' }); C.path([[m, 0], [m, 0.45]], { stroke: paint('pink'), 'stroke-width': 2.5, 'stroke-dasharray': '5 4' }); C.graph(f, { stroke: paint('green'), 'stroke-width': 2.5 }, 480); }
        C.names('distance r', 'density', [0.2, 0.4]);
        fig.write(290, 258, ok() ? `n = ${n}, ℓ = ${l}: energy ${+n === 1 ? '−1' : `−1/${+n * +n}`}` : `no state: ℓ = ${l} is not below n = ${n}`, mid(ok() ? 'yellow' : 'pink')); if (ok()) { fig.write(290, 282, `mean distance ${num(distance(+n, +l))}`, mid('pink')); fig.write(290, 306, `the density touches 0 at ${zs()} ${zs() === 1 ? 'distance' : 'distances'} r > 0`, mid('green')); }
      }
      const start = (/** @type {string} */ a, /** @type {string} */ b) => () => { n = a; l = b; }, none = 'there is no such state.';
      const goals = fig.goals({
        state: () => [n, l],
        targets: [
          { goal: 'Take a state with the energy $-\\frac19$. Make the mean distance as small as possible.', setup: start('3', '0'), check: () => (!ok() ? none : n !== '3' ? 'this is another energy.' : l === '2' || `the mean distance is $${tex(distance(+n, +l))}$, but there is a smaller one.`), hint: 'Try all allowed $\\ell$.', why: 'For $n=3$ the mean distances are $13.5$, $12.5$ and $10.5$. With $\\ell=0$ the electron is sometimes very near the nucleus, but it also goes farther away.' },
          { goal: 'Find a state whose density touches $0$ at exactly two distances $r\\gt0$, with $\\ell$ not $0$.', setup: start('2', '0'), check: () => (!ok() ? none : l === '0' ? '$\\ell$ is $0$.' : zs() === 2 || `there ${zs() === 1 ? 'is' : 'are'} $${zs()}$.`), hint: 'Count the zeros for $n=3$ and $\\ell=0$. What happens if both numbers grow by $1$?', why: 'The number of zeros is $n-\\ell-1$. For $n=4$ and $\\ell=1$ this is $2$.' },
          { goal: 'Find a state with $n=3$ and an energy that is not $-\\frac19$.', setup: start('3', '1'), impossible: true, check: () => (!ok() ? none : n !== '3' ? 'here $n$ is not $3$.' : 'the energy is $-\\frac19$.'), why: 'The energy is $-\\frac1{n^2}$ for every allowed $\\ell$. This is special for the potential $-\\frac2r$: for other potentials the energy usually depends on $\\ell$ too.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A wave and a wall.
  wall: {
    height: 324,
    desc: 'Above, a wave that comes from the left to a wall, goes back in part and goes through in part. Below, the potential with the wall and the energy of the wave.',
    draw(fig) {
      const C = plot(fig, 290, 73, 540, 140, [-9, 9], [-2.4, 6.6]), D = plot(fig, 290, 190, 540, 80, [-9, 9], [-0.8, 16]), e = fig.control('wa-e', 8), w = fig.control('wa-a', 10), eo = fig.control('wa-e-v'), wo = fig.control('wa-a-v'); let u = 'zero'; const E = () => +e.value / 4, a = () => +w.value / 10, U = () => (u === 'two' ? 2 : 0), change = () => { goals.update(); draw(); }, show = fig.choice('wa-u', () => u, (/** @type {string} */ x) => { u = x; change(); }); for (const i of [e, w]) i.addEventListener('input', change); const F = () => scatter(E(), a(), U());
      function draw() {
        fig.clear(); show(); eo.textContent = num(E()); wo.textContent = num(a()); const f = F(); C.frame([-8, -6, -4, -2, 0, 2, 4, 6, 8], [0]); if (a() > 0) area(C, [[0, -2.4], [a(), -2.4], [a(), 6.6], [0, 6.6]], { fill: wash('violet', 16), stroke: 'none' });
        C.graph((x) => { const [p, q] = f.wave(x); return p * p + q * q; }, { stroke: paint('green'), 'stroke-width': 2.5 }, 540); C.graph((x) => f.wave(x)[0], { stroke: paint('blue'), 'stroke-width': 2 }, 540); C.small([-9, 6.6], 'wave and density', 44, 16);
        D.frame([-8, -6, -4, -2, 0, 2, 4, 6, 8], [0]); area(D, [[-9, 0], [0, 0], [0, WALL], [a(), WALL], [a(), U()], [9, U()], [9, -0.8], [-9, -0.8]], { fill: wash('violet', 30), stroke: 'none' }); D.path([[-9, 0], [0, 0], [0, a() ? WALL : 0], [a(), a() ? WALL : 0], [a(), U()], [9, U()]], { stroke: paint('violet'), 'stroke-width': 2.5 }); D.path([[-9, E()], [9, E()]], { stroke: paint('orange'), 'stroke-width': 2, 'stroke-dasharray': '6 4' }); D.small([-9, 16], 'potential and energy', 60, 16);
        fig.write(290, 256, `|r|² = ${num(f.R, 3)}, |t|² = ${num(f.tt, 3)}`, mid('blue')); fig.write(290, 280, `back: R = ${num(f.R, 3)}, through: T = ${num(f.T, 3)}`, mid('green')); fig.write(290, 304, E() > U() ? `speed behind the wall : in front = ${num(Math.sqrt(E() - U()) / Math.sqrt(E()), 3)}` : 'E is too small: no wave goes on behind');
      }
      const start = (/** @type {string} */ k, /** @type {number} */ x, /** @type {number} */ y) => () => { u = k; e.value = x; w.value = y; };
      const goals = fig.goals({
        state: () => [E(), a(), u],
        targets: [
          { goal: 'Take the height $0$ behind the wall and a wall of a width above $0$. With $E\\lt4$, let more than half go through.', setup: start('zero', 8, 10), check: () => (U() ? 'the height behind the wall is not $0$.' : a() === 0 ? 'there is no wall.' : E() >= 4 ? '$E$ is not below $4$.' : F().T > 0.5 || `$T=${tex(F().T, 3)}$.`), hint: 'Inside the wall the wave gets smaller step by step. Give it a short way.', why: 'The energy is below the top of the wall, and still the particle is often behind it. This is <strong>tunnelling</strong>.' },
          { goal: 'Take the height $2$ behind the wall and $E\\gt2$. Make $|t|^2$ larger than $1$.', setup: start('two', 14, 8), check: () => (!U() ? 'the height behind the wall is not $2$.' : E() <= 2 ? '$E$ is not above $2$.' : F().tt > 1 || `$|t|^2=${tex(F().tt, 3)}$.`), hint: 'Make the wall thin, and let the wave be slow behind it.', why: 'There are not more particles behind the wall. They are slower there, so they stand closer together. The chance to go through is $T$, and this is still below $1$.' },
          { goal: 'Take the height $0$ behind the wall and $E\\lt4$. Let nothing go through, $T=0$.', setup: start('zero', 2, 20), impossible: true, check: () => (U() ? 'the height behind the wall is not $0$.' : E() >= 4 ? '$E$ is not below $4$.' : F().T === 0 || `$T=${F().T < 0.0005 ? tex(F().T, 6) : tex(F().T, 3)}$.`), why: 'If the wave were $0$ behind the wall, then its value and its slope would be $0$ at the end of the wall. The equation would make it $0$ everywhere, also in front.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Adding the arrows of many paths.
  paths: {
    height: 324,
    desc: 'On the left, paths that go from a start to an end through a middle point y. On the right, one small arrow for each path, put one after the other. A green arrow is the sum.',
    draw(fig) {
      const V = view(fig, 125, 118, 34, [0, 0], 3.1), W = view(fig, 435, 118, 58, [0.625, 0.625], 1.8), q = fig.control('pt-a', 6), qo = fig.control('pt-a-v'); let k = 'one'; const H = () => ({ one: 1, half: 0.25, small: 0.0625 })[k] ?? 1, a = () => +q.value / 10, change = () => { goals.update(); draw(); }, show = fig.choice('pt-h', () => k, (/** @type {string} */ x) => { k = x; change(); }); q.addEventListener('input', change); const sum = () => { const z = chain(H(), a()); return Math.hypot(...z[z.length - 1]); };
      function draw() {
        fig.clear(); show(); qo.textContent = num(a()); V.frame(); W.frame(0.5);
        for (let i = -15; i <= 15; i++) { const y = i / 5, on = Math.abs(y) <= a() + 1e-9; V.path([[-2.8, 0], [0, y], [2.8, 0]], { stroke: on ? paint('blue') : paint('line'), 'stroke-width': on ? 1.5 : 1 }); } V.path([[-2.8, 0], [2.8, 0]], { stroke: paint('yellow'), 'stroke-width': 3 }); V.dot([-2.8, 0], 5, 'yellow'); V.dot([2.8, 0], 5, 'yellow'); V.small([3.1, -3.1], 'time', -20, -8); V.small([0, 3.1], 'y', 30, 15);
        const z = chain(H(), a()), end = z[z.length - 1]; W.path(z, { stroke: paint('blue'), 'stroke-width': 2 }); W.path(z.filter((_, i) => Math.abs(i - (z.length - 1) / 2) <= 10), { stroke: paint('yellow'), 'stroke-width': 4 }); W.arrow([0, 0], end, 'green'); W.dot([0, 0], 4, 'ink');
        fig.write(290, 258, `paths with y from ${num(-a())} to ${num(a())}`, mid('blue')); fig.write(290, 282, `length of the sum: ${num(sum(), 3)}`, mid('green')); fig.write(290, 306, `with all paths it would be ${num(all(H()), 3)}`, { fill: paint('mute') });
      }
      const start = (/** @type {string} */ x, /** @type {number} */ y) => () => { k = x; q.value = y; }, now = () => `the length is $${tex(sum(), 3)}$.`;
      const goals = fig.goals({
        state: () => [k, a()],
        targets: [
          { goal: 'Take $\\hbar=1$. Make the sum longer than it would be with all paths.', setup: start('one', 6), check: () => (k !== 'one' ? 'this is another $\\hbar$.' : sum() > all(1) || now()), hint: 'Add paths as long as the arrows still point forwards.', why: 'From about $|y|=1.5$ on the arrows point backwards and make the sum shorter again. In the end they turn in smaller and smaller circles round one point.' },
          { goal: 'Take only the paths with $|y|\\le0.4$. Make the sum at least as long as with all paths.', setup: start('one', 4), check: () => (a() !== 0.4 ? 'these are other paths.' : sum() >= all(H()) || now()), hint: 'The slider for the paths must stay. What else can you change?', why: 'For a small $\\hbar$ the arrows turn round sooner. So a thin bundle round the straight path already gives the full size.' },
          { goal: 'Make the sum longer than $1.5$ times the sum of all paths.', setup: start('one', 12), impossible: true, check: () => sum() > 1.5 * all(H()) || `it is $${tex(sum() / all(H()), 3)}$ times as long.`, why: 'The largest quotient is about $1.34$, for every $\\hbar$. A smaller $\\hbar$ only makes the same curve smaller.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
