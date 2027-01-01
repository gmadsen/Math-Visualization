// ABOUTME: The figures of the page on Heegaard Floer homology: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/bigon-planes.mjs for the live figures.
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
export const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { let [x, y] = [a, b]; while (y) [x, y] = [y, x % y]; return x; };
/** The crossings of the bottom line of a square torus with the closed curve that goes q times across and p times up. @param {number} p @param {number} q */
export const crossings = (p, q) => range(0, p - 1).map((k) => ((q * k) % p) / p);
/** The curve h + A sin(kx) and the circle 0: the crossings on one turn, and the area above the circle minus the area below it. */
export const WAVE = 0.55;
export const wave = (/** @type {number} */ k, /** @type {number} */ h) => { if (Math.abs(h) >= WAVE) return { points: /** @type {number[]} */ ([]), area: 2 * Math.PI * h }; const u = Math.asin(-h / WAVE); return { points: range(0, k - 1).flatMap((i) => [(u + 2 * Math.PI * i) / k, (Math.PI - u + 2 * Math.PI * i) / k]).map((x) => ((x % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)).sort((a, b) => a - b), area: 2 * Math.PI * h }; };
/** Three crossings a, b, c on a torus and two disks: the upper one from a to b and the lower one from c to b. The marked points z and w lie in the upper disk (u), in the lower one (l) or outside (o).
 * @param {string} z @param {string} w */
export const diagram = (z, w) => { const nz = [+(z === 'u'), +(z === 'l')], nw = [+(w === 'u'), +(w === 'l')], counts = [0, 1].map((i) => nz[i] + nw[i] === 0), A = [nz[0] - nw[0], 0, nz[1] - nw[1]], rank = counts.some(Boolean) ? 1 : 0, left = rank ? [counts[0] ? (counts[1] ? null : 2) : 0].map((i) => (i === null ? A[0] : A[i])) : A, mid = (Math.max(...left) + Math.min(...left)) / 2; return { nz, nw, counts, dimension: 3 - 2 * rank, gradings: A.map((x) => x - mid) }; };
/** The correction terms of the lens space from surgery with the number p on the unknot. @param {number} p @param {number} i */
export const correction = (p, i) => ((2 * i - p) ** 2 - p) / (4 * p);
/** The dimension of the simple version for surgery with the number n on the unknot (o), the right-handed trefoil (t) and the figure-eight knot (e). @param {string} k @param {number} n */
export const surgery = (k, n) => (k === 'o' ? (n === 0 ? 2 : Math.abs(n)) : k === 't' ? (n > 0 ? n : 2 - n) : n === 0 ? 4 : Math.abs(n) + 2);
/** The points (i, j) with 0 < i < p and 0 < j < q: half of them, and the signature bound from the sums i/p + j/q. @param {number} p @param {number} q */
export const torusKnot = (p, q) => { const pts2 = range(1, p - 1).flatMap((i) => range(1, q - 1).map((j) => { const t = 2 * (i * q + j * p), m = p * q; return { i, j, inside: t > m && t < 3 * m, border: t === m || t === 3 * m }; })), n = pts2.filter((x) => x.inside).length, o = pts2.filter((x) => !x.inside && !x.border).length; return { points: pts2, tau: pts2.length / 2, half: Math.abs(n - o) / 2 }; };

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
/** The torus as a square with the three crossings a, b, c, and the marked points. @param {any} P @param {boolean[]} counts @param {[string, string][]} marks */
const sheet = (P, counts, marks) => {
  const arc = (/** @type {number} */ m, /** @type {number} */ s) => range(0, 24).map((i) => /** @type {Pt} */ ([m + 30 * Math.cos((Math.PI * i) / 24), s * 46 * Math.sin((Math.PI * i) / 24)])), bend = (/** @type {number} */ s) => range(0, 24).map((i) => { const t = i / 24, u = 1 - t; return /** @type {Pt} */ ([s * (3 * u * t * t * 60 + t * t * t * 60), s * (u * u * u * 112 + 3 * u * u * t * 75 + 3 * u * t * t * 50)]); });
  P.path(corners(-112, -112, 224, 224), { close: 1, fill: 'none', stroke: paint('mute'), 'stroke-dasharray': '5 5' });
  [[-30, 1], [30, -1]].forEach(([m, s], i) => P.path(arc(m, s), { close: 1, fill: wash(counts[i] ? 'green' : 'pink', 34), stroke: 'none' }));
  P.path([[-112, 0], [112, 0]], { stroke: paint('yellow'), 'stroke-width': 2.8 });
  P.path([...bend(1), ...arc(30, -1), ...arc(-30, 1), ...bend(-1).reverse()], { fill: 'none', stroke: paint('blue'), 'stroke-width': 2.8 });
  [[-60, 'a', -14, 14], [0, 'b', 13, -14], [60, 'c', 14, 14]].forEach(([x, t, dx, dy]) => { P.dot([+x, 0], 5.5, 'var(--ink)'); P.text([+x + +dx, -+dy], String(t), { ...NUM, 'font-size': 17 }, 0, 5); });
  const spot = /** @type {Record<string, Pt>} */ ({ u: [-30, 21], l: [30, -21], o: [-84, 70] });
  marks.forEach(([t, at], i) => { const [x, y] = spot[at], same = marks.length > 1 && marks[0][1] === marks[1][1], X = x + (same ? (i ? 12 : -12) : 0); P.text([X, y], t, { ...NUM, 'font-size': 19, fill: 'var(--ink)' }, 0, 6); });
};
export const FIGURES = {
  // Which space do two solid rings make?
  lens: {
    height: 300, last: 250,
    desc: 'A square whose sides are glued, with a horizontal line and a slanted closed curve.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'fh-p', 3, () => change()), B = slider(fig, 'fh-q', 1, () => change()); const change = () => { goals.update(); draw(); }; const ok = () => gcd(A.v, B.v) === 1;
      function draw() {
        A.show(String(A.v)); B.show(String(B.v)); fig.clear(); frame(P, 142, 126); const p = A.v, q = B.v, m = Math.max(1, gcd(p, q)), u = 220, at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([-110 + u * x, -110 + u * y]); P.path(corners(-110, -110, u, u), { close: 1, fill: 'none', stroke: paint('mute'), 'stroke-dasharray': '5 5' }); const cuts = [...new Set([...range(0, p).map((k) => (p ? k / p : 0)), ...range(0, q).map((k) => (q ? k / q : 0)), 0, 1])].sort((a, b) => a - b); for (let i = 1; i < cuts.length; i += 1) { const a = cuts[i - 1], b = cuts[i], c = (a + b) / 2, X = Math.floor(q * c), Y = Math.floor(p * c); if (b - a > 1e-9) P.path([at(q * a - X, p * a - Y), at(q * b - X, p * b - Y)], { stroke: paint('blue'), 'stroke-width': 2.6 }); } P.path([at(0, 0), at(1, 0)], { stroke: paint('yellow'), 'stroke-width': 4 }); if (ok()) for (const x of crossings(p, q)) P.dot(at(x, 0), 6.5, paint('green'));
        const l = lines(fig, 312); if (!ok()) { l(48, 'not one closed curve:', bold('pink')); l(70, p || q ? `p and q have the factor ${m}` : 'p = q = 0', START); } else { l(48, `crossings: ${p}`, bold('green')); l(82, p === 0 ? 'the space: S¹ × S²' : p === 1 ? 'the space: S³' : `the space: L(${p}, ${q % p})`, BOLD); l(104, p === 0 ? 'H₁ is infinite' : p === 1 ? 'H₁ has 1 element' : `H₁ has ${p} elements`, START); }
      }
      const start = () => { A.v = 3; B.v = 1; };
      const goals = fig.goals({
        state: () => [A.v, B.v],
        targets: [
          { goal: 'Get a space whose $H_1$ has $5$ elements, with $q\\ge2$.', setup: start, check: () => (B.v < 2 ? 'take $q\\ge2$.' : !ok() ? 'this is not one closed curve.' : A.v === 5 || `here $p=${A.v}$.`), why: '$p=5$ and for example $q=2$. The yellow curve closes up only after $5$ turns, so $H_1=\\mathbb Z/5$.' },
          { goal: 'Get the sphere $S^3$ with $q\\ge3$.', setup: start, check: () => (B.v < 3 ? 'take $q\\ge3$.' : A.v === 1 || 'this is not the sphere.'), why: '$p=1$. One crossing is enough, and $q$ plays no role.' },
          { goal: 'Get a space with $q=2$ whose $H_1$ has $4$ elements.', setup: start, impossible: true, check: () => (B.v !== 2 ? 'take $q=2$.' : A.v === 4 ? 'the curve falls into two pieces.' : `here $p=${A.v}$.`), why: 'For $p=4$ the curve must go around once and not split. So $p$ and $q$ cannot have a common factor.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Can we pull the two curves apart?
  pull: {
    height: 300, last: 250,
    desc: 'A circle on a cylinder and a wavy curve that crosses it.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const K = slider(fig, 'fh-k', 2, () => change()), H = slider(fig, 'fh-h', 3, () => change()); const change = () => { goals.update(); draw(); }; const R = () => wave(K.v, H.v / 10);
      function draw() {
        K.show(String(K.v)); H.show(dec(H.v / 10, 1)); fig.clear(); frame(P, 142, 126); const h = H.v / 10, X = (/** @type {number} */ x) => -120 + (240 * x) / (2 * Math.PI), u = 74, f = (/** @type {number} */ x) => h + WAVE * Math.sin(K.v * x), S = range(0, 240).map((i) => (Math.PI * i) / 120); for (const s of [1, -1]) P.path([[X(0), 0], ...S.map((x) => /** @type {Pt} */ ([X(x), u * s * Math.max(0, s * f(x))])), [X(2 * Math.PI), 0]], { close: 1, fill: wash(s > 0 ? 'green' : 'pink', 30), stroke: 'none' }); for (const x of [0, 2 * Math.PI]) P.path([[X(x), -116], [X(x), 116]], { stroke: paint('mute'), 'stroke-dasharray': '5 5' }); P.path([[X(0), 0], [X(2 * Math.PI), 0]], { stroke: paint('yellow'), 'stroke-width': 2.8 }); P.path(S.map((x) => /** @type {Pt} */ ([X(x), u * f(x)])), { fill: 'none', stroke: paint('blue'), 'stroke-width': 2.8 }); for (const x of R().points) P.dot([X(x), 0], 6, 'var(--ink)');
        const l = lines(fig, 312), n = R().points.length; l(48, `crossings: ${n}`, BOLD); l(82, 'area above minus', START); l(102, `area below: ${dec(R().area, 2)}`, bold(H.v ? 'pink' : 'green'));
      }
      const start = () => { K.v = 2; H.v = 3; };
      const goals = fig.goals({
        state: () => [K.v, H.v],
        targets: [
          { goal: 'Let the two areas be equal, with $6$ crossings.', setup: start, check: () => (H.v !== 0 ? 'the areas are different.' : R().points.length === 6 || `there are $${R().points.length}$ crossings.`), why: '$h=0$ and $k=3$. There are six disks between the curves, three above and three below.' },
          { goal: 'Pull the curves apart with $k=3$.', setup: start, check: () => (K.v !== 3 ? 'take $k=3$.' : R().points.length === 0 || `there are $${R().points.length}$ crossings.`), why: 'For example $h=0.6$. But then the area above is larger than the area below.' },
          { goal: 'Let the two areas be equal, with fewer than $2$ crossings.', setup: start, impossible: true, check: () => (H.v !== 0 ? 'the areas are different.' : `there are $${R().points.length}$ crossings.`), why: 'If the areas are equal, the blue curve is not always above and not always below. So it must cross at least twice.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which disks count?
  disks: {
    height: 300, last: 250,
    desc: 'Two curves on a torus with three crossings and two disks between them.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let z = 'l', ver = 's'; const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('fh-z', () => z, (/** @type {string} */ v) => { z = v; change(); }), seen2 = fig.choice('fh-v', () => ver, (/** @type {string} */ v) => { ver = v; change(); }), D = () => diagram(z, z), term = (/** @type {number} */ i) => (D().nz[i] ? (ver === 's' ? '0' : 'U·b') : 'b');
      function draw() {
        seen1(); seen2(); fig.clear(); frame(P, 142, 126); sheet(P, [0, 1].map((i) => ver === 'u' || !D().nz[i]), [['z', z]]);
        const l = lines(fig, 312); l(48, ver === 's' ? 'simple version' : 'version with U', START); l(74, `∂a = ${term(0)}`, BOLD); l(96, `∂c = ${term(1)}`, BOLD); l(118, '∂b = 0', BOLD); l(152, 'homology:', START); l(174, ver === 's' ? 'dimension 1' : 'one copy of F₂[U]', bold('green'));
      }
      const start = () => { z = 'l'; ver = 's'; };
      const goals = fig.goals({
        state: () => ['ulo'.indexOf(z), +(ver === 'u')],
        targets: [
          { goal: 'Get $\\partial a=U\\cdot b$ and $\\partial c=b$.', setup: start, check: () => (term(0) === 'U·b' || (ver === 's' ? 'there is no $U$ in the simple version.' : '$z$ lies at another place.')), why: '$z$ lies in the upper disk. The homology is generated by $a+U\\cdot c$, since $\\partial(a+U\\cdot c)=U\\cdot b+U\\cdot b=0$.' },
          { goal: 'Take the version with $U$, and let no $U$ appear.', setup: start, check: () => (ver === 's' ? 'take the version with $U$.' : z === 'o' || 'a $U$ appears.'), why: '$z$ lies outside. Now $a+c$ generates the homology. It is again one copy of $\\mathbb F_2[U]$.' },
          { goal: 'Take the simple version, and get a homology with a dimension other than $1$.', setup: start, impossible: true, check: () => (ver === 'u' ? 'take the simple version.' : 'the dimension is $1$.'), why: 'At least one disk counts, so $b$ and one combination of $a$ and $c$ disappear. All three diagrams describe the sphere $S^3$, and the answer depends only on the space.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What do two marked points see?
  knot: {
    height: 300, last: 250,
    desc: 'The same diagram with two marked points.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let z = 'o', w = 'o'; const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('fh-x', () => z, (/** @type {string} */ v) => { z = v; change(); }), seen2 = fig.choice('fh-w', () => w, (/** @type {string} */ v) => { w = v; change(); }), D = () => diagram(z, w);
      function draw() {
        seen1(); seen2(); fig.clear(); frame(P, 142, 126); sheet(P, D().counts, [['z', z], ['w', w]]);
        const l = lines(fig, 312), g = D().gradings; l(48, `dimension: ${D().dimension}`, bold(D().dimension === 3 ? 'yellow' : 'green')); l(70, D().dimension === 3 ? 'the knot is a trefoil' : 'the knot is the unknot', BOLD); l(104, 'Alexander grading', START); ['a', 'b', 'c'].forEach((t, i) => l(126 + 20 * i, `${t}: ${neg(g[i])}`, START));
      }
      const start = () => { z = 'o'; w = 'o'; };
      const goals = fig.goals({
        state: () => ['ulo'.indexOf(z), 'ulo'.indexOf(w)],
        targets: [
          { goal: 'Get the dimension $3$, and let $a$ have the grading $1$.', setup: start, check: () => (D().dimension !== 3 ? `the dimension is $${D().dimension}$.` : D().gradings[0] === 1 || `$a$ has the grading $${D().gradings[0]}$.`), why: '$z$ lies in the upper disk and $w$ in the lower one. No disk is free, so all three crossings remain.' },
          { goal: 'Get the dimension $3$, and let $c$ have the grading $1$.', setup: start, check: () => (D().dimension !== 3 ? `the dimension is $${D().dimension}$.` : D().gradings[2] === 1 || `$c$ has the grading $${D().gradings[2]}$.`), why: 'Now $z$ and $w$ have changed their places. The knot is run through in the other direction, and the gradings $1,0,-1$ are the same.' },
          { goal: 'Get the dimension $2$.', setup: start, impossible: true, check: () => (`the dimension is $${D().dimension}$.`), why: 'Crossings disappear only in pairs. So the dimension of a diagram with three crossings is always odd.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which lens spaces bound a simple ball?
  terms: {
    height: 300, last: 250,
    desc: 'Bars above and below a line, one for each number i.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const N = slider(fig, 'fh-n', 3, () => change()), I = slider(fig, 'fh-i', 0, () => change()); const change = () => { goals.update(); draw(); }; const fit = () => { I.v = Math.min(I.v, N.v - 1); }, V = () => correction(N.v, I.v), zeros = () => range(0, N.v - 1).filter((i) => correction(N.v, i) === 0).length;
      function draw() {
        fit(); N.show(String(N.v)); I.show(String(I.v)); fig.clear(); frame(P, 142, 126); const p = N.v, w = 20, X = (/** @type {number} */ i) => (i - (p - 1) / 2) * (w + 1); P.path([[-134, -30], [134, -30]], { stroke: paint('mute') }); for (const i of range(0, p - 1)) { const d = correction(p, i), c = i === I.v ? 'yellow' : d === 0 ? 'green' : 'blue'; if (d !== 0) P.path(corners(X(i) - w / 2 + 2, Math.min(-30, -30 + 50 * d), w - 4, Math.abs(50 * d)), { close: 1, fill: wash(c, 46), stroke: paint(c) }); else P.dot([X(i), -30], 6.5, paint(c)); if (p < 9 || i % 2 === 0) P.text([X(i), -62], String(i), { ...SMALL, 'font-size': 14 }, 0, 5); }
        const l = lines(fig, 312); l(48, `the value at i = ${I.v}:`, START); l(70, `${frac((2 * I.v - p) ** 2 - p, 4 * p).replace('-', '−')}`, bold('yellow')); l(104, `zeros: ${zeros()}`, bold('green'));
      }
      const start = () => { N.v = 3; I.v = 0; };
      const goals = fig.goals({
        state: () => [N.v, I.v],
        targets: [
          { goal: 'Get a value $0$ for a space with $p\\gt1$.', setup: start, check: () => (N.v === 1 ? 'take a larger $p$.' : V() === 0 || 'this value is not $0$.'), why: '$p=4$ with $i=1$ or $3$, or $p=9$ with $i=3$ or $6$. We need $(2i-p)^2=p$, so $p$ must be a square.' },
          { goal: 'Take $p\\ge8$, and get the smallest value that is possible there.', setup: start, check: () => (N.v < 8 ? 'take a larger $p$.' : V() === Math.min(...range(0, N.v - 1).map((i) => correction(N.v, i))) || 'another value is smaller.'), why: '$i$ in the middle. For even $p$ the value there is $-\\frac14$.' },
          { goal: 'Take $p=9$, and find three places with the value $0$.', setup: start, impossible: true, check: () => (N.v !== 9 ? 'take $p=9$.' : `there are $${zeros()}$.`), why: 'Only $i=3$ and $i=6$. So $L(9,1)$ is not the boundary of a rational ball, since this needs $\\sqrt9=3$ zeros.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How do three spaces fit together?
  triangle: {
    height: 300, last: 250,
    desc: 'Bars for the spaces that come from a knot by surgery.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'o'; const N = slider(fig, 'fh-s', -3, () => change()); const change = () => { goals.update(); draw(); }; const seen1 = fig.choice('fh-c', () => k, (/** @type {string} */ v) => { k = v; change(); }), a = () => surgery(k, N.v), b = () => surgery(k, N.v + 1);
      function draw() {
        seen1(); N.show(neg(N.v)); fig.clear(); frame(P, 142, 126); for (const n of range(-6, 6)) { const d = surgery(k, n), c = n === N.v ? 'yellow' : n === N.v + 1 ? 'pink' : 'blue', x = 20 * n; P.path(corners(x - 8, -84, 16, 21 * d), { close: 1, fill: wash(c, 44), stroke: paint(c) }); if (n % 2 === 0) P.text([x, -102], neg(n), { ...SMALL, 'font-size': 14 }, 0, 5); } P.path([[-134, -84], [134, -84]], { stroke: paint('mute') });
        const l = lines(fig, 312); l(48, `Y(${neg(N.v)}): dimension ${a()}`, bold('yellow')); l(70, `Y(${neg(N.v + 1)}): dimension ${b()}`, bold('pink')); l(92, 'sphere: dimension 1', START); l(126, a() > b() ? `${a()} = ${b()} + 1` : `${b()} = ${a()} + 1`, BOLD);
      }
      const start = () => { k = 'o'; N.v = -3; };
      const goals = fig.goals({
        state: () => ['ote'.indexOf(k), N.v],
        targets: [
          { goal: 'Take the trefoil, and get a pink space whose dimension is the number $n+1$ itself.', setup: start, check: () => (k !== 't' ? 'take the trefoil.' : b() === N.v + 1 || `its dimension is $${b()}$.`), why: '$n\\ge0$. For positive numbers the trefoil gives the smallest possible dimension, as the unknot does.' },
          { goal: 'Take the figure-eight knot, and let the sphere and the yellow space add up to the pink one.', setup: start, check: () => (k !== 'e' ? 'take the figure-eight knot.' : b() === a() + 1 || 'here it is the other way round.'), why: '$n=-1$, or $n\\ge1$. One of the three dimensions is always the sum of the two others here.' },
          { goal: 'Take the figure-eight knot, and get a dimension of $|n|$ for the yellow space with $n\\ne0$.', setup: start, impossible: true, check: () => (k !== 'e' ? 'take the figure-eight knot.' : `it is $${a()}$ for $n=${N.v}$.`), why: 'It is always $|n|+2$. A theorem of Ozsváth and Szabó says which knots can give the dimension $n$: their Alexander polynomial has only the coefficients $1$ and $-1$. Here it has a coefficient $3$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How far is a torus knot from the unknot?
  torus: {
    height: 300, last: 250,
    desc: 'A grid of points, blue in a middle band and pink at two corners.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const A = slider(fig, 'fh-a', 2, () => change()), B = slider(fig, 'fh-b', 3, () => change()); const change = () => { goals.update(); draw(); }; const T = () => torusKnot(A.v, B.v), ok = () => gcd(A.v, B.v) === 1;
      function draw() {
        A.show(String(A.v)); B.show(String(B.v)); fig.clear(); frame(P, 142, 126); const p = A.v, q = B.v, u = 30, x0 = (-u * q) / 2, y0 = (-u * p) / 2, at = (/** @type {number} */ j, /** @type {number} */ i) => /** @type {Pt} */ ([x0 + u * j, y0 + u * i]); P.path([at(0, 0), at(q, 0), at(q, p), at(0, p)], { close: 1, fill: 'none', stroke: paint('mute') }); P.path([at(0, p / 2), at(q / 2, 0)], { stroke: paint('mute'), 'stroke-dasharray': '4 4' }); P.path([at(q / 2, p), at(q, p / 2)], { stroke: paint('mute'), 'stroke-dasharray': '4 4' }); for (const t of T().points) P.dot(at(t.j, t.i), 6.5, paint(t.border ? 'mute' : t.inside ? 'blue' : 'pink'));
        const l = lines(fig, 312); if (!ok()) { l(48, 'not a single curve:', bold('pink')); l(70, `p and q have the factor ${gcd(p, q)}`, START); } else { l(48, `half of all points: ${T().tau}`, bold('yellow')); l(82, 'half of blue', START); l(102, `minus pink: ${T().half}`, bold('blue')); }
      }
      const start = () => { A.v = 2; B.v = 3; };
      const goals = fig.goals({
        state: () => [A.v, B.v],
        targets: [
          { goal: 'Find a knot with $p\\ge3$ for which both numbers are $4$.', setup: start, check: () => (!ok() ? 'this is not a knot.' : A.v < 3 ? 'take $p\\ge3$.' : T().tau === 4 && T().half === 4 || `the numbers are $${T().tau}$ and $${T().half}$.`), why: '$p=3$ and $q=5$. All eight points are blue.' },
          { goal: 'Find a knot for which the two numbers differ.', setup: start, check: () => (!ok() ? 'this is not a knot.' : T().tau !== T().half || `both numbers are $${T().tau}$.`), why: 'For example $p=3,q=7$ or $p=4,q=5$: $6$ and $4$. Here the signature gives less than $\\tau$.' },
          { goal: 'Find a knot for which the blue number is larger than the yellow one.', setup: start, impossible: true, check: () => (!ok() ? 'this is not a knot.' : `the numbers are $${T().half}$ and $${T().tau}$.`), why: 'Pink points make the blue number smaller, and without them both are equal.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
