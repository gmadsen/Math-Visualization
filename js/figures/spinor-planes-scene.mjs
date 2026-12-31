// ABOUTME: The figures of the page on the Dirac equation: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/spinor-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.
// The units are chosen so that the speed of light and Planck's constant ħ are 1.

import { bold, curve, lines, mid, near, num, pair, paint, plot, tex, THICK, view, wash } from './plane-view.mjs';

/** @typedef {[number, number]} Pt */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

export const MASS = 3;
/** The matrix (m k; k −m) applied to u. @param {number} k @param {Pt} u @returns {Pt} */
export const apply = (k, [a, b]) => [MASS * a + k * b, k * a - MASS * b];
/** The vector of length 1 with H u = ω u for the wave number 4 and ω = 5 or −5. @param {number} w @returns {Pt} */
export const vector = (w) => (w > 0 ? [2 / Math.sqrt(5), 1 / Math.sqrt(5)] : [1 / Math.sqrt(5), -2 / Math.sqrt(5)]);
/** Density and current of the wave with k = 0, ω = 3 plus b times the one with k = 4 and ω = 5 or −5, at the time 0. @param {number} w @param {number} b @param {number} x @returns {Pt} */
export function flow(w, b, x) { const [p, q] = vector(w), c = Math.cos(4 * x), s = Math.sin(4 * x), re = 1 + b * p * c, im = b * p * s; return [re * re + im * im + b * b * q * q, 2 * (re * b * q * c + im * b * q * s)]; }
/** Do the products of two letters from 1, X, Y, Z commute? They do unless exactly one place has two different letters from X, Y, Z. @param {string} a @param {string} b */
export const commute = (a, b) => [0, 1].filter((i) => a[i] !== b[i] && a[i] !== '1' && b[i] !== '1').length !== 1;
export const energy = (/** @type {number} */ k) => Math.sqrt(k * k + MASS * MASS);
/** The energy number n in a field of the strength f, for the spin s = 1 or −1. @param {number} f @param {number} g @param {number} s @param {number} n */
export const level = (f, g, s, n) => f * (n + 0.5 - (s * g) / 4);

// ---- figures ----

/** @type {Record<string, { height: number, last?: number, desc: string, draw: (fig: any) => void }>} */
export const FIGURES = {
  // One wave: both sides of the first-order equation as arrows.
  wave: {
    height: 290, last: 238,
    desc: 'A plane with the yellow arrow u. The green arrow is an eighth of H u, and the blue ring marks an eighth of ω u. The equation holds if the green arrow ends in the ring.',
    draw(fig) {
      const V = view(fig, 145, 140, 36, [0, 0], 3.6), q = fig.control('wa-k', 4), w = fig.control('wa-w', 5), qo = fig.control('wa-k-v'), wo = fig.control('wa-w-v'); /** @type {Pt} */ let u = [1, 1.5]; const k = () => +q.value, om = () => +w.value, change = () => { goals.update(); draw(); }; for (const i of [q, w]) i.addEventListener('input', change);
      const h = () => apply(k(), u), first = () => near(h()[0], om() * u[0]) && near(h()[1], om() * u[1]), square = () => near(om() ** 2, k() ** 2 + MASS ** 2);
      function draw() {
        fig.clear(); qo.textContent = num(k()); wo.textContent = num(om()); V.frame(); const z = h(), t = /** @type {Pt} */ ([(om() * u[0]) / 8, (om() * u[1]) / 8]); V.path([[0, 0], u], { stroke: paint('yellow'), 'stroke-width': 3 });
        V.arrow([0, 0], [z[0] / 8, z[1] / 8], 'green'); V.dot(t, 8, 'blue', { fill: 'none', stroke: paint('blue'), 'stroke-width': 3 });
        V.drag('u', 'the end of the arrow u', u, { step: 0.5, ok: (/** @type {Pt} */ y) => Math.hypot(...y) <= 2.51 && Math.hypot(...y) > 0.1 }, (/** @type {Pt} */ y) => { u = y; change(); });
        const l = lines(fig, 312); l(46, `u = ${pair(u)}`, bold('yellow')); l(70, `Hu = ${pair(z)}`, bold('green')); l(94, `ωu = ${pair([om() * u[0], om() * u[1]])}`, bold('blue')); l(118, 'Hu, ωu: drawn at an eighth'); l(166, `ω² = ${num(om() ** 2)}, k² + m² = ${num(k() ** 2 + MASS ** 2)}`); l(190, `squared equation: ${square() ? 'holds' : 'fails'}`, bold(square() ? 'green' : 'pink')); l(238, `Hu = ωu: ${first() ? 'holds' : 'fails'}`, bold(first() ? 'green' : 'pink'));
      }
      const start = (/** @type {number} */ a, /** @type {number} */ b, /** @type {Pt} */ c) => () => { q.value = a; w.value = b; u = c; }, no = () => (square() ? 'only the squared equation holds.' : 'here $\\omega^2\\ne k^2+m^2$.');
      const goals = fig.goals({
        state: () => [k(), om(), u],
        targets: [
          { goal: 'Take $k=4$ and $\\omega=5$. Then $\\omega^2=k^2+m^2$. Turn $u$ so that $Hu=\\omega u$ holds too.', setup: start(4, 5, [1, 1.5]), check: () => (k() !== 4 || om() !== 5 ? 'this is another wave.' : first() || no()), hint: 'The green arrow must have the direction of the yellow one.', why: 'Only multiples of $(2,1)$ work. For every other $u$ the squared equation holds, but the equation itself does not. So squaring has lost a condition.' },
          { goal: 'Take $k=4$ again. Find a solution with a negative frequency.', setup: start(4, 5, [2, 1]), check: () => (k() !== 4 ? 'this is another $k$.' : om() >= 0 ? 'the frequency is not negative.' : first() || no()), hint: 'First $\\omega^2$ must be right. Then look for an arrow that $H$ turns round.', why: 'The matrix $H$ turns $(1,-2)$ into $(-5,10)$. This arrow is at a right angle to $(2,1)$. So the negative frequencies are still there, and section 5 is about them.' },
          { goal: 'Find a wave for which $Hu=\\omega u$ holds but the squared equation fails.', setup: start(3, 4, [2, 1]), impossible: true, check: () => (!first() ? '$Hu=\\omega u$ does not hold.' : !square() || 'both hold.'), why: 'If $Hu=\\omega u$, then $H(Hu)=\\omega^2u$. But $H$ was made so that $H(Hu)=(k^2+m^2)u$. So the first equation always gives the second one.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Sixteen matrices: which of them anticommute?
  pairs: {
    height: 290, last: 238,
    desc: 'A table of sixteen matrices with four rows and four columns, named by two letters. Chosen matrices are yellow. A pink frame marks a chosen matrix that commutes with another chosen one.',
    draw(fig) {
      const V = view(fig, 145, 140, 48, [0, 0], 2.7), L = '1XYZ', at = (/** @type {string} */ s) => /** @type {Pt} */ ([L.indexOf(s[1]) - 1.15, 1.15 - L.indexOf(s[0])]), START = ['X1', 'Y1', 'Z1']; let S = [...START]; const change = () => { goals.update(); draw(); };
      const bad = () => S.flatMap((a, i) => S.slice(i + 1).filter((b) => commute(a, b)).map((b) => [a, b])), good = () => !bad().length;
      function draw() {
        fig.clear(); const c = bad(); V.region([[-2.7, -2.7], [2.7, -2.7], [2.7, 2.7], [-2.7, 2.7]], { fill: 'var(--inset)', stroke: paint('line') }); for (const c of L) { V.small([L.indexOf(c) - 1.15, 2.1], c, 0, 5); V.small([-2.1, 1.15 - L.indexOf(c)], c, 0, 5); }
        for (const a of L) for (const b of L) { const s = a + b, [x, y] = at(s), on = S.includes(s), hit = c.some((p) => p.includes(s)), r = 0.44, box = /** @type {Pt[]} */ ([[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]]); V.region(box, { fill: on ? wash('yellow', 22) : 'var(--panel)', stroke: paint(hit ? 'pink' : on ? 'yellow' : 'line'), 'stroke-width': hit ? 3 : on ? 2 : 1 }); V.P.tap(s, `the matrix ${s}`, on, box, () => { S = on ? S.filter((t) => t !== s) : [...S, s]; change(); }); }
        for (const a of L) for (const b of L) V.P.text(at(a + b), a + b, { ...THICK, fill: paint(S.includes(a + b) ? 'yellow' : 'ink'), class: 'halo' }, 0, 5);
        const l = lines(fig, 312); l(46, `chosen: ${S.length} ${S.length === 1 ? 'matrix' : 'matrices'}`, bold('yellow')); l(70, !S.length ? 'none' : S.length <= 6 ? S.join(', ') : 'more than six', bold('yellow')); l(118, `pairs that commute: ${c.length}`, bold(c.length ? 'pink' : 'ink')); l(142, S.length < 2 ? 'there is no pair' : c.length ? 'not all pairs anticommute' : 'all pairs anticommute', bold(c.length || S.length < 2 ? 'ink' : 'green')); c.slice(0, 2).forEach(([a, b], i) => l(166 + 24 * i, `${a} commutes with ${b}`, bold('pink'))); if (c.length > 2) l(214, `and so on, ${c.length} pairs`, bold('pink')); l(238, 'pink frame: in such a pair');
      }
      const start = () => { S = [...START]; }, now = () => `$${S.length}$ are chosen, and $${bad().length}$ pairs commute.`;
      const goals = fig.goals({
        state: () => [...S].sort(),
        targets: [
          { goal: 'Choose four matrices so that all pairs anticommute.', setup: start, check: () => (S.length === 4 && good()) || now(), hint: 'With all three of $X1$, $Y1$, $Z1$ you cannot go on. Take one of them away, and use its letter with a second one.', why: 'Three are used for the three directions of the momentum and one for the mass. The usual choice is $XX$, $XY$, $XZ$ and $Z1$.' },
          { goal: 'Choose five matrices so that all pairs anticommute.', setup: start, check: () => (S.length === 5 && good()) || now(), hint: 'Start with four. The product of all four, up to a factor, is a fifth one.', why: 'For $XX,XY,XZ,Z1$ the fifth is $Y1$. Up to factors, the matrices $\\gamma^0,\\gamma^1,\\gamma^2,\\gamma^3$ from the text below are $Z1,YX,YY,YZ$. For them the fifth is $X1$, and it is called $\\gamma^5$.' },
          { goal: 'Choose six matrices so that all pairs anticommute.', setup: start, impossible: true, check: () => (S.length >= 6 && good()) || now(), why: 'Take five that pairwise anticommute. Their product commutes with each of them, and it turns out to be a multiple of $1$. A sixth would have to anticommute with this product of five, but nothing except $0$ anticommutes with a multiple of $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A rotation of the direction and of the spinor.
  turn: {
    height: 324,
    desc: 'On the left an arrow in space that turns. On the right the pair of numbers of the spin as an arrow. It turns half as fast.',
    draw(fig) {
      const V = view(fig, 125, 118, 62, [0, 0], 1.7), W = view(fig, 435, 118, 62, [0, 0], 1.7), q = fig.control('tu-a', 3), qo = fig.control('tu-a-v'), a = () => (+q.value * Math.PI) / 6, change = () => { goals.update(); draw(); }; q.addEventListener('input', change); const up = () => Math.cos(a() / 2) ** 2, clean = (/** @type {number} */ x) => (Math.abs(x) < 1e-9 ? 0 : x);
      function draw() {
        fig.clear(); qo.textContent = `${30 * +q.value}°`; V.frame(9); W.frame(9); const s = /** @type {Pt} */ ([Math.cos(a() / 2), Math.sin(a() / 2)]);
        for (const [U, z] of /** @type {[any, Pt][]} */ ([[V, [0, 1]], [W, [1, 0]]])) { U.path(curve(0, 2 * Math.PI, (x) => [Math.cos(x), Math.sin(x)], 72), { stroke: paint('line'), 'stroke-width': 1.5 }); U.path([[0, 0], z], { stroke: paint('mute'), 'stroke-width': 2, 'stroke-dasharray': '4 4' }); }
        V.arrow([0, 0], [Math.sin(a()), Math.cos(a())], 'blue'); W.arrow([0, 0], s, 'yellow'); V.small([0, 1.7], 'space', 30, 16); W.small([1.7, 0], 'u₁', -12, 18); W.small([0, 1.7], 'u₂', 15, 16);
        fig.write(290, 258, `the direction has turned by ${30 * +q.value}°`, mid('blue')); fig.write(290, 282, `the pair u is ${pair(/** @type {Pt} */ (s.map(clean)), 3)}`, mid('yellow')); fig.write(290, 306, `chance of “up”: ${num(clean(up()), 3)}`, mid('green'));
      }
      const start = (/** @type {number} */ x) => () => { q.value = x; };
      const goals = fig.goals({
        state: () => +q.value,
        targets: [
          { goal: 'Turn until the direction is back at its start for the first time. The pair $u$ must be different from its start.', setup: start(3), check: () => +q.value === 12 || (+q.value === 24 ? 'the pair is back too.' : +q.value === 0 ? 'nothing has turned.' : 'the direction is not back.'), hint: 'What is one full turn?', why: 'After $360^\\circ$ the pair is $(-1,0)$. All chances are the same as before, but the sign has changed. Only after $720^\\circ$ is everything back.' },
          { goal: 'Make the chance of “up” equal to $\\frac14$.', setup: start(0), check: () => near(up(), 0.25) || `the chance is $${tex(clean(up()), 3)}$.`, hint: 'The first number of the pair must be $\\frac12$ or $-\\frac12$.', why: 'The chance is $\\cos^2\\frac\\varphi2$, where $\\varphi$ is the angle. For $120^\\circ$ this is $\\cos^260^\\circ=\\frac14$.' },
          { goal: 'Let the direction point straight up, but make the chance of “up” smaller than $1$.', setup: start(6), impossible: true, check: () => (!near(Math.cos(a()), 1) ? 'the direction does not point up.' : up() < 1 - 1e-9 || 'the chance is $1$.'), why: 'The chance depends only on the direction, $\\cos^2\\frac\\varphi2=\\frac12(1+\\cos\\varphi)$. The sign of the pair does not count for a single electron. It counts when two parts of one wave are added.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Density and current of a sum of two waves.
  current: {
    height: 324,
    desc: 'Places to the right. The green curve is the density, and its mirror image is dashed. The pink curve is the current, and it always lies between the two.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0, Math.PI], [-9, 9.6], 48), q = fig.control('cu-b', 10), qo = fig.control('cu-b-v'); let w = 5; const b = () => +q.value / 8, change = () => { goals.update(); draw(); }, show = fig.choice('cu-w', () => String(w), (/** @type {string} */ v) => { w = +v; change(); }); q.addEventListener('input', change);
      const all = () => Array.from({ length: 97 }, (_, i) => flow(w, b(), (Math.PI * i) / 192)), least = () => Math.min(...all().map(([r]) => r)), left = () => Math.min(...all().map(([, j]) => j)), fast = () => Math.max(...all().map(([r, j]) => Math.abs(j) / r));
      function draw() {
        fig.clear(); show(); qo.textContent = num(b(), 3); C.frame([], [-4, 0, 4]); C.line([...curve(0, Math.PI, (x) => /** @type {Pt} */ ([x, flow(w, b(), x)[0]]), 160), ...curve(Math.PI, 0, (x) => /** @type {Pt} */ ([x, -flow(w, b(), x)[0]]), 160)], { close: 1, fill: wash('green', 14), stroke: 'none' });
        C.graph((x) => flow(w, b(), x)[0], { stroke: paint('green'), 'stroke-width': 3 }); C.graph((x) => -flow(w, b(), x)[0], { stroke: paint('green'), 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }); C.graph((x) => flow(w, b(), x)[1], { stroke: paint('pink'), 'stroke-width': 3 }); C.names('place', 'density and current', [-4, 4]);
        const v = all(), hi = (/** @type {0 | 1} */ i) => Math.max(...v.map((z) => z[i])); fig.write(290, 258, `density: from ${num(least(), 3)} to ${num(hi(0), 3)}`, mid('green')); fig.write(290, 282, `current: from ${num(left(), 3)} to ${num(hi(1), 3)}`, mid('pink')); fig.write(290, 306, `largest speed |j| : ρ = ${num(fast(), 3)}`, mid('ink'));
      }
      const start = (/** @type {number} */ x, /** @type {number} */ y) => () => { w = x; q.value = y; };
      const goals = fig.goals({
        state: () => [w, b()],
        targets: [
          { goal: 'Take $\\omega=5$ for the second wave. Let the current go to the left at some place, below $-0.1$.', setup: start(5, 10), check: () => (w !== 5 ? 'this is the other frequency.' : left() < -0.1 || `the current is nowhere below $${tex(left(), 3)}$.`), hint: 'Make the second wave weaker than the first one.', why: 'Both waves have a momentum that is not negative, and still something flows to the left at some places. The two waves work together there. The mean current is to the right.' },
          { goal: 'Find a case in which the speed $\\frac{|j|}\\rho$ is at least $0.99$ at some place.', setup: start(5, 2), check: () => fast() >= 0.99 || `the largest speed is $${tex(fast(), 3)}$.`, hint: 'The two numbers of $\\psi$ must have the same size at that place.', why: 'With $\\psi=(\\psi_1,\\psi_2)$ the speed is $1$ if $\\psi_2=\\psi_1$ or $\\psi_2=-\\psi_1$. It is never more, so nothing flows faster than light.' },
          { goal: 'Make the density $0$ at some place.', setup: start(-5, 4), impossible: true, check: () => least() < 1e-6 || `the smallest value is $${tex(least(), 3)}$.`, why: 'Then both numbers of $\\psi$ would be $0$ there. But $\\psi=(1,0)+b\\,e^{4ix}u$, and the vectors $(1,0)$ and $u$ have different directions. A negative density is even less possible: it is a sum of squares.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The filled levels, and a pair made by light.
  sea: {
    height: 290, last: 238,
    desc: 'Momentum to the right, energy upwards. Blue points mark filled levels with negative energy, rings mark empty levels with positive energy. One electron has jumped up, and a pink ring marks the hole it has left.',
    draw(fig) {
      const C = plot(fig, 145, 140, 264, 250, [-4, 4], [-7, 8], 34), h = fig.control('se-h', 2), e = fig.control('se-e', -1), ho = fig.control('se-h-v'), eo = fig.control('se-e-v'), a = () => +h.value, b = () => +e.value, change = () => { goals.update(); draw(); }; for (const i of [h, e]) i.addEventListener('input', change); const sum = () => energy(a()) + energy(b()), mom = () => b() - a();
      function draw() {
        fig.clear(); ho.textContent = num(a()); eo.textContent = num(b()); C.frame([], [-3, 0, 3]); for (const s of [1, -1]) C.graph((x) => s * energy(x), { stroke: paint('line'), 'stroke-width': 1.5 }); C.line([[a(), -energy(a())], [b(), energy(b())]], { stroke: paint('orange'), 'stroke-width': 2, 'stroke-dasharray': '5 4' });
        for (let k = -4; k <= 4; k++) { C.dot([k, -energy(k)], 7, paint(k === a() ? 'pink' : 'blue')); if (k === a()) C.dot([k, -energy(k)], 4, 'var(--inset)'); C.dot([k, energy(k)], 7, paint(k === b() ? 'yellow' : 'mute')); if (k !== b()) C.dot([k, energy(k)], 5.5, 'var(--inset)'); }
        C.names('momentum', 'energy', [-3, 3]);
        const l = lines(fig, 312); l(46, 'electron', bold('yellow')); l(70, `p = ${num(b())}, E = ${num(energy(b()))}`, bold('yellow')); l(118, 'hole, read as a positron', bold('pink')); l(142, `p = ${num(a() ? -a() : 0)}, E = ${num(energy(a()))}`, bold('pink')); l(190, 'the light must bring', bold('orange')); l(214, `momentum ${num(mom())}`, bold('orange')); l(238, `energy ${num(sum())}`, bold('orange'));
      }
      const start = (/** @type {number} */ x, /** @type {number} */ y) => () => { h.value = x; e.value = y; };
      const goals = fig.goals({
        state: () => [a(), b()],
        targets: [
          { goal: 'Make a pair with as little energy as possible.', setup: start(2, -1), check: () => (a() === 0 && b() === 0) || `the energy is $${tex(sum())}$, and less is enough.`, hint: 'Where is the gap between the two rows of levels smallest?', why: 'The least energy is $2m=6$. For real electrons this is $1.022$ million electron volts.' },
          { goal: 'Make a pair with the momentum $0$ together and the energy $10$ together.', setup: start(1, -1), check: () => (mom() !== 0 ? `the momentum together is $${tex(mom())}$.` : near(sum(), 10) || `the energy together is $${tex(sum())}$.`), hint: 'The hole of a level with the momentum $p$ has the momentum $-p$. When is $\\sqrt{p^2+9}=5$?', why: 'An electron with $p=4$ and a positron with $p=-4$ have the energy $5$ each. They fly away in opposite directions.' },
          { goal: 'Find a pair whose energy is equal to the size of its momentum. One particle of light has just this.', setup: start(3, -4), impossible: true, check: () => near(sum(), Math.abs(mom())) || `the energy is $${tex(sum())}$, the size of the momentum is $${tex(Math.abs(mom()))}$.`, why: 'Each energy $\\sqrt{p^2+m^2}$ is larger than $|p|$. So the energy of the pair is always larger than its momentum. One particle of light alone cannot make a pair. A nucleus nearby must take up some momentum.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The energies in a magnetic field for both directions of the spin.
  levels: {
    height: 290, last: 238,
    desc: 'Two columns of energy levels, one for each direction of the spin. Levels that both columns have in common are green.',
    draw(fig) {
      const C = plot(fig, 145, 140, 264, 250, [0, 2], [-2.4, 9.4], 34), q = fig.control('le-g', 4), r = fig.control('le-f', 2), qo = fig.control('le-g-v'), ro = fig.control('le-f-v'), g = () => +q.value / 4, f = () => +r.value, change = () => { goals.update(); draw(); }; for (const i of [q, r]) i.addEventListener('input', change);
      const row = (/** @type {number} */ s) => Array.from({ length: 12 }, (_, n) => level(f(), g(), s, n)), both = (/** @type {number} */ s, /** @type {number} */ v) => Array.from({ length: 20 }, (_, n) => level(f(), g(), -s, n)).some((x) => near(x, v)), alone = () => [1, -1].flatMap((s) => row(s).filter((v) => !both(s, v))).length, low = () => Math.min(row(1)[0], row(-1)[0]);
      function draw() {
        fig.clear(); qo.textContent = num(g()); ro.textContent = num(f()); C.frame([], [0, 2, 4, 6, 8]); for (const s of [1, -1]) for (const v of row(s)) if (v <= 8.2) C.line([[s > 0 ? 0.08 : 1.08, v], [s > 0 ? 0.92 : 1.92, v]], { stroke: paint(both(s, v) ? 'green' : s > 0 ? 'yellow' : 'blue'), 'stroke-width': 4 });
        C.names('', '', [2, 4, 6, 8]); C.small([0.5, 9.4], 'up', 0, 16); C.small([1.5, 9.4], 'down', 0, 16);
        const l = lines(fig, 312), n = alone(); l(46, `g = ${num(g())}`); l(70, `strength eB : m = ${num(f())}`); l(118, 'lowest energy'); l(142, num(low()), bold(low() < -1e-9 ? 'pink' : 'ink')); l(190, 'green: in both columns', bold('green')); l(214, 'only in one column:'); l(238, n === 0 ? 'no level' : n === 1 ? 'one level' : n > 9 ? 'all levels' : `${n} levels`, bold('ink'));
      }
      const start = (/** @type {number} */ x, /** @type {number} */ y) => () => { q.value = x; r.value = y; };
      const goals = fig.goals({
        state: () => [g(), f()],
        targets: [
          { goal: 'Choose $g$ so that exactly one level is only in one column.', setup: start(4, 2), check: () => alone() === 1 || (alone() === 0 ? 'all levels are in both columns.' : 'there are more such levels.'), hint: 'The two columns must differ by exactly one step.', why: 'This is $g=2$, the value of the equation of Dirac. The spin shifts the column “up” by half a step down and the column “down” by half a step up. The lowest level has the energy $0$.' },
          { goal: 'Make the lowest energy negative.', setup: start(8, 2), check: () => low() < -1e-9 || `the lowest energy is $${tex(low())}$.`, hint: 'The spin must bring more than the lowest motion on a circle costs.', why: 'For $g\\gt2$ the lowest energy is $\\frac{eB}m\\bigl(\\frac12-\\frac g4\\bigr)\\lt0$. The real electron has $g=2.0023$. So this happens in nature, but only by a very small amount.' },
          { goal: 'Take $g=1$. Find a field for which the two columns have a level in common.', setup: start(4, 1), impossible: true, check: () => (g() !== 1 ? 'this is another $g$.' : [...row(1)].some((v) => both(1, v)) || 'no level is in both columns.'), why: 'The distance of two levels in one column is $\\frac{eB}m$. For $g=1$ the columns are shifted by half of this, whatever the field is.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
