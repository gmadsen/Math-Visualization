// ABOUTME: The figures of the page on Mostow rigidity: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/rigid-planes.mjs for the live figures.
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

const range = (/** @type {number} */ a, /** @type {number} */ b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i), DEG = Math.PI / 180;
/** The lengths of the closed geodesics a, b and ab on a torus with one cusp, where a has the length l and the gluing along a is turned by t. @param {number} l @param {number} t */
export const torus = (l, t) => [l, ...[t, t + l].map((u) => 2 * Math.acosh(Math.cosh(u / 2) / Math.tanh(l / 2)))];
/** The distance from the centre of a regular dodecahedron to its faces in hyperbolic space, if its faces meet at the angle w (degrees, 60 to 116.56). @param {number} w */
export const inner = (w) => Math.acosh(Math.max(1, Math.cos((w * DEG) / 2) / Math.cos(FLAT * DEG / 2)));
export const FLAT = Math.acos(-1 / Math.sqrt(5)) / DEG;
/** A walk in the disk of Poincaré: n steps of length s, and after each a turn by w degrees. @param {number} s @param {number} w @param {number} n @returns {[number, number][]} */
export const walk = (s, w, n) => { const r = Math.tanh(s / 2), c = Math.cos(w * DEG), d = Math.sin(w * DEG); const out = /** @type {[number, number][]} */ ([[0, 0]]); for (let k = 1; k <= n; k += 1) { let z = /** @type {[number, number]} */ ([0, 0]); for (let j = 0; j < k; j += 1) { const [x, y] = [z[0] * c - z[1] * d, z[0] * d + z[1] * c], [u, v] = [1 + r * x, r * y], m = u * u + v * v; z = [((x + r) * u + y * v) / m, (y * u - (x + r) * v) / m]; } out.push(z); } return out; };
/** cosh(s/2)·cos(w/2): the walk reaches the edge exactly if this is at least 1. @param {number} s @param {number} w */
export const reach = (s, w) => Math.cosh(s / 2) * Math.cos((w * DEG) / 2);
/** The images of the point with the angle w on the circle at infinity under all words of length at most n in two matrices and their inverses; angles in degrees, sorted. @param {number} w @param {number} n */
export const orbit = (w, n) => { const G = [[2, 1, 1, 1], [1, -1, -1, 2], [1, 1, 1, 2], [2, -1, -1, 1]], out = /** @type {number[]} */ ([]), go = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ k, /** @type {number} */ last) => { out.push(((2 * Math.atan2(y, x)) / DEG + 720) % 360); if (k < n) G.forEach(([a, b, c, d], i) => { if (i !== (last ^ 1)) go(a * x + b * y, c * x + d * y, k + 1, i); }); }; go(Math.cos((w * DEG) / 2), Math.sin((w * DEG) / 2), 0, -2); return out.sort((p, q) => p - q); };
export const gap = (/** @type {number[]} */ o) => o.reduce((m, x, i) => Math.max(m, (i + 1 < o.length ? o[i + 1] : o[0] + 360) - x), 0);
export const arcs = (/** @type {number[]} */ o) => new Set(o.map((x) => Math.floor(x / 45) % 8)).size;
/** x with x² − d·y² = 1, if it is a whole number. @param {number} d @param {number} y */
export const pell = (d, y) => { const x = Math.round(Math.sqrt(1 + d * y * y)); return x * x === 1 + d * y * y ? x : null; };
/** Lobachevsky's function, for an angle in degrees. @param {number} w */
export const lob = (w) => { let s = 0; for (let k = 1; k <= 4000; k += 1) s += Math.sin(2 * k * w * DEG) / (k * k); return s / 2; };
export const volume = (/** @type {number} */ a, /** @type {number} */ b) => (a + b < 180 ? lob(a) + lob(b) + lob(180 - a - b) : 0);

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
  // Does the group know the lengths?
  torus: {
    height: 300, last: 250,
    desc: 'Three bars for the lengths of three closed curves.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const L = slider(fig, 'mw-l', 12, () => change()), T = slider(fig, 'mw-t', 5, () => change()); const change = () => { goals.update(); draw(); }; const X = () => torus(L.v / 10, T.v / 10), ONE = torus(2 * Math.acosh(1.5), -Math.acosh(1.5));
      function draw() {
        L.show(dec(L.v / 10, 1)); T.show(dec(T.v / 10, 1)); fig.clear(); frame(P, 142, 126); const u = 36; X().forEach((x, i) => { const y = 66 - 66 * i, c = ['blue', 'green', 'pink'][i]; P.path(corners(-104, y - 14, u * Math.min(x, 6.6), 28), { close: 1, fill: paint(c), stroke: 'none' }); P.path([[-104 + u * ONE[i], y - 22], [-104 + u * ONE[i], y + 22]], { stroke: paint('yellow'), 'stroke-width': 4 }); P.text([-122, y], ['a', 'b', 'ab'][i], { ...NUM, fill: paint(c) }, 0, 5); });
        const l = lines(fig, 312); X().forEach((x, i) => l(48 + 22 * i, `length of ${['a', 'b', 'ab'][i]}: ${dec(x, 2)}`, bold(['blue', 'green', 'pink'][i]))); l(128, 'area: 6.28', BOLD); l(164, 'first torus: 1.92 each', bold('yellow'));
      }
      const start = () => { L.v = 12; T.v = 5; };
      const goals = fig.goals({
        state: () => [L.v, T.v],
        targets: [
          { goal: 'Make all three lengths lie between $1.8$ and $2.1$.', setup: start, check: () => (X().every((x) => x > 1.8 && x < 2.1) || 'one length is outside.'), why: '$l=1.9$ and $t=-0.9$ or $-1$. This is almost the first torus, the most symmetric one.' },
          { goal: 'Make $ab$ shorter than $a$ and shorter than $b$.', setup: start, check: () => ((X()[2] < X()[0] && X()[2] < X()[1]) || '$ab$ is not the shortest.'), why: 'For example $l=2.5$ and $t=-2.5$. The group is the same as before, but now another curve is the shortest.' },
          { goal: 'Make both $a$ and $b$ shorter than $1.7$.', setup: start, impossible: true, check: () => (Math.max(X()[0], X()[1]) < 1.7 || 'one of them is longer.'), why: 'The curves $a$ and $b$ cross once. Around a short closed geodesic there is a wide band, and the other curve must cross it. In numbers: $\\sinh\\frac a2\\cdot\\sinh\\frac b2\\ge1$ for the two lengths.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How many dodecahedra fit around an edge?
  solid: {
    height: 300, last: 250,
    desc: 'Copies of a solid around an edge, seen along the edge.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const W = slider(fig, 'mw-w', 50, () => change()), N = slider(fig, 'mw-n', 3, () => change()); const change = () => { goals.update(); draw(); }; const w = () => 2 * W.v, sum = () => N.v * w();
      function draw() {
        W.show(`${w()}°`); N.show(String(N.v)); fig.clear(); frame(P, 142, 126); const R = 104, at = (/** @type {number} */ d, /** @type {number} */ r = R) => /** @type {Pt} */ ([r * Math.cos(d * DEG), r * Math.sin(d * DEG)]); for (const i of range(0, N.v - 1)) { const a = 90 - i * w(), over = (i + 1) * w() > 360; P.path([[0, 0], ...range(0, 12).map((j) => at(a - (w() * j) / 12))], { close: 1, fill: wash(over ? 'pink' : ['blue', 'green', 'violet'][i % 3], 35), stroke: paint(over ? 'pink' : 'ink'), 'stroke-width': 1.5 }); } P.dot([0, 0], 5, paint('yellow'));
        const l = lines(fig, 312), g = 360 - sum(); l(48, `${N.v} · ${w()}° = ${sum()}°`, BOLD); l(72, g > 0 ? `a gap of ${g}°` : g ? `too much by ${-g}°` : 'they fit exactly', bold(g > 0 ? 'mute' : g ? 'pink' : 'green')); l(108, 'centre to face:', START); l(130, dec(inner(w()), 3), bold('yellow'));
      }
      const start = () => { W.v = 50; N.v = 3; };
      const goals = fig.goals({
        state: () => [W.v, N.v],
        targets: [
          { goal: 'Let five copies fit exactly.', setup: start, check: () => (N.v !== 5 ? 'take five copies.' : sum() === 360 || (sum() < 360 ? 'there is a gap.' : 'there is too much.')), why: '$72^\\circ$. Only one size has this angle: the distance from the centre to a face is about $0.996$.' },
          { goal: 'Let four copies fit exactly.', setup: start, check: () => (N.v !== 4 ? 'take four copies.' : sum() === 360 || (sum() < 360 ? 'there is a gap.' : 'there is too much.')), why: '$90^\\circ$. The solid must be smaller than for five copies.' },
          { goal: 'Let three copies fit exactly.', setup: start, impossible: true, check: () => (N.v !== 3 ? 'take three copies.' : sum() === 360 || (sum() < 360 ? 'there is a gap.' : 'there is too much.')), why: 'We would need $120^\\circ$. But in flat space the angle is about $116.6^\\circ$, and in hyperbolic space it is always smaller. On a sphere it would work.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can we walk in a circle?
  walk: {
    height: 300, last: 250,
    desc: 'A walk in a disk with the same turn after each step.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const S = slider(fig, 'mw-s', 6, () => change()), W = slider(fig, 'mw-a', 12, () => change()); const change = () => { goals.update(); draw(); }; const s = () => S.v / 10, w = () => 10 * W.v, out = () => reach(s(), w()) >= 1;
      function draw() {
        S.show(dec(s(), 1)); W.show(`${w()}°`); fig.clear(); frame(P, 142, 126); const R = 112, D = walk(s(), w(), 40).map(([x, y]) => /** @type {Pt} */ ([R * x, R * y])); ring(P, [0, 0], R, { stroke: paint('mute'), 'stroke-width': 2 }); P.path(D, { stroke: paint(out() ? 'green' : 'pink'), 'stroke-width': 2.5 }); D.forEach((z) => { if (Math.hypot(z[0], z[1]) < 109) P.dot(z, 3, paint('ink')); }); P.dot([0, 0], 6, paint('yellow'));
        const l = lines(fig, 312), far = walk(s(), w(), 40).map(([x, y]) => 2 * Math.atanh(Math.min(0.9999999999, Math.hypot(x, y)))); l(48, out() ? 'the walk reaches the edge' : 'the walk stays inside', bold(out() ? 'green' : 'pink')); l(84, 'distance from the start', START); l(106, `after 5 steps: ${dec(far[5], 2)}`, BOLD); l(128, `after 10 steps: ${dec(far[10], 2)}`, BOLD);
      }
      const start = () => { S.v = 6; W.v = 12; };
      const goals = fig.goals({
        state: () => [S.v, W.v],
        targets: [
          { goal: 'Turn by $90^\\circ$ after each step, and still reach the edge.', setup: start, check: () => (w() !== 90 ? 'turn by $90^\\circ$.' : out() || 'the walk stays inside.'), why: 'Steps of $1.8$ or more. In the flat plane such a walk is always a square.' },
          { goal: 'Take steps of length $1$, and the largest turn that still leads to the edge.', setup: start, check: () => (S.v !== 10 ? 'take steps of length $1$.' : !out() ? 'the walk stays inside.' : w() === 50 || 'a larger turn is possible.'), why: '$50^\\circ$. The limit is at about $55^\\circ$, where $\\cosh\\frac12\\cdot\\cos\\frac w2=1$.' },
          { goal: 'Take steps of at least $1.2$ and a turn of at most $60^\\circ$, and stay inside.', setup: start, impossible: true, check: () => (s() < 1.2 ? 'the steps are too short.' : w() > 60 ? 'the turn is too large.' : !out() || 'the walk reaches the edge.'), why: 'Here $\\cosh\\frac s2\\cdot\\cos\\frac w2\\ge1.185\\cdot0.866\\gt1$. A path that is almost straight in each small piece has a direction at infinity.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Where can the group bring a point?
  orbit: {
    height: 300, last: 250,
    desc: 'Points on a circle, the images of one point.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const W = slider(fig, 'mw-p', 3, () => change()), N = slider(fig, 'mw-q', 0, () => change()); const change = () => { goals.update(); draw(); }; const O = () => orbit(15 * W.v, N.v);
      function draw() {
        W.show(`${15 * W.v}°`); N.show(String(N.v)); fig.clear(); frame(P, 142, 126); const R = 92, o = O(), at = (/** @type {number} */ d, /** @type {number} */ r) => /** @type {Pt} */ ([r * Math.cos(d * DEG), r * Math.sin(d * DEG)]); for (const i of range(0, 7)) { const hit = o.some((x) => Math.floor(x / 45) % 8 === i); P.path([...range(0, 8).map((j) => at(45 * i + 2 + (41 * j) / 8, R + 20)), ...range(0, 8).map((j) => at(45 * i + 43 - (41 * j) / 8, R + 12))], { close: 1, fill: hit ? paint('green') : 'none', stroke: paint(hit ? 'green' : 'mute') }); } ring(P, [0, 0], R, { stroke: paint('mute') });
        const seen = new Set(); for (const x of o) { const k = Math.round(x * 2); if (!seen.has(k)) { seen.add(k); P.dot(at(x, R), 3, paint('blue')); } } P.dot(at(15 * W.v, R), 7, paint('yellow'));
        const l = lines(fig, 312); l(48, `images: ${big(o.length)}`, bold('blue')); l(72, `largest gap: ${dec(gap(o), 1)}°`, BOLD); l(96, `arcs with a point: ${arcs(o)} of 8`, bold('green'));
      }
      const start = () => { W.v = 3; N.v = 0; };
      const goals = fig.goals({
        state: () => [W.v, N.v],
        targets: [
          { goal: 'Start at $90^\\circ$, and reach all eight arcs.', setup: start, check: () => (W.v !== 6 ? 'start at $90^\\circ$.' : arcs(O()) === 8 || `only $${arcs(O())}$ arcs have a point.`), why: 'Words of length at most 3 are enough: 53 images in all eight arcs.' },
          { goal: 'Make the largest gap smaller than 20$^\\circ$.', setup: start, check: () => (gap(O()) < 20 || `the largest gap is $${dec(gap(O()), 1)}^\\circ$.`), why: 'For example the start at $90^\\circ$ with words of length at most $5$. The longer the words, the smaller the gaps.' },
          { goal: 'Use words up to length $5$ or more, and leave one of the arcs empty.', setup: start, impossible: true, check: () => (N.v < 5 ? 'use longer words.' : arcs(O()) < 8 || 'every arc has a point.'), why: 'For every start the images come as close to each place as you like. So there is no region that the group leaves alone.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // When does a curve have many whole points?
  whole: {
    height: 300, last: 250,
    desc: 'A hyperbola with whole points.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const D = slider(fig, 'mw-d', 3, () => change()), Y = slider(fig, 'mw-y', 2, () => change()); const change = () => { goals.update(); draw(); }; const X = () => pell(D.v, Y.v);
      function draw() {
        D.show(String(D.v)); Y.show(String(Y.v)); fig.clear(); frame(P, 142, 126); const d = D.v, top = 12, sx = 220 / Math.sqrt(1 + 8 * top * top), sy = 210 / top, at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([-118 + sx * x, -104 + sy * y]); P.path([at(0, 0), at(36, 0)], { stroke: paint('line') }); P.path([at(0, 0), at(0, 12.6)], { stroke: paint('line') }); P.path(range(0, 48).map((i) => at(Math.sqrt(1 + (d * i * i) / 16), i / 4)), { stroke: paint('blue'), 'stroke-width': 2.5 }); for (const y of range(0, top)) { const x = pell(d, y); if (x !== null) P.dot(at(x, y), 6, paint('green')); }
        const x = X(), z = Math.sqrt(1 + d * Y.v * Y.v); P.path([at(0, Y.v), at(z, Y.v)], { stroke: paint('yellow'), 'stroke-dasharray': '4 4', 'stroke-width': 2 }); P.dot(at(z, Y.v), x === null ? 4.5 : 7, paint(x === null ? 'pink' : 'yellow')); P.text([-128, -116], '0', SMALL, 0, 5);
        const l = lines(fig, 312); l(48, `x² − ${d}y² = 1`, bold('blue')); l(72, `y = ${Y.v}`, START); l(94, `x = ${x === null ? dec(z, 3) : x}`, bold(x === null ? 'pink' : 'green')); l(116, x === null ? 'not a whole number' : 'a whole point', START);
      }
      const start = () => { D.v = 3; Y.v = 2; };
      const goals = fig.goals({
        state: () => [D.v, Y.v],
        targets: [
          { goal: '$d=2$: find a whole point with $y\\gt2$.', setup: start, check: () => (D.v !== 2 ? 'take $d=2$.' : Y.v < 3 ? 'take a larger $y$.' : X() !== null || '$x$ is not a whole number.'), why: '$17^2-2\\cdot12^2=1$. It comes from the first one: $(3+2\\sqrt2)^2=17+12\\sqrt2$.' },
          { goal: '$d=7$: find a whole point with $y\\gt0$.', setup: start, check: () => (D.v !== 7 ? 'take $d=7$.' : Y.v < 1 ? 'take a larger $y$.' : X() !== null || '$x$ is not a whole number.'), why: '$8^2-7\\cdot3^2=1$. For each $d$ that is not a square there are infinitely many.' },
          { goal: '$d=4$: find a whole point with $y\\gt0$.', setup: start, impossible: true, check: () => (D.v !== 4 ? 'take $d=4$.' : Y.v < 1 ? 'take a larger $y$.' : X() !== null || '$x$ is not a whole number.'), why: '$x^2-(2y)^2=1$ means that two squares of whole numbers are neighbours. This happens only for $0$ and $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which solid is the largest?
  volume: {
    height: 300, last: 250,
    desc: 'A triangle that shows a solid with corners at infinity.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'mw-x', 3, () => change()), B = slider(fig, 'mw-z', 9, () => change()); const change = () => { goals.update(); draw(); }; const a = () => 10 * A.v, b = () => 10 * B.v, c = () => 180 - a() - b(), V = () => (c() > 0 ? volume(a(), b()) : 0);
      function draw() {
        A.show(`${a()}°`); B.show(`${b()}°`); fig.clear(); frame(P, 142, 126); ring(P, [0, 0], 96, { stroke: paint('mute'), 'stroke-dasharray': '5 5' }); const l = lines(fig, 312);
        if (c() > 0) { const at = (/** @type {number} */ d) => /** @type {Pt} */ ([96 * Math.cos(d * DEG), 96 * Math.sin(d * DEG)]), s = -90 - c(), T = [at(s), at(s + 2 * c()), at(s + 2 * c() + 2 * a())]; P.path(T, { close: 1, fill: wash('blue', 25), stroke: paint('blue'), 'stroke-width': 3 }); T.forEach((z) => P.dot(z, 6, paint('yellow'))); l(48, `angles: ${a()}°, ${b()}°, ${c()}°`, bold('blue')); l(72, `volume: ${dec(V(), 4)}`, BOLD); } else l(48, 'the angles are too large', bold('pink'));
      }
      const start = () => { A.v = 3; B.v = 9; };
      const goals = fig.goals({
        state: () => [A.v, B.v],
        targets: [
          { goal: 'Get a volume above $1.01$.', setup: start, check: () => (V() > 1.01 || `the volume is $${dec(V(), 4)}$.`), why: 'Three times $60^\\circ$: the regular solid, with the volume $1.0149$. Two of them build the space around the figure-eight knot.' },
          { goal: 'Use an angle of $100^\\circ$, and get a volume above $0.84$.', setup: start, check: () => (![a(), b(), c()].includes(100) ? 'use an angle of $100^\\circ$.' : V() > 0.84 || `the volume is $${dec(V(), 4)}$.`), why: '$100^\\circ$, $40^\\circ$ and $40^\\circ$. If one angle is fixed, the two others should be equal.' },
          { goal: 'Get a volume above $1.02$.', setup: start, impossible: true, check: () => (V() > 1.02 || `the volume is $${dec(V(), 4)}$.`), why: 'The regular solid is the largest. Its volume $v_3=1.01494\\dots$ is a bound for every simplex in hyperbolic space.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
