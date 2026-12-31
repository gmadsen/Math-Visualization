// ABOUTME: The figures of the page on the étale fundamental group: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/sheet-planes.mjs for the live figures.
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
const mod = (/** @type {number} */ a, /** @type {number} */ p) => ((a % p) + p) % p;
const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { while (b) [a, b] = [b, a % b]; return a; };
/** The covers of the plane without two points: where the loops a and b send the sheets 0, 1, 2. @type {Record<string, { a: number[], b: number[] }>} */
export const COVERS = { A: { a: [1, 0, 2], b: [0, 2, 1] }, B: { a: [1, 2, 0], b: [2, 0, 1] }, C: { a: [1, 0, 2], b: [1, 0, 2] } };
/** Where a word in the loops sends each sheet. @param {string} k @param {string} word */
export const walk = (k, word) => [0, 1, 2].map((s) => [...word].reduce((x, l) => COVERS[k][/** @type {'a' | 'b'} */ (l)][x], s));
/** Whether positions on the covers with 4, 6 and 12 sheets belong to one element. @param {number} r @param {number} s @param {number} t */
export const fits = (r, s, t) => [t % 4 === r, t % 6 === s];
/** The symmetries of the roots of x⁴ − 2: iʲα goes to i^(k ± j)α, with the sign e. @param {number} k @param {number} e @param {number} j */
export const move = (k, e, j) => mod(k + e * j, 4);
/** Three cubic polynomials x³ + ax + b. @type {Record<string, { a: number, b: number, t: string }>} */
export const CUBICS = { u: { a: 0, b: -2, t: 'x³ − 2' }, v: { a: -1, b: -1, t: 'x³ − x − 1' }, w: { a: -3, b: 1, t: 'x³ − 3x + 1' } };
export const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47];
/** The roots of a cubic polynomial modulo p, and what the Frobenius map does with its three roots: 1 for nothing, 2 for a swap, 3 for a turn, 0 if two roots are equal. @param {string} k @param {number} p */
export function frob(k, p) { const { a, b } = CUBICS[k], roots = range(0, p - 1).filter((x) => mod(x * x * x + a * x + b, p) === 0); return { roots, type: mod(4 * a ** 3 + 27 * b * b, p) === 0 ? 0 : roots.length === 3 ? 1 : roots.length === 1 ? 2 : 3 }; }
/** The subgroup of Z² that is spanned by (a, 0) and (b, d): its index, the two orders of the quotient group, and whether a point lies in it. @param {number} a @param {number} b @param {number} d */
export const sub = (a, b, d) => { const g = gcd(gcd(a, b), d); return { n: a * d, g, h: (a * d) / g, has: (/** @type {number} */ x, /** @type {number} */ y) => mod(y, d) === 0 && mod(x - (b * y) / d, a) === 0 }; };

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
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, set max(/** @type {number} */ x) { s.max = String(x); }, show(/** @type {string} */ t) { o.textContent = t; } }; }

const dec = (/** @type {number} */ x, /** @type {number} */ k = 3) => neg(+x.toFixed(k)), pts = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const disk = (P, z, t, on, color) => { ring(P, z, 10.5, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 1.6 }); P.text(z, t, { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); };

/** The axes of a plane. @param {any} P @param {number} w @param {number} h */
const axes = (P, w, h) => { P.path([[-w, 0], [w, 0]], { stroke: paint('line') }); P.path([[0, -h], [0, h]], { stroke: paint('line') }); };
export const FIGURES = {
  // What do the roots do when x goes around?
  roots: {
    height: 300, last: 250,
    desc: 'A circle with a moving point x and the points y whose n-th power is x.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'fg-n', 1, () => change()), S = slider(fig, 'fg-w', 3, () => change()), R = slider(fig, 'fg-r', 4, () => change()); const change = () => { goals.update(); draw(); }, n = () => N.v + 2, r = () => R.v / 4, back = () => S.v % (8 * n()) === 0, closed = () => S.v % 8 === 0;
      function draw() {
        S.max = 8 * n(); N.show(String(n())); S.show(dec(S.v / 8, 3)); R.show(dec(r(), 2)); fig.clear(); frame(P, 142, 126); axes(P, 136, 120); const X = (/** @type {number} */ q, /** @type {number} */ t) => /** @type {Pt} */ ([100 * q * Math.cos(t), 100 * q * Math.sin(t)]), w = (Math.PI * S.v) / 4, q = r() ** (1 / n()); ring(P, [0, 0], 100, { fill: 'none', stroke: paint('line'), 'stroke-width': 1.4 });
        const y = range(0, n() - 1).map((j) => X(q, (w + 2 * Math.PI * j) / n())); if (r()) for (const z of y) P.path([[0, 0], z], { stroke: paint('line'), 'stroke-width': 1.4 }); for (const z of y) P.dot(z, 6.5, paint('blue')); P.dot(y[0], 6.5, paint('yellow')); const x = X(r(), w); P.dot(x, 10, 'none', { stroke: paint('orange'), 'stroke-width': 2.8 });
        const l = lines(fig, 312); l(48, `${n()} sheets: yⁿ = x, n = ${n()}`, BOLD); l(84, `turns of x: ${dec(S.v / 8, 3)}`, bold('orange')); l(108, `turns of the yellow y: ${dec(S.v / 8 / n(), 3)}`, bold('yellow')); l(144, r() ? pts(n(), 'point') + ' over x' : 'one point over x = 0', bold(r() ? 'blue' : 'pink'));
      }
      const start = () => { N.v = 1; S.max = 24; S.v = 3; R.v = 4; };
      const goals = fig.goals({
        state: () => [N.v, S.v, R.v],
        targets: [
          { goal: 'Find an $x$ with fewer than $n$ points above it.', setup: start, check: () => (R.v === 0 || `there are $${n()}$ points.`), why: 'Only $x=0$. All sheets come together there. So we have to leave out this point.' },
          { goal: 'Let $x$ go around at least once, until $x$ and the yellow point are back at the start.', setup: start, check: () => (!R.v ? 'here $x=0$.' : !S.v ? '$x$ has not moved.' : back() || (closed() ? 'the yellow point is not back.' : '$x$ is not back.')), why: 'It takes $n$ turns. After $k$ turns the yellow point has moved by $k$ places.' },
          { goal: 'Let $x$ go around exactly once, so that the yellow point is back at the start.', setup: start, impossible: true, check: () => (!R.v ? 'here $x=0$.' : S.v !== 8 ? '$x$ has not made exactly one turn.' : 'the yellow point has moved by one place.'), why: 'One turn of $x$ is only $\\frac1n$ of a turn for $y$. So the two loops are different: the cover sees that something is missing at $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Where do the loops lead?
  walk: {
    height: 300, last: 250,
    desc: 'Three sheets with arrows for two loops, and a marked sheet.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'A', w = ''; const change = () => { goals.update(); draw(); }, M = () => walk(k, w), showK = fig.choice('fg-k', () => k, (/** @type {string} */ v) => { k = v; w = ''; change(); }); fig.press('fg-l', (/** @type {string} */ v) => { w += v; change(); });
      function draw() {
        showK(); fig.clear(); frame(P, 142, 126); const Z = /** @type {Pt[]} */ ([[-78, -52], [0, 72], [78, -52]]), C = COVERS[k]; for (const [l, c, o] of /** @type {['a' | 'b', string, number][]} */ ([['a', 'orange', 1], ['b', 'violet', -1]])) for (const s of [0, 1, 2]) { const t = C[l][s], p = Z[s], q = Z[t]; if (t === s) continue; const d = Math.hypot(q[0] - p[0], q[1] - p[1]), v = /** @type {Pt} */ ([(-(q[1] - p[1]) / d) * 11 * o, ((q[0] - p[0]) / d) * 11 * o]), at = (/** @type {Pt} */ z) => /** @type {Pt} */ ([z[0] + v[0], z[1] + v[1]]); if (C[l][t] === s) { if (s < t) { go(P, at(p), at(q), 22, c); go(P, at(q), at(p), 22, c); } } else go(P, at(p), at(q), 22, c); }
        for (const s of [0, 1, 2]) knob(P, Z[s], String(s + 1), M()[0] === s, 'yellow');
        const l = lines(fig, 312); l(48, `cover ${k}`, BOLD); l(84, w ? `loops: ${w.length > 12 ? '…' : ''}${w.slice(-12)}` : 'no loop yet', bold('orange')); l(108, `sheet 1 goes to sheet ${M()[0] + 1}`, bold('yellow')); l(132, `1, 2, 3 go to ${M().map((s) => s + 1).join(', ')}`); l(168, k === 'C' ? 'not connected' : 'connected', bold(k === 'C' ? 'pink' : 'green'));
      }
      const start = () => { k = 'A'; w = ''; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(0), w],
        targets: [
          { goal: 'Take the cover A, and walk from sheet $1$ to sheet $3$.', setup: start, check: () => (k !== 'A' ? 'take the cover A.' : M()[0] === 2 || `you are on sheet $${M()[0] + 1}$.`), why: 'First $a$, then $b$. On a connected cover each sheet can be reached.' },
          { goal: 'Take the cover A, and find a path that uses both loops and brings every sheet back.', setup: start, check: () => (k !== 'A' ? 'take the cover A.' : !w.includes('a') || !w.includes('b') ? 'use both loops.' : M().join() === '0,1,2' || 'not all sheets are back.'), why: 'For example $a,a,b,b$ or $a,b,a,b,a,b$. This cover does not notice these paths. Another cover may notice them.' },
          { goal: 'Take the cover C, and walk from sheet $1$ to sheet $3$.', setup: start, impossible: true, check: () => (k !== 'C' ? 'take the cover C.' : `you are on sheet $${M()[0] + 1}$.`), why: 'Both loops only swap the sheets $1$ and $2$. So the sheet $3$ is a separate part of the cover.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which positions belong together?
  clocks: {
    height: 300, last: 250,
    desc: 'Three clocks with 4, 6 and 12 places.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'fg-a', 1, () => change()), T = slider(fig, 'fg-b', 1, () => change()), U = slider(fig, 'fg-c', 2, () => change()); const change = () => { goals.update(); draw(); }, ok = () => fits(S.v, T.v, U.v), all = () => ok()[0] && ok()[1];
      function draw() {
        S.show(String(S.v)); T.show(String(T.v)); U.show(String(U.v)); fig.clear(); frame(P, 142, 126); for (const [n, z, r, v, c] of /** @type {[number, Pt, number, number, string][]} */ ([[12, [0, 56], 42, U.v, 'yellow'], [4, [-74, -56], 34, S.v, ok()[0] ? 'green' : 'pink'], [6, [74, -56], 34, T.v, ok()[1] ? 'green' : 'pink']])) { const X = (/** @type {number} */ k, /** @type {number} */ q) => /** @type {Pt} */ ([z[0] + q * Math.sin((2 * Math.PI * k) / n), z[1] + q * Math.cos((2 * Math.PI * k) / n)]); ring(P, z, r, { fill: 'none', stroke: paint('line'), 'stroke-width': 1.4 }); for (const k of range(0, n - 1)) { P.dot(X(k, r), 3, paint('mute')); P.text(X(k, r + 14), String(k), { ...SMALL }, 0, 4); } P.path([z, X(v, r)], { stroke: paint(c), 'stroke-width': 2.2 }); P.dot(X(v, r), 6, paint(c)); }
        go(P, [-34, 0], [-58, -16], 0, 'mute', 1.4); go(P, [34, 0], [58, -16], 0, 'mute', 1.4); const l = lines(fig, 312); l(48, `12 sheets: position ${U.v}`, bold('yellow')); l(84, `4 sheets: ${S.v}, needed ${U.v % 4}`, bold(ok()[0] ? 'green' : 'pink')); l(108, `6 sheets: ${T.v}, needed ${U.v % 6}`, bold(ok()[1] ? 'green' : 'pink')); l(144, all() ? 'they belong together' : 'not compatible', bold(all() ? 'green' : 'pink'));
      }
      const start = () => { S.v = 1; T.v = 1; U.v = 2; };
      const goals = fig.goals({
        state: () => [S.v, T.v, U.v],
        targets: [
          { goal: 'Find compatible positions with $1$ on the cover with $4$ sheets and $3$ on the cover with $6$ sheets.', setup: start, check: () => (S.v !== 1 || T.v !== 3 ? 'the positions $1$ and $3$ are not chosen.' : all() || 'the position on $12$ sheets does not fit.'), why: 'The position on $12$ sheets must be $9$. The two smaller covers together determine it.' },
          { goal: 'Find compatible positions with $0$ on the cover with $4$ sheets, but not all of them $0$.', setup: start, check: () => (S.v ? 'the position on $4$ sheets is not $0$.' : !all() ? 'the positions are not compatible.' : U.v !== 0 || 'all of them are $0$.'), why: 'For example $4$ and $8$ on the cover with $12$ sheets. They have the positions $4$ and $2$ on the cover with $6$ sheets.' },
          { goal: 'Find compatible positions with $1$ on $4$ sheets and $2$ on $6$ sheets.', setup: start, impossible: true, check: () => (S.v !== 1 || T.v !== 2 ? 'the positions $1$ and $2$ are not chosen.' : 'no position on $12$ sheets fits to both.'), why: 'Both covers lie above the cover with $2$ sheets. There the first position gives $1$ and the second gives $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which symmetries have the roots?
  square: {
    height: 300, last: 250,
    desc: 'The four roots of a polynomial on a circle, with labels that move.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 0, e = 1; const change = () => { goals.update(); draw(); }; fig.press('fg-g', (/** @type {string} */ v) => { if (v === 'r') k = (k + 1) % 4; else { k = (4 - k) % 4; e = -e; } change(); });
      function draw() {
        fig.clear(); frame(P, 142, 126); axes(P, 136, 120); const N = ['α', 'iα', '−α', '−iα'], Z = /** @type {Pt[]} */ ([[88, 0], [0, 88], [-88, 0], [0, -88]]); P.path(Z, { close: 1, fill: wash('blue', 12), stroke: paint('blue'), 'stroke-width': 1.6 }); for (const j of [0, 1, 2, 3]) { const z = Z[move(k, e, j)]; ring(P, z, 19, { fill: paint(j === 0 ? 'yellow' : 'blue'), stroke: 'none' }); P.text(z, N[j], { ...NUM, 'font-size': 14, fill: 'var(--on-accent)' }, 0, 5); }
        const l = lines(fig, 312); l(48, `α goes to ${N[k]}`, bold('yellow')); l(72, `iα goes to ${N[move(k, e, 1)]}`, bold('blue')); l(108, `i goes to ${e > 0 ? 'i' : '−i'}`); l(132, `√2 = α² goes to ${k % 2 ? '−√2' : '√2'}`); l(168, k === 0 && e === 1 ? 'nothing has moved' : 'a symmetry of the roots', bold(k === 0 && e === 1 ? 'mute' : 'green'));
      }
      const start = () => { k = 0; e = 1; };
      const goals = fig.goals({
        state: () => [k, e],
        targets: [
          { goal: 'Find a symmetry that fixes $\\alpha$, but not all roots.', setup: start, check: () => (k ? '$\\alpha$ moves.' : e < 0 || 'all roots are fixed.'), why: 'The flip. It is the complex conjugation: $\\alpha$ and $-\\alpha$ are real, and the other two roots change places.' },
          { goal: 'Find a symmetry that moves $\\alpha$, but fixes $\\sqrt2$ and $i$.', setup: start, check: () => (!k ? '$\\alpha$ is fixed.' : k % 2 ? '$\\sqrt2$ moves.' : e > 0 || '$i$ moves.'), why: 'The turn by two places: $\\alpha$ goes to $-\\alpha$. The numbers $\\sqrt2$ and $i$ belong to a smaller field, and this symmetry is not visible there.' },
          { goal: 'Find a symmetry that fixes $\\alpha$, but moves $\\sqrt2$.', setup: start, impossible: true, check: () => (k ? '$\\alpha$ moves.' : '$\\sqrt2$ is fixed.'), why: 'A symmetry respects products. So $\\sqrt2=\\alpha\\cdot\\alpha$ is fixed if $\\alpha$ is fixed.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How does the Frobenius map move the roots?
  frob: {
    height: 300, last: 250,
    desc: 'Three roots with arrows that show how the Frobenius map moves them.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'fg-p', 2, () => change()); let k = 'u'; const change = () => { goals.update(); draw(); }, p = () => PRIMES[S.v], M = () => frob(k, p()), showK = fig.choice('fg-f', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(String(p())); showK(); fig.clear(); frame(P, 142, 126); const { roots, type } = M(), Z = /** @type {Pt[]} */ ([[0, 66], [-76, -52], [76, -52]]), c = type === 0 ? 'pink' : 'blue'; if (type === 3) for (const i of [0, 1, 2]) go(P, Z[i], Z[(i + 1) % 3], 24, 'yellow', 2.2); if (type === 2) { go(P, [Z[1][0], Z[1][1] + 9], [Z[2][0], Z[2][1] + 9], 24, 'yellow', 2.2); go(P, [Z[2][0], Z[2][1] - 9], [Z[1][0], Z[1][1] - 9], 24, 'yellow', 2.2); }
        const D = type === 0 ? Math.max(1, roots.length) : 3; for (const i of range(0, D - 1)) { const t = type === 3 ? '?' : type === 2 ? (i ? '?' : String(roots[0])) : String(roots[i]); ring(P, Z[i], 18, { fill: t === '?' ? 'var(--inset)' : paint(c), stroke: paint(c), 'stroke-width': 2 }); P.text(Z[i], t, { ...NUM, fill: t === '?' ? 'var(--ink)' : 'var(--on-accent)' }, 0, 5); }
        const l = lines(fig, 312); l(48, `${CUBICS[k].t} modulo ${p()}`, BOLD); l(84, roots.length ? `roots in the field: ${roots.join(', ')}` : 'no root in the field', bold('blue')); l(120, ['two roots are equal', 'every root is fixed', 'two roots are swapped', 'the roots go around'][type], bold(type ? 'yellow' : 'pink'));
      }
      const start = () => { S.v = 2; k = 'u'; };
      const goals = fig.goals({
        state: () => [p(), k.charCodeAt(0)],
        targets: [
          { goal: 'Take $x^3-2$, and find a prime for which every root is fixed.', setup: start, check: () => (k !== 'u' ? 'take $x^3-2$.' : M().type === 1 || `the field with $${p()}$ elements does not contain three different roots.`), why: 'The first ones are $31$ and $43$. On average this happens for one prime of six, because the group has $6$ elements.' },
          { goal: 'Take $x^3-x-1$, and find a prime for which two roots are equal.', setup: start, check: () => (k !== 'v' ? 'take $x^3-x-1$.' : M().type === 0 || 'the three roots are different.'), why: 'Only $p=23$. Over all other primes the polynomial gives a cover without a bad point.' },
          { goal: 'Take $x^3-3x+1$, and find a prime for which two roots are swapped.', setup: start, impossible: true, check: () => (k !== 'w' ? 'take $x^3-3x+1$.' : M().type === 0 ? 'two roots are equal here.' : M().type === 1 ? 'every root is fixed.' : 'the roots go around.'), why: 'If $\\alpha$ is a root, then $\\alpha^2-2$ is a root too. So one root gives all of them, and only the three turns are possible. The group is $\\mathbb Z/3$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which covers has a torus?
  lattice: {
    height: 300, last: 250,
    desc: 'A grid of points with a smaller grid in it.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'fg-x', 1, () => change()), T = slider(fig, 'fg-y', 1, () => change()), U = slider(fig, 'fg-z', 0, () => change()); const change = () => { goals.update(); draw(); }, a = () => S.v + 1, b = () => Math.min(T.v, a() - 1), d = () => U.v + 1, L = () => sub(a(), b(), d()), group = () => (L().g === 1 ? `Z/${L().h}` : `Z/${L().g} × Z/${L().h}`);
      function draw() {
        T.max = a() - 1; S.show(String(a())); T.show(String(b())); U.show(String(d())); fig.clear(); frame(P, 142, 126); const u = 23, X = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([u * x, u * y]), s = L(); P.path([X(0, 0), X(a(), 0), X(a() + b(), d()), X(b(), d())], { close: 1, fill: wash('yellow', 20), stroke: paint('yellow'), 'stroke-width': 1.8 });
        for (const x of range(-5, 5)) for (const y of range(-5, 5)) { const on = s.has(x, y); P.dot(X(x, y), on ? 5 : 2.4, paint(on ? 'blue' : 'mute')); if (x % s.n === 0 && y % s.n === 0) P.dot(X(x, y), 9, 'none', { stroke: paint('orange'), 'stroke-width': 2 }); }
        const l = lines(fig, 312); l(48, `spanned by (${a()}, 0) and (${b()}, ${d()})`, bold('blue')); l(84, `sheets: ${a()} · ${d()} = ${s.n}`, bold('yellow')); l(120, s.n === 1 ? 'the group: trivial' : `the group: ${group()}`, BOLD);
      }
      const start = () => { S.v = 1; T.max = 1; T.v = 1; U.v = 0; };
      const goals = fig.goals({
        state: () => [a(), b(), d()],
        targets: [
          { goal: 'Find a cover with $4$ sheets whose group is not cyclic.', setup: start, check: () => (L().n !== 4 ? `it has $${L().n}$ sheets.` : L().g > 1 || 'the group is cyclic.'), why: 'The points with two even coordinates. This cover is the multiplication by $2$ on the torus, and the group is $\\mathbb Z/2\\times\\mathbb Z/2$.' },
          { goal: 'Find a cover with $4$ sheets and a cyclic group.', setup: start, check: () => (L().n !== 4 ? `it has $${L().n}$ sheets.` : L().g === 1 || 'the group is not cyclic.'), why: 'For example the grid spanned by $(4,0)$ and $(0,1)$. There are $6$ such covers with a cyclic group.' },
          { goal: 'Find a cover with $n$ sheets for which an orange point is not blue.', setup: start, impossible: true, check: () => 'all orange points are blue.', why: 'The quotient group has $n$ elements. So $n$ times any point lies in the smaller grid. This means: every cover with $n$ sheets lies below the multiplication by $n$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
