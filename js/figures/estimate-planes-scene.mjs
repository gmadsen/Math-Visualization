// ABOUTME: The figures of the page on Kalman filtering: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/estimate-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { bold, lines, mid, near, num, paint, plot, tex, THICK, view, wash } from './plane-view.mjs';

/** @typedef {[number, number]} Pt */
/** @typedef {[number, number, number]} Cov the entries 11, 12, 22 of a symmetric matrix */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** Repeatable normal numbers. @param {number} s */
export function dice(s) { const r = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()); }
/** The mean square error in the long run, if one always moves by the part k towards the measurement. @param {number} k @param {number} q @param {number} r */
export function error(k, q, r) { return ((1 - k) ** 2 * q + k * k * r) / (1 - (1 - k) ** 2); }
/** The variance after one step of the walk and one measurement. @param {number} P @param {number} q @param {number} r */
export function step(P, q, r) { const M = P + q; return (M * r) / (M + r); }
/** The variance after a measurement in the long run, and the gain. @param {number} q @param {number} r @returns {[number, number]} */
export function steady(q, r) { const M = (q + Math.sqrt(q * q + 4 * q * r)) / 2; return [M - q, M / (M + r)]; }
/** A walk and its measurements. @param {number} n @param {number} q @param {number} r @param {number} seed @returns {[number[], number[]]} */
export function walk(n, q, r, seed) { const g = dice(seed), x = [], y = []; let z = 0; for (let i = 0; i < n; i++) { z += Math.sqrt(q) * g(); x.push(z); y.push(z + Math.sqrt(r) * g()); } return [x, y]; }
/** One unit of time passes: place and speed (p, v) become (p + v, v), with an unknown push of the size q. @param {Cov} c @param {number} [q] @returns {Cov} */
export function move([a, b, d], q = 0) { return [a + 2 * b + d + q / 3, b + d + q / 2, d + q]; }
/** The place or the speed is measured with the variance r. @param {Cov} c @param {number} i 0 for the place, 1 for the speed @param {number} r @returns {Cov} */
export function look([a, b, d], i, r) { const s = (i ? d : a) + r; return i ? [a - (b * b) / s, (b * r) / s, (d * r) / s] : [(a * r) / s, (b * r) / s, d - (b * b) / s]; }
/** The filter for place and speed, and the look back over all measurements. @param {number[]} y @param {number} q @param {number} r @returns {[number[], number[]]} the places */
export function track(y, q, r) { /** @type {[number, number][]} */ const m = []; /** @type {Cov[]} */ const C = [], A = []; /** @type {[number, number][]} */ const B = []; let z = /** @type {[number, number]} */ ([0, 0]), c = /** @type {Cov} */ ([100, 0, 4]); y.forEach((w, i) => { if (i) { z = [z[0] + z[1], z[1]]; c = move(c, q); } B.push([...z]); A.push([...c]); const s = c[0] + r, e = w - z[0]; z = [z[0] + (c[0] / s) * e, z[1] + (c[1] / s) * e]; c = look(c, 0, r); m.push([...z]); C.push([...c]); }); const S = /** @type {[number, number][]} */ (m.map((x) => [...x])); for (let i = y.length - 2; i >= 0; i--) { const [a, b, d] = C[i], [e, f, g] = A[i + 1], D = e * g - f * f, u = S[i + 1][0] - B[i + 1][0], v = S[i + 1][1] - B[i + 1][1], s = (g * u - f * v) / D, t = (e * v - f * u) / D; S[i] = [m[i][0] + (a + b) * s + b * t, m[i][1] + (b + d) * s + d * t]; } return [m.map((x) => x[0]), S.map((x) => x[0])]; }

const PLACES = [0.6, 1.4, 1.7, 3.2, 3.6, 5.4, 5.7, 7.3, 7.8];

// ---- figures ----

/** @type {Record<string, { height: number, last?: number, desc: string, draw: (fig: any) => void }>} */
export const FIGURES = {
  // How much to trust a measurement.
  trust: {
    height: 324,
    desc: 'To the right the time, upwards the place. The grey line is the true walk, the orange points are the measurements, the blue line is the estimate.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0, 41], [-23, 7], 46, 14), s = fig.control('tr-k', 20), o = fig.control('tr-k-v'), k = () => +s.value / 20, [x, y] = walk(40, 1, 4, 11), change = () => { goals.update(); draw(); }; s.addEventListener('input', change);
      function draw() {
        fig.clear(); o.textContent = num(k()); C.frame([], [-15, -10, -5]); C.line([[0, 0], [41, 0]], { stroke: paint('mute'), 'stroke-width': 1 }); C.line(x.map((a, i) => /** @type {Pt} */ ([i + 1, a])), { stroke: paint('mute'), 'stroke-width': 2 }); y.forEach((a, i) => C.dot([i + 1, a], 3, paint('orange'))); let z = 0; C.line(y.map((a, i) => /** @type {Pt} */ ([i + 1, (z += k() * (a - z))])), { stroke: paint('blue'), 'stroke-width': 2.5 }); C.names('time', 'place', [-15, -10, -5, 0]);
        fig.write(290, 258, `mean square error of the estimate: ${num(error(k(), 1, 4))}`, mid('blue')); fig.write(290, 282, 'of the measurements alone: 4', mid('orange')); fig.write(290, 306, 'grey: the true place, which you do not see', mid('mute'));
      }
      const start = (/** @type {number} */ v) => () => { s.value = v; };
      const goals = fig.goals({
        state: () => k(),
        targets: [
          { goal: 'Make the error as small as possible.', setup: start(20), check: () => near(k(), 0.4) || `the error is $${tex(error(k(), 1, 4))}$, and a smaller one is possible.`, hint: 'Try numbers between $0.2$ and $0.6$.', why: 'With $k=0.4$ the error is $1.56$, less than half of that of the measurements. So the old measurements help, although the walk has moved since then. Section 3 computes the best $k$: it is $0.39$.' },
          { goal: 'Find an estimate that is worse than the measurements alone.', setup: start(8), check: () => error(k(), 1, 4) > 4 + 1e-9 || `the error is $${tex(error(k(), 1, 4))}$.`, hint: 'What happens if one hardly listens to the measurements?', why: 'With a small $k$ the blue line is smooth, but it comes too late. A smooth line is not always a good one.' },
          { goal: 'Make the error smaller than $1$.', setup: start(10), impossible: true, check: () => error(k(), 1, 4) < 1 || `the error is $${tex(error(k(), 1, 4))}$.`, why: 'The walk itself moves by chance, and each measurement is uncertain. The smallest error of this kind is $1.56$. Section 5 shows that no other rule does better either.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two uncertain values of the same thing.
  fuse: {
    height: 324,
    desc: 'Three bell curves. The orange one is the first measurement, the violet one the second, the blue one is what follows from both.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [-5, 11], [-0.16, 0.56], 46, 20), s = ['m', 'v'].map((x, i) => fig.control(`fu-${x}`, [6, 1][i])), o = ['m', 'v'].map((x) => fig.control(`fu-${x}-v`)), m = () => +s[0].value, v = () => +s[1].value, bell = (/** @type {number} */ x, /** @type {number} */ a, /** @type {number} */ w) => Math.exp(-((x - a) ** 2) / (2 * w)) / Math.sqrt(2 * Math.PI * w), W = () => (2 * v()) / (2 + v()), M = () => (2 * m()) / (2 + v()), change = () => { goals.update(); draw(); }; for (const i of s) i.addEventListener('input', change);
      function draw() {
        fig.clear(); o[0].textContent = num(m()); o[1].textContent = num(v()); C.frame([], [0.2, 0.4]); C.line([[-5, 0], [11, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); C.graph((/** @type {number} */ x) => bell(x, 0, 2), { stroke: paint('orange'), 'stroke-width': 2 }); C.graph((/** @type {number} */ x) => bell(x, m(), v()), { stroke: paint('violet'), 'stroke-width': 2, 'stroke-dasharray': '7 4' }); C.graph((/** @type {number} */ x) => bell(x, M(), W()), { stroke: paint('blue'), 'stroke-width': 3 }); C.names('value', 'density', [0, 0.2, 0.4]);
        fig.write(290, 258, 'first: mean 0, variance 2', mid('orange')); fig.write(290, 282, `second: mean ${num(m())}, variance ${num(v())}`, mid('violet')); fig.write(290, 306, `both together: mean ${num(M())}, variance ${num(W())}`, mid('blue'));
      }
      const start = (/** @type {number} */ a, /** @type {number} */ b) => () => { s[0].value = a; s[1].value = b; };
      const goals = fig.goals({
        state: () => [m(), v()],
        targets: [
          { goal: 'The second measurement says $3$. How uncertain must it be, so that both together give the mean $1$?', setup: start(3, 1), check: () => (m() !== 3 ? 'the second one does not say $3$.' : near(M(), 1) || `the mean is $${tex(M())}$.`), hint: 'It must count half as much as the first one.', why: 'It needs the variance $4$, twice that of the first one. The weights are $\\frac12$ and $\\frac14$, so the first counts twice as much.' },
          { goal: 'Find a second measurement that halves the variance and does not change the mean.', setup: start(3, 4), check: () => (near(W(), 1) && near(M(), 0)) || `both together give the mean $${tex(M())}$ and the variance $${tex(W())}$.`, hint: 'Think of measuring a second time with the same device.', why: 'It says $0$ and also has the variance $2$. Two equally good measurements are twice as sure as one.' },
          { goal: 'Find a second measurement that makes the variance larger than $2$.', setup: start(6, 8), impossible: true, check: () => W() > 2 || `the variance is $${tex(W())}$.`, why: 'The numbers $\\frac1{\\text{variance}}$ are added, so the result is always surer than each part. Even if the two contradict each other! The rule trusts the given variances. Section 7 shows what this can lead to.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The variance goes up and down.
  breath: {
    height: 324,
    desc: 'To the right the steps, upwards the variance of the estimate. It rises with each step of the walk and falls with each measurement.',
    draw(fig) {
      const N = 12, C = plot(fig, 290, 118, 540, 210, [0, 12.4], [-3.8, 16], 46, 14), s = ['q', 'r', 'n'].map((x, i) => fig.control(`br-${x}`, [1, 2, 12][i])), o = ['q', 'r', 'n'].map((x) => fig.control(`br-${x}-v`)), q = () => +s[0].value, r = () => +s[1].value, n = () => +s[2].value, end = () => { let P = 8; for (let i = 0; i < N; i++) P = i < n() ? step(P, q(), r()) : P + q(); return P; }, change = () => { goals.update(); draw(); }; for (const i of s) i.addEventListener('input', change);
      function draw() {
        fig.clear(); [q(), r(), n()].forEach((v, i) => { o[i].textContent = String(v); }); C.frame([], [5, 10]); C.line([[0, 0], [12.4, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); let P = 8; const cap = 12.6; C.dot([0, P], 5, paint('blue')); for (let i = 0; i < N; i++) { const M = P + q(), t = Math.min(1, (cap - P) / q()); if (P < cap) C.line([[i, P], [i + t, P + t * q()]], { stroke: paint('pink'), 'stroke-width': 2.5 }); P = i < n() ? step(P, q(), r()) : M; if (i < n()) { C.line([[i + 1, Math.min(M, cap)], [i + 1, P]], { stroke: paint('green'), 'stroke-width': 2.5 }); } if (P < cap) C.dot([i + 1, P], 5, paint('blue')); } C.names('steps', 'variance', [0, 5, 10]);
        fig.write(290, 258, `variance at the end: ${num(end())}`, mid('blue')); fig.write(290, 282, 'pink: the walk moves on by chance', mid('pink')); fig.write(290, 306, 'green: a measurement comes in', mid('green'));
      }
      const start = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => () => [a, b, c].forEach((v, i) => { s[i].value = v; });
      const goals = fig.goals({
        state: () => [q(), r(), n()],
        targets: [
          { goal: 'Measure in all $12$ steps. Choose $q$ and $r$ so that the variance settles at $2$ (up to $0.02$).', setup: start(1, 2, 12), check: () => (n() !== 12 ? 'not all steps have a measurement.' : near(end(), 2, 0.02) || `the variance at the end is $${tex(end())}$.`), hint: 'Try $q=2$.', why: 'At $2$ the walk adds as much as the measurement takes away. For $q=2$ and $r=4$: $2+2=4$, and $\\frac{4\\cdot4}{4+4}=2$. After some steps the start is forgotten.' },
          { goal: 'Take $q=1$ and $r=2$. After which step must the sensor fail, so that the variance at the end is $6$ (up to $0.1$)?', setup: start(1, 2, 12), check: () => (q() !== 1 || r() !== 2 ? 'you have changed $q$ or $r$.' : near(end(), 6, 0.1) || `the variance at the end is $${tex(end())}$.`), hint: 'Without a measurement the variance grows by $1$ in each step.', why: 'It settles at $1$. After $7$ steps the sensor fails, and in the last $5$ steps the variance grows from $1$ to $6$.' },
          { goal: 'Measure in all $12$ steps, and find $q$ and $r$ for which the variance at the end is not smaller than $r$.', setup: start(6, 1, 12), impossible: true, check: () => (n() !== 12 ? 'not all steps have a measurement.' : end() >= r() || `the variance is $${tex(end())}$, and $r=${r()}$.`), why: 'After a measurement one could forget everything else and take the measured value. It has the variance $r$. The estimate uses more than that, so it is better.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Place and speed in one ellipse.
  shape: {
    height: 290, last: 238,
    desc: 'A plane with the place to the right and the speed upwards. The ellipse shows how uncertain both are together. The grey circle is the start.',
    draw(fig) {
      const V = view(fig, 145, 140, 38, [0, 0], 3.4, 3.4), R = 0.25; let ops = /** @type {string[]} */ ([]); const cov = () => ops.reduce((c, o) => (o === 'm' ? move(c) : look(c, o === 'v' ? 1 : 0, R)), /** @type {Cov} */ ([1, 0, 1])), count = (/** @type {string} */ o) => ops.filter((x) => x === o).length, change = () => { goals.update(); draw(); }; let full = false; fig.press('el-o', (/** @type {string} */ o) => { if (o === '0') { ops = []; full = false; } else { full = ops.length >= 12 || (o === 'm' && move(cov())[0] > 9.5); if (!full) ops.push(o); } change(); });
      const oval = ([a, b, d] = cov()) => { const l = Math.sqrt(a), u = b / l, w = Math.sqrt(Math.max(d - u * u, 0)); return Array.from({ length: 73 }, (_, i) => { const t = (i * Math.PI) / 36; return /** @type {Pt} */ ([l * Math.cos(t), u * Math.cos(t) + w * Math.sin(t)]); }); };
      function draw() {
        fig.clear(); V.region([[-3.4, -3.4], [3.4, -3.4], [3.4, 3.4], [-3.4, 3.4]], { fill: 'var(--inset)', stroke: paint('line') }); V.path([[-3.4, 0], [3.4, 0]], { stroke: paint('line') }); V.path([[0, -3.4], [0, 3.4]], { stroke: paint('line') }); V.path(oval([1, 0, 1]), { stroke: paint('mute'), 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }); V.region(oval(), { fill: wash('blue', 24), stroke: paint('blue'), 'stroke-width': 2.5 }); V.small([2.8, -0.45], 'place'); V.small([0.62, 3], 'speed');
        const c = cov(), l = lines(fig, 312); l(46, `variance of the place: ${num(c[0])}`, bold('blue')); l(70, `variance of the speed: ${num(c[2])}`, bold('blue')); l(94, `both together: ${num(c[1])}`); l(142, `steps of time: ${count('m')}`); l(166, `place measured: ${count('p')} times`); l(190, `speed measured: ${count('v')} times`); l(238, full ? 'this is enough: start again' : 'grey: the start');
      }
      const start = (/** @type {string} */ a) => () => { ops = [...a]; full = false; };
      const goals = fig.goals({
        state: () => ops.join(''),
        targets: [
          { goal: 'Never measure the speed, and make its variance smaller than $0.4$.', setup: start(''), check: () => (count('v') ? 'you have measured the speed: start again.' : cov()[2] < 0.4 || `the variance of the speed is $${tex(cov()[2])}$.`), hint: 'Two places at different times tell something about the speed. Let time pass in between.', why: 'In a step of time the ellipse is sheared: who is fast is now further to the right. Then the place says something about the speed. A filter finds speeds that no sensor measures.' },
          { goal: 'Get both variances down to $0.2$ or less with at most three measurements.', setup: start(''), check: () => (count('p') + count('v') > 3 ? 'these are too many measurements: start again.' : (cov()[0] < 0.2 + 1e-9 && cov()[2] < 0.2 + 1e-9) || `they are $${tex(cov()[0])}$ and $${tex(cov()[2])}$.`), hint: 'You may measure both.', why: 'For example one measurement of the place and two of the speed, without any step of time. For each of them the numbers $\\frac1{\\text{variance}}$ are added.' },
          { goal: 'Never measure the place, and make its variance smaller than $1$.', setup: start('m'), impossible: true, check: () => (count('p') ? 'you have measured the place: start again.' : cov()[0] < 1 - 1e-9 || `the variance of the place is $${tex(cov()[0])}$.`), why: 'Who only knows the speed knows how far it went, but not from where. The uncertainty of the start always remains. One says that the place is <em>not observable</em> from the speed.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The best correction.
  gain: {
    height: 290, last: 238,
    desc: 'A plane of corrections. To the right the part for the place, upwards the part for the speed. On a circle around the best point the error is the same.',
    draw(fig) {
      const V = view(fig, 145, 140, 65, [0.8, 0.4], 2, 2); let L = /** @type {Pt} */ ([0, 0]); const J = (z = L) => 3 + 5 * ((z[0] - 0.8) ** 2 + (z[1] - 0.4) ** 2), change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); V.region([[-1.2, -1.6], [2.8, -1.6], [2.8, 2.4], [-1.2, 2.4]], { fill: 'var(--inset)', stroke: paint('line') }); for (const [e, c] of /** @type {[number, string][]} */ ([[5, 'line'], [7, 'orange'], [15, 'line']])) { const h = Math.sqrt((e - 3) / 5); V.path(Array.from({ length: 73 }, (_, i) => /** @type {Pt} */ ([0.8 + h * Math.cos((i * Math.PI) / 36), 0.4 + h * Math.sin((i * Math.PI) / 36)])), { stroke: paint(c), 'stroke-width': 1.8, 'stroke-dasharray': e === 7 ? '6 4' : '' }); } V.path([[-1.2, 0], [2.8, 0]], { stroke: paint('line') }); V.path([[0, -1.6], [0, 2.4]], { stroke: paint('line') }); V.small([2.4, -0.22], 'place'); V.small([-0.42, 2.2], 'speed');
        V.drag('L', 'the correction', L, { step: 0.2, c: 'blue', r: 9, ok: (/** @type {Pt} */ z) => Math.abs(z[0] - 0.8) < 1.85 && Math.abs(z[1] - 0.4) < 1.85, say: (/** @type {Pt} */ z) => `place ${num(z[0])}, speed ${num(z[1])}` }, (/** @type {Pt} */ z) => { L = z; change(); });
        const l = lines(fig, 312); l(46, `part for the place: ${num(L[0])}`, bold('blue')); l(70, `part for the speed: ${num(L[1])}`, bold('blue')); l(118, `error of the place: ${num(4 - 8 * L[0] + 5 * L[0] ** 2)}`); l(142, `error of the speed: ${num(3 - 4 * L[1] + 5 * L[1] ** 2)}`); l(166, `sum of both: ${num(J())}`, bold(J() < 7 - 1e-9 ? 'green' : 'pink')); l(214, 'orange: as good as'); l(238, 'without the measurement, 7');
      }
      const start = (/** @type {number} */ a, /** @type {number} */ b) => () => { L = [a, b]; };
      const goals = fig.goals({
        state: () => L,
        targets: [
          { goal: 'Find the best correction.', setup: start(0, 0), check: () => near(J(), 3) || `the sum is $${tex(J())}$, and a smaller one is possible.`, hint: 'It lies in the middle of the circles.', why: 'It is $(0.8,\\,0.4)$, and the sum falls from $7$ to $3$. If the measured place is $1$ further than expected, one moves the place by $0.8$ and the speed by $0.4$.' },
          { goal: 'Find a correction, not zero, with which the measurement brings no gain and no loss.', setup: start(0.8, 0.4), check: () => (near(L[0], 0) && near(L[1], 0) ? 'this is no correction at all.' : near(J(), 7) || `the sum is $${tex(J())}$.`), hint: 'It lies on the orange circle.', why: 'For example $(1.6,\\,0.8)$, twice the best correction. Outside the orange circle one would do better without a sensor.' },
          { goal: 'Do not correct the speed, and bring the sum below $3.5$.', setup: start(0.6, 0), impossible: true, check: () => (!near(L[1], 0) ? 'here the speed is corrected.' : J() < 3.5 || `the sum is $${tex(J())}$.`), why: 'Without a correction of the speed the best sum is $3.8$. The sensor measures only the place. But place and speed belong together, and the filter uses this.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Filter and look back.
  past: {
    height: 324,
    desc: 'To the right the time, upwards the place. The orange points are nine measurements. The blue line is the filter, the green dashed line looks back.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0.5, 9.5], [-3.5, 13], 46, 20), s = fig.control('pa-y', 0), o = fig.control('pa-y-v'), Y = () => PLACES.map((y, i) => (i === 4 ? y + +s.value / 2 : y)), old = track(PLACES, 0.1, 1), now = () => track(Y(), 0.1, 1), change = () => { goals.update(); draw(); }; s.addEventListener('input', change);
      function draw() {
        fig.clear(); o.textContent = num(Y()[4]); C.frame([], [5, 10]); C.line([[0.5, 0], [9.5, 0]], { stroke: paint('mute'), 'stroke-width': 1 }); const [f, b] = now(), pts = (/** @type {number[]} */ a) => a.map((y, i) => /** @type {Pt} */ ([i + 1, y])); C.line(pts(old[0]), { stroke: paint('mute'), 'stroke-width': 1.2 }); C.line(pts(b), { stroke: paint('green'), 'stroke-width': 2.5, 'stroke-dasharray': '7 4' }); C.line(pts(f), { stroke: paint('blue'), 'stroke-width': 2.5 }); Y().forEach((y, i) => C.dot([i + 1, y], i === 4 ? 7 : 4, paint(i === 4 ? 'yellow' : 'orange'))); C.names('time', 'place', [0, 5, 10]);
        fig.write(290, 258, `time 4: filter ${num(f[3])}, look back ${num(b[3])}`, mid('ink')); fig.write(290, 282, `time 5: filter ${num(f[4])}, look back ${num(b[4])}`, mid('ink')); fig.write(290, 306, 'grey: the filter before your change', mid('mute'));
      }
      const start = (/** @type {number} */ v) => () => { s.value = v; };
      const goals = fig.goals({
        state: () => Y()[4],
        targets: [
          { goal: 'Change the fifth measurement so that the look back at the time $4$ is above $4$.', setup: start(0), check: () => now()[1][3] > 4 || `it is $${tex(now()[1][3])}$.`, hint: 'Move the yellow point up.', why: 'The look back uses all nine measurements for each time. So a later measurement changes what one thinks about earlier times.' },
          { goal: 'Now make the filter at the time $5$ and the look back at the time $5$ equal (up to $0.1$).', setup: start(8), check: () => Math.abs(now()[0][4] - now()[1][4]) <= 0.1 || `they are $${tex(now()[0][4])}$ and $${tex(now()[1][4])}$.`, hint: 'The later points must fit to what the filter thinks at the time $5$.', why: 'Then the later measurements bring no surprise on the whole, and there is nothing to correct.' },
          { goal: 'Change the filter at the time $4$.', setup: start(-4), impossible: true, check: () => !near(now()[0][3], old[0][3]) || `it is still $${tex(old[0][3])}$.`, why: 'The filter at the time $4$ knows only the first four measurements. This is what one needs to steer something now. For a report about the past the look back is better.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What the filter says and what is true.
  honest: {
    height: 324,
    desc: 'Eighty points, the true errors of the filter at eighty times. Between the green lines the filter expects about 95 percent of them.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0, 81], [-10, 11], 46, 14), s = ['b', 'm'].map((x, i) => fig.control(`ho-${x}`, [0, 1][i])), o = ['b', 'm'].map((x) => fig.control(`ho-${x}-v`)), b = () => +s[0].value / 2, m = () => +s[1].value, told = () => steady(1, 4 / m()), real = () => error(told()[1], 1, 4) + b() ** 2, [x, y] = walk(80, 1, 4, 29), change = () => { goals.update(); draw(); }; for (const i of s) i.addEventListener('input', change);
      function draw() {
        fig.clear(); o[0].textContent = num(b()); o[1].textContent = String(m()); C.frame([], [-5, 5]); C.line([[0, 0], [81, 0]], { stroke: paint('mute'), 'stroke-width': 1.2 }); const [P, k] = told(), h = 2 * Math.sqrt(P); for (const v of [h, -h]) C.line([[0, v], [81, v]], { stroke: paint('green'), 'stroke-width': 1.8, 'stroke-dasharray': '7 4' }); let z = b(), out = 0; y.forEach((a, i) => { z += k * (a + b() - z); const e = z - x[i], bad = Math.abs(e) > h; if (bad) out++; C.dot([i + 1, e], 3, paint(bad ? 'pink' : 'blue')); }); C.names('time', 'error', [-5, 0, 5]);
        fig.write(290, 258, `the filter reports the variance ${num(P)}`, mid('green')); fig.write(290, 282, `true mean square error: ${num(real())}`, mid('blue')); fig.write(290, 306, `${out} of 80 errors lie outside the green lines`, mid('pink'));
      }
      const start = (/** @type {number} */ a, /** @type {number} */ c) => () => { s[0].value = a; s[1].value = c; };
      const goals = fig.goals({
        state: () => [b(), m()],
        targets: [
          { goal: 'Count each measurement once. Find a shift for which the true mean square error is more than four times what the filter reports.', setup: start(0, 1), check: () => (m() !== 1 ? 'each measurement counts more than once.' : real() > 4 * told()[0] || `it is $${tex(real())}$, and the filter reports $${tex(told()[0])}$.`), hint: 'Move the first slider.', why: 'The filter reports the same variance as before. It never compares itself with the truth. A constant shift does not go away with more measurements.' },
          { goal: 'Take no shift. Let the filter report less than half of the true mean square error.', setup: start(0, 1), check: () => (b() ? 'there is a shift.' : told()[0] < real() / 2 || `it reports $${tex(told()[0])}$, and the truth is $${tex(real())}$.`), hint: 'Let it take one measurement for several.', why: 'The filter believes that it has several independent measurements. But it is the same one again and again. It becomes surer and at the same time worse.' },
          { goal: 'Take no shift. Count the measurements so often that the true error becomes smaller than with counting once.', setup: start(0, 2), impossible: true, check: () => (b() ? 'there is a shift.' : real() < 1.5615 || `it is $${tex(real())}$, and with counting once it is $1.56$.`), why: 'Counting once gives the best gain for the true variances. Each other gain is worse. A copy brings no new information.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
