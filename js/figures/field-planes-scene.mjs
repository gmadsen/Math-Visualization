// ABOUTME: The figures of the page on the Klein-Gordon equation: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/field-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.
// The speed of light and Planck's constant ħ are 1.

import { bold, curve, lines, mid, near, num, paint, plot, tex, view, wash } from './plane-view.mjs';

/** @typedef {[number, number]} Pt */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

export const omega = (/** @type {number} */ k, /** @type {number} */ m) => Math.sqrt(k * k + m * m);
/** Frequency and wave number of a wave for an observer who moves with the speed v. @param {number} w @param {number} k @param {number} v @returns {Pt} */
export const moved = (w, k, v) => { const g = 1 / Math.sqrt(1 - v * v); return [g * (w - v * k), g * (k - v * w)]; };
/** A packet of waves with wave numbers near k: its real and its imaginary part. At the time 0 it is exp(−x²/4 + ikx). @param {number} k @param {number} m @param {number} t @param {number} x @returns {Pt} */
export function bundle(k, m, t, x) {
  let a = 0, b = 0, s = 0;
  for (let i = -30; i <= 30; i++) { const q = i / 12, c = Math.exp(-q * q), p = (k + q) * x - omega(k + q, m) * t; a += c * Math.cos(p); b += c * Math.sin(p); s += c; }
  return [a / s, b / s];
}
/** The parts with exp(−iωt) and exp(iωt) if the value is 1 at the start and its derivative is −irω. @param {number} r @returns {Pt} */
export const parts = (r) => [(1 + r) / 2, (1 - r) / 2];
/** The charge density of exp(−it) + b·exp(i√15x − iwt), with the mass 1 and w = 4 or −4, divided by 2. @param {number} b @param {number} w @param {number} x @param {number} t */
export const charge = (b, w, x, t) => 1 + w * b * b + (1 + w) * b * Math.cos(Math.sqrt(15) * x - (w - 1) * t);

// ---- figures ----

const area = (/** @type {any} */ C, /** @type {Pt[]} */ zs, /** @type {any} */ style) => C.line(zs, { close: 1, ...style });

export const FIGURES = {
  // Both sides of the equation for one wave.
  wave: {
    height: 324,
    desc: 'Two curves over a line. One is the acceleration that a wave with the chosen frequency has. The other is the acceleration that the equation asks for. They are the same only for the right frequency.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0, 2 * Math.PI], [-62, 62], 76), k = fig.control('wv-k', 2), w = fig.control('wv-w', 3), ko = fig.control('wv-k-v'), wo = fig.control('wv-w-v'); let m = 4; const K = () => +k.value, W = () => +w.value, change = () => { goals.update(); draw(); }, show = fig.choice('wv-m', () => String(m), (/** @type {string} */ x) => { m = +x; change(); }); for (const i of [k, w]) i.addEventListener('input', change);
      const has = () => W() ** 2, asks = () => K() ** 2 + m * m, good = () => has() === asks();
      function draw() {
        fig.clear(); show(); ko.textContent = num(K()); wo.textContent = num(W()); C.frame([1, 2, 3, 4, 5, 6], [-25, 0, 25]);
        C.graph((x) => -asks() * Math.cos(K() * x), { stroke: paint('green'), 'stroke-width': good() ? 7 : 3 }); C.graph((x) => -has() * Math.cos(K() * x), { stroke: paint('yellow'), 'stroke-width': 2.5 }); C.names('place', 'acceleration', [-25, 25]);
        fig.write(290, 258, `the wave has ω² = ${num(has())} times −φ`, mid('yellow')); fig.write(290, 282, `it should have k² + m² = ${num(asks())} times −φ`, mid('green')); fig.write(290, 306, good() ? 'the wave is a solution' : 'the wave is not a solution', mid(good() ? 'green' : 'pink'));
      }
      const start = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => () => { m = a; k.value = b; w.value = c; }, no = 'the two curves are different.';
      const goals = fig.goals({
        state: () => [m, K(), W()],
        targets: [
          { goal: 'Take $m=4$ and $k=3$. Find the frequency for which the wave is a solution.', setup: start(4, 2, 3), check: () => (m !== 4 || K() !== 3 ? 'this is another $m$ or another $k$.' : good() || no), hint: 'Compare the two numbers below the picture.', why: 'We need $\\omega^2=k^2+m^2=9+16=25$, so $\\omega=5$. The frequency $-5$ would also do. We come back to it in section 4.' },
          { goal: 'Take $m=3$. Find a solution in which all places move up and down together.', setup: start(3, 4, 4), check: () => (m !== 3 ? 'this is another $m$.' : K() !== 0 ? 'different places have different values.' : good() || no), hint: 'What is $k$ if the value is the same at all places?', why: 'For $k=0$ the frequency is $\\omega=m$. In the language of particles: a particle at rest has the energy $m$, that is $mc^2$.' },
          { goal: 'Take $m=4$. Find a wave of this kind with a frequency below $4$ that is a solution.', setup: start(4, 0, 3), impossible: true, check: () => (m !== 4 ? 'this is another $m$.' : W() >= 4 ? 'the frequency is not below $4$.' : good() || no), why: 'We have $\\omega^2=k^2+m^2\\ge m^2$ for every real $k$. No wave moves up and down more slowly than with the frequency $m$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Frequency and wave number for moving observers.
  frames: {
    height: 290, last: 214,
    desc: 'A plane with the wave number to the right and the frequency upwards. All observers see the same wave as points on one curve, which lies above two lines.',
    draw(fig) {
      const V = view(fig, 145, 140, 50, [0, 2], 2.4), s = fig.control('fr-v', 0), so = fig.control('fr-v-v'), v = () => +s.value / 10, see = () => moved(2, 1, v()), change = () => { goals.update(); draw(); }; s.addEventListener('input', change);
      function draw() {
        fig.clear(); so.textContent = num(v()); V.frame(); V.path([[-3, 3], [0, 0], [3, 3]], { stroke: paint('mute'), 'stroke-width': 1.5, 'stroke-dasharray': '5 5' }); V.path(curve(-2.4, 2.4, (k) => [k, omega(k, Math.sqrt(3))]), { stroke: paint('blue'), 'stroke-width': 2.5 });
        const [w, k] = see(); V.dot([1, 2], 6, 'yellow'); V.dot([k, w], 8, 'green', { stroke: paint('ink'), 'stroke-width': 1.5 }); V.small([2.4, 0], 'k', -10, -7); V.small([0, 4.4], 'ω', 12, 15);
        const l = lines(fig, 312); l(46, 'we see ω = 2 and k = 1', bold('yellow')); l(94, `an observer with the speed ${num(v())}`, bold('green')); l(118, `sees ω = ${num(w)} and k = ${num(k)}`, bold('green')); l(166, `ω² − k² = ${num(w * w - k * k)} for this observer`); l(190, 'ω² − k² = 3 for us');
      }
      const start = (/** @type {number} */ a) => () => { s.value = a; };
      const goals = fig.goals({
        state: () => [v()],
        targets: [
          { goal: 'Find an observer for whom all places move up and down together.', setup: start(-3), check: () => near(see()[1], 0) || `for this observer $k=${tex(see()[1])}$.`, hint: 'All places move together if $k=0$.', why: 'This observer moves with the speed $\\frac k\\omega=\\frac12$. For a particle it is the observer who moves along with it and sees it at rest.' },
          { goal: 'Find an observer who also sees $\\omega=2$, but a wave that runs to the left.', setup: start(2), check: () => (v() === 0 ? 'this observer sees the wave as we do.' : near(see()[0], 2) || `this observer sees $\\omega=${tex(see()[0])}$.`), hint: 'The curve has two points with the height $2$.', why: 'With the speed $\\frac45$ the observer sees $k=-1$. For us the particle of this wave moves with the speed $\\frac12$ to the right, and for this observer with the speed $\\frac12$ to the left.' },
          { goal: 'Find an observer who sees a frequency below $1.7$.', setup: start(4), impossible: true, check: () => see()[0] < 1.7 - 1e-9 || `this observer sees $\\omega=${tex(see()[0])}$.`, why: 'For all observers $\\omega^2-k^2$ is $3$. So $\\omega$ is at least $\\sqrt3\\approx1.73$, and this is the lowest point of the curve.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A packet: the hill and one crest.
  packet: {
    height: 324,
    desc: 'A group of waves on a line. A thin curve goes up and down under a hill. One dot follows a crest of the thin curve, and another dot follows the middle of the hill.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [-4, 12], [-1.15, 1.35]), k = fig.control('gr-k', 16), q = fig.control('gr-t', 0), ko = fig.control('gr-k-v'), qo = fig.control('gr-t-v'), K = () => +k.value / 4, t = () => +q.value / 4, w = () => omega(K(), 3), hill = () => (K() / w()) * t(), crest = () => (K() ? (w() / K()) * t() : NaN), change = () => { goals.update(); draw(); }; for (const i of [k, q]) i.addEventListener('input', change);
      function draw() {
        fig.clear(); ko.textContent = num(K()); qo.textContent = num(t()); C.frame([-4, -2, 0, 2, 4, 6, 8, 10, 12], [-1, 0, 1]); const f = (/** @type {number} */ x) => bundle(K(), 3, t(), x), size = (/** @type {number} */ x) => Math.hypot(...f(x));
        area(C, [[-4, 0], ...curve(-4, 12, (x) => [x, size(x)], 200), [12, 0]], { fill: wash('green', 20), stroke: 'none' }); C.graph(size, { stroke: paint('green'), 'stroke-width': 2.5 }, 200); C.graph((x) => f(x)[0], { stroke: paint('blue'), 'stroke-width': 1.5 }, 480);
        C.dot([hill(), size(hill())], 6, paint('green')); if (crest() <= 12) C.dot([crest(), f(crest())[0]], 6, paint('pink')); C.names('place', '', [-1, 1]);
        const at = !K() ? 'k = 0: there are no crests that move' : `crest: speed ω/k = ${num(w() / K())}, now ${crest() <= 12 ? 'at' : 'outside, at'} ${num(crest())}`;
        fig.write(290, 258, `hill: speed k/ω = ${num(K() / w())}, middle near ${num(hill())}`, mid('green')); fig.write(290, 282, at, mid('pink')); fig.write(290, 306, `light: speed 1, now at ${num(t())}`, mid('ink'));
      }
      const start = (/** @type {number} */ a, /** @type {number} */ b) => () => { k.value = a; q.value = b; };
      const goals = fig.goals({
        state: () => [K(), t()],
        targets: [
          { goal: 'Take $k=4$. Wait until the middle of the hill is near $4$.', setup: start(16, 4), check: () => (K() !== 4 ? 'this is another $k$.' : near(hill(), 4) || `the middle is near $${tex(hill())}$.`), hint: 'Read the speed of the hill.', why: 'At the time $5$ the hill has moved by $\\frac45\\cdot5=4$. The crest that started with it is at $6.25$, where the hill has less than a third of its height. New crests come up at the back of the hill all the time.' },
          { goal: 'At the time $6$, let the crest be at $10$.', setup: start(12, 24), check: () => (t() !== 6 ? 'this is another time.' : near(crest(), 10) || (K() ? `the crest is at $${tex(crest())}$.` : 'no crest moves.')), hint: 'Which speed does it need? A smaller $k$ gives faster crests.', why: 'For $k=\\frac94$ we have $\\omega=\\frac{15}4$. The crest has the speed $\\frac{15}9=\\frac53$ and is faster than light. The hill has the speed $\\frac35$.' },
          { goal: 'Find a wave and a time at which the hill is ahead of light.', setup: start(20, 12), impossible: true, check: () => (t() === 0 ? 'this is the start.' : hill() > t() + 1e-9 || `the hill is near $${tex(hill())}$, and light is at $${tex(t())}$.`), why: 'The speed of the hill is $\\frac k\\omega=\\frac k{\\sqrt{k^2+9}}$. This is below $1$ for every $k$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The value at one place: two parts that turn in opposite directions.
  turn: {
    height: 290, last: 238,
    desc: 'The complex plane with the value of the field at one place. It is the sum of two arrows that turn in opposite directions. The value goes round on an ellipse, on a circle or to and fro on a line.',
    draw(fig) {
      const V = view(fig, 145, 140, 42, [0, 0], 2.8), s = fig.control('tu-r', 2), q = fig.control('tu-t', 2), so = fig.control('tu-r-v'), qo = fig.control('tu-t-v'), r = () => +s.value / 4, t = () => (2 * Math.PI * +q.value) / 24, change = () => { goals.update(); draw(); }; for (const i of [s, q]) i.addEventListener('input', change);
      const way = () => (r() > 0 ? 'clockwise' : r() < 0 ? 'counter-clockwise' : 'to and fro');
      function draw() {
        fig.clear(); so.textContent = num(r()); qo.textContent = `${num(+q.value / 24)} turns`; V.frame(); const [a, b] = parts(r()), A = /** @type {Pt} */ ([a * Math.cos(t()), -a * Math.sin(t())]), B = /** @type {Pt} */ ([b * Math.cos(t()), b * Math.sin(t())]);
        V.path(curve(0, 2 * Math.PI, (x) => [Math.cos(x), -r() * Math.sin(x)], 96), { stroke: paint('mute'), 'stroke-width': 2 }); if (a) V.arrow([0, 0], A, 'yellow'); if (b) V.arrow(A, B, 'blue'); V.dot([A[0] + B[0], A[1] + B[1]], 6, 'green'); V.small([2.8, 0], 'real', -18, -7); V.small([0, 2.8], 'imaginary', 38, 15);
        const l = lines(fig, 312); l(46, `part a = ${num(a, 3)}`, bold('yellow')); l(70, `part b = ${num(b, 3)}`, bold('blue')); l(118, r() ? `the value goes round` : 'the value moves on a line,', bold('green')); l(142, way(), bold('green')); l(190, `a² − b² = ${num(a * a - b * b, 3)}`); l(214, `slope at the start: ${num(-r()) === '0' ? 0 : `${num(-r())}`} · iω`);
      }
      const start = (/** @type {number} */ a, b = 2) => () => { s.value = a; q.value = b; };
      const goals = fig.goals({
        state: () => [r(), +q.value],
        targets: [
          { goal: 'Choose the start so that only the part $a$ is there.', setup: start(1), check: () => parts(r())[1] === 0 || `the part $b$ is $${tex(parts(r())[1], 3)}$.`, hint: 'How does the value move if there is only one arrow?', why: 'For $r=1$ the value goes round on a circle, clockwise. The start value alone does not say this. We must also know the slope.' },
          { goal: 'Choose the start so that the value moves to and fro on a line.', setup: start(3), check: () => r() === 0 || `the value goes round ${way()}.`, hint: 'The two arrows must have the same length.', why: 'With $a=b=\\frac12$ the imaginary parts cancel, and the value is the real number $\\cos\\omega t$. A field with real values always has both parts in equal size.' },
          { goal: 'Let the value go round counter-clockwise, with $|a|$ larger than $|b|$.', setup: start(-2), impossible: true, check: () => { const [a, b] = parts(r()); return Math.abs(a) <= Math.abs(b) ? '$|a|$ is not larger than $|b|$.' : r() < 0 || 'the value does not go round counter-clockwise.'; }, why: 'The part $a$ turns clockwise and the part $b$ counter-clockwise, and the longer arrow decides. Here $a^2-b^2=r$, and $r$ is also the sign of the direction.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The charge density of two waves together.
  charge: {
    height: 324,
    desc: 'The density of the charge of two waves together, along a line. It goes up and down. The parts below zero are pink and the parts above zero are green. A dashed line shows the mean.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0, 5], [-11, 14], 50), s = fig.control('ch-b', 1), q = fig.control('ch-t', 0), so = fig.control('ch-b-v'), qo = fig.control('ch-t-v'); let w = 4; const b = () => +s.value / 8, t = () => +q.value / 8, change = () => { goals.update(); draw(); }, show = fig.choice('ch-w', () => String(w), (/** @type {string} */ x) => { w = +x; change(); }); for (const i of [s, q]) i.addEventListener('input', change);
      const mean = () => 1 + w * b() ** 2, low = () => mean() - Math.abs(1 + w) * b();
      function draw() {
        fig.clear(); show(); so.textContent = num(b(), 3); qo.textContent = num(t(), 3); C.frame([1, 2, 3, 4, 5], [-5, 0, 5, 10]); const f = (/** @type {number} */ x) => charge(b(), w, x, t());
        area(C, [[0, 0], ...curve(0, 5, (x) => [x, Math.max(0, f(x))], 300), [5, 0]], { fill: wash('green', 25), stroke: 'none' }); area(C, [[0, 0], ...curve(0, 5, (x) => [x, Math.min(0, f(x))], 300), [5, 0]], { fill: wash('pink', 35), stroke: 'none' });
        C.graph(f, { stroke: paint('blue'), 'stroke-width': 2.5 }, 300); C.path([[0, mean()], [5, mean()]], { stroke: paint('yellow'), 'stroke-width': 2, 'stroke-dasharray': '6 5' }); C.names('place', 'density', [-5, 5, 10]);
        fig.write(290, 258, `mean of the density: ${num(mean(), 3)}`, mid('yellow')); fig.write(290, 282, `smallest value: ${num(low(), 3)}`, mid(low() < 0 ? 'pink' : 'green')); fig.write(290, 306, low() < 0 ? 'the density is negative at some places' : 'the density is nowhere negative', mid(low() < 0 ? 'pink' : 'green'));
      }
      const start = (/** @type {number} */ a, /** @type {number} */ c) => () => { w = a; s.value = c; q.value = 0; };
      const goals = fig.goals({
        state: () => [w, b(), t()],
        targets: [
          { goal: 'Take $\\omega=4$ for the second wave, so that both frequencies are positive. Make the density negative at some place.', setup: start(4, 1), check: () => (w !== 4 ? 'the second frequency is negative.' : low() < 0 || `the smallest value is $${tex(low(), 3)}$.`), hint: 'Neither wave alone does it. Take more of the second one.', why: 'The smallest value is $(1-b)(1-4b)$. This is negative for $\\frac14\\lt b\\lt1$. So the density cannot be a chance, even without negative frequencies.' },
          { goal: 'Take $\\omega=-4$ for the second wave. Make the mean of the density $0$.', setup: start(-4, 2), check: () => (w !== -4 ? 'the second frequency is positive.' : near(mean(), 0) || `the mean is $${tex(mean(), 3)}$.`), hint: 'The mean is $1-4b^2$.', why: 'For $b=\\frac12$ the two waves have opposite charges of the same size. The field is not $0$, but its whole charge is.' },
          { goal: 'Take $\\omega=4$. Find a $b$ and a time for which the mean of the density is negative.', setup: start(4, 5), impossible: true, check: () => (w !== 4 ? 'the second frequency is negative.' : mean() < 0 || `the mean is $${tex(mean(), 3)}$.`), why: 'The mean is $1+4b^2$ at all times. Waves with positive frequencies always have a positive charge as a whole, although the density can be negative at some places.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The kinetic energy in both theories.
  slow: {
    height: 290, last: 238,
    desc: 'Two curves for the energy of motion over the wave number. The parabola of Schrödinger lies above the curve of relativity. For small wave numbers they are almost the same.',
    draw(fig) {
      const C = plot(fig, 145, 140, 264, 240, [0, 6], [-0.7, 7.4]), s = fig.control('sl-m', 2), q = fig.control('sl-k', 6), so = fig.control('sl-m-v'), qo = fig.control('sl-k-v'), m = () => +s.value, k = () => +q.value / 2, change = () => { goals.update(); draw(); }; for (const i of [s, q]) i.addEventListener('input', change);
      const rel = () => omega(k(), m()) - m(), old = () => (k() * k()) / (2 * m()), off = () => (k() ? old() / rel() - 1 : 0);
      function draw() {
        fig.clear(); so.textContent = num(m()); qo.textContent = num(k()); C.frame([1, 2, 3, 4, 5, 6], [0, 2, 4]); C.graph((x) => ((x * x) / (2 * m()) <= 6 ? (x * x) / (2 * m()) : NaN), { stroke: paint('yellow'), 'stroke-width': 2.5 }); C.graph((x) => omega(x, m()) - m(), { stroke: paint('blue'), 'stroke-width': 2.5 });
        if (old() <= 6) C.dot([k(), old()], 6, paint('yellow')); C.dot([k(), rel()], 6, paint('blue')); C.names('k', '', [2, 4]); C.small([3, 7.4], 'energy of motion', 0, 16);
        const l = lines(fig, 312); l(46, `m = ${num(m())} and k = ${num(k())}`); l(94, 'relativity: √(k² + m²) − m', bold('blue')); l(118, `= ${num(rel(), 3)}`, bold('blue')); l(142, `Schrödinger: k²/2m = ${num(old(), 3)}`, bold('yellow')); l(190, 'Schrödinger gives'); l(214, k() ? `${num(100 * off(), 1)} percent more` : 'the same, for k = 0');
      }
      const start = (/** @type {number} */ a, /** @type {number} */ b) => () => { s.value = a; q.value = b; };
      const goals = fig.goals({
        state: () => [m(), k()],
        targets: [
          { goal: 'Take $k=3$. Choose $m$ so that Schrödinger gives less than $2$ percent too much.', setup: start(2, 6), check: () => (k() !== 3 ? 'this is another $k$.' : off() < 0.02 || `it gives $${tex(100 * off(), 1)}$ percent too much.`), hint: 'A heavy particle with the same $k$ is slow.', why: 'The two energies agree if $k$ is small against $m$. For $m=11$ the speed is about $0.26$, a quarter of the speed of light, and the error is still below $2$ percent.' },
          { goal: 'Take $m=3$. Find the $k$ for which the energy of motion in relativity is exactly $2$.', setup: start(3, 3), check: () => (m() !== 3 ? 'this is another $m$.' : near(rel(), 2) || `it is $${tex(rel(), 3)}$.`), hint: 'The whole energy must be $5$.', why: 'We need $\\sqrt{k^2+9}=5$, so $k=4$. Here $k$ is larger than $m$, and Schrödinger gives $\\frac83$, a third too much.' },
          { goal: 'Find $m$ and $k$ for which Schrödinger gives less than relativity.', setup: start(6, 4), impossible: true, check: () => old() < rel() - 1e-9 || (k() ? `it gives $${tex(100 * off(), 1)}$ percent more.` : 'both are $0$.'), why: 'The square of $m+\\frac{k^2}{2m}$ is $m^2+k^2+\\frac{k^4}{4m^2}$. This is never below $m^2+k^2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
