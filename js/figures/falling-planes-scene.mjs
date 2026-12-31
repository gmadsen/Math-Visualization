// ABOUTME: The figures of the page on general relativity: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/falling-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.
// The speed of light and Newton's constant are 1.

import { bold, curve, lines, mid, motion, near, num, pair, paint, plot, tex, THICK, view, wash } from './plane-view.mjs';

/** @typedef {[number, number]} Pt */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The path of a ball that starts at rest at z and falls to a centre 10 units below (0, 0), where the pull at (0, 0) is 1; one state for each 1/40 of time. @param {Pt} z @returns {number[][]} */
export const fall = (z) => motion(([x, y, a, b]) => { const r = Math.hypot(x, y + 10) ** 3; return [a, b, (-100 * x) / r, (-100 * (y + 10)) / r]; }, [z[0], z[1], 0, 0], 3);
/** The slope dr/ds of a light ray that is sent away from a black hole of mass 1; the ray to the centre has the slope −1. @param {number} r */
export const outward = (r) => (r - 2) / (r + 2);
/** The path (r, s) of a ship from r on, that divides the way between both light rays in the ratio p; it ends at the centre, at r = 7 or at the time 12. @param {number} r @param {number} p @returns {Pt[]} */
export function voyage(r, p) {
  /** @type {Pt[]} */ const out = [[r, 0]]; const h = 0.01, f = (/** @type {number} */ x) => -1 + p * (1 + outward(x));
  for (let i = 1; i <= 1200; i++) { const a = f(r), b = f(Math.max(0, r + (h * a) / 2)); r += h * b; if (r <= 0.02) { out.push([0, i * h]); break; } out.push([r, i * h]); if (r >= 7) break; }
  return out;
}
/** The smallest and the largest angular speed at the fixed distance r on the equator of a black hole of mass 1 with the spin a. @param {number} a @param {number} r @returns {Pt | null} */
export function spins(a, r) { const d = r * r - 2 * r + a * a; if (d < 0) return null; const g = r * r + a * a + (2 * a * a) / r, w = Math.sqrt(d); return [((2 * a) / r - w) / g, ((2 * a) / r + w) / g]; }
/** The size of the universe from now on in both directions, until it is 0, or 3 times as large as now if it never shrinks. The time is counted in 1/H. @param {number} m @param {number} l @returns {{ zs: Pt[], age: number, end: number }} */
export function history(m, l) {
  const k = 1 - m - l, z = Math.cbrt(m / (2 * l)), turns = l > 0 ? z > 1 && m / z + l * z * z + k < 0 : m > 1, f = (/** @type {number[]} */ [a, b]) => [b, -m / (2 * a * a) + l * a], go = (/** @type {1 | -1} */ s) => {
    let x = [1, s], t = 0; /** @type {Pt[]} */ const out = [[0, 1]];
    while ((x[0] < 3.2 || (turns && s > 0)) && t < 200) { const v = Math.sqrt(Math.max(m / Math.max(x[0], 1e-9) + l * x[0] ** 2 + k, 0)); if (x[0] < 0.002 && v < 0.01) return out; if (x[0] < 0.002 || (x[0] < 0.05 && x[1] < 0 && v * 0.004 > x[0])) { t += (m > 0 ? 2 / 3 : 1) * x[0] / Math.max(v, 1e-9); out.push([s * t, 0]); return out; } const h = Math.min(0.01 * Math.max(1, x[0]), 0.02 * x[0] / Math.max(Math.abs(x[1]), 0.02)); x = /** @type {number[]} */ (motion(f, x, h, 1).at(-1)); t += h; out.push([s * t, x[0]]); }
    return out;
  };
  const p = go(-1), q = go(1), b = /** @type {Pt} */ (p.at(-1)), e = /** @type {Pt} */ (q.at(-1)); return { zs: [...p.reverse(), ...q.slice(1)], age: b[1] === 0 ? -b[0] : Infinity, end: e[1] === 0 ? e[0] : Infinity };
}
/** The longest direction of the ring in degrees and the changes of its two half axes. @param {number} p @param {number} c */
export const ring = (p, c) => ({ size: Math.hypot(p, c) / 2, turn: (Math.atan2(c, p) * 90) / Math.PI });

// ---- figures ----

/** @type {Record<string, { height: number, last?: number, desc: string, draw: (fig: any) => void }>} */
export const FIGURES = {
  // Two balls that fall, seen from three laboratories.
  fall: {
    height: 290, last: 238,
    desc: 'Two balls fall to a heavy body that lies far below. Their paths are drawn as they are seen in the chosen laboratory, with a point at equal steps of time.',
    draw(fig) {
      const V = view(fig, 145, 140, 18, [0, -0.5], 7.1), M = new Map(), q = fig.control('fa-t', 8), qo = fig.control('fa-t-v'); let k = 'stand'; /** @type {Pt} */ let z = [0, 2]; const T = () => +q.value / 4, change = () => { goals.update(); draw(); }, show = fig.choice('fa-k', () => k, (/** @type {string} */ v) => { k = v; change(); }); q.addEventListener('input', change);
      const run = (/** @type {Pt} */ w) => /** @type {number[][]} */ (memo(M, `${w}`, () => fall(w))), A = () => run([0, 0]), B = () => run(z), lab = (/** @type {number} */ i) => (k === 'stand' ? [0, 0] : k === 'A' ? A()[i] : [B()[i][0] - z[0], B()[i][1] - z[1]]), seen = (/** @type {number[][]} */ r) => /** @type {Pt[]} */ (r.slice(0, Math.round(T() * 40) + 1).map((x, i) => [x[0] - lab(i)[0], x[1] - lab(i)[1]])), moved = (/** @type {Pt[]} */ s) => { const e = s[s.length - 1]; return Math.hypot(e[0] - s[0][0], e[1] - s[0][1]); };
      const gap = () => { const i = Math.round(T() * 40), a = A()[i], b = B()[i]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
      function draw() {
        fig.clear(); show(); qo.textContent = num(T()); V.frame();
        for (const [r, c] of /** @type {[number[][], string][]} */ ([[A(), 'yellow'], [B(), 'green']])) { const s = seen(r); V.path(s, { stroke: paint(c), 'stroke-width': 2.5 }); for (let i = 10; i < s.length; i += 10) if (V.inside(s[i])) V.dot(s[i], 2.5, c); const e = s[s.length - 1]; const b0 = c === 'yellow' ? /** @type {Pt} */ ([0, 0]) : [z[0] - lab(0)[0], z[1] - lab(0)[1]]; V.dot(b0, 11, c, { fill: 'none', stroke: paint(c), 'stroke-width': 1.5 }); if (V.inside(e)) V.dot(e, 7, c); }
        V.drag('B', 'the start of the green ball', z, { step: 0.5, c: 'green', r: 5, ok: (/** @type {Pt} */ w) => Math.abs(w[0]) <= 4 && w[1] >= -0.5 && w[1] <= 3 && Math.hypot(...w) > 0.1 }, (/** @type {Pt} */ w) => { z = w; change(); });
        const l = lines(fig, 312); l(46, 'yellow ball: starts at (0, 0)', bold('yellow')); l(70, `green ball: starts at ${pair(z)}`, bold('green')); l(94, 'rings: where they start'); l(118, `time ${num(T())}, in this laboratory`); l(142, `yellow has moved by ${num(moved(seen(A())))}`, bold('yellow')); l(166, `green has moved by ${num(moved(seen(B())))}`, bold('green')); l(214, `distance at the start: ${num(Math.hypot(...z))}`); l(238, `distance now: ${num(gap())}`, bold('ink'));
      }
      const start = (/** @type {string} */ a, /** @type {Pt} */ b, /** @type {number} */ c) => () => { k = a; z = b; q.value = c; };
      const goals = fig.goals({
        state: () => [k, z, T()],
        targets: [
          { goal: 'Put the green ball so that the two balls come nearer to each other. Look at the time $2$ or later.', setup: start('A', [0, 2], 8), check: () => (T() < 2 ? 'this is too early.' : gap() < Math.hypot(...z) - 0.01 || 'the distance has grown.'), hint: 'Both balls fall to the same centre.', why: 'Two balls side by side fall on two lines that meet at the centre. So they come nearer. If one ball is above the other, the lower one is pulled more, and the distance grows. These differences are called the <em>tide</em>.' },
          { goal: 'Let the laboratory fall with the yellow ball. Put the green ball so that it has moved by less than $0.06$ at the time $1$ or later.', setup: start('stand', [0, 2], 4), check: () => (k !== 'A' ? 'this is another laboratory.' : T() < 1 ? 'this is too early.' : moved(seen(B())) < 0.06 || `the green ball has moved by $${tex(moved(seen(B())), 3)}$.`), hint: 'Near the yellow ball the pull is nearly the same.', why: 'In a small laboratory that falls, both balls float, as in a space station. The tide is still there, but it is small in a small space and a short time.' },
          { goal: 'Find a laboratory and a place for the green ball so that both balls rest from the start to the time $3$.', setup: start('B', [2, 0], 12), impossible: true, check: () => (T() !== 3 ? 'the time is not $3$.' : (moved(seen(A())) < 1e-6 && moved(seen(B())) < 1e-6) || 'at least one ball has moved.'), why: 'The arrow from one ball to the other is the same in all three laboratories, and it changes. So at least one ball moves. A laboratory that falls can hide gravity at one place, but not at two places.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A cloud of dust: its three half axes after a short time.
  cloud: {
    height: 290, last: 238,
    desc: 'A small cloud of balls that rest at the start, seen from the side and from above. The dashed circle is its start. After a short time it is longer in some directions and shorter in others.',
    draw(fig) {
      const V = view(fig, 80, 130, 44, [0, 0], 1.55, 2.1), W = view(fig, 226, 130, 44, [0, 0], 1.55, 2.1), s = ['x', 'y', 'z'].map((c, i) => fig.control(`cl-${c}`, [1, 1, 1][i])), o = ['x', 'y', 'z'].map((c) => fig.control(`cl-${c}-v`)), a = () => s.map((i) => +i.value), sum = () => a().reduce((x, y) => x + y, 0), change = () => { goals.update(); draw(); }; for (const i of s) i.addEventListener('input', change);
      const say = () => (sum() === 0 ? 'empty space' : sum() < 0 ? `matter, 4πG(ρ + 3p) = ${num(-sum())}` : 'no usual matter does this');
      function draw() {
        fig.clear(); const [x, y, z] = a(), h = (/** @type {number} */ v) => 1 + 0.1 * v; o.forEach((e, i) => { e.textContent = num(a()[i]); });
        for (const [P, u, v, n] of /** @type {[any, number, number, string][]} */ ([[V, x, z, 'from the side'], [W, x, y, 'from above']])) { P.region([[-1.55, -2.1], [1.55, -2.1], [1.55, 2.1], [-1.55, 2.1]], { fill: 'var(--inset)', stroke: paint('line') }); P.path(curve(0, 2 * Math.PI, (t) => [Math.cos(t), Math.sin(t)], 80), { stroke: paint('mute'), 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }); P.region(curve(0, 2 * Math.PI, (t) => [h(u) * Math.cos(t), h(v) * Math.sin(t)], 80), { fill: wash('blue', 16), stroke: paint('blue'), 'stroke-width': 2 }); for (let i = 0; i < 12; i++) P.dot([h(u) * Math.cos((i * Math.PI) / 6), h(v) * Math.sin((i * Math.PI) / 6)], 4, 'blue'); P.small([0, 2.1], n, 0, 16); }
        const l = lines(fig, 312), e = sum(), c = e === 0 ? 'green' : e < 0 ? 'yellow' : 'pink'; l(70, `sum: ${num(x)} + ${y < 0 ? `(${num(y)})` : num(y)} + ${z < 0 ? `(${num(z)})` : num(z)} = ${num(e)}`); l(118, e === 0 ? 'the volume stays the same' : e < 0 ? 'the volume shrinks' : 'the volume grows', bold(c)); l(166, 'where does this happen?'); l(190, say(), bold(c)); l(238, 'width x, depth y, height z');
      }
      const start = (/** @type {number[]} */ v) => () => s.forEach((i, j) => { i.value = v[j]; });
      const goals = fig.goals({
        state: () => a(),
        targets: [
          { goal: 'The cloud falls outside the earth, in empty space. Its height is stretched with the strength $2$, and width and depth change in the same way.', setup: start([1, 1, 1]), check: () => { const [x, y, z] = a(); return z !== 2 ? 'the height has another strength.' : x !== y ? 'width and depth differ.' : sum() === 0 || `the sum is $${tex(sum())}$, so this is not empty space.`; }, hint: 'In empty space the sum is $0$.', why: 'This is the tide of the falling balls in section 1. The pull becomes weaker with the height, so the cloud gets longer. The lines to the centre meet, so it gets narrower.' },
          { goal: 'The cloud lies in a gas without pressure, with $4\\pi G\\rho=3$. No direction is special.', setup: start([-1, -1, 2]), check: () => { const [x, y, z] = a(); return x !== y || y !== z ? 'the directions differ.' : sum() === -3 || `the sum is $${tex(sum())}$, not $-3$.`; }, hint: 'The sum is $-4\\pi G\\rho$.', why: 'Matter in the cloud pulls it together, the same in all directions. Section 5 uses this for the whole universe.' },
          { goal: 'Let the cloud grow in all three directions. The matter in it has $\\rho+3p\\ge0$.', setup: start([0, 0, 0]), impossible: true, check: () => (a().some((v) => v <= 0) ? 'it does not grow in all directions.' : sum() <= 0 || 'the matter does not have this property.'), why: 'The sum of the three numbers is $-4\\pi G(\\rho+3p)\\le0$. So they cannot all be positive: usual matter pulls. But we shall meet something unusual in section 5.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Light rays and a ship near a black hole.
  hole: {
    height: 290, last: 238,
    desc: 'The distance r to the right, the time s upwards. The shaded part is inside the horizon. At some places a small fan of two light rays shows which directions are possible. The blue curve is the path of the ship.',
    draw(fig) {
      const C = plot(fig, 145, 140, 264, 252, [0, 6], [-1.3, 12.8], 26, 10), M = new Map(), r = fig.control('ho-r', 12), p = fig.control('ho-p', 50), ro = fig.control('ho-r-v'), po = fig.control('ho-p-v'), R = () => +r.value / 4, Q = () => +p.value / 100, change = () => { goals.update(); draw(); }; for (const i of [r, p]) i.addEventListener('input', change);
      const run = () => /** @type {Pt[]} */ (memo(M, `${R()} ${Q()}`, () => voyage(R(), Q()))), end = () => run()[run().length - 1];
      function draw() {
        fig.clear(); ro.textContent = num(R()); po.textContent = `${num(100 * Q())}%`; C.frame([], [0]); C.line([[0, -1.3], [2, -1.3], [2, 12.8], [0, 12.8]], { close: 1, fill: wash('pink', 14), stroke: 'none' }); C.line([[2, -1.3], [2, 12.8]], { stroke: paint('pink'), 'stroke-width': 2, 'stroke-dasharray': '6 4' }); C.line([[0, -1.3], [0, 12.8]], { stroke: paint('mute'), 'stroke-width': 1.5 });
        for (const y of [2.5, 6, 9.5]) for (const x of [1, 2, 3, 4.5, 5.7]) { const o = outward(x), k = 0.55; C.line([[x - k, y + k], [x, y], [x + k * o, y + k]], { stroke: paint('orange'), 'stroke-width': 1.8 }); }
        C.path(run(), { stroke: paint('blue'), 'stroke-width': 3 }); C.dot([R(), 0], 6, paint('yellow')); if (end()[0] === 0) C.dot(end(), 6, paint('pink'));
        C.small([6, -1.3], 'r', 0, -4); C.small([0, 12.8], 's', -13, 16); C.small([2, -1.3], '2M', 14, -4);
        const l = lines(fig, 312), e = end(), v = -1 + Q() * (1 + outward(R())); l(46, `start at r = ${num(R())} M`, bold('yellow')); l(70, R() < 2 ? 'inside the horizon' : R() === 2 ? 'on the horizon' : 'outside the horizon'); l(94, 'pink: inside the horizon', bold('pink')); l(118, 'at the start:'); l(142, `r changes by ${num(v)} per time`, bold('blue')); l(190, e[0] === 0 ? 'the ship ends at r = 0' : e[0] >= 7 ? 'the ship gets away' : `at the time 12: r = ${num(e[0])} M`, bold(e[0] === 0 ? 'pink' : 'green')); if (e[0] === 0) l(214, `at the time ${num(e[1])} M`, bold('pink')); l(238, 'orange: the light rays');
      }
      const start = (/** @type {number} */ x, /** @type {number} */ y) => () => { r.value = x; p.value = y; };
      const goals = fig.goals({
        state: () => [R(), Q()],
        targets: [
          { goal: 'Start at $r=4M$. Steer so that the ship stays at this distance.', setup: start(16, 50), check: () => (R() !== 4 ? 'this is another start.' : Math.abs(end()[0] - 4) < 1e-6 || (end()[0] < 4 ? 'the ship comes nearer.' : 'the ship goes away.')), hint: 'The change of $r$ at the start must be $0$.', why: 'The ship needs its engine to stay there. The nearer the horizon, the nearer to the outer light ray it must steer. At $r=2M$ only light itself could stay.' },
          { goal: 'Start outside, at $r=2.25M$, and get away from the hole.', setup: start(9, 50), check: () => (R() !== 2.25 ? 'this is another start.' : end()[0] > 2.25 || (end()[0] === 0 ? 'the ship falls into the hole.' : 'the ship does not get farther away.')), hint: 'Steer nearly as steep as the outer light ray.', why: 'Just outside of the horizon the way out is still open. But the ship needs a very strong engine and must steer nearly like the outer light ray. Even light leaves this region slowly.' },
          { goal: 'Start inside, with $r\\lt2M$, and come out.', setup: start(7, 90), impossible: true, check: () => (R() >= 2 ? 'this start is not inside.' : end()[0] >= 2 || 'the ship ends at $r=0$.'), why: 'Inside, both light rays go to smaller $r$, and the ship is always between them. So $r$ becomes smaller for everything, as time goes on for us. To stay at the same $r$ is as impossible as to stop the time.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which angular speeds are possible near a rotating hole?
  spin: {
    height: 290, last: 238,
    desc: 'The distance r to the right, the angular speed upwards. The green region holds the angular speeds that a ship at the distance r can have. The region between the horizon and r = 2M, where rest is impossible, is shaded in pink.',
    draw(fig) {
      const C = plot(fig, 145, 140, 264, 252, [1, 6], [-0.25, 0.55], 46, 10), s = ['a', 'r', 'w'].map((k, i) => fig.control(`sp-${k}`, [9, 14, 0][i])), o = ['a', 'r', 'w'].map((k) => fig.control(`sp-${k}-v`)), a = () => +s[0].value / 10, r = () => +s[1].value / 8 + 1, w = () => +s[2].value / 50, change = () => { goals.update(); draw(); }; for (const i of s) i.addEventListener('input', change);
      const edge = () => 1 + Math.sqrt(1 - a() ** 2), can = () => { const b = spins(a(), r()); return r() > edge() && b !== null && w() > b[0] + 1e-9 && w() < b[1] - 1e-9; };
      function draw() {
        fig.clear(); o[0].textContent = num(a()); o[1].textContent = num(r(), 3); o[2].textContent = num(w()); const e = edge(), b = spins(a(), r()), at = (/** @type {0 | 1} */ i) => (/** @type {number} */ t) => /** @type {Pt} */ ([t, (spins(a(), t) ?? [a() / (2 * e), a() / (2 * e)])[i]]), low = curve(0, 1, (t) => at(0)(e + (6 - e) * t * t), 200), top = curve(0, 1, (t) => at(1)(e + (6 - e) * t * t), 200);
        C.frame([], [-0.2, 0, 0.2, 0.4]); if (2 - e > 1e-6) C.line([[e, -0.25], [2, -0.25], [2, 0.55], [e, 0.55]], { close: 1, fill: wash('pink', 18), stroke: 'none' }); C.line([[1, -0.25], [e, -0.25], [e, 0.55], [1, 0.55]], { close: 1, fill: wash('mute', 30), stroke: 'none' });
        C.line([...low, ...top.reverse()], { close: 1, fill: wash('green', 20), stroke: 'none' }); C.path(low, { stroke: paint('green'), 'stroke-width': 2.5 }); C.path(top, { stroke: paint('green'), 'stroke-width': 2.5 }); C.line([[e, -0.25], [e, 0.55]], { stroke: paint('pink'), 'stroke-width': 2, 'stroke-dasharray': '6 4' }); C.dot([r(), w()], 7, paint('yellow'));
        C.small([4, 0.55], 'angular speed', 0, 16); C.names('r', '', [-0.2, 0, 0.2, 0.4]); C.small([4, -0.25], 'r = 1 to 6', 0, -7);
        const l = lines(fig, 312); l(46, `horizon at r = ${num(e, 3)}`, bold('pink')); l(70, 'rest is impossible up to r = 2'); l(118, `ship at r = ${num(r(), 3)}`, bold('yellow')); l(142, `angular speed ${num(w())}`, bold('yellow')); l(190, near(r(), e) ? 'at the horizon' : r() <= e || !b ? 'behind the horizon' : `possible: ${num(b[0], 3)} to ${num(b[1], 3)}`, bold(r() <= e ? 'pink' : 'green')); l(214, r() <= e ? 'r cannot stay the same' : can() ? 'the ship can do this' : 'faster than light: impossible', bold(can() ? 'green' : 'pink')); l(238, `${r() > e && r() < 2 ? 'here everything turns along' : w() === 0 ? 'the ship rests' : w() < 0 ? 'the ship turns against the hole' : 'the ship turns with the hole'}`);
      }
      const start = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => () => [x, y, z].forEach((v, i) => { s[i].value = v; });
      const goals = fig.goals({
        state: () => [a(), r(), w()],
        targets: [
          { goal: 'Take the spin $0.9$. Let the ship circle against the rotation of the hole.', setup: start(9, 5, 0), check: () => (a() !== 0.9 ? 'this is another spin.' : w() >= 0 ? 'the angular speed is not negative.' : can() || 'the ship cannot do this here.'), hint: 'Go farther away from the hole.', why: 'Outside of $r=2$ all three are possible: to rest, to turn with the hole and to turn against it. But the limits are not symmetric. The hole drags everything along.' },
          { goal: 'Take the spin $0.9$ and stay at $r=1.75$, outside of the horizon.', setup: start(9, 8, 0), check: () => (a() !== 0.9 ? 'this is another spin.' : r() !== 1.75 ? 'this is another distance.' : can() || 'the ship cannot have this angular speed.'), hint: 'The yellow point must lie in the green region.', why: 'The ship can keep its distance, but it must turn with the hole. From here it can still leave.' },
          { goal: 'Take some spin. Find a place between the horizon and $r=2$ where the ship can rest.', setup: start(6, 7, 1), impossible: true, check: () => (r() <= edge() || r() >= 2 ? 'the ship is not in this region.' : w() !== 0 ? 'the ship does not rest.' : can() || 'both light rays turn with the hole here, so rest is impossible.'), why: 'For $r\\lt2$ the number $1-\\frac2r$ is negative. A clock at rest would show the time with $d\\tau^2=(1-\\frac2r)dt^2\\lt0$. This is not possible, for any spin.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The size of the universe.
  cosmos: {
    height: 324,
    desc: 'The time to the right, the size of the universe upwards. The yellow point is today. The dashed line is a universe that has always expanded at the speed of today.',
    draw(fig) {
      const C = plot(fig, 290, 118, 540, 210, [-1.6, 4], [0, 3], 30, 14), M = new Map(), s = ['m', 'l'].map((k, i) => fig.control(`co-${k}`, [10, 0][i])), o = ['m', 'l'].map((k) => fig.control(`co-${k}-v`)), m = () => +s[0].value / 10, l = () => +s[1].value / 10, change = () => { goals.update(); draw(); }; for (const i of s) i.addEventListener('input', change);
      const h = () => /** @type {ReturnType<typeof history>} */ (memo(M, `${m()} ${l()}`, () => history(m(), l()))), q = () => l() - m() / 2;
      function draw() {
        fig.clear(); o[0].textContent = num(m()); o[1].textContent = num(l()); C.frame([], [1, 2]); C.path([[-1, 0], [2, 3]], { stroke: paint('mute'), 'stroke-width': 1.5, 'stroke-dasharray': '5 5' }); C.path(h().zs, { stroke: paint('blue'), 'stroke-width': 3 }); C.dot([0, 1], 7, paint('yellow'));
        C.names('time', 'size', [1, 2]); C.small([0, 0], 'today', 0, -7); const { age, end } = h(), k = 1 - m() - l();
        fig.write(290, 258, `${age === Infinity ? 'no beginning' : `age today: ${num(age, 3)}`}, ${end === Infinity ? 'it expands for ever' : `it ends at the time ${num(end)}`}`, mid('blue')); fig.write(290, 282, near(q(), 0) ? 'today: the speed stays the same' : q() > 0 ? 'today: the expansion gets faster' : 'today: the expansion gets slower', mid(q() > 1e-9 ? 'green' : 'pink')); fig.write(290, 306, `space: ${near(k, 0) ? 'flat' : k > 0 ? 'curved like a saddle' : 'curved like a sphere'}`, mid('ink'));
      }
      const start = (/** @type {number} */ x, /** @type {number} */ y) => () => { s[0].value = x; s[1].value = y; };
      const goals = fig.goals({
        state: () => [m(), l()],
        targets: [
          { goal: 'Find a universe that will end: its size becomes $0$ again.', setup: start(10, 0), check: () => h().end < Infinity || 'it expands for ever.', hint: 'Take more matter.', why: 'With much matter the expansion stops, and everything falls together. Without dark energy this happens exactly if $\\Omega_m\\gt1$.' },
          { goal: 'Take $\\Omega_m=0.3$, as we measure it. Find a flat space, and look at its age.', setup: start(3, 0), check: () => (m() !== 0.3 ? 'this is another amount of matter.' : near(l(), 0.7) || 'the space is not flat.'), hint: 'Flat means $\\Omega_m+\\Omega_\\Lambda=1$.', why: 'The age is $0.964\\cdot\\frac1H$, about $13.8$ billion years. The expansion gets faster today. This is our universe, as far as we know.' },
          { goal: 'Take $\\Omega_\\Lambda=0$ and some matter, and let the expansion get faster today.', setup: start(6, 0), impossible: true, check: () => (l() !== 0 ? '$\\Omega_\\Lambda$ is not $0$.' : m() === 0 ? 'there is no matter.' : q() > 0 || 'the expansion gets slower.'), why: 'Matter without pressure pulls, so $\\ddot a\\lt0$. When the opposite was measured in 1998, something else was needed. It is called dark energy.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A ring of balls in a gravitational wave.
  wave: {
    height: 290, last: 238,
    desc: 'A ring of twelve balls. The dashed circle is its shape without a wave. The wave comes from behind the picture and makes the ring longer in one direction and shorter in the direction at a right angle to it.',
    draw(fig) {
      const V = view(fig, 145, 140, 84, [0, 0], 1.5), s = ['p', 'c'].map((k, i) => fig.control(`wv-${k}`, [4, 0][i])), o = ['p', 'c'].map((k) => fig.control(`wv-${k}-v`)), p = () => +s[0].value / 10, c = () => +s[1].value / 10, change = () => { goals.update(); draw(); }; for (const i of s) i.addEventListener('input', change);
      const deg = () => { const t = ring(p(), c()).turn; return t < 0 ? t + 180 : t; };
      function draw() {
        fig.clear(); o[0].textContent = num(p()); o[1].textContent = num(c()); V.frame(9); const f = (/** @type {number} */ t) => /** @type {Pt} */ ([(1 + p() / 2) * Math.cos(t) + (c() / 2) * Math.sin(t), (c() / 2) * Math.cos(t) + (1 - p() / 2) * Math.sin(t)]), { size } = ring(p(), c());
        V.path(curve(0, 2 * Math.PI, (t) => [Math.cos(t), Math.sin(t)], 90), { stroke: paint('mute'), 'stroke-width': 1.5, 'stroke-dasharray': '4 5' }); V.region(curve(0, 2 * Math.PI, f, 90), { fill: wash('blue', 12), stroke: paint('blue'), 'stroke-width': 1.5 });
        if (size > 1e-9) { const t = (deg() * Math.PI) / 180, k = 1 + size; V.path([[-k * Math.cos(t), -k * Math.sin(t)], [k * Math.cos(t), k * Math.sin(t)]], { stroke: paint('green'), 'stroke-width': 2, 'stroke-dasharray': '6 4' }); }
        for (let i = 0; i < 12; i++) V.dot(f((i * Math.PI) / 6), 5, 'blue');
        const l = lines(fig, 312); l(46, size > 1e-9 ? `longest at ${num(deg(), 1)}°: ${num(1 + size)}` : 'no wave: a circle', bold('green')); l(70, `shortest: ${num(1 - size)}`); l(118, 'area divided by π:'); l(142, num(1 - size * size, 3), bold('blue')); l(190, 'a detector with arms along x, y:'); l(214, `length x − length y = ${num(p())}`, bold('yellow')); l(238, Math.abs(p()) < 1e-9 && size > 0 ? 'it does not notice the wave' : size > 0 ? 'it notices the wave' : 'there is nothing to notice', bold('yellow'));
      }
      const start = (/** @type {number} */ x, /** @type {number} */ y) => () => { s[0].value = x; s[1].value = y; };
      const goals = fig.goals({
        state: () => [p(), c()],
        targets: [
          { goal: 'Find a wave that the detector does not notice.', setup: start(4, 0), check: () => (p() === 0 && c() === 0 ? 'there is no wave.' : p() === 0 || `the difference of the arms is $${tex(p())}$.`), hint: 'Both arms must keep the same length. Use the other number.', why: 'This wave stretches along the diagonal. Both arms then have the same length. So several detectors with other directions are needed, and there are some in the USA, in Italy and in Japan.' },
          { goal: 'Make the ring longest at $22.5^\\circ$.', setup: start(4, 0), check: () => (p() === 0 && c() === 0 ? 'there is no wave.' : near(deg(), 22.5, 1e-6) || `it is longest at $${tex(deg(), 1)}^\\circ$.`), hint: 'This is half of $45^\\circ$. Mix both numbers.', why: 'If both numbers are equal, the angle is in the middle. In general it is half of the angle of the point $(h_+,h_\\times)$. If we turn the wave by $180^\\circ$, it looks the same.' },
          { goal: 'Make the ring longer in all directions.', setup: start(1, 1), impossible: true, check: () => ring(p(), c()).size < 0 || 'it does not get longer in all directions.', why: 'The wave runs through empty space, so the sum of the tides is $0$, as in section 2. If one direction gets longer, another one gets shorter.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};

/** The value stored for a key, computed the first time. @template T @param {Map<string, T>} m @param {string} k @param {() => T} f @returns {T} */
function memo(m, k, f) { let v = m.get(k); if (v === undefined) { if (m.size > 80) m.clear(); v = f(); m.set(k, v); } return v; }
