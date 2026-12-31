// ABOUTME: The figures of the page on geometric group theory: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/cayley-planes.mjs for the live figures.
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
const clamp = (/** @type {number} */ x, /** @type {number} */ a, /** @type {number} */ b) => Math.max(a, Math.min(b, x));
/** The inverse of a letter: a and A, b and B. @param {string} c */
export const inv = (c) => (c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase());
/** The inverse of a word. @param {string} w */
export const inverse = (w) => [...w].reverse().map(inv).join('');
/** Cancel neighbors that are inverse to each other. @param {string} w */
export const reduce = (w) => { const s = /** @type {string[]} */ ([]); for (const c of w) if (s.length && s[s.length - 1] === inv(c)) s.pop(); else s.push(c); return s.join(''); };
/** A word as it is printed. @param {string} w */
export const show = (w) => [...w].map((c) => (c === c.toLowerCase() ? c : c.toLowerCase() + '⁻¹')).join(' ');
const DIR = /** @type {Record<string, Pt>} */ ({ a: [1, 0], A: [-1, 0], b: [0, 1], B: [0, -1] });
/** The place of a word in the drawing of a group: the tree, the grid, or the six elements of S₃. @param {string} g @param {string} w @returns {Pt} */
export const place = (g, w) => {
  if (g === 'f') { let [x, y] = [0, 0], l = 58; for (const c of reduce(w)) { x += l * DIR[c][0]; y += l * DIR[c][1]; l /= 2; } return [x + 0, y + 0]; }
  if (g === 'z') { let [x, y] = [0, 0]; for (const c of w) { x += DIR[c][0]; y += DIR[c][1]; } return [18 * x + 0, 18 * y + 0]; }
  let [i, e] = [0, 0]; for (const c of w) if (c === 'b' || c === 'B') e = 1 - e; else i = (i + ((c === 'a') === (e === 0) ? 1 : 2)) % 3; const r = e ? 46 : 104, t = Math.PI / 2 + (2 * Math.PI * i) / 3; return [Math.round(r * Math.cos(t)), Math.round(r * Math.sin(t)) - 22];
};
/** Whether the walk of a word is closed. @param {string} g @param {string} w */
export const closed = (g, w) => { const [p, q] = [place(g, w), place(g, '')]; return p[0] === q[0] && p[1] === q[1]; };
/** The steps to the number n with the generators 2 and 3. @param {number} n @returns {number[]} */
export const steps = (n) => (n === 0 ? [] : n === 1 ? [3, -2] : n % 3 === 0 ? Array(n / 3).fill(3) : n % 3 === 2 ? [...Array((n - 2) / 3).fill(3), 2] : [...Array((n - 4) / 3).fill(3), 2, 2]);
/** Three maps of the whole numbers. @type {Record<string, (x: number) => number>} */
export const MAPS = { r: (x) => 3 * Math.floor(x / 3), d: (x) => 2 * x, s: (x) => x * x };
/** The first pair that breaks one of the two bounds, or null. @param {string} f @param {number} K @param {number} C @returns {Pt | null} */
export const broken = (f, K, C) => { for (let x = 0; x <= 12; x++) for (let y = x + 1; y <= 12; y++) { const d = y - x, e = Math.abs(MAPS[f](y) - MAPS[f](x)); if (e > K * d + C + 1e-9 || e < d / K - C - 1e-9) return [x, y]; } return null; };
const heis = (() => { const seen = new Set(['0,0,0']); let last = [[0, 0, 0]]; const out = [1]; for (let n = 0; n < 8; n++) { const next = []; for (const [x, y, z] of last) for (const q of [[x + 1, y, z], [x - 1, y, z], [x, y + 1, z + x], [x, y - 1, z - x]]) { const k = q.join(); if (!seen.has(k)) { seen.add(k); next.push(q); } } last = next; out.push(seen.size); } return out; })();
/** The number of elements of length at most n. @param {string} g @param {number} n */
export const ball = (g, n) => (g === 'z' ? 2 * n * n + 2 * n + 1 : g === 'f' ? 2 * 3 ** n - 1 : heis[n]);
/** The number of infinite pieces after the ball is removed. @param {string} g @param {number} r */
export const pieces = (g, r) => (g === 'l' ? 2 : g === 'z' ? 1 : 4 * 3 ** r);
/** The points of the shortest path from p to q, flat or in the hyperbolic disk. @param {string} g @param {Pt} p @param {Pt} q @param {number} n @returns {Pt[]} */
export const side = (g, p, q, n) => {
  if (g === 'e') return range(0, n).map((i) => [p[0] + ((q[0] - p[0]) * i) / n, p[1] + ((q[1] - p[1]) * i) / n]);
  const move = (/** @type {Pt} */ z, /** @type {Pt} */ c, /** @type {number} */ s) => { const [x, y] = [z[0] + s * c[0], z[1] + s * c[1]], [u, v] = [1 + s * (c[0] * z[0] + c[1] * z[1]), s * (c[0] * z[1] - c[1] * z[0])], m = u * u + v * v; return /** @type {Pt} */ ([(x * u + y * v) / m, (y * u - x * v) / m]); };
  const w = move(q, p, -1), l = Math.hypot(...w); if (l < 1e-12) return [p]; const L = Math.atanh(l); return range(0, n).map((i) => { const t = Math.tanh((L * i) / n) / l; return move([w[0] * t, w[1] * t], p, 1); });
};
/** The distance, flat with the unit 0.2, or hyperbolic. @param {string} g @param {Pt} p @param {Pt} q */
export const dist = (g, p, q) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); return g === 'e' ? 5 * d : 2 * Math.asinh(d / Math.sqrt((1 - p[0] ** 2 - p[1] ** 2) * (1 - q[0] ** 2 - q[1] ** 2))); };
/** How thick a triangle is: the largest distance from a point of a side to the two other sides. @param {string} g @param {Pt[]} T @param {number} [n] @returns {{ d: number, p: Pt, q: Pt }} */
export const thick = (g, T, n = 40) => { const S = [0, 1, 2].map((i) => side(g, T[i], T[(i + 1) % 3], n)); let best = { d: -1, p: T[0], q: T[0] }; S.forEach((s, i) => s.forEach((p) => { let m = { d: Infinity, p, q: p }; for (const j of [(i + 1) % 3, (i + 2) % 3]) for (const q of S[j]) { const d = dist(g, p, q); if (d < m.d) m = { d, p, q }; } if (m.d > best.d) best = m; })); return best; };
const R = 'abABcdCD', TURNS = [R, inverse(R)].flatMap((r) => range(0, 7).map((i) => r.slice(i) + r.slice(0, i)));
/** One step of the algorithm of Dehn for a surface with two holes: the place, the length and the new letters, or null. @param {string} w @returns {{ at: number, n: number, by: string } | null} */
export const shorten = (w) => { for (let i = 0; i + 1 < w.length; i++) if (w[i + 1] === inv(w[i])) return { at: i, n: 2, by: '' }; for (let n = 8; n > 4; n--) for (let i = 0; i + n <= w.length; i++) for (const r of TURNS) if (r.slice(0, n) === w.slice(i, i + n)) return { at: i, n, by: inverse(r.slice(n)) }; return null; };
export const WORDS = /** @type {Record<string, string>} */ ({ p: 'abbABcdCDaABcdCD', q: 'abABabAB', r: 'cabABcdCDabABcD' });
/** The words of the algorithm, one after the other. @param {string} w */
export const run = (w) => { const L = [w]; for (;;) { const s = shorten(L[L.length - 1]); if (!s) return L; const u = L[L.length - 1]; L.push(u.slice(0, s.at) + s.by + u.slice(s.at + s.n)); } };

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
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

const dec = (/** @type {number} */ x, /** @type {number} */ k = 3) => neg(+x.toFixed(k)), pts = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const disk = (P, z, t, on, color) => { ring(P, z, 10.5, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 1.6 }); P.text(z, t, { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); };

/** The axes of a plane. @param {any} P @param {number} w @param {number} h */
const axes = (P, w, h) => { P.path([[-w, 0], [w, 0]], { stroke: paint('line') }); P.path([[0, -h], [0, h]], { stroke: paint('line') }); };
/** The edges of the tree of the free group up to a depth. @param {number} depth @returns {[string, string][]} */
const tree = (depth) => { const out = /** @type {[string, string][]} */ ([]); let last = ['']; for (let i = 0; i < depth; i++) { const next = []; for (const w of last) for (const c of 'aAbB') if (!w || inv(c) !== w[w.length - 1]) { out.push([w, w + c]); next.push(w + c); } last = next; } return out; };

export const FIGURES = {
  // A word is a walk.
  word: {
    height: 300, last: 250,
    desc: 'A drawing of a group. A word in the letters a and b is a walk that starts at the marked point.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let g = 'z', w = ''; let full = false; const change = () => { goals.update(); draw(); }, showG = fig.choice('gg-g', () => g, (/** @type {string} */ v) => { g = v; change(); });
      fig.press('gg-w', (/** @type {string} */ k) => { full = false; if (k === 'x') w = w.slice(0, -1); else if (w.length < 6) w += k; else full = true; change(); });
      function draw() {
        showG(); fig.clear(); frame(P, 142, 126); const thin = (/** @type {string} */ c) => ({ stroke: paint(c), 'stroke-width': 1.2, 'stroke-opacity': 0.6 });
        if (g === 'f') for (const [u, v] of tree(4)) P.path([place('f', u), place('f', v)], thin(DIR[v[v.length - 1]][0] ? 'green' : 'blue')); else if (g === 'z') for (const i of range(-6, 6)) { P.path([[-117, 18 * i], [117, 18 * i]], thin('green')); P.path([[18 * i, -117], [18 * i, 117]], thin('blue')); } else { for (const e of ['', 'b']) P.path(['', 'a', 'aa'].map((x) => place('s', e + x)), { close: 1, fill: 'none', ...thin('green'), 'stroke-width': 2 }); for (const x of ['', 'a', 'aa']) P.path([place('s', x), place('s', x + 'b')], { ...thin('blue'), 'stroke-width': 2 }); }
        const L = range(0, w.length).map((i) => place(g, w.slice(0, i))); P.path(L, { fill: 'none', stroke: paint('yellow'), 'stroke-width': 3.4 }); P.dot(L[0], 6, paint('ink')); P.dot(L[L.length - 1], 5, paint('yellow'));
        const l = lines(fig, 312), r = reduce(w); l(48, w ? show(w) : 'the empty word', bold('yellow')); l(84, `${pts(w.length, 'letter')}, after canceling ${r.length}`); l(120, closed(g, w) ? 'the walk is closed' : 'the walk is open', bold(closed(g, w) ? 'green' : 'ink')); if (full) l(156, 'here a word has at most 6 letters');
      }
      const start = () => { g = 'z'; w = ''; full = false; };
      const goals = fig.goals({
        state: () => [g.charCodeAt(0), w.length, ...[...w].map((c) => c.charCodeAt(0))],
        targets: [
          { goal: 'Take the group with $ab=ba$. Find a closed walk whose word does not cancel.', setup: start, check: () => (g !== 'z' ? 'take the group with $ab=ba$.' : !w ? 'the word is empty.' : reduce(w) !== w ? 'an $a$ stands next to $a^{-1}$, or a $b$ next to $b^{-1}$.' : closed(g, w) || 'the walk is not closed.'), why: 'For example, $aba^{-1}b^{-1}$. This word is $1$ because of the relation $ab=ba$.' },
          { goal: 'Take the group with six elements. Find a closed walk that uses both letters, and whose word does not cancel.', setup: start, check: () => (g !== 's' ? 'take the group with six elements.' : !/[aA]/.test(w) || !/[bB]/.test(w) ? 'use both letters.' : reduce(w) !== w ? 'a letter stands next to its inverse.' : closed(g, w) || 'the walk is not closed.'), hint: 'One of the relations is $abab=1$.', why: 'Each such word follows from the three relations $a^3=1$, $b^2=1$ and $abab=1$.' },
          { goal: 'Take the free group. Find a closed walk whose word does not cancel.', setup: start, impossible: true, check: () => (g !== 'f' ? 'take the free group.' : !w ? 'the word is empty.' : reduce(w) !== w ? 'a letter stands next to its inverse.' : 'the walk is not closed.'), why: 'The drawing is a tree. On a tree one can only come back by going back along the last edge, and then the word cancels.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two sets of steps.
  length: {
    height: 300, last: 250,
    desc: 'The whole numbers from 0 to 15 on two lines. On the upper line one walks with steps of 1, on the lower line with steps of 2 and 3.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'gg-n', 5, () => change()); const change = () => { goals.update(); draw(); }, X = (/** @type {number} */ x) => -128 + 17 * x;
      function draw() {
        N.show(String(N.v)); fig.clear(); frame(P, 142, 126); const row = (/** @type {number} */ y, /** @type {number[]} */ S, /** @type {string} */ c) => { P.path([[X(0), y], [X(15), y]], { stroke: paint('mute'), 'stroke-width': 1.2 }); let at = 0; S.forEach((s) => { const r = Math.abs(s) * 8.5, m = X(at + s / 2); P.path(range(0, 16).map((i) => /** @type {Pt} */ ([m - r * Math.cos((Math.PI * i) / 16), y + (s > 0 ? 1 : -1) * r * Math.sin((Math.PI * i) / 16)])), { fill: 'none', stroke: paint(c), 'stroke-width': 2.6 }); at += s; }); for (const i of range(0, 15)) P.dot([X(i), y], i === N.v ? 5 : 2.5, paint(i === N.v ? 'yellow' : 'ink')); for (const i of [0, 5, 10, 15]) P.text([X(i), y - 34], String(i), SMALL, 0, 4); }; row(50, Array(N.v).fill(1), 'green'); row(-50, steps(N.v), 'blue');
        const l = lines(fig, 312), a = N.v, b = steps(N.v).length; l(48, `the number ${N.v}`, bold('yellow')); l(84, `with ±1: ${pts(a, 'step')}`, bold('green')); l(108, `with ±2, ±3: ${pts(b, 'step')}`, bold('blue')); if (b) l(144, `quotient: ${dec(a / b, 2)}`);
      }
      const start = () => { N.v = 5; };
      const goals = fig.goals({
        state: () => [N.v],
        targets: [
          { goal: 'Find the number that needs $8$ steps in one way and $3$ in the other.', setup: start, check: () => ((N.v === 8) || `it needs $${N.v}$ and $${steps(N.v).length}$.`), why: '$8=3+3+2$. With steps of at most $3$ one cannot be faster.' },
          { goal: 'Find a number that needs more steps with $\\pm2$ and $\\pm3$ than with $\\pm1$.', setup: start, check: () => (steps(N.v).length > N.v || `it needs $${steps(N.v).length}$ and $${N.v}$.`), why: '$1=3-2$ needs two steps. So the first length is at least half of the second one, for each number.' },
          { goal: 'Find a number for which the quotient is larger than $3$.', setup: start, impossible: true, check: () => (N.v ? `the quotient is $${dec(N.v / steps(N.v).length, 2)}$.` : 'take a number different from $0$.'), why: 'Each step with $\\pm2$ or $\\pm3$ can be replaced by at most three steps with $\\pm1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Distances up to a factor and a constant.
  quasi: {
    height: 300, last: 250,
    desc: 'The graph of a map of the whole numbers, with the pair of points that breaks one of the two bounds.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), K = slider(fig, 'gg-k', 0, () => change()), C = slider(fig, 'gg-c', 0, () => change()); let f = 'd'; const change = () => { goals.update(); draw(); }, showF = fig.choice('gg-f', () => f, (/** @type {string} */ v) => { f = v; change(); }), bad = () => broken(f, K.v + 1, C.v);
      function draw() {
        showF(); K.show(String(K.v + 1)); C.show(String(C.v)); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ x) => /** @type {Pt} */ ([-122 + 20 * x, -112 + 9 * MAPS[f](x)]), b = bad(); P.path([[-122, -118], [-122, 120]], { stroke: paint('mute') }); P.path([[-136, -112], [134, -112]], { stroke: paint('mute') }); if (b) { const [p, q] = b.map(at), top = q[1] > 120, m = top ? /** @type {Pt} */ ([p[0] + ((q[0] - p[0]) * (120 - p[1])) / (q[1] - p[1]), 120]) : q; P.path([p, m], { stroke: paint('pink'), 'stroke-width': 3 }); } for (const x of range(0, 12)) if (at(x)[1] < 120) P.dot(at(x), 4.5, paint(b && b.includes(x) ? 'pink' : 'blue'));
        const l = lines(fig, 312); if (!b) l(48, 'both bounds hold', bold('green')); else { const d = b[1] - b[0], e = Math.abs(MAPS[f](b[1]) - MAPS[f](b[0])), up = e > (K.v + 1) * d + C.v; l(48, `the pair ${b[0]}, ${b[1]} breaks a bound`, bold('pink')); l(84, `distance: ${d}`); l(108, `distance of the images: ${e}`); l(144, up ? `largest allowed: ${(K.v + 1) * d + C.v}` : `smallest allowed: ${dec(Math.max(0, d / (K.v + 1) - C.v), 2)}`); }
      }
      const start = () => { f = 'd'; K.v = 0; C.v = 0; };
      const goals = fig.goals({
        state: () => [f.charCodeAt(0), K.v, C.v],
        targets: [
          { goal: 'Take $f(x)=2x$ and $C=0$. Find a $K$ for which both bounds hold.', setup: start, check: () => (f !== 'd' ? 'take $f(x)=2x$.' : C.v ? 'take $C=0$.' : !bad() || 'a pair breaks a bound.'), why: 'The map doubles all distances. So $K=2$ is enough, and each larger $K$ too.' },
          { goal: 'Take the map that rounds down to a multiple of $3$, and $K=1$. Find the smallest $C$ that is large enough.', setup: start, check: () => (f !== 'r' ? 'take the map $3\\lfloor\\frac x3\\rfloor$.' : K.v ? 'take $K=1$.' : bad() ? 'a pair breaks a bound.' : C.v === 2 || 'a smaller $C$ is enough.'), why: 'Rounding moves each number by at most $2$. So distances change by at most $2$, and for $2$ and $3$ they do.' },
          { goal: 'Take $f(x)=x^2$. Find $K$ and $C$ for which both bounds hold.', setup: start, impossible: true, check: () => (f !== 's' ? 'take $f(x)=x^2$.' : 'a pair breaks a bound.'), why: 'The neighbors $x$ and $x+1$ have images with the distance $2x+1$. This becomes larger than each $K+C$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How fast does a group grow?
  growth: {
    height: 300, last: 250,
    desc: 'Bars for the number of elements that can be reached with at most n steps, on a scale where equal factors have equal heights.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'gg-r', 2, () => change()); let g = 'z'; const change = () => { goals.update(); draw(); }, showG = fig.choice('gg-h', () => g, (/** @type {string} */ v) => { g = v; change(); });
      function draw() {
        showG(); N.show(String(N.v)); fig.clear(); frame(P, 142, 126); range(0, 8).forEach((i) => { P.path(corners(-130 + 29 * i, -100, 24, 4 + 21.5 * Math.log(ball(g, i))), { close: 1, fill: paint(i === N.v ? 'yellow' : 'blue'), stroke: 'none' }); P.text([-118 + 29 * i, -113], String(i), SMALL, 0, 4); }); P.path([[-134, -100], [134, -100]], { stroke: paint('mute'), 'stroke-width': 1.6 });
        const l = lines(fig, 312), b = ball(g, N.v); l(48, `at most ${pts(N.v, 'step')}`); l(72, `${pts(b, 'element')}`, bold('yellow')); if (N.v) { l(108, 'more than for one step less'); l(132, `by the factor ${dec(b / ball(g, N.v - 1), 2)}`, bold('green')); }
      }
      const start = () => { g = 'z'; N.v = 2; };
      const goals = fig.goals({
        state: () => [g.charCodeAt(0), N.v],
        targets: [
          { goal: 'Take $\\mathbb Z^2$, and find the ball with $61$ elements.', setup: start, check: () => (g !== 'z' ? 'take $\\mathbb Z^2$.' : N.v === 5 || `the ball has $${ball(g, N.v)}$ elements.`), why: 'There are $4k$ elements with exactly $k$ steps. So the ball has $1+4(1+2+\\dots+n)=2n^2+2n+1$ elements.' },
          { goal: 'Find a group whose ball for $n=6$ has more than $1000$ elements.', setup: start, check: () => (N.v !== 6 ? 'take $n=6$.' : ball(g, 6) > 1000 || `the ball has $${ball(g, 6)}$ elements.`), why: 'In the free group we have three new directions after each step. The ball has $2\\cdot3^n-1$ elements.' },
          { goal: 'Take $\\mathbb Z^2$, and find a ball with an even number of elements.', setup: start, impossible: true, check: () => (g !== 'z' ? 'take $\\mathbb Z^2$.' : `the ball has $${ball(g, N.v)}$ elements.`), why: 'Each ball in $\\mathbb Z^2$ contains with $x$ also $-x$. Only $0$ stands alone.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many ends does a group have?
  ends: {
    height: 300, last: 250,
    desc: 'The drawing of an infinite group. A ball around the center is removed, and the infinite pieces that remain are colored.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'gg-b', 0, () => change()); let g = 'z'; const COLORS = ['yellow', 'blue', 'green', 'pink'], change = () => { goals.update(); draw(); }, showG = fig.choice('gg-e', () => g, (/** @type {string} */ v) => { g = v; change(); });
      function draw() {
        showG(); N.show(String(N.v)); fig.clear(); frame(P, 142, 126); const r = N.v, edge = (/** @type {Pt} */ p, /** @type {Pt} */ q, /** @type {string} */ c, w = 2) => P.path([p, q], { stroke: paint(c), 'stroke-width': w }), gone = (/** @type {Pt} */ p) => P.dot(p, 3, 'none', { stroke: paint('mute') });
        if (g === 'l') { for (const i of range(-7, 7)) { const p = /** @type {Pt} */ ([17 * i, 0]), c = i > 0 ? 'yellow' : 'blue'; if (Math.abs(i) <= r) gone(p); else { edge(p, [p[0] + 17 * Math.sign(i), 0], c); P.dot(p, 4, paint(c)); } } }
        else if (g === 'z') { const off = (/** @type {number} */ i, /** @type {number} */ j) => Math.abs(i) + Math.abs(j) <= r; for (const i of range(-6, 6)) for (const j of range(-6, 6)) { if (off(i, j)) { gone([17 * i, 17 * j]); continue; } for (const [a, b] of [[1, 0], [0, 1]]) if (!off(i + a, j + b)) edge([17 * i, 17 * j], [17 * (i + a), 17 * (j + b)], 'yellow', 1.4); for (const [a, b] of [[-1, 0], [0, -1]]) if ((a && i === -6) || (b && j === -6)) edge([17 * i, 17 * j], [17 * (i + a), 17 * (j + b)], 'yellow', 1.4); P.dot([17 * i, 17 * j], 2.6, paint('yellow')); } }
        else { gone([0, 0]); const T = tree(5), roots = T.map((e) => e[1]).filter((v) => v.length === r + 1); for (const [u, v] of T) { if (v.length <= r) { if (v.length < 3) gone(place('f', v)); continue; } const c = COLORS[roots.indexOf(v.slice(0, r + 1)) % 4]; if (u.length > r) edge(place('f', u), place('f', v), c, v.length > 3 ? 1.2 : 2); P.dot(place('f', v), v.length > 3 ? 1.6 : 3, paint(c)); } }
        const l = lines(fig, 312), n = pieces(g, r); l(48, r ? `removed: up to ${pts(r, 'step')}` : 'removed: only the center'); l(84, pts(n, 'infinite piece'), bold('yellow'));
      }
      const start = () => { g = 'z'; N.v = 0; };
      const goals = fig.goals({
        state: () => [g.charCodeAt(0), N.v],
        targets: [
          { goal: 'Find a group and a ball that leave exactly two infinite pieces.', setup: start, check: () => (pieces(g, N.v) === 2 || `the number of pieces is $${pieces(g, N.v)}$.`), why: 'For $\\mathbb Z$ we get two pieces for each ball: the large positive and the large negative numbers.' },
          { goal: 'Find a group and a ball that leave more than $30$ infinite pieces.', setup: start, check: () => (pieces(g, N.v) > 30 || `the number of pieces is $${pieces(g, N.v)}$.`), why: 'In the free group the ball with $n$ steps leaves $4\\cdot3^n$ pieces. The number grows without a limit.' },
          { goal: 'Find a group and a ball that leave exactly three infinite pieces.', setup: start, impossible: true, check: () => `the number of pieces is $${pieces(g, N.v)}$.`, why: 'None of these three groups does it. And for no group can the number stay at three when the ball grows. This is a theorem of Freudenthal and Hopf.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How thick is a triangle?
  thin: {
    height: 300, last: 250,
    desc: 'A triangle whose corners can be moved, in the flat plane or in the hyperbolic disk. A short line shows the point of a side that is farthest from the two other sides.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let g = 'h', T = /** @type {Pt[]} */ ([[0, 0.5], [-0.5, -0.3], [0.5, -0.3]]); const U = 116, at = (/** @type {number[]} */ z) => /** @type {Pt} */ ([U * z[0], U * z[1]]), ok = (/** @type {number[]} */ z) => Math.hypot(z[0], z[1]) <= 0.951, change = () => { goals.update(); draw(); }, showG = fig.choice('gg-t', () => g, (/** @type {string} */ v) => { g = v; change(); }), D = () => thick(g, T, 40);
      function draw() {
        showG(); fig.clear(); frame(P, 142, 126); if (g === 'h') P.path(range(0, 90).map((i) => at([Math.cos((Math.PI * i) / 45), Math.sin((Math.PI * i) / 45)])), { fill: wash('blue', 10), stroke: paint('mute'), 'stroke-width': 1.6 }); P.path([0, 1, 2].flatMap((i) => side(g, T[i], T[(i + 1) % 3], 30).map(at)), { close: 1, fill: wash('green', 20), stroke: paint('green'), 'stroke-width': 2.4 }); const b = D(); P.path(side(g, b.p, b.q, 12).map(at), { fill: 'none', stroke: paint('pink'), 'stroke-width': 3 }); P.dot(at(b.p), 4, paint('pink'));
        T.forEach((z, i) => P.drag('t' + i, `corner ${i + 1}`, at(z), { step: U / 20, r: 7, ok: () => true, by: (/** @type {Pt} */ e) => { const q = [z[0] + Math.sign(e[0]) / 20, z[1] + Math.sign(e[1]) / 20]; return at(ok(q) ? q : z); }, say: () => `${dec(z[0], 2)}, ${dec(z[1], 2)}` }, (/** @type {Pt} */ w) => { let q = [w[0] / U, w[1] / U]; const m = Math.hypot(q[0], q[1]); if (m > 0.95) q = [(0.95 * q[0]) / m, (0.95 * q[1]) / m]; const n = /** @type {Pt} */ ([Math.round(q[0] * 100) / 100 + 0, Math.round(q[1] * 100) / 100 + 0]); if (!ok(n) || (n[0] === z[0] && n[1] === z[1])) return; T = T.map((x, j) => (j === i ? n : x)); change(); }));
        const l = lines(fig, 312), s = [0, 1, 2].map((i) => dist(g, T[i], T[(i + 1) % 3])); l(48, `longest side: ${dec(Math.max(...s), 2)}`); l(84, `thickness: ${dec(b.d, 2)}`, bold('pink'));
      }
      const start = () => { g = 'h'; T = [[0, 0.5], [-0.5, -0.3], [0.5, -0.3]]; };
      const goals = fig.goals({
        state: () => [g.charCodeAt(0), ...T.flat()],
        targets: [
          { goal: 'Take the flat plane, and make a triangle with a thickness of more than $2.5$.', setup: start, check: () => (g !== 'e' ? 'take the flat plane.' : D().d > 2.5 || `the thickness is $${dec(D().d, 2)}$.`), why: 'If we double all sides of a flat triangle, the thickness doubles too. So there is no bound.' },
          { goal: 'Take the hyperbolic disk, and make a triangle with a thickness of more than $0.75$.', setup: start, check: () => (g !== 'h' ? 'take the hyperbolic disk.' : D().d > 0.75 || `the thickness is $${dec(D().d, 2)}$.`), hint: 'Move the corners apart, towards the border.', why: 'The sides become long, but the triangle hardly becomes thicker.' },
          { goal: 'Take the hyperbolic disk, and make a triangle with a thickness of more than $1$.', setup: start, impossible: true, check: () => (g !== 'h' ? 'take the hyperbolic disk.' : `the thickness is $${dec(D().d, 2)}$.`), why: 'In the hyperbolic plane the thickness is always below $\\ln(1+\\sqrt2)\\approx0.88$, however long the sides are.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Shorter and shorter.
  dehn: {
    height: 300, last: 250,
    desc: 'The letters of a word in boxes. The part that the next step of the algorithm replaces is marked.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'gg-s', 0, () => change()); let k = 'q'; const change = () => { goals.update(); draw(); }, showK = fig.choice('gg-q', () => k, (/** @type {string} */ v) => { k = v; change(); }), L = () => run(WORDS[k]), i = () => Math.min(N.v, L().length - 1), w = () => L()[i()], end = () => i() === L().length - 1;
      function draw() {
        showK(); N.show(String(N.v)); fig.clear(); frame(P, 142, 126); const u = w(), s = shorten(u), C = /** @type {Record<string, string>} */ ({ a: 'green', b: 'blue', c: 'violet', d: 'orange' }); [...u].forEach((c, j) => { const x = -132 + 33.5 * (j % 8), y = 46 - 60 * Math.floor(j / 8), on = s && j >= s.at && j < s.at + s.n; P.path(corners(x, y, 29, 44), { close: 1, fill: wash(C[c.toLowerCase()], 30), stroke: paint(on ? 'yellow' : 'mute'), 'stroke-width': on ? 3 : 1 }); P.text([x + 14.5, y + 22], show(c), { ...NUM, 'font-size': 16 }, 0, 6); }); if (!u) P.text([0, 0], 'the empty word', { ...NUM, 'font-size': 15 }, 0, 5);
        const l = lines(fig, 312); l(48, pts(u.length, 'letter'), BOLD); if (s) { l(84, s.n === 2 ? 'next: this pair cancels' : `next: these ${s.n} letters`, bold('yellow')); if (s.n > 2) l(108, s.by ? `become ${show(s.by)}` : 'are a relation, so 1'); } else l(84, u ? 'the algorithm stops' : 'so the word is 1', bold(u ? 'pink' : 'green')); if (N.v > i()) l(144, 'there are no more steps');
      }
      const start = () => { k = 'q'; N.v = 0; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(0), N.v],
        targets: [
          { goal: 'Find a word that the algorithm turns into the empty word.', setup: start, check: () => (w() === '' || (end() ? 'the algorithm stops here with some letters left.' : 'the algorithm is not finished yet.')), why: 'So this word is $1$ in the group. The algorithm has found a proof.' },
          { goal: 'Find a word for which the algorithm stops with exactly $5$ letters.', setup: start, check: () => (!end() ? 'the algorithm is not finished yet.' : w().length === 5 || `it stops with $${w().length}$ letters.`), why: 'By the theorem of Dehn this word is not $1$ in the group.' },
          { goal: 'Take the first word $(aba^{-1}b^{-1})^2$, and turn it into the empty word.', setup: start, impossible: true, check: () => (k !== 'q' ? 'take the first word.' : 'some letters are left.'), why: 'No five letters of this word are part of the relation, and nothing cancels. So the word is not $1$. The curve that it describes goes twice around the middle of the surface.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
