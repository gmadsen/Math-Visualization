// ABOUTME: The figures of the page on quantum field theory: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/vacuum-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { bold, lines, mid, near, num, paint, plot, tex, THICK, view, wash } from './plane-view.mjs';

/** @typedef {[number, number]} Pt */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The waves a cos x and b cos 3x of a string without mass, at the time t: the height at x. @param {number} a @param {number} b @param {number} t @param {number} x */
export const height = (a, b, t, x) => a * Math.cos(t) * Math.cos(x) + b * Math.cos(3 * t) * Math.cos(3 * x);
/** The energy of one wave with the size a and the frequency w: of the motion and of the stretching. @param {number} a @param {number} w @param {number} t @returns {Pt} */
export const share = (a, w, t) => [(a * w * Math.sin(w * t)) ** 2 / 2, (a * w * Math.cos(w * t)) ** 2 / 2];
/** Five places for particles with the mass 12: the momenta and the energies. */
export const MOMENTA = [-9, -5, 0, 5, 9], ENERGIES = MOMENTA.map((p) => Math.hypot(p, 12));
/** Number, energy and momentum of a state. @param {number[]} n */
export const total = (n) => ({ N: n.reduce((s, x) => s + x, 0), E: n.reduce((s, x, i) => s + x * ENERGIES[i], 0), P: n.reduce((s, x, i) => s + x * MOMENTA[i], 0) });
/** The action in imaginary time of a field with fixed ends. @param {number[]} f @param {number} mm the square of the mass */
export const action = (f, mm) => f.slice(1).reduce((s, x, i) => s + (x - f[i]) ** 2 / 2, 0) + f.slice(1, -1).reduce((s, x) => s + (mm * x * x) / 2, 0);
/** The covariance of two of the points 1 to 4: neighbours on the square 1, across 3. @param {string} e */
export const cov = (e) => (e === '13' || e === '24' ? 3 : 1);
/** The term of a picture: a factor for each line and the mean for each point that stands alone. @param {string[]} L @param {number} n @param {number} m */
export const term = (L, n, m) => L.reduce((s, e) => s * cov(e), 1) * m ** (n - 2 * L.length);
/** All pictures for n points: sets of lines without a common point. @param {number} n @param {boolean} full only those in which no point is alone @returns {string[][]} */
export function pictures(n, full) {
  const go = (/** @type {number[]} */ r) => { if (!r.length) return [[]]; const [a, ...s] = r, out = /** @type {string[][]} */ (full ? [] : go(s)); for (const b of s) for (const q of go(s.filter((x) => x !== b))) out.push([`${a}${b}`, ...q]); return out; };
  return go(Array.from({ length: n }, (_, i) => i + 1));
}
/** The coupling at the energy 10^x if it is g at the cutoff 10^L; 1/g changes by 1 for each factor 10. Infinity where it has no value. @param {string} k @param {number} g @param {number} L @param {number} x */
export function run(k, g, L, x) { const y = 1 / g + (k === 'up' ? 1 : -1) * (L - x); return y > 1e-9 ? 1 / y : Infinity; }
/** What a constant field w W³ + b B costs. @param {Pt} z */
export const cost = ([w, b]) => (2 * w - b) ** 2;

// ---- figures ----

/** @type {Record<string, { height: number, last?: number, desc: string, draw: (fig: any) => void }>} */
export const FIGURES = {
  // Two waves on a string and their energies.
  modes: {
    height: 290, last: 238,
    desc: 'The height of a closed string. The thin blue and orange curves are two waves, and the green curve is their sum. On the right stand the energies of both waves.',
    draw(fig) {
      const C = plot(fig, 147, 140, 258, 230, [0, 2 * Math.PI], [-3.6, 3.9], 34, 10), s = ['a', 'b', 't'].map((k, i) => fig.control(`mo-${k}`, [2, 2, 1][i])), o = ['a', 'b', 't'].map((k) => fig.control(`mo-${k}-v`)), [a, b] = [0, 1].map((i) => () => +s[i].value / 2), t = () => (+s[2].value * Math.PI) / 12, change = () => { goals.update(); draw(); }; for (const i of s) i.addEventListener('input', change);
      const flat = () => near(a() * Math.cos(t()), 0) && near(b() * Math.cos(3 * t()), 0);
      function draw() {
        fig.clear(); o[0].textContent = num(a()); o[1].textContent = num(b()); o[2].textContent = `${s[2].value}/12`; C.frame([], [-2, 0, 2]); C.graph((x) => height(a(), 0, t(), x), { stroke: paint('blue'), 'stroke-width': 1.5 }); C.graph((x) => height(0, b(), t(), x), { stroke: paint('orange'), 'stroke-width': 1.5 }); C.graph((x) => height(a(), b(), t(), x), { stroke: paint('green'), 'stroke-width': 3.5 }); C.names('place', 'height', [-2, 2]);
        const l = lines(fig, 312), A = share(a(), 1, t()), B = share(b(), 3, t()), e = (/** @type {Pt} */ [x, y]) => { l(row + 24, `motion ${num(x)}, stretching ${num(y)}`); l(row + 48, `together ${num(x + y)}`, bold('ink')); }; let row = 46; l(row, 'energy of the blue wave:', bold('blue')); e(A); row = 142; l(row, 'energy of the orange wave:', bold('orange')); e(B); l(238, flat() ? 'the string is flat' : 'green: both waves together', bold('green'));
      }
      const start = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => () => { s[0].value = x; s[1].value = y; s[2].value = z; };
      const goals = fig.goals({
        state: () => [a(), b(), t()],
        targets: [
          { goal: 'Take both waves with the size $1$. Find a time at which the whole string is flat.', setup: start(2, 2, 1), check: () => (a() !== 1 || b() !== 1 ? 'a size is not $1$.' : flat() || 'the string is not flat.'), hint: 'Each wave must be flat at this time. Where are the energies of the stretching $0$?', why: 'At this time both waves are flat, but the string moves fast, and the whole energy is in the motion. No energy is lost.' },
          { goal: 'Choose the sizes so that the string always keeps its form: it only becomes higher and lower.', setup: start(2, 2, 3), check: () => ((a() === 0) !== (b() === 0)) || (a() === 0 ? 'nothing moves.' : 'the form changes with the time.'), hint: 'The two waves have different frequencies.', why: 'One wave alone moves like one spring. All other motions are sums of such springs.' },
          { goal: 'Find a time at which the blue wave has more energy than at the start.', setup: start(2, 3, 2), impossible: true, check: () => share(a(), 1, t()).reduce((x, y) => x + y) > a() ** 2 / 2 + 1e-9 || 'it has the same energy as at the start.', why: 'The waves do not know of each other. None gives energy to another one. This is true as long as the equation of the field is linear.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Particles in five places.
  fock: {
    height: 290, last: 238,
    desc: 'Five columns for the momenta −9, −5, 0, 5 and 9. Above stands the energy of one particle in this column. Each blue box is one particle.',
    draw(fig) {
      const V = view(fig, 145, 140, 48, [0, 0], 2.72, 2.4), Q = (/** @type {number} */ x, /** @type {number} */ y0, /** @type {number} */ y1, w = 0.42) => /** @type {Pt[]} */ ([[x - w, y0], [x + w, y0], [x + w, y1], [x - w, y1]]); let k = 'bose', n = [0, 1, 0, 0, 1]; const top = () => (k === 'bose' ? 4 : 1), change = () => { n = n.map((x) => Math.min(x, top())); goals.update(); draw(); }, show = fig.choice('fo-k', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        fig.clear(); show(); V.region([[-2.72, -2.4], [2.72, -2.4], [2.72, 2.4], [-2.72, 2.4]], { fill: 'var(--inset)', stroke: paint('line') }); V.small([-2.62, 2.05], 'energy', 24, 4); V.small([-2.62, -2.1], 'momentum', 36, 4);
        MOMENTA.forEach((p, i) => { const x = i - 2; V.region(Q(x, -1.35, 1.3), { fill: 'var(--panel)', stroke: paint('line') }); for (let j = 0; j < n[i]; j++) V.region(Q(x, -1.3 + 0.65 * j, -0.7 + 0.65 * j, 0.36), { fill: wash('blue', 35), stroke: paint('blue'), 'stroke-width': 1.5 }); V.P.tap(`c${i}`, `momentum ${p}, ${n[i]} particles`, n[i] > 0, Q(x, -1.35, 1.3), () => { n[i] = n[i] >= top() ? 0 : n[i] + 1; change(); }); V.small([x, 1.55], num(ENERGIES[i]), 0, 4); V.small([x, -1.65], num(p), 0, 4); });
        const l = lines(fig, 312), { N, E, P } = total(n); l(46, `the state |${n.join(', ')}⟩`, bold('blue')); l(94, `particles: ${N}`); l(118, `energy: ${num(E)}`, bold('green')); l(142, `momentum: ${num(P)}`, bold('orange')); l(190, 'press a column to add one;'); l(214, 'a full column becomes empty'); l(238, k === 'bose' ? 'the picture has room for 4' : 'only one is allowed in each');
      }
      const start = (/** @type {string} */ v, /** @type {number[]} */ m) => () => { k = v; n = [...m]; }, low = (/** @type {string} */ v, /** @type {number} */ e) => { const { N, E } = total(n); return k !== v ? 'this is the other kind of particles.' : N !== 3 ? `there are $${N}$ particles.` : E === e || `the energy is $${E}$, and less is possible.`; };
      const goals = fig.goals({
        state: () => [k, n],
        targets: [
          { goal: 'Bosons: find the state of three particles with the smallest energy.', setup: start('bose', [0, 1, 0, 0, 1]), check: () => low('bose', 36), hint: 'All may have the same momentum.', why: 'All three rest, and the energy is $3\\cdot12$. In a cold gas of bosons very many atoms do the same.' },
          { goal: 'Fermions: find the state of three particles with the smallest energy.', setup: start('fermi', [1, 0, 0, 0, 1]), check: () => low('fermi', 38), hint: 'Each momentum can be used only once. Fill from below.', why: 'Two of them must move, so the energy is $12+13+13=38$. This is why electrons in a metal move even at the lowest temperature.' },
          { goal: 'Find a state with at least one particle whose energy is not larger than its momentum.', setup: start('bose', [0, 0, 0, 0, 1]), impossible: true, check: () => { const { N, E, P } = total(n); return !N ? 'there is no particle.' : E <= Math.abs(P) || `the energy is $${E}$, and the momentum is $${P}$.`; }, why: 'For each particle $\\sqrt{p^2+m^2}\\gt|p|$, and energies and momenta are added. The theorem below says even more.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A history of a field in imaginary time.
  history: {
    height: 290, last: 190,
    desc: 'Five values of a field at five times. The first and the last one are fixed at 8.5. The three yellow points between them can be dragged up and down.',
    draw(fig) {
      const V = view(fig, 145, 140, 20, [0, 4.5], 6.6, 5.75), END = 8.5; let m = 'mass', f = [8.5, 8.5, 8.5]; const all = () => [END, ...f, END], mm = () => (m === 'mass' ? 0.5 : 0), S = () => action(all(), mm()), change = () => { goals.update(); draw(); }, show = fig.choice('hi-m', () => m, (/** @type {string} */ v) => { m = v; change(); }), x = (/** @type {number} */ i) => 2.5 * (i - 2);
      function draw() {
        fig.clear(); show(); V.region([[-6.6, -1.25], [6.6, -1.25], [6.6, 10.25], [-6.6, 10.25]], { fill: 'var(--inset)', stroke: paint('line') }); for (const y of [4, 8]) V.path([[-6.6, y], [6.6, y]], { stroke: paint('line'), 'stroke-width': 0.7 }); V.path([[-6.6, 0], [6.6, 0]], { stroke: paint('mute'), 'stroke-width': 1 });
        V.path(all().map((y, i) => /** @type {Pt} */ ([x(i), y])), { stroke: paint('blue'), 'stroke-width': 2.5 }); for (const y of [0, 4, 8]) V.small([-6.6, y], String(y), 9, 5); V.small([-6.6, 10.25], 'field', 34, 15); V.small([6.6, -1.25], 'time', -18, -6); for (const i of [0, 4]) V.dot([x(i), END], 6, 'ink');
        f.forEach((y, i) => V.drag(`p${i}`, `the field at the time ${i + 1}`, [x(i + 1), y], { step: 0.5, ok: (/** @type {Pt} */ z) => near(z[0], x(i + 1), 0.3) && z[1] > -0.1 && z[1] < 9.6, say: (/** @type {Pt} */ z) => num(z[1]) }, (/** @type {Pt} */ z) => { f[i] = Math.round(2 * z[1]) / 2; change(); }));
        const s = S(), jump = action(all(), 0), l = lines(fig, 312); l(46, `field: ${all().map((y) => num(y)).join(', ')}`, bold('ink')); l(94, `action S = ${num(s, 3)}`, bold('blue')); l(118, `from the jumps: ${num(jump, 3)}`); l(142, `from the distance to 0: ${num(s - jump, 3)}`); l(190, `weight e^{−S} = 10^{−${num(s / Math.LN10, 1)}}`, bold('green'));
      }
      const start = (/** @type {string} */ v, /** @type {number[]} */ g) => () => { m = v; f = [...g]; }, best = (/** @type {string} */ v, /** @type {number[]} */ g) => (m !== v ? 'this is the other mass.' : f.every((y, i) => near(y, g[i])) || `the action is $${tex(S(), 3)}$, and less is possible.`);
      const goals = fig.goals({
        state: () => [m, f],
        targets: [
          { goal: 'Take $m^2=\\frac12$. Find the history with the largest weight.', setup: start('mass', [8.5, 8.5, 8.5]), check: () => best('mass', [5, 4, 5]), hint: 'Make the action small. If the three points go down a little, the distance from $0$ becomes smaller, but the jumps grow.', why: 'The best history is $8.5,\\ 5,\\ 4,\\ 5,\\ 8.5$. In the middle of a long time the field comes near to $0$. The larger the mass, the faster it gets there.' },
          { goal: 'Take $m=0$. Find the history with the largest weight.', setup: start('zero', [5, 4, 5]), check: () => best('zero', [8.5, 8.5, 8.5]), hint: 'Only the jumps count now.', why: 'Without mass the field does not go back to $0$. It keeps the value of its ends, however long the time is.' },
          { goal: 'Find a history that does not take part at all, because its weight is exactly $0$.', setup: start('mass', [8, 0, 8]), impossible: true, check: () => S() === Infinity || `the weight is $e^{-${tex(S(), 3)}}$, and this is more than $0$.`, why: 'The number $e^{-S}$ is never $0$. All histories take part, also the wild ones. They only count much less.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Lines between points.
  pairs: {
    height: 290, last: 238,
    desc: 'Four or three numbered points. Two points can be joined by a line. Each line has a number, 1 for neighbours and 3 across the square.',
    draw(fig) {
      const V = view(fig, 145, 140, 60, [0, 0], 2.15, 1.95); let n = '4', m = '0', L = /** @type {string[]} */ ([]), sel = '', seen = new Set(); const at = (/** @type {string} */ i) => /** @type {Pt} */ ([[-1.3, 1.15], [1.3, 1.15], [1.3, -1.15], [-1.3, -1.15]][+i - 1]), change = () => { const k = key(); if (good()) seen.add(k); goals.update(); draw(); }, key = () => [...L].sort().join(' '), good = () => m === '2' || 2 * L.length === +n, all = () => pictures(+n, m === '0');
      const fresh = () => { L = []; sel = ''; seen = new Set(); if (good()) seen.add(''); }, showN = fig.choice('pa-n', () => n, (/** @type {string} */ v) => { n = v; fresh(); change(); }), showM = fig.choice('pa-m', () => m, (/** @type {string} */ v) => { m = v; fresh(); change(); });
      const press = (/** @type {string} */ i) => { if (!sel) sel = i; else if (sel === i) sel = ''; else { const e = [sel, i].sort().join(''), had = L.includes(e); L = L.filter((x) => !x.includes(i) && !x.includes(sel)); if (!had) L.push(e); sel = ''; } change(); };
      const alone = () => [...'1234'].slice(0, +n).filter((i) => !L.some((e) => e.includes(i))), value = () => term(L, +n, +m);
      function draw() {
        fig.clear(); showN(); showM(); V.region([[-2.15, -1.95], [2.15, -1.95], [2.15, 1.95], [-2.15, 1.95]], { fill: 'var(--inset)', stroke: paint('line') });
        for (const e of L) { const a = at(e[0]), b = at(e[1]), t = 0.4 / Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])), q = (/** @type {number} */ s) => /** @type {Pt} */ ([a[0] + s * (b[0] - a[0]), a[1] + s * (b[1] - a[1])]); V.path([q(t), q(1 - t)], { stroke: paint('green'), 'stroke-width': 3 }); } for (const e of L) { const a = at(e[0]), b = at(e[1]), s = cov(e) === 3 ? 0.3 : 0.5; V.name([a[0] + s * (b[0] - a[0]), a[1] + s * (b[1] - a[1])], String(cov(e)), 'green', cov(e) === 3 ? 0 : e === '23' || e === '14' ? 12 : 0, cov(e) === 3 ? -10 : e === '23' || e === '14' ? 5 : -8); }
        for (const i of [...'1234'].slice(0, +n)) { const [x, y] = at(i), r = 0.36, box = /** @type {Pt[]} */ ([[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]]); V.region(box, { fill: sel === i ? wash('yellow', 22) : 'var(--panel)', stroke: paint(sel === i ? 'yellow' : 'blue'), 'stroke-width': sel === i ? 3 : 2 }); V.P.tap(i, `the point ${i}`, sel === i, box, () => press(i)); V.P.text(V.at(at(i)), i, { ...THICK, fill: paint(sel === i ? 'yellow' : 'ink') }, 0, 5); }
        const l = lines(fig, 312), A = alone(), t = all(), ok = t.filter((p) => seen.has([...p].sort().join(' '))); l(46, L.length ? `joined: ${[...L].sort().map((e) => `${e[0]}–${e[1]}`).join(', ')}` : 'no point is joined yet', bold('green')); l(70, A.length ? `alone: ${A.join(', ')}` : 'no point is alone', bold('ink')); const p = [...L.map((e) => cov(e)), ...A.map(() => m)]; l(118, `term: ${p.join(' · ')}${p.length > 1 ? ` = ${value()}` : ''}`, bold('blue'));
        l(166, `terms found: ${ok.length} of ${t.length}`); l(190, `their sum: ${ok.reduce((s, q) => s + term(q, +n, +m), 0)}`); l(238, sel ? `now press a second point` : 'press two points to join them', sel ? bold('yellow') : undefined);
      }
      const start = (/** @type {string} */ a, /** @type {string} */ b, /** @type {string[]} */ q = []) => () => { n = a; m = b; fresh(); L = [...q]; seen = new Set(); if (good()) seen.add(key()); }, on = (/** @type {string} */ a, /** @type {string} */ b) => (n !== a ? `there are $${n}$ points.` : m !== b ? `the mean is $${m}$.` : '');
      const goals = fig.goals({
        state: () => [n, m, L, seen.size],
        targets: [
          { goal: 'Four points and the mean $0$: find all terms that are not $0$.', setup: start('4', '0'), check: () => on('4', '0') || seen.size === 3 || `you have found $${seen.size}$.`, hint: 'If the mean is $0$, no point may stand alone. Who is the partner of the point 1?', why: 'There are three terms, and their sum is $1+9+1=11$. For $2n$ points there are $1\\cdot3\\cdot5\\cdots(2n-1)$ terms.' },
          { goal: 'Four points and the mean $2$: find the largest term.', setup: start('4', '2', ['12', '34']), check: () => on('4', '2') || value() === 16 || `this term is $${value()}$, and there is a larger one.`, hint: 'Each line replaces two factors $2$. Is this good or bad?', why: 'With all points alone the term is $2^4=16$. If the mean is not $0$, there are $10$ terms, not only the $3$ with all points in pairs. So the rule with pairs needs the mean $0$.' },
          { goal: 'Three points and the mean $0$: find a term that is not $0$.', setup: start('3', '0'), impossible: true, check: () => on('3', '0') || value() !== 0 || 'the term is $0$.', why: 'Three points cannot be put into pairs. One is always alone, and it brings the factor $0$. The same holds for every odd number of points.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A coupling that depends on the energy.
  run: {
    height: 324,
    desc: 'To the right the energy in powers of ten, from 1 to a million. Upwards the coupling. The dashed line is the cutoff, with the yellow point as the coupling there. The curve leads down to the green point, the coupling that is measured at the energy 1.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [0, 6], [-0.95, 2.75], 46, 20), s = ['g', 'l'].map((k, i) => fig.control(`ru-${k}`, [12, 2][i])), o = ['g', 'l'].map((k) => fig.control(`ru-${k}-v`)), g = () => +s[0].value / 10, L = () => +s[1].value; let k = 'up'; const change = () => { goals.update(); draw(); }, show = fig.choice('ru-k', () => k, (/** @type {string} */ v) => { k = v; change(); }); for (const i of s) i.addEventListener('input', change); const got = () => run(k, g(), L(), 0);
      function draw() {
        fig.clear(); show(); o[0].textContent = num(g()); o[1].textContent = `10^{${L()}}`.replace(/\^\{(\d)\}/, (_, d) => '⁰¹²³⁴⁵⁶'[+d]); C.frame([1, 2, 3, 4, 5], [0, 1, 2]); C.line([[0, 0.25], [6, 0.25]], { stroke: paint('orange'), 'stroke-width': 1.5, 'stroke-dasharray': '3 4' }); C.line([[L(), 0], [L(), 2.25]], { stroke: paint('yellow'), 'stroke-width': 1.5, 'stroke-dasharray': '6 4' });
        /** @type {Pt[]} */ const z = []; for (let i = 0; i <= 240; i++) { const x = L() * (1 - i / 240), y = run(k, g(), L(), x); if (y > 2.25) break; z.push([x, y]); } C.line(z, { stroke: paint('blue'), 'stroke-width': 3 }); C.dot([L(), g()], 6, paint('yellow')); if (got() <= 2.25) C.dot([0, got()], 7, paint('green')); C.names('', 'coupling', [1, 2]); for (const x of [0, 2, 4, 6]) C.small([x, -0.95], x ? `10^{${x}}` : '1', x === 6 ? -2 : 0, -8);
        fig.write(290, 258, `coupling at the cutoff: ${num(g())}`, mid('yellow')); fig.write(290, 282, got() === Infinity ? 'below, the coupling becomes infinite' : `measured at the energy 1: ${num(got(), 3)}`, mid(got() === Infinity ? 'pink' : 'green')); fig.write(290, 306, 'orange line: the true measured value 0.25', mid('orange'));
      }
      const start = (/** @type {string} */ a, /** @type {number} */ x, /** @type {number} */ y) => () => { k = a; s[0].value = x; s[1].value = y; }, on = (/** @type {string} */ v) => (k === v ? '' : 'this is the other kind of theory.'), hit = () => near(got(), 0.25, 1e-6) || (got() === Infinity ? 'there is no value at the energy $1$.' : `the measured value would be $${tex(got(), 3)}$.`);
      const goals = fig.goals({
        state: () => [k, g(), L()],
        targets: [
          { goal: 'The coupling grows with the energy, and the cutoff is $10^2$. Choose the coupling there so that the measured value is $0.25$.', setup: start('up', 12, 2), check: () => on('up') || (L() !== 2 ? 'this is another cutoff.' : hit()), hint: 'Between the energies $1$ and $10^2$ the number $1/g$ changes by $2$. What must it be at the energy $1$?', why: 'At the energy $1$ we need $1/g=4$, so at the cutoff $1/g=2$ and $g=0.5$. The number at the cutoff cannot be measured. It is only there to make the measured value right.' },
          { goal: 'Now the coupling becomes smaller with the energy. Move the cutoff as far as possible, to $10^6$, and get the same measured value.', setup: start('down', 5, 1), check: () => on('down') || (L() !== 6 ? 'the cutoff is not $10^6$.' : hit()), hint: 'Now $1/g$ is larger at the cutoff than at the energy $1$.', why: 'At the cutoff $1/g=4+6=10$, so $g=0.1$. We could go on for ever: the coupling at the cutoff would go to $0$. This is what happens for the force between quarks.' },
          { goal: 'The coupling grows with the energy. Get the measured value $0.25$ with a cutoff of $10^4$ or more.', setup: start('up', 20, 3), impossible: true, check: () => on('up') || (L() < 4 ? 'the cutoff is too small.' : hit()), why: 'At the energy $1$ we have $1/g=1/g_0+L$ with $L\\ge4$, so $g\\lt\\frac14$ for every coupling $g_0$ at the cutoff. If the cutoff goes to infinity, only $g=0$ is left. So in this approximation such a theory cannot be true for all energies.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which mixture of two fields costs nothing.
  mass: {
    height: 290, last: 238,
    desc: 'A plane. To the right the strength of the field W3, upwards the strength of the field B. The yellow point is a mixture of both. The blue lines contain all mixtures with the same cost.',
    draw(fig) {
      const V = view(fig, 145, 140, 36, [0, 0], 3.6, 3.2); /** @type {Pt} */ let z = [1, 1]; const change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); V.frame(); const c = 2 * z[0] - z[1], far = 5; for (const e of c ? [c, -c] : [0]) V.path([[(e - far) / 2, -far], [(e + far) / 2, far]], { stroke: paint(c ? 'blue' : 'green'), 'stroke-width': c ? 2 : 4 }); V.small([3.6, 0], 'W³', -16, -8); V.small([0, 3.2], 'B', 14, 18);
        V.drag('z', 'the mixture of the two fields', z, { step: 0.5, ok: (/** @type {Pt} */ w) => Math.abs(w[0]) < 3.1 && Math.abs(w[1]) < 3.1 }, (/** @type {Pt} */ w) => { z = /** @type {Pt} */ (w.map((x) => Math.round(2 * x) / 2)); change(); });
        const l = lines(fig, 312); l(46, `W³ = ${num(z[0])}, B = ${num(z[1])}`, bold('yellow')); l(70, `strength² = ${num(z[0] ** 2 + z[1] ** 2)}`); l(118, 'the Higgs field makes it cost'); l(142, `(2W³ − B)² = ${num(cost(z))}`, bold(c ? 'blue' : 'green')); l(214, c ? 'blue lines: the same cost' : 'green line: no cost', bold(c ? 'blue' : 'green'));
      }
      const start = (/** @type {Pt} */ w) => () => { z = w; }, zero = () => z.every((x) => x === 0);
      const goals = fig.goals({
        state: () => z,
        targets: [
          { goal: 'Find a mixture that costs nothing, but not the point $0$.', setup: start([1, 1]), check: () => (zero() ? 'both fields are $0$.' : cost(z) === 0 || `the cost is $${tex(cost(z))}$.`), hint: 'The two parts must cancel in the bracket.', why: 'All multiples of $(1,2)$ cost nothing. This mixture is the field of light. It does not feel the Higgs field at all, so it has no mass.' },
          { goal: 'Find a mixture with the strength² $5$ and the largest possible cost.', setup: start([1, 2]), check: () => (z[0] ** 2 + z[1] ** 2 !== 5 ? `the strength² is $${tex(z[0] ** 2 + z[1] ** 2)}$.` : cost(z) === 25 || `the cost is $${tex(cost(z))}$, and more is possible.`), hint: 'Go at a right angle away from the green line of the first goal.', why: 'The point $(2,-1)$ costs $25$, five times its strength². This mixture is the field $Z$. It is at a right angle to the field of light, and its particle is heavy.' },
          { goal: 'Find a mixture that costs nothing and is not a multiple of $(1,2)$.', setup: start([2, 3]), impossible: true, check: () => (zero() ? 'the point $0$ is a multiple of $(1,2)$.' : cost(z) !== 0 ? `the cost is $${tex(cost(z))}$.` : z[1] !== 2 * z[0] || 'this is a multiple of $(1,2)$.'), why: 'The cost is the square of one linear expression, so it is $0$ only on one line. The Higgs field leaves exactly one neutral field without mass.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
