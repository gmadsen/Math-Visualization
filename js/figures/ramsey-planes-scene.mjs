// ABOUTME: The figures of the Ramsey theory page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/ramsey-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { complete, round } from './graph-kit.mjs';
import { THICK, corners, mid, onWash, paint, wash } from './plane-kit.mjs';
import { circle } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The triangles in one colour. `red` holds the red edges as "ij" with i < j. @param {number} n @param {string[]} red */
export function triangles(n, red) {
  const c = (/** @type {number} */ i, /** @type {number} */ j) => red.includes(`${i}${j}`), T = /** @type {number[][]} */ ([]);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) if (c(i, j) === c(j, k) && c(i, j) === c(i, k)) T.push([i, j, k]);
  return T;
}

/** For the pair (s, t): how many red neighbours are enough, and how many blue ones. @type {Record<string, { s: number, t: number, red: number, blue: number }>} */
export const PAIRS = { a: { s: 3, t: 4, red: 4, blue: 6 }, b: { s: 4, t: 4, red: 9, blue: 9 }, c: { s: 3, t: 5, red: 5, blue: 9 } };

/** The largest set of points on a circle of n, with the point 0, in which all distances are in D (or none is). @param {number} n @param {number[]} D @param {boolean} inside */
export function group(n, D, inside) {
  let best = [0]; const ok = (/** @type {number} */ i, /** @type {number} */ j) => D.includes(Math.min(j - i, n - j + i)) === inside;
  const go = (/** @type {number[]} */ c, /** @type {number} */ from) => { if (c.length > best.length) best = c; for (let i = from; i < n; i++) if (c.every((x) => ok(x, i))) go([...c, i], i + 1); };
  go([0], 1); return best;
}

const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31];
/** Two rules that colour the pairs of numbers: which pairs are red. @type {Record<string, { s: string, red: (i: number, j: number) => boolean }>} */
export const RULES = {
  digits: { s: 'red: equally many binary digits', red: (i, j) => Math.floor(Math.log2(i)) === Math.floor(Math.log2(j)) },
  prime: { s: 'red: the sum is a prime number', red: (i, j) => PRIMES.includes(i + j) },
};

/** The progressions with three terms in one colour among 1, …, n. @param {boolean[]} c whether i + 1 is red */
export const progressions = (c) => c.flatMap((x, i) => c.flatMap((_, d) => (d && i + 2 * d < c.length && c[i + d] === x && c[i + 2 * d] === x ? [[i, i + d, i + 2 * d]] : [])));

/** The lines in the square of all words with two letters from 1 to t, as positions row · t + column. @param {number} t */
export const lines = (t) => { const N = Array.from({ length: t }, (_, i) => i); return [...N.map((r) => N.map((c) => r * t + c)), ...N.map((c) => N.map((r) => r * t + c)), N.map((i) => i * t + i)]; };
/** The lines in one colour. @param {number} t @param {boolean[]} c */
export const full = (t, c) => lines(t).filter((L) => L.every((x) => c[x] === c[L[0]]));

const many = (/** @type {number} */ k, /** @type {string} */ s) => `${k} ${s}${k === 1 ? '' : 's'}`;
const RED = 'pink', tone = (/** @type {boolean} */ r) => (r ? RED : 'blue');
/** Points of a flat arch from a to b. @param {number} a @param {number} b @param {number} y @param {number} h @returns {Pt[]} */
const arch = (a, b, y, h) => Array.from({ length: 21 }, (_, i) => { const t = (Math.PI * i) / 20; return /** @type {Pt} */ ([(a + b) / 2 - ((b - a) / 2) * Math.cos(t), y + h * Math.sin(t)]); });

const RIM = ['01', '12', '23', '34', '04'];

export const FIGURES = {
  // Two colours on the edges of K5 and K6.
  six: {
    height: 420,
    desc: 'Five or six points on a circle, all joined. Red lines are solid, blue lines are dashed. The first triangle in one colour is filled.',
    draw(fig) {
      const P = fig.plane(290, 160, 68, 3, 2.25, true); let n = 5, red = complete([0, 1, 2, 3, 4]).map((e) => e.join('')), pick = -1;
      const b = fig.choice('si-n', () => String(n), (/** @type {string} */ v) => { n = +v; pick = -1; red = red.filter((e) => +e[1] < n); change(); }), change = () => { goals.update(); draw(); }, T = () => triangles(n, red);
      function draw() {
        fig.clear(); const at = round(n, 1.8), t = T(); if (t.length) P.path(t[0].map((i) => at[i]), { close: 1, stroke: 'none', fill: wash('yellow', 30) });
        for (const [i, j] of complete(at.map((_, i) => i))) { const r = red.includes(`${i}${j}`); P.path([at[i], at[j]], { stroke: paint(tone(r)), 'stroke-width': 3, ...(r ? {} : { 'stroke-dasharray': '7 5' }) }); }
        at.forEach((z, i) => { P.dot(z, 14, 'var(--panel)'); P.dot(z, 14, i === pick ? wash('yellow', 30) : 'var(--inset)', { stroke: paint(i === pick ? 'yellow' : 'mute'), 'stroke-width': i === pick ? 4 : 2 }); P.text(z, String(i + 1), { ...THICK, 'font-size': 14 }, 0, 5); P.tap(`v${i + 1}`, `the point ${i + 1}`, i === pick, circle(z, 0.45, 16), () => { if (pick < 0) pick = i; else { if (pick !== i) { const e = [Math.min(i, pick), Math.max(i, pick)].join(''); red = red.includes(e) ? red.filter((x) => x !== e) : [...red, e].sort(); } pick = -1; } change(); }); });
        fig.write(290, 344, t.length ? `${many(t.length, 'triangle')} in one colour` : 'no triangle in one colour', { ...THICK, ...mid(t.length ? 'yellow' : 'green') }); fig.write(290, 372, `${red.length} red and ${(n * (n - 1)) / 2 - red.length} blue lines`, THICK); fig.write(290, 400, pick < 0 ? 'tap two points: their line changes' : `point ${pick + 1}: now tap the other end`, mid('mute')); b();
      }
      const setup = (/** @type {number} */ k, /** @type {string[]} */ r) => () => { n = k; red = r; pick = -1; }, now = () => { const t = T().length; return `there ${t === 1 ? 'is' : 'are'} $${t}$ triangle${t === 1 ? '' : 's'} in one colour.`; }, need = (/** @type {number} */ k) => n === k || `take $${k}$ points.`;
      const goals = fig.goals({
        state: () => [n, red],
        targets: [
          { goal: 'Colour the lines between $5$ points so that no triangle has one colour.', setup: setup(5, complete([0, 1, 2, 3, 4]).map((e) => e.join(''))), check: () => (n !== 5 ? need(5) : !T().length || now()), hint: 'At each point there should be two red and two blue lines.', why: 'The red lines form one round trip through all five points, and so do the blue ones. Neither contains a triangle. This is the only way, up to the names of the points.' },
          { goal: 'Do the same with $6$ points.', setup: setup(6, [...RIM, '05', '15', '25', '35', '45']), impossible: true, check: () => (n !== 6 ? need(6) : now()), why: 'Whatever you do, some triangle gets one colour. The proof is below: look at three lines of the same colour at one point.' },
          { goal: 'Colour the lines between $6$ points so that exactly two triangles have one colour.', setup: setup(6, [...RIM, '05', '15', '25', '35', '45']), check: () => (n !== 6 ? need(6) : T().length === 2 || now()), hint: 'Change lines at the point $6$, so that it has two or three red ones.', why: 'With six points there are always at least two such triangles, not only one (Goodman 1959). So this is the best that one can do.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // One point and its neighbours in two colours.
  split: {
    height: 400,
    desc: 'One point on the left. A box above on the right holds the points that are joined to it by a red line, a box below those with a blue line. A box is yellow if it has enough points for the proof.',
    draw(fig) {
      const P = fig.plane(290, 145, 74, 3.65, 1.9, true), N = fig.control('sp-n', 8), Q = fig.control('sp-r', 5); let k = 'a', n = 8, r = 5;
      const c = fig.choice('sp-k', () => k, (/** @type {string} */ v) => { k = v; change(); }), change = () => { goals.update(); draw(); }, state = () => { const q = PAIRS[k], b = n - 1 - r; return { q, b, red: r >= q.red, blue: b >= q.blue }; };
      N.addEventListener('input', () => { n = +N.value; r = Math.min(r, n - 1); change(); }); Q.addEventListener('input', () => { r = Math.min(+Q.value, n - 1); change(); });
      function draw() {
        fig.clear(); N.value = String(n); Q.value = String(r); fig.control('sp-n-v').textContent = String(n); fig.control('sp-r-v').textContent = String(r); const { q, b, red, blue } = state(), v = /** @type {Pt} */ ([-3.1, 0]);
        for (const [m, y, need, ok, col] of /** @type {[number, number, number, boolean, string][]} */ ([[r, 0.95, q.red, red, RED], [b, -0.95, q.blue, blue, 'blue']])) {
          P.path(corners(-1.75, y - 0.75, 5.2, 1.5), { close: 1, stroke: paint(ok ? 'yellow' : 'line'), 'stroke-width': ok ? 3 : 1.5, fill: 'none' });
          for (let i = 0; i < m; i++) { const z = /** @type {Pt} */ ([-1.35 + 0.55 * (i % 9), y - 0.1 - 0.42 * Math.floor(i / 9)]); P.path([v, z], { stroke: paint(col), 'stroke-width': 1.3, ...(col === 'blue' ? { 'stroke-dasharray': '6 4' } : {}) }); P.dot(z, 5, paint(col)); }
          P.path(corners(-1.7, y + 0.2, 5.1, 0.5), { close: 1, stroke: 'none', fill: paint('panel') }); P.text([0.85, y + 0.44], `${m} ${col === RED ? 'red' : 'blue'} ${m === 1 ? 'line' : 'lines'}, enough: ${need}`, { ...THICK, 'font-size': 14, ...mid(col) }, 0, 5);
        }
        P.dot(v, 12, 'var(--panel)'); P.dot(v, 12, wash('mute', 25), { stroke: paint('ink'), 'stroke-width': 2 });
        fig.write(290, 322, red || blue ? 'the proof works for this point' : 'the proof does not work here', { ...THICK, ...mid(red || blue ? 'yellow' : 'green') }); fig.write(290, 350, `wanted: red ${q.s} or blue ${q.t}`, THICK); fig.write(290, 378, `${n} points, one of them on the left`, mid('mute')); c();
      }
      const setup = (/** @type {string} */ a, /** @type {number} */ m, /** @type {number} */ x) => () => { k = a; n = m; r = x; }, out = () => { const s = state(); return !s.red && !s.blue; }, now = () => { const s = state(); return s.red ? 'there are enough red lines.' : s.blue ? 'there are enough blue lines.' : 'neither box has enough points.'; };
      const goals = fig.goals({
        state: () => [k, n, r],
        targets: [
          { goal: 'Take $R(3,4)$ and $10$ points. Choose the number of red lines so that neither box has enough points.', setup: setup('a', 10, 5), impossible: true, check: () => (k !== 'a' ? 'choose $R(3,4)$.' : n !== 10 ? 'take $10$ points.' : now()), why: 'At most $3$ red and at most $5$ blue lines are $8$ together, but there are $9$. So the proof always works, and $R(3,4)\\le10$.' },
          { goal: 'Take $R(3,4)$ and $9$ points. Choose the number of red lines so that neither box has enough points.', setup: setup('a', 9, 5), check: () => (k !== 'a' ? 'choose $R(3,4)$.' : n !== 9 ? 'take $9$ points.' : out() || now()), hint: 'How many red lines are allowed, and how many blue ones?', why: 'Only $3$ red and $5$ blue lines are left. This can happen at one point, but not at all nine: each red line has two ends, so the numbers of red lines at the points have an even sum, and $9\\cdot3=27$ is odd. So even $R(3,4)\\le9$.' },
          { goal: 'Take $R(4,4)$. Find the largest number of points for which neither box has enough points.', setup: setup('b', 12, 5), check: () => (k !== 'b' ? 'choose $R(4,4)$.' : !out() ? now() : n === 17 || 'there is a larger number.'), hint: 'Each box may have $8$ points.', why: 'With $17$ points this works, with $18$ not. So $R(4,4)\\le18$. In the next section we will see that $17$ points are really possible.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Colourings by distances on a circle.
  distances: {
    height: 480,
    desc: 'Points on a circle, all joined. The colour of a line depends only on the distance of its ends along the circle. Below there is a box for each distance; red distances are filled. The largest red and the largest blue group are drawn thick.',
    draw(fig) {
      const P = fig.plane(290, 190, 74, 3.65, 2.5, true); let n = 8, D = [1];
      const b = fig.choice('di-n', () => String(n), (/** @type {string} */ v) => { n = +v; D = [1]; change(); }), change = () => { goals.update(); draw(); }, size = (/** @type {boolean} */ red) => group(n, D, red).length;
      function draw() {
        fig.clear(); const at = round(n, 1.72, [0, 0.62]), H = Math.floor(n / 2), R = group(n, D, true), B = group(n, D, false);
        for (const [i, j] of complete(at.map((_, i) => i))) { const r = D.includes(Math.min(j - i, n - j + i)), hot = (r ? R : B).includes(i) && (r ? R : B).includes(j); P.path([at[i], at[j]], { stroke: paint(tone(r)), 'stroke-width': hot ? 4.5 : n > 9 ? 0.8 : 1.4, ...(r ? {} : { 'stroke-dasharray': hot ? '8 4' : '5 4' }) }); }
        at.forEach((z) => P.dot(z, 5, paint('ink'))); P.text([-3.55, 2.2], 'red distances:', { 'text-anchor': 'start', 'font-size': 13, ...mid(RED) }, 0, 0);
        for (let d = 1; d <= H; d++) { const on = D.includes(d), x = (d - (H + 1) / 2) * 0.86, box = corners(x - 0.38, -2.2, 0.76, 0.62); P.path(box, { close: 1, stroke: paint(on ? RED : 'line'), 'stroke-width': on ? 3 : 1.5, fill: on ? wash(RED, 20) : 'var(--inset)' }); P.text([x, -1.89], String(d), { ...THICK, 'font-size': 15, ...(on ? onWash(RED) : mid('mute')) }, 0, 5); P.tap(`d${d}`, `distance ${d}`, on, box, () => { D = on ? D.filter((e) => e !== d) : [...D, d].sort((p, q) => p - q); change(); }); }
        fig.write(290, 404, `largest red group: ${R.length} points`, { ...THICK, ...mid(RED) }); fig.write(290, 432, `largest blue group: ${B.length} points`, { ...THICK, ...mid('blue') }); fig.write(290, 460, `${n} points on the circle`, mid('mute')); b();
      }
      const setup = (/** @type {number} */ m) => () => { n = m; D = [1]; }, now = () => `the largest groups have $${size(true)}$ (red) and $${size(false)}$ (blue) points.`;
      const goals = fig.goals({
        state: () => [n, D],
        targets: [
          { goal: 'With $8$ points: no red group of $3$ and no blue group of $4$.', setup: setup(8), check: () => (n !== 8 ? 'take $8$ points.' : (size(true) < 3 && size(false) < 4) || now()), hint: 'Two red distances are enough. One of them is $4$.', why: 'So $8$ points do not suffice, and $R(3,4)\\gt8$. With the last section we get $R(3,4)=9$.' },
          { goal: 'With $17$ points: no group of $4$, neither red nor blue.', setup: setup(17), check: () => (n !== 17 ? 'take $17$ points.' : (size(true) < 4 && size(false) < 4) || now()), hint: 'Begin with $1$ and double: each distance is twice the one before.', why: 'So $R(4,4)\\gt17$, and with the last section $R(4,4)=18$. The distances $1,2,4,8$ have a meaning: up to the sign, they are the square numbers modulo $17$.' },
          { goal: 'With $9$ points: no red group of $3$ and no blue group of $4$.', setup: setup(9), impossible: true, check: () => (n !== 9 ? 'take $9$ points.' : now()), why: 'Since $R(3,4)\\le9$, no colouring of these lines does it, not even one without a pattern.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Sets in which all pairs have one colour.
  pairs: {
    height: 380,
    desc: 'The numbers 1 to 16 in two rows. Chosen numbers are yellow. Pairs of chosen numbers are joined by a red solid line or a blue dashed line, according to the rule.',
    draw(fig) {
      const P = fig.plane(290, 142, 74, 3.65, 1.85, true), at = Array.from({ length: 16 }, (_, i) => /** @type {Pt} */ ([-2.98 + 0.85 * (i % 8), i < 8 ? 1.05 : -1.05])); let k = 'digits', S = [2, 3];
      const b = fig.choice('pa-r', () => k, (/** @type {string} */ v) => { k = v; change(); }), change = () => { goals.update(); draw(); }, all = () => S.flatMap((x, i) => S.slice(i + 1).map((y) => /** @type {Pt} */ ([x, y]))), count = () => { const r = all().filter(([x, y]) => RULES[k].red(x, y)).length; return [r, all().length - r]; };
      function draw() {
        fig.clear(); for (const [x, y] of all()) { const r = RULES[k].red(x, y), p = at[x - 1], q = at[y - 1], same = p[1] === q[1], up = p[1] > 0 ? -1 : 1; P.path(same ? arch(p[0], q[0], p[1], up * Math.min(0.85, 0.24 * (q[0] - p[0]))) : [p, q], { stroke: paint(tone(r)), 'stroke-width': 2, ...(r ? {} : { 'stroke-dasharray': '6 4' }) }); }
        at.forEach((z, i) => { const x = i + 1, on = S.includes(x); P.dot(z, 13, 'var(--panel)'); P.dot(z, 13, on ? wash('yellow', 30) : 'var(--inset)', { stroke: paint(on ? 'yellow' : 'mute'), 'stroke-width': on ? 3 : 1.2 }); P.text(z, String(x), { 'font-size': 14, ...(on ? { ...THICK, ...onWash('yellow') } : mid('mute')) }, 0, 5); P.tap(`n${x}`, `the number ${x}`, on, circle(z, 0.41, 16), () => { S = on ? S.filter((y) => y !== x) : [...S, x].sort((p, q) => p - q); change(); }); });
        const [r, u] = count(), one = !r || !u; fig.write(290, 304, S.length < 2 ? 'choose at least two numbers' : one ? `all pairs are ${r ? 'red' : 'blue'}` : `${r} red and ${u} blue pairs`, { ...THICK, ...mid(one && S.length > 1 ? 'green' : 'yellow') }); fig.write(290, 332, `${many(S.length, 'number')} chosen`, THICK); fig.write(290, 360, RULES[k].s, mid('mute')); b();
      }
      const setup = (/** @type {string} */ v, /** @type {number[]} */ s) => () => { k = v; S = s; }, now = () => { const [r, u] = count(); return `$${S.length}$ number${S.length === 1 ? ' is' : 's are'} chosen, with $${r}$ red and $${u}$ blue pair${u === 1 ? '' : 's'}.`; }, rule = (/** @type {string} */ v) => k === v || (v === 'prime' ? 'choose the rule with the sum.' : 'choose the rule with the digits.');
      const goals = fig.goals({
        state: () => [k, S],
        targets: [
          { goal: 'With the rule about digits, choose five numbers such that all pairs are blue.', setup: setup('digits', [2, 3]), check: () => (k !== 'digits' ? rule('digits') : (S.length === 5 && !count()[0]) || now()), hint: 'The binary numbers with one digit: $1$. With two: $2,3$. With three: $4,5,6,7$.', why: 'We take one number with each number of digits. In all of $\\mathbb N$ this goes on forever, for example with $1,2,4,8,16,32,\\dots$' },
          { goal: 'With the rule about digits, choose nine numbers such that all pairs are red.', setup: setup('digits', [4, 5]), impossible: true, check: () => (k !== 'digits' ? rule('digits') : now()), why: 'They would all have equally many digits, and here at most eight numbers do, namely $8,\\dots,15$. Among larger numbers there are larger red sets, but none is infinite.' },
          { goal: 'With the rule about sums, choose seven numbers such that all pairs are blue.', setup: setup('prime', [1, 2, 3]), check: () => (k !== 'prime' ? rule('prime') : (S.length === 7 && !count()[0]) || now()), hint: 'Which sums are certainly not prime?', why: 'The sum of two different even numbers is even and larger than $2$, so it is not prime. The even numbers are an infinite set in one colour, and the odd ones too.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Progressions with three terms.
  progress: {
    height: 320,
    desc: 'The numbers from 1 to 8 or 9 in a row, each red or blue. Arches join the first progression with three terms in one colour.',
    draw(fig) {
      const P = fig.plane(290, 105, 74, 3.65, 1.35, true); let c = Array(8).fill(true);
      const b = fig.choice('pr-n', () => String(c.length), (/** @type {string} */ v) => { c = Array.from({ length: +v }, (_, i) => c[i] ?? true); change(); }), change = () => { goals.update(); draw(); }, L = () => progressions(c);
      function draw() {
        fig.clear(); const x = (/** @type {number} */ i) => (i - (c.length - 1) / 2) * 0.8, l = L(), first = l[0] ?? [];
        first.slice(1).forEach((q, i) => P.path(arch(x(first[i]), x(q), 0, 0.3 + 0.24 * (q - first[i])), { stroke: paint('yellow'), 'stroke-width': 3 }));
        c.forEach((r, i) => { const z = /** @type {Pt} */ ([x(i), 0]); P.dot(z, 14, 'var(--panel)'); P.dot(z, 14, wash(tone(r), 26), { stroke: paint(first.includes(i) ? 'yellow' : tone(r)), 'stroke-width': first.includes(i) ? 4 : 2, ...(r ? {} : { 'stroke-dasharray': '5 3' }) }); P.text(z, String(i + 1), { ...THICK, 'font-size': 15, ...onWash(tone(r)) }, 0, 5); P.text([z[0], -0.62], r ? 'red' : 'blue', { 'font-size': 12, ...mid(tone(r)) }, 0, 5); P.tap(`n${i + 1}`, `the number ${i + 1}, ${r ? 'red' : 'blue'}`, r, circle(z, 0.4, 16), () => { c = c.map((y, j) => (j === i ? !y : y)); change(); }); });
        fig.write(290, 240, l.length ? `${many(l.length, 'progression')} in one colour` : 'no progression in one colour', { ...THICK, ...mid(l.length ? 'yellow' : 'green') }); fig.write(290, 268, l.length ? `the first one: ${first.map((i) => i + 1).join(', ')}` : 'all three terms never agree', THICK); fig.write(290, 298, 'tap a number to change its colour', mid('mute')); b();
      }
      const setup = (/** @type {number} */ n) => () => { c = Array(n).fill(true); }, now = () => { const n = L().length; return `there ${n === 1 ? 'is' : 'are'} $${n}$ progression${n === 1 ? '' : 's'} in one colour.`; }, need = (/** @type {number} */ n) => `take the numbers up to $${n}$.`;
      const goals = fig.goals({
        state: () => c,
        targets: [
          { goal: 'Colour $1,\\dots,8$ so that no progression with three terms has one colour.', setup: setup(8), check: () => (c.length !== 8 ? need(8) : !L().length || now()), hint: 'Try pairs of neighbours in the same colour.', why: 'For example red, red, blue, blue, red, red, blue, blue. So $8$ numbers are not enough to force a progression.' },
          { goal: 'Colour $1,\\dots,9$ so that exactly one progression with three terms has one colour.', setup: setup(9), check: () => (c.length !== 9 ? need(9) : L().length === 1 || now()), hint: 'Begin with a solution for $8$ numbers and look what the $9$ does.', why: 'One is the smallest possible number, as the last goal shows. Each colouring of $1,\\dots,8$ without a progression gets at least one from the $9$, whatever its colour is.' },
          { goal: 'Colour $1,\\dots,9$ so that no progression with three terms has one colour.', setup: setup(9), impossible: true, check: () => (c.length !== 9 ? need(9) : now()), why: 'If $4$ and $6$ are both red, then $2$, $5$ and $8$ must be blue, but $2,5,8$ is a progression. The other cases end in a similar way. So $9$ numbers always contain one.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Lines in a square of words.
  words: {
    height: 440,
    desc: 'A square of words with two letters. In each cell stands the word, and below it the number that belongs to it. Each cell is red or blue. Lines in one colour are drawn in yellow.',
    draw(fig) {
      const P = fig.plane(290, 170, 74, 3, 2.25, true); let t = 3, c = Array(9).fill(true);
      const b = fig.choice('wo-t', () => String(t), (/** @type {string} */ v) => { t = +v; c = Array(t * t).fill(true); change(); }), change = () => { goals.update(); draw(); }, L = () => full(t, c);
      function draw() {
        fig.clear(); const w = 1.4, at = (/** @type {number} */ i) => /** @type {Pt} */ ([(i % t - (t - 1) / 2) * w, ((t - 1) / 2 - Math.floor(i / t)) * w]), l = L();
        c.forEach((r, i) => { const z = at(i), box = corners(z[0] - 0.62, z[1] - 0.62, 1.24, 1.24); P.path(box, { close: 1, stroke: paint(tone(r)), 'stroke-width': 2.5, fill: wash(tone(r), 18), ...(r ? {} : { 'stroke-dasharray': '6 4' }) }); });
        for (const x of l) P.path([at(x[0]), at(x[x.length - 1])], { stroke: paint('yellow'), 'stroke-width': 4 });
        c.forEach((r, i) => { const z = at(i), box = corners(z[0] - 0.62, z[1] - 0.62, 1.24, 1.24); P.text(z, `${Math.floor(i / t) + 1}${(i % t) + 1}`, { ...THICK, 'font-size': 17, ...onWash(tone(r)), stroke: paint('panel'), 'stroke-width': 8, 'paint-order': 'stroke' }, 0, 0); P.text(z, `${i + 1}`, { 'font-size': 13, ...mid('mute'), stroke: paint('panel'), 'stroke-width': 8, 'paint-order': 'stroke' }, 0, 17); P.tap(`w${i + 1}`, `the word ${Math.floor(i / t) + 1}${(i % t) + 1}, ${r ? 'red' : 'blue'}`, r, box, () => { c = c.map((y, j) => (j === i ? !y : y)); change(); }); });
        fig.write(290, 360, l.length ? `${many(l.length, 'line')} in one colour` : 'no line in one colour', { ...THICK, ...mid(l.length ? 'yellow' : 'green') }); fig.write(290, 390, `${lines(t).length} lines in all`, THICK); fig.write(290, 420, 'red: solid border, blue: dashed', mid('mute')); b();
      }
      const setup = (/** @type {number} */ s) => () => { t = s; c = Array(s * s).fill(true); }, now = () => { const n = L().length; return `$${n}$ line${n === 1 ? ' has' : 's have'} one colour.`; }, need = (/** @type {number} */ s) => `take ${s === 2 ? 'two' : 'three'} letters.`;
      const goals = fig.goals({
        state: () => c,
        targets: [
          { goal: 'With the letters $1,2,3$, colour the square so that no line has one colour.', setup: setup(3), check: () => (t !== 3 ? need(3) : !L().length || now()), hint: 'Each row and each column needs both colours, and also the diagonal from $11$ to $33$.', why: 'So words with two letters are not enough for an alphabet of three letters. Longer words are needed.' },
          { goal: 'With the letters $1,2,3$: $13$, $22$ and $31$ are red, and no line has one colour.', setup: setup(3), check: () => (t !== 3 ? need(3) : !c[2] || !c[4] || !c[6] ? '$13$, $22$ and $31$ must be red.' : !L().length || now()), hint: 'Colour one more cell in the diagonal from $11$ to $33$ blue, then look at the rows and columns.', why: 'These three words lie on the other diagonal, but they are not a line: one letter goes up while the other one goes down. Their numbers $3,5,7$ are a progression all the same.' },
          { goal: 'With the letters $1,2$, colour the square so that no line has one colour.', setup: setup(2), impossible: true, check: () => (t !== 2 ? need(2) : now()), why: 'Look at the words $11$, $12$ and $22$. Any two of them form a line. Two of the three have the same colour.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
