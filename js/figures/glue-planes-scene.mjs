// ABOUTME: The figures of the page on infinity-topoi: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/glue-planes.mjs for the live figures.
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
const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { while (b) [a, b] = [b, a % b]; return a; };
/** Points 0 … n − 1 glued along arrows: the number of pieces, and of independent loops in the space that we get. @param {number} n @param {[number, number][]} arrows */
export const glued = (n, arrows) => { const p = range(0, n - 1), root = (/** @type {number} */ x) => { while (p[x] !== x) x = p[x]; return x; }; for (const [a, b] of arrows) p[root(a)] = root(b); const pieces = p.filter((x, i) => x === i).length; return { pieces, loops: arrows.length - n + pieces }; };
/** Three charts with the shifts a = g₁₂, b = g₂₃, c = g₁₃ mod 3: the twist a + b − c, and how many renamings (h₁, h₂, h₃) make all shifts 0. @param {number} a @param {number} b @param {number} c */
export const charts = (a, b, c) => { let good = 0; for (const h of range(0, 2)) for (const i of range(0, 2)) for (const j of range(0, 2)) if ((a + i - h + 3) % 3 === 0 && (b + j - i + 3) % 3 === 0 && (c + j - h + 3) % 3 === 0) good += 1; return { twist: (a + b - c + 3) % 3, good }; };
/** The turns by multiples of 60° · 6/m act on the corners of a hexagon, its diagonals or its centre: orbits, size of a stabilizer, and the numbers of arrows. @param {number} size  6, 3 or 1 points @param {number} m  order of the group */
export const quotient = (size, m) => { const step = 6 / m, orbits = new Set(range(0, size - 1).map((x) => Math.min(...range(0, m - 1).map((k) => (x + k * step) % size)))).size, stab = range(0, m - 1).filter((k) => (k * step) % size === 0).length; return { orbits, stab, arrows: size * m, seen: size * (size / orbits), step }; };
/** Families over X = {1, 2} and Y = {1, 2, 3} with f(1) = f(2) = 1 and f(3) = 2: both sets of maps. @param {number} p @param {number} q  sizes of E @param {number} a @param {number} b @param {number} c  sizes of F */
export const adjoint = (p, q, a, b, c) => ({ up: a ** p * b ** p * c ** q, down: (a * b) ** p * c ** q });
/** Two caps, m strips that cover their overlap, and t of the m overlaps of strips: loops and hollows of the space that we get. @param {number} m @param {number} t */
export const caps = (m, t) => ({ loops: Math.max(0, m - 1 - t), hollows: t === m ? 1 : 0, chi: 2 - m + t });
/** The cycles of a permutation. @param {number[]} p */
export const cycles = (p) => { const seen = new Set(), out = /** @type {number[][]} */ ([]); p.forEach((_, i) => { const c = []; for (let j = i; !seen.has(j); j = p[j]) { seen.add(j); c.push(j); } if (c.length) out.push(c); }); return out; };
/** The roots of unity zⁿ = 1 under z ↦ zᵖ. @param {number} n @param {number} p */
export const frobenius = (n, p) => range(0, n - 1).map((k) => (k * p) % n);
export const fixed = (/** @type {number} */ n, /** @type {number} */ p) => gcd(n, p - 1);
export const PRIMES = [3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43];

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
  // What do we get if we glue points along arrows?
  recipe: {
    height: 300, last: 250,
    desc: 'Three points and four arrows between them.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const ON = /** @type {Set<string>} */ (new Set()), E = /** @type {Record<string, [number, number]>} */ ({ a: [0, 1], b: [1, 2], c: [0, 2], d: [0, 1] }); const change = () => { goals.update(); draw(); }; const X = () => glued(3, [...ON].map((k) => E[k]));
      fig.press('jt-e', (/** @type {string} */ v) => { if (ON.has(v)) ON.delete(v); else ON.add(v); change(); });
      function draw() {
        fig.clear(); frame(P, 142, 126); const V = /** @type {Pt[]} */ ([[-82, -60], [82, -60], [0, 76]]), bend = /** @type {Record<string, [number, number]>} */ ({ a: [0, -34], d: [0, 34], b: [22, 12], c: [-22, 12] });
        for (const k of Object.keys(E)) { const [p, q] = E[k].map((i) => V[i]), m = [(p[0] + q[0]) / 2 + 2 * bend[k][0], (p[1] + q[1]) / 2 + 2 * bend[k][1]], at = (/** @type {number} */ t) => /** @type {Pt} */ ([(1 - t) ** 2 * p[0] + 2 * t * (1 - t) * m[0] + t * t * q[0], (1 - t) ** 2 * p[1] + 2 * t * (1 - t) * m[1] + t * t * q[1]]), on = ON.has(k); P.path(range(0, 24).map((i) => at(i / 24)), { stroke: paint(on ? 'yellow' : 'line'), 'stroke-width': on ? 4 : 2, ...(on ? {} : { 'stroke-dasharray': '4 5' }) }); const z = at(0.5); ring(P, z, 11, { fill: on ? paint('yellow') : 'var(--inset)', stroke: paint(on ? 'yellow' : 'mute'), 'stroke-width': 1.5 }); P.text(z, k, { ...NUM, 'font-size': 14, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); }
        V.forEach((z) => P.dot(z, 9, paint('blue')));
        const l = lines(fig, 312), x = X(); l(48, 'result as a set:', START); l(70, pts(x.pieces, 'element'), bold('blue')); l(106, 'result as a space:', START); l(128, pts(x.pieces, 'piece'), bold('blue')); l(150, pts(x.loops, 'loop'), bold('yellow'));
      }
      const start = () => { ON.clear(); };
      const goals = fig.goals({
        state: () => [[...ON].sort().join()],
        targets: [
          { goal: 'Get one piece without a loop.', setup: start, check: () => (X().pieces > 1 ? `there are $${X().pieces}$ pieces.` : X().loops === 0 || 'there is a loop.'), why: 'Two arrows that connect all three points. We can shrink this space to a point.' },
          { goal: 'Get one element as a set, and a space with two loops.', setup: start, check: () => (X().pieces > 1 ? `there are $${X().pieces}$ elements.` : X().loops === 2 || `the number of loops is $${X().loops}$.`), why: 'All four arrows. The set is the same as for two arrows. Only the space remembers the other two.' },
          { goal: 'Use four arrows, and get a space without loops.', setup: start, impossible: true, check: () => (ON.size < 4 ? 'use all four arrows.' : X().loops === 0 || `the number of loops is $${X().loops}$.`), why: 'Two arrows are enough to connect everything. Each further one closes a loop. In general the number of loops is the number of arrows, minus the number of points, plus the number of pieces.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // When do local pieces fit together?
  charts: {
    height: 300, last: 250,
    desc: 'Three pieces and the shifts between them.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'd'; const A = slider(fig, 'jt-a', 0, () => change()), B = slider(fig, 'jt-b', 0, () => change()), C = slider(fig, 'jt-c', 1, () => change()); const change = () => { goals.update(); draw(); }; const X = () => charts(A.v, B.v, C.v), ok = () => k === 'r' || X().twist === 0;
      const seen1 = fig.choice('jt-k', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        seen1(); [A, B, C].forEach((s) => s.show(String(s.v))); fig.clear(); frame(P, 142, 126); const r1 = 94, r0 = k === 'r' ? 46 : 0, at = (/** @type {number} */ r, /** @type {number} */ d) => /** @type {Pt} */ ([r * Math.cos((d * Math.PI) / 180), r * Math.sin((d * Math.PI) / 180)]);
        [150, 270, 390].forEach((m, i) => { const arc = range(-36, 36).map((j) => j * 2); P.path([...arc.map((d) => at(r1, m + d)), ...(r0 ? arc.reverse().map((d) => at(r0, m + d)) : [/** @type {Pt} */ ([0, 0])])], { close: 1, fill: wash(['blue', 'green', 'violet'][i], 22), stroke: paint(['blue', 'green', 'violet'][i]), 'stroke-width': 1.5 }); P.text(at(72, m), String(i + 1), { ...NUM, 'font-size': 20, fill: 'var(--ink)' }, 0, 7); });
        [[-105, -54, `a=${A.v}`], [105, -54, `b=${B.v}`], [0, 109, `c=${C.v}`]].forEach(([x, y, t]) => P.text([+x, +y], String(t), { ...NUM, 'font-size': 14, fill: paint('yellow') }, 0, 5));
        if (k === 'd') { const good = ok(); P.dot([0, 0], 13, paint(good ? 'green' : 'pink')); P.text([0, 0], good ? '✓' : String(X().twist), { ...NUM, fill: 'var(--on-accent)' }, 0, 5); }
        const l = lines(fig, 312), x = X(); l(48, `a + b − c = ${x.twist} (mod 3)`, bold('yellow')); l(72, ok() ? 'the pieces fit together' : 'they do not fit in the middle', bold(ok() ? 'green' : 'pink')); l(108, 'renamings that make', START); l(128, `all shifts 0: ${x.good}`, BOLD);
      }
      const start = () => { k = 'd'; A.v = 0; B.v = 0; C.v = 1; };
      const goals = fig.goals({
        state: () => [k, A.v, B.v, C.v],
        targets: [
          { goal: 'Disk: take $a=1$ and $b=1$, and make the pieces fit.', setup: start, check: () => (k !== 'd' ? 'choose the disk.' : A.v !== 1 || B.v !== 1 ? 'take $a=1$ and $b=1$.' : ok() || 'they do not fit in the middle.'), why: '$c=2$. Going from piece $1$ to piece $3$ directly must be the same as going through piece $2$.' },
          { goal: 'Ring: take $c=0$, and make $a+b-c$ equal to $2$.', setup: start, check: () => (k !== 'r' ? 'choose the ring.' : C.v !== 0 ? 'take $c=0$.' : X().twist === 2 || `it is $${X().twist}$.`), why: 'For example $a=2$ and $b=0$. In the ring there is no common part of all three pieces, so nothing has to agree. If you walk around once, the labels are shifted.' },
          { goal: 'Ring: make $a+b-c$ equal to $1$, so that some renaming makes all shifts $0$.', setup: start, impossible: true, check: () => (k !== 'r' ? 'choose the ring.' : X().twist !== 1 ? `the sum is $${X().twist}$.` : X().good > 0 || 'no renaming does it.'), why: 'If we rename the labels in piece $2$ by $h$, then $a$ grows by $h$ and $b$ falls by $h$. So $a+b-c$ never changes. The ring has three different families, and the disk has one.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What does a quotient forget?
  quotient: {
    height: 300, last: 250,
    desc: 'A group turns a hexagon.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let p = 'd', g = '2'; const HUE = ['blue', 'green', 'pink', 'violet', 'orange', 'yellow', 'cyan', 'mute']; const change = () => { goals.update(); draw(); }; const N = () => ({ c: 6, d: 3, m: 1 }[p] ?? 6), M = () => +g, X = () => quotient(N(), M());
      const seen1 = fig.choice('jt-p', () => p, (/** @type {string} */ v) => { p = v; change(); }); const seen2 = fig.choice('jt-g', () => g, (/** @type {string} */ v) => { g = v; change(); });
      function draw() {
        seen1(); seen2(); fig.clear(); frame(P, 142, 126); const x = X(), V = range(0, 5).map((i) => /** @type {Pt} */ ([94 * Math.cos((Math.PI * i) / 3), 94 * Math.sin((Math.PI * i) / 3)])), of = (/** @type {number} */ i) => paint(HUE[i % x.orbits]);
        P.path(V, { close: 1, stroke: paint('line'), 'stroke-width': 2 });
        if (p === 'c') V.forEach((z, i) => P.dot(z, 12, of(i))); else if (p === 'd') range(0, 2).forEach((i) => P.path([V[i], V[i + 3]], { stroke: of(i), 'stroke-width': 6 })); else P.dot([0, 0], 13, of(0));
        const l = lines(fig, 312), S = (/** @type {number} */ a) => pts(a, 'element'); l(40, 'quotient as a set:', START); l(62, S(x.orbits), bold('blue')); l(82, `arrows it remembers: ${x.seen}`, BOLD); l(118, 'quotient as a space:', START); l(140, `${pts(x.orbits, 'piece')}, size ${frac(N(), M())}`, bold('blue')); l(160, `arrows it remembers: ${x.arrows}`, BOLD); l(196, `turns that fix a point: ${x.stab}`, bold('yellow'));
      }
      const start = () => { p = 'd'; g = '2'; };
      const goals = fig.goals({
        state: () => [p, g],
        targets: [
          { goal: 'Take all $6$ turns, so that the set still remembers every arrow.', setup: start, check: () => (g !== '6' ? 'take all $6$ turns.' : X().seen === X().arrows || `the set remembers $${X().seen}$ of $${X().arrows}$ arrows.`), why: 'The corners. Each turn but the trivial one moves every corner. So for two corners there is exactly one arrow, and the set forgets nothing.' },
          { goal: 'Get a quotient with one piece and the size $\\frac13$.', setup: start, check: () => (X().orbits > 1 ? `there are $${X().orbits}$ pieces.` : N() / M() === 1 / 3 || `the size is not $\\frac13$.`), why: 'The centre, with $3$ turns. All three fix it. As a set this is one element. As a space it is one point with a group of three symmetries, and we count it as $\\frac13$.' },
          { goal: 'Get a quotient space with a size that is not (points) : (turns).', setup: start, impossible: true, check: () => (X().orbits / X().stab !== N() / M() || 'the size is $\\frac{\\text{points}}{\\text{turns}}$.'), why: 'A piece with $s$ fixing turns has the size $\\frac1s$, and the orbit has (turns)$:s$ points. So each point adds exactly $1:$(turns).' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which maps belong together?
  pull: {
    height: 300, last: 250,
    desc: 'Families of sets over Y and X.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'jt-r', 1, () => change()), B = slider(fig, 'jt-s', 1, () => change()), C = slider(fig, 'jt-t', 2, () => change()), D = slider(fig, 'jt-u', 1, () => change()); const change = () => { goals.update(); draw(); }; const X = () => adjoint(A.v, B.v, C.v, D.v, 2);
      function draw() {
        [A, B, C, D].forEach((s) => s.show(String(s.v))); fig.clear(); frame(P, 142, 126); const col = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ n, /** @type {string} */ c) => { if (!n) P.text([x, y], '∅', { ...SMALL, 'font-size': 14 }, 0, 5); range(0, n - 1).forEach((i) => P.dot([x + 10 * (i % 3) - 5 * (Math.min(n, 3) - 1), y + 5 * (Math.ceil(n / 3) - 1) - 10 * Math.floor(i / 3)], 3.8, paint(c))); };
        const Y = [84, 28, -28], XX = [56, -28]; P.text([-88, 112], 'f*E', { ...NUM, fill: paint('blue') }, 0, 5); P.text([-40, 112], 'F', { ...NUM, fill: paint('yellow') }, 0, 5); P.text([48, 112], 'E', { ...NUM, fill: paint('blue') }, 0, 5); P.text([102, 112], 'f₊F'.replace('₊', '⁎'), { ...NUM, fill: paint('yellow') }, 0, 5);
        [A.v, A.v, B.v].forEach((n, i) => col(-88, Y[i], n, 'blue')); [C.v, D.v, 2].forEach((n, i) => col(-40, Y[i], n, 'yellow')); [A.v, B.v].forEach((n, i) => col(48, XX[i], n, 'blue')); [C.v * D.v, 2].forEach((n, i) => col(102, XX[i], n, 'yellow'));
        Y.forEach((y, i) => go(P, [-16, y], [26, XX[i > 1 ? 1 : 0]], 0, 'mute', 1.4)); [0, 1, 2].forEach((i) => P.text([-122, Y[i]], String(i + 1), SMALL, 0, 5));
        P.path([[-132, -66], [132, -66]], { stroke: paint('line') }); P.text([-64, -84], 'over Y', SMALL, 0, 5); P.text([74, -84], 'over X', SMALL, 0, 5); P.text([5, -84], 'f', { ...SMALL, 'font-style': 'italic', 'font-size': 14 }, 0, 5);
        const l = lines(fig, 312), x = X(); l(48, 'maps f*E → F:', START); l(70, `${x.up}`, bold('blue')); l(106, 'maps E → f⁎F:', START); l(128, `${x.down}`, bold('yellow'));
      }
      const start = () => { A.v = 1; B.v = 1; C.v = 2; D.v = 1; };
      const goals = fig.goals({
        state: () => [A.v, B.v, C.v, D.v],
        targets: [
          { goal: 'Get exactly $36$ maps $f^*E\\to F$, with $E_2$ empty.', setup: start, check: () => (B.v ? '$E_2$ is not empty.' : X().up === 36 || `the number is $${X().up}$.`), why: 'For example $E_1$ with two elements, and $2$ and $3$ elements in $F_1$ and $F_2$: $(2\\cdot3)^2=36$.' },
          { goal: 'Get exactly one map, with $E_1$ not empty.', setup: start, check: () => (!A.v ? '$E_1$ is empty.' : X().up === 1 || `the number is $${X().up}$.`), why: '$E_2$ is empty, and $F_1$ and $F_2$ have one element each.' },
          { goal: 'Get more maps $f^*E\\to F$ than maps $E\\to f_*F$.', setup: start, impossible: true, check: () => (X().up > X().down || 'the numbers are equal.'), why: 'A map from $E_1$ to the product $F_1\\times F_2$ is a pair: a map $E_1\\to F_1$ and a map $E_1\\to F_2$. This is the same as a map from $f^*E$ over the points $1$ and $2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How finely must we look at an overlap?
  caps: {
    height: 300, last: 250,
    desc: 'Two caps of a sphere and strips between them.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const M = slider(fig, 'jt-m', 3, () => { T.max = M.v; if (T.v > M.v) T.v = M.v; change(); }), T = slider(fig, 'jt-n', 0, () => change()); const change = () => { goals.update(); draw(); }; const n = () => Math.min(T.v, M.v), X = () => caps(M.v, n());
      function draw() {
        T.max = M.v; M.show(String(M.v)); T.show(String(n())); fig.clear(); frame(P, 142, 126); const m = M.v, line = (/** @type {number} */ i) => { const a = (2 * Math.PI * (i + 0.3)) / m, x = 88 * Math.cos(a), z = Math.sin(a); return { p: range(0, 24).map((j) => { const t = (Math.PI * j) / 24; return /** @type {Pt} */ ([x * Math.sin(t), 92 * Math.cos(t) - 24 * z * Math.sin(t)]); }), z }; }, L = range(0, m - 1).map(line);
        range(0, n() - 1).map((i) => ({ i, z: L[i].z + L[(i + 1) % m].z })).sort((a, b) => b.z - a.z).forEach(({ i }) => { const q = range(0, 8).map((j) => line(i + j / 8).p); P.path([...q[0], ...q.slice(1, 8).map((w) => w[24]), ...[...q[8]].reverse()], { close: 1, fill: wash('green', 30), stroke: 'none' }); });
        L.forEach(({ p, z }) => P.path(p, { stroke: paint('yellow'), 'stroke-width': z > 0 ? 2 : 3.5, ...(z > 0 ? { 'stroke-dasharray': '5 4' } : {}) })); P.dot([0, 92], 9, paint('blue')); P.dot([0, -92], 9, paint('blue'));
        const l = lines(fig, 312), x = X(); l(48, 'points: 2', bold('blue')); l(70, `strips: ${m}`, bold('yellow')); l(92, `overlaps of strips: ${n()}`, bold('green')); l(128, `loops: ${x.loops}`, BOLD); l(150, `hollows: ${x.hollows}`, BOLD);
      }
      const start = () => { M.v = 3; T.max = 3; T.v = 0; };
      const goals = fig.goals({
        state: () => [M.v, n()],
        targets: [
          { goal: 'Use $5$ strips, and get the sphere: no loop and one hollow.', setup: start, check: () => (M.v !== 5 ? 'use $5$ strips.' : X().loops ? `the number of loops is $${X().loops}$.` : X().hollows === 1 || 'there is no hollow.'), why: 'All five overlaps. The two blue points, the five lines and the five green faces form a closed surface.' },
          { goal: 'Use $4$ strips, and get a space without loops and hollows.', setup: start, check: () => (M.v !== 4 ? 'use $4$ strips.' : X().loops ? `the number of loops is $${X().loops}$.` : X().hollows === 0 || 'there is a hollow.'), why: 'Three overlaps. One face is missing, so we can shrink the whole space to a point.' },
          { goal: 'Get a loop and a hollow at the same time.', setup: start, impossible: true, check: () => ((X().loops > 0 && X().hollows > 0) || (X().loops ? 'there is no hollow.' : 'there is no loop.')), why: 'A hollow needs all faces. But then every loop is the border of some faces.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What can we do with a family of sets over a circle?
  family: {
    height: 300, last: 250,
    desc: 'Four strands between two sides that are glued.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let perm = [0, 1, 2, 3]; const HUE = ['blue', 'green', 'pink', 'violet', 'orange', 'yellow', 'cyan', 'mute']; const change = () => { goals.update(); draw(); }; const X = () => cycles(perm), fix = () => perm.filter((x, i) => x === i).length;
      fig.press('jt-w', (/** @type {string} */ v) => { const i = +v; perm = perm.map((x) => (x === i ? i + 1 : x === i + 1 ? i : x)); change(); });
      function draw() {
        fig.clear(); frame(P, 142, 126); const y = (/** @type {number} */ i) => 78 - 52 * i, c = X(), of = (/** @type {number} */ i) => paint(HUE[c.findIndex((q) => q.includes(i))]);
        for (const x of [-104, 104]) P.path([[x, -104], [x, 104]], { stroke: paint('mute'), 'stroke-dasharray': '5 5' });
        perm.forEach((q, i) => P.path(range(0, 24).map((j) => { const t = j / 24, s = t * t * (3 - 2 * t); return /** @type {Pt} */ ([-104 + 208 * t, y(i) + (y(q) - y(i)) * s]); }), { stroke: of(i), 'stroke-width': 4 }));
        perm.forEach((_, i) => { for (const x of [-104, 104]) { P.dot([x, y(i)], 8, of(i)); P.text([x < 0 ? -124 : 124, y(i)], String(i + 1), { ...SMALL, 'font-size': 14, fill: 'var(--ink)' }, 0, 5); } });
        const l = lines(fig, 312); l(48, 'sum (total space):', START); l(70, pts(c.length, 'piece'), bold('blue')); l(106, 'product (sections):', START); l(128, pts(fix(), 'section'), BOLD);
      }
      const start = () => { perm = [0, 1, 2, 3]; };
      const goals = fig.goals({
        state: () => [perm.join()],
        targets: [
          { goal: 'Make the sum a single piece.', setup: start, check: () => (X().length === 1 || `the number of pieces is $${X().length}$.`), why: 'Press each button once. Then you come back to the start only after four times around the circle.' },
          { goal: 'Get two pieces and no section.', setup: start, check: () => (X().length !== 2 ? `the number of pieces is $${X().length}$.` : fix() === 0 || 'there is a section.'), why: 'Exchange $1$ with $2$, and $3$ with $4$. A section must come back to the same point after one time around.' },
          { goal: 'Get exactly $3$ sections.', setup: start, impossible: true, check: () => (fix() === 3 || `the number is $${fix()}$.`), why: 'If three strands come back to their own places, only one place is left for the fourth.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What does the prime do with the roots?
  roots: {
    height: 300, last: 250,
    desc: 'Roots of unity and the map z to z to the p.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let n = '5'; const I = slider(fig, 'jt-i', 0, () => change()); const HUE = ['blue', 'green', 'pink', 'violet', 'orange', 'yellow', 'cyan', 'mute']; const change = () => { goals.update(); draw(); }; const N = () => +n, p = () => PRIMES[I.v], bad = () => p() === N(), X = () => cycles(frobenius(N(), p()));
      const seen1 = fig.choice('jt-z', () => n, (/** @type {string} */ v) => { n = v; change(); });
      function draw() {
        seen1(); I.show(String(p())); fig.clear(); frame(P, 142, 126); const V = range(0, N() - 1).map((i) => /** @type {Pt} */ ([92 * Math.cos((2 * Math.PI * i) / N()), 92 * Math.sin((2 * Math.PI * i) / N())])); ring(P, [0, 0], 92, { stroke: paint('line') });
        if (bad()) P.dot([92, 0], 11, paint('mute')); else { const c = X(), f = frobenius(N(), p()); V.forEach((z, i) => { if (f[i] !== i) go(P, z, V[f[i]], 12, 'mute', 1.5); }); V.forEach((z, i) => P.dot(z, 10, paint(HUE[c.findIndex((q) => q.includes(i))]))); }
        const l = lines(fig, 312); if (bad()) { l(48, `p = ${p()}: all roots are 1`, bold('pink')); l(72, 'here the family breaks', START); } else { l(48, `pieces: ${X().length}`, bold('blue')); l(72, `sections: ${fixed(N(), p())}`, BOLD); l(108, 'longest cycle:', START); l(130, String(Math.max(...X().map((c) => c.length))), bold('yellow')); }
      }
      const start = () => { n = '5'; I.v = 0; };
      const goals = fig.goals({
        state: () => [n, I.v],
        targets: [
          { goal: 'Take the $7$ roots of $z^7=1$, and find a prime that fixes them all.', setup: start, check: () => (n !== '7' ? 'take $z^7=1$.' : bad() ? '$p=7$ is not allowed.' : fixed(7, p()) === 7 || `the number of fixed roots is $${fixed(7, p())}$.`), why: '$p=29$ or $p=43$. All roots are fixed exactly if $7$ divides $p-1$.' },
          { goal: 'Take $z^5=1$, and find a prime with exactly $3$ pieces.', setup: start, check: () => (n !== '5' ? 'take $z^5=1$.' : bad() ? '$p=5$ is not allowed.' : X().length === 3 || `the number of pieces is $${X().length}$.`), why: '$p=19$ or $p=29$. They leave the remainder $4$ modulo $5$, so each root goes to its inverse.' },
          { goal: 'Take $z^8=1$, and find a cycle of length $4$.', setup: start, impossible: true, check: () => (n !== '8' ? 'take $z^8=1$.' : Math.max(...X().map((c) => c.length)) === 4 || `the longest cycle has the length $${Math.max(...X().map((c) => c.length))}$.`), why: 'The square of every odd number leaves the remainder $1$ modulo $8$. So after two steps every root is back.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
