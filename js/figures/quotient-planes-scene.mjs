// ABOUTME: The figures of the page on stacks: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/quotient-planes.mjs for the live figures.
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

const range = (/** @type {number} */ a, /** @type {number} */ b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const mod = (/** @type {number} */ a, /** @type {number} */ n) => ((a % n) + n) % n;
/** @param {number} a @param {number} b @returns {number} */
export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
/** The turned colourings of a square: s has one digit for each corner. @param {string} s */
export const turns = (s) => range(0, 3).map((k) => s.slice(4 - k) + s.slice(0, 4 - k));
/** The number of turns that change nothing. @param {string} s */
export const fixing = (s) => turns(s).filter((t) => t === s).length;
/** The primes that occur in a with an odd exponent, and -1 for the sign. @param {number} a @returns {number[]} */
export const odd = (a) => { const r = a < 0 ? [-1] : []; let m = Math.abs(a); for (let p = 2; m > 1; p++) { let e = 0; while (m % p === 0) { m /= p; e++; } if (e % 2) r.push(p); } return r; };
/** The curves y² = x³ + ax + b over the field with p elements that are isomorphic to the given one. @param {number} p @param {number} a @param {number} b @returns {Pt[]} */
export const same = (p, a, b) => { const r = /** @type {Pt[]} */ ([]); for (let u = 1; u < p; u++) { const z = /** @type {Pt} */ ([(u ** 4 * a) % p, (u ** 6 * b) % p]); if (!r.some((w) => w[0] === z[0] && w[1] === z[1])) r.push(z); } return r; };
export const smooth = (/** @type {number} */ p, /** @type {number} */ a, /** @type {number} */ b) => (4 * a ** 3 + 27 * b ** 2) % p !== 0;
/** A sum of fractions 1/n, in lowest terms. @param {number[]} L @returns {Pt} */
export const mass = (L) => { let n = 0, d = 1; for (const x of L) { n = n * x + d; d *= x; const g = gcd(n, d); n /= g; d /= g; } return [n, d]; };

const WHITE = { stroke: 'var(--inset)', 'stroke-width': 1.5 }, NUM = { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700 };
const neg = (/** @type {number} */ x) => String(x).replace('-', '−');
/** The frame of a plane. @param {any} P @param {number} w @param {number} h  half width and half height in units */
const frame = (P, w, h) => P.path(corners(-w, -h, 2 * w, 2 * h), { close: 1, fill: 'var(--inset)', stroke: paint('line') });
/** A line from p to q that stops r pixels before both ends, with a head at q. @param {any} P @param {Pt} p @param {Pt} q @param {number} r @param {string} color @param {number} [w] */
const go = (P, p, q, r, color, w = 1.8) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], a = /** @type {Pt} */ ([p[0] + r * u[0], p[1] + r * u[1]]), b = /** @type {Pt} */ ([q[0] - (r + 2) * u[0], q[1] - (r + 2) * u[1]]), h = /** @type {Pt} */ ([b[0] - 9 * u[0], b[1] - 9 * u[1]]); P.path([a, h], { stroke: paint(color), 'stroke-width': w }); P.path([b, [h[0] - 5 * u[1], h[1] + 5 * u[0]], [h[0] + 5 * u[1], h[1] - 5 * u[0]]], { close: 1, fill: paint(color), stroke: 'none' }); };
/** A circle of radius r. @param {any} P @param {Pt} z @param {number} r @param {any} style */
const ring = (P, z, r, style) => P.path(Array.from({ length: 28 }, (_, i) => /** @type {Pt} */ ([z[0] + r * Math.cos((Math.PI * i) / 14), z[1] + r * Math.sin((Math.PI * i) / 14)])), { close: 1, ...style });
/** A point with a letter in it: filled if it is in the set. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const knob = (P, z, t, on, color) => { ring(P, z, 12, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 2, 'pointer-events': 'none' }); if (t) P.text(z, t, { ...NUM, fill: on ? 'var(--on-accent)' : 'var(--ink)', 'pointer-events': 'none' }, 0, 5); };
const SMALL = { ...NUM, 'font-size': 12, 'font-weight': 400, ...mid('mute') };
/** A slider with its number. @param {any} fig @param {string} id @param {number} start @param {() => void} change */
function slider(fig, id, start, change) { const s = fig.control(id, start), o = fig.control(id + '-v'); s.addEventListener('input', change); return { get v() { return +s.value; }, set v(x) { s.value = x; }, show(/** @type {string} */ t) { o.textContent = t; } }; }

const dec = (/** @type {number} */ x, /** @type {number} */ k = 3) => neg(+x.toFixed(k)), pts = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** A smaller knob, for long rows. @param {any} P @param {Pt} z @param {string} t @param {boolean} on @param {string} color */
const disk = (P, z, t, on, color) => { ring(P, z, 10.5, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(on ? color : 'mute'), 'stroke-width': 1.6 }); P.text(z, t, { ...NUM, 'font-size': 13, fill: on ? 'var(--on-accent)' : 'var(--ink)' }, 0, 5); };

/** A power of t for a text. @param {number} k */
const sup = (k) => '⁰¹²³⁴⁵⁶'[k], pw = (/** @type {number} */ k) => (k === 1 ? 't' : `t${sup(k)}`);
/** A fraction in lowest terms for a text. @param {number} n @param {number} d */
const frac = (n, d) => { const g = gcd(n, d); return d === g ? String(n / g) : `${n / g}/${d / g}`; };

export const FIGURES = {
  // Turn a coloured square.
  orbits: {
    height: 300, last: 250,
    desc: 'A square with four corners, yellow or empty. On the right the four pictures that arise by turning it.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let s = '1000'; const change = () => { goals.update(); draw(); }, C = /** @type {Pt[]} */ ([[-1, 1], [1, 1], [1, -1], [-1, -1]]), f = () => fixing(s), o = () => new Set(turns(s)).size;
      function draw() {
        fig.clear(); frame(P, 142, 126); P.path(C.map((c) => /** @type {Pt} */ ([-62 + 38 * c[0], 38 * c[1]])), { close: 1, stroke: paint('mute'), 'stroke-width': 2 }); C.forEach((c, i) => { const z = /** @type {Pt} */ ([-62 + 38 * c[0], 38 * c[1]]), on = s[i] === '1'; ring(P, z, 13, { fill: on ? paint('yellow') : 'var(--inset)', stroke: paint(on ? 'yellow' : 'mute'), 'stroke-width': 2 }); P.tap(`c${i}`, `corner ${i + 1}`, on, corners(z[0] - 18, z[1] - 18, 36, 36), () => { s = s.slice(0, i) + (on ? '0' : '1') + s.slice(i + 1); change(); }); });
        turns(s).forEach((t, k) => { const y = 88 - 59 * k, first = turns(s).indexOf(t) === k; P.path(C.map((c) => /** @type {Pt} */ ([62 + 14 * c[0], y + 14 * c[1]])), { close: 1, stroke: paint(first ? 'blue' : 'mute'), 'stroke-width': 1.6 }); C.forEach((c, i) => P.dot([62 + 14 * c[0], y + 14 * c[1]], 5, paint(t[i] === '1' ? 'yellow' : 'inset'), { stroke: paint(t[i] === '1' ? 'yellow' : 'mute'), 'stroke-width': 1.2 })); P.text([100, y], `${90 * k}°`, { ...NUM, 'font-size': 13, ...mid('mute') }, 6, 5); });
        const l = lines(fig, 312); l(48, `different pictures: ${o()}`, bold('blue')); l(84, 'turns that change nothing:'); l(108, turns(s).map((t, k) => (t === s ? `${90 * k}°` : '')).filter(Boolean).join(', '), bold('yellow')); l(132, `their number: ${f()}`, bold('yellow')); l(168, `${o()} · ${f()} = 4`, BOLD); l(204, 'grey: a picture that repeats');
      }
      const start = () => { s = '1000'; };
      const goals = fig.goals({
        state: () => [...s].map(Number),
        targets: [
          { goal: 'Find a colouring with exactly $2$ different pictures.', setup: start, check: () => (o() === 2 || `there ${o() === 1 ? 'is' : 'are'} $${o()}$.`), hint: 'The half turn must change nothing.', why: 'Two opposite corners are yellow. The turns by $0^\\circ$ and $180^\\circ$ change nothing, and $2\\cdot2=4$.' },
          { goal: 'Find a colouring that no turn changes.', setup: start, check: () => (o() === 1 || `there are $${o()}$ different pictures.`), hint: 'All corners must look the same.', why: 'All corners are equal. The orbit has only one element, and all $4$ turns are symmetries.' },
          { goal: 'Find a colouring with exactly $3$ different pictures.', setup: start, impossible: true, check: () => `there ${o() === 1 ? 'is' : 'are'} $${o()}$.`, why: 'The number of pictures times the number of symmetries is $4$. So it divides $4$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Glue the ends of a family.
  twist: {
    height: 300, last: 250,
    desc: 'A circle with a small triangle over each point. At the top the ends are glued with a turn of the triangle. The chosen corner is followed around the circle.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), G = slider(fig, 'sk-g', 0, () => change()), W = slider(fig, 'sk-w', 1, () => change()); const change = () => { goals.update(); draw(); }, end = () => mod(G.v * W.v, 3), COL = ['yellow', 'blue', 'green'];
      function draw() {
        G.show(`${120 * G.v}°`); W.show(String(W.v)); fig.clear(); frame(P, 142, 126); ring(P, [0, 0], 78, { stroke: paint('mute'), 'stroke-width': 1.6 }); P.path([[0, 58], [0, 98]], { stroke: paint('pink'), 'stroke-width': 3 });
        for (const i of range(0, 8)) { const t = Math.PI / 2 - (2 * Math.PI * (i + 0.5)) / 9, z = /** @type {Pt} */ ([78 * Math.cos(t), 78 * Math.sin(t)]), q = range(0, 2).map((j) => { const w = Math.PI / 2 - (2 * Math.PI * j) / 3; return /** @type {Pt} */ ([z[0] + 16 * Math.cos(w), z[1] + 16 * Math.sin(w)]); }); P.path(q, { close: 1, fill: 'var(--inset)', stroke: paint('ink'), 'stroke-width': 1.4 }); q.forEach((c, j) => P.dot(c, 4.5, paint(COL[j]), WHITE)); }
        P.text([0, 0], 'glued with', { ...NUM, ...mid('pink') }, 0, -4); P.text([0, 0], `${120 * G.v}°`, { ...NUM, ...mid('pink') }, 0, 16);
        const l = lines(fig, 312), nm = ['yellow', 'blue', 'green']; l(48, 'each fibre: one triangle'); l(84, `begin at the corner: yellow`, bold('yellow')); l(108, `times around: ${W.v}`); l(132, `end at the corner: ${nm[end()]}`, bold(nm[end()])); l(168, 'a corner that returns'); l(192, G.v ? 'after one trip: none' : 'after one trip: all', bold(G.v ? 'pink' : 'green'));
      }
      const start = (/** @type {number} */ g, /** @type {number} */ w) => () => { G.v = g; W.v = w; };
      const goals = fig.goals({
        state: () => [G.v, W.v],
        targets: [
          { goal: 'Find a gluing for which the yellow corner does not return after one trip.', setup: start(0, 1), check: () => (W.v !== 1 ? 'go around once.' : end() !== 0 || 'it returns.'), hint: 'Turn the triangle at the pink place.', why: 'We cannot choose a corner in each fibre in a continuous way. So this family is not the constant one, although all its fibres are the same triangle.' },
          { goal: 'Take the gluing with $240^\\circ$. How often must you go around until yellow returns?', setup: start(2, 1), check: () => (G.v !== 2 ? 'take $240^\\circ$.' : W.v ? end() === 0 || `it ends at ${['yellow', 'blue', 'green'][end()]}.` : 'go around at least once.'), hint: 'Each trip adds $240^\\circ$.', why: 'After $3$ trips we have turned by $720^\\circ$, and this is two full turns.' },
          { goal: 'Find a gluing for which some fibre is not a triangle.', setup: start(0, 1), impossible: true, check: () => 'all fibres are triangles.', why: 'Gluing changes only how the fibres are connected. If we look only at each fibre alone, we cannot distinguish the three families.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Do the gluings fit?
  cocycle: {
    height: 300, last: 250,
    desc: 'Three overlapping patches. On each overlap a gluing is a turn by a multiple of 120 degrees. All three patches meet in the middle.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let g = [1, 1, 0], hand = false; const change = () => { goals.update(); draw(); }, ok = () => mod(g[0] + g[1] - g[2], 3) === 0, Z = /** @type {Pt[]} */ ([[-44, 34], [44, 34], [0, -42]]), M = /** @type {Pt[]} */ ([[0, 62], [47, -22], [-47, -22]]), N = ['1', '2', '3'], E = ['a', 'b', 'c'], T = (/** @type {number} */ k) => `${120 * k}°`;
      const turn = (/** @type {number} */ i) => { g = [[1, 0, 1], [-1, 1, 0], [0, -1, -1]][i].map((d, j) => mod(g[j] + d, 3)); change(); };
      function draw() {
        fig.clear(); frame(P, 142, 126); Z.forEach((z) => ring(P, z, 68, { fill: wash('blue', 9), stroke: paint('blue'), 'stroke-width': 1.6 }));
        Z.forEach((_, i) => { const q = /** @type {Pt[]} */ ([[-82, 62], [82, 62], [0, -84]])[i]; ring(P, q, 14, { fill: 'var(--inset)', stroke: paint('blue'), 'stroke-width': 2 }); P.text(q, N[i], { ...NUM, 'pointer-events': 'none' }, 0, 5); P.tap(`p${i}`, `turn the patch ${N[i]}`, false, corners(q[0] - 18, q[1] - 18, 36, 36), () => turn(i)); });
        M.forEach((z, i) => { P.path(corners(z[0] - 24, z[1] - 13, 48, 26), { close: 1, fill: 'var(--inset)', stroke: paint('yellow'), 'stroke-width': 1.6 }); P.text(z, T(g[i]), { ...NUM, 'font-size': 14, ...mid('yellow'), 'pointer-events': 'none' }, 0, 5); P.tap(`g${i}`, `the gluing ${E[i]}: ${T(g[i])}`, false, corners(z[0] - 24, z[1] - 13, 48, 26), () => { hand = true; g = g.map((v, j) => (j === i ? mod(v + 1, 3) : v)); change(); }); }); P.dot([0, 10], 6, paint(ok() ? 'green' : 'pink'), WHITE);
        const l = lines(fig, 312); l(48, 'yellow: the gluings', bold('yellow')); l(72, `a: from 2 to 1: ${T(g[0])}`); l(96, `b: from 3 to 2: ${T(g[1])}`); l(120, `c: from 3 to 1: ${T(g[2])}`); l(156, `a + b = ${T(mod(g[0] + g[1], 3))}`, BOLD); l(180, ok() ? 'this is c: they fit' : 'this is not c', bold(ok() ? 'green' : 'pink')); l(216, 'tap 1, 2 or 3: turn it');
      }
      const start = (/** @type {number[]} */ v) => () => { g = [...v]; hand = false; };
      const goals = fig.goals({
        state: () => [...g, hand ? 1 : 0],
        targets: [
          { goal: 'Keep $a=120^\\circ$ and $b=120^\\circ$. Change $c$ until the three gluings fit.', setup: start([1, 1, 0]), check: () => (g[0] !== 1 || g[1] !== 1 ? 'keep $a$ and $b$.' : ok() || '$a+b$ is not $c$.'), hint: 'Tap the yellow box between $1$ and $3$.', why: 'In the middle all three patches meet. The way from $3$ to $1$ must give the same result directly and through $2$. This is the condition $c=a+b$.' },
          { goal: 'The gluings fit. Now turn only the patches until all three gluings are $0^\\circ$.', setup: start([1, 1, 2]), check: () => (hand ? 'you have changed a gluing. Choose the goal again and turn only the patches.' : g.every((v) => v === 0) || 'not all of them are $0^\\circ$.'), hint: 'First make $a=0^\\circ$ with patch $1$ or $2$.', why: 'After the turns the triangles fit without any gluing. So the family over the three patches is the constant one. If the gluings fit in the middle, this is always possible.' },
          { goal: 'The gluings do not fit. Turn only the patches until they fit.', setup: start([1, 1, 0]), impossible: true, check: () => (hand ? 'you have changed a gluing. Choose the goal again and turn only the patches.' : 'they do not fit.'), why: 'If we turn a patch, $a+b-c$ does not change. For example, turning patch $2$ makes $a$ smaller by $120^\\circ$ and $b$ larger by the same angle.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // When is a times a square equal to b?
  squares: {
    height: 300, last: 250,
    desc: 'Two numbers a and b, each with boxes for the sign and the primes 2, 3, 5 and 7. A box is filled if the exponent is odd.',
    draw(fig) {
      const LIST = [-9, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 18, 20], S = [-1, 2, 3, 5, 7], P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'sk-a', 7, () => change()), B = slider(fig, 'sk-b', 8, () => change()); const change = () => { goals.update(); draw(); }, a = () => LIST[A.v], b = () => LIST[B.v], q = () => odd(a() * b()).length === 0, prime = (/** @type {number} */ v) => [2, 3, 5, 7].includes(v), root = () => Math.sqrt(a() * b());
      function draw() {
        A.show(neg(a())); B.show(neg(b())); fig.clear(); frame(P, 142, 126); for (const [y, v, c, n] of /** @type {[number, number, string, string][]} */ ([[44, a(), 'yellow', 'a'], [-62, b(), 'blue', 'b']])) { P.text([0, y + 44], `${n} = ${neg(v)}`, { ...NUM, ...mid(c) }, 0, 5); S.forEach((p, i) => { const x = -100 + 50 * i, on = odd(v).includes(p); P.path(corners(x - 20, y - 20, 40, 40), { close: 1, fill: on ? wash(c, 45) : 'var(--inset)', stroke: paint(on ? c : 'mute'), 'stroke-width': 1.8 }); P.text([x, y], neg(p), { ...NUM, ...mid(on ? 'ink' : 'mute') }, 0, 5); }); }
        const l = lines(fig, 312); l(48, 'filled: odd exponent'); l(84, `x² = ${neg(a())}`, bold('yellow')); l(108, odd(a()).length ? 'no solution in fractions' : `x = ±${Math.sqrt(a())}`); l(144, `y² = ${neg(b())}`, bold('blue')); l(168, odd(b()).length ? 'no solution in fractions' : `y = ±${Math.sqrt(b())}`); l(204, q() ? 'isomorphic:' : 'not isomorphic', bold(q() ? 'green' : 'pink')); if (q()) l(228, a() === b() ? 'y = x' : `y = x · ${frac(Math.abs(root()), Math.abs(a()))}`, bold('green'));
      }
      const start = (/** @type {number} */ u, /** @type {number} */ v) => () => { A.v = u; B.v = v; };
      const goals = fig.goals({
        state: () => [A.v, B.v],
        targets: [
          { goal: 'Find two different numbers $a$ and $b$ that are not squares and give isomorphic torsors.', setup: start(7, 8), check: () => (a() === b() ? 'the numbers are equal.' : !odd(a()).length || !odd(b()).length ? 'one of them is a square.' : q() || 'they are not isomorphic.'), hint: 'All boxes must agree. Try $2$ and $8$.', why: 'If $b=ac^2$, then $y=cx$ turns solutions of $x^2=a$ into solutions of $y^2=b$.' },
          { goal: 'Find a number $a\\gt1$ whose torsor is trivial.', setup: start(7, 8), check: () => (a() <= 1 ? 'take $a\\gt1$.' : !odd(a()).length || 'there is no solution in fractions.'), hint: 'No box may be filled.', why: 'If $a$ is a square, the equation has two solutions, and the group with two elements exchanges them. This is the trivial torsor.' },
          { goal: 'Find two different primes that give isomorphic torsors.', setup: start(7, 8), impossible: true, check: () => (!prime(a()) || !prime(b()) ? 'both numbers must be primes.' : a() === b() ? 'the primes are equal.' : 'they are not isomorphic.'), why: 'For different primes $p$ and $q$ the product $pq$ is not a square. So there are infinitely many classes of torsors over $\\mathbb Q$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Walk around the special point.
  turns: {
    height: 300, last: 250,
    desc: 'Left the plane of z with the angles of the group. Right the plane of w, where w is a power of z. The yellow path goes around 0.',
    draw(fig) {
      const PL = fig.plane(80, 140, 1, 70, 126, true), PR = fig.plane(224, 140, 1, 70, 126, true), W = slider(fig, 'sk-t', 2, () => change()), R = slider(fig, 'sk-r', 2, () => change()); let n = 3; const change = () => { goals.update(); draw(); }, show = fig.choice('sk-n', () => String(n), (/** @type {string} */ v) => { n = +v; change(); }), rad = () => 19 * R.v, t = () => W.v / 4, home = () => R.v === 0 || W.v % (4 * n) === 0;
      function draw() {
        show(); W.show(dec(t(), 2)); R.show(R.v ? dec(R.v / 2, 1) : '0'); fig.clear(); for (const P of [PL, PR]) frame(P, 70, 126); PL.text([0, 100], 'z', { ...NUM, ...mid('yellow') }, 0, 5); PR.text([0, 100], `w = z${'⁰¹²³⁴⁵⁶'[n]}`, { ...NUM, ...mid('blue') }, 0, 5); for (const P of [PL, PR]) P.path([[-64, 0], [64, 0]], { stroke: paint('line') });
        for (const k of range(0, n - 1)) PL.path([[0, 0], [60 * Math.cos((2 * Math.PI * k) / n), 60 * Math.sin((2 * Math.PI * k) / n)]], { stroke: paint('violet'), 'stroke-width': 1.4, 'stroke-dasharray': '3 3' }); const at = (/** @type {number} */ r, /** @type {number} */ u) => /** @type {Pt} */ ([r * Math.cos(2 * Math.PI * u), r * Math.sin(2 * Math.PI * u)]), w = [0, 14, 28, 42][R.v];
        if (R.v) { const N = Math.max(2, 10 * W.v); if (W.v) { PL.path(range(0, N).map((i) => at(rad(), (t() * i) / N / n)), { stroke: paint('yellow'), 'stroke-width': 2.4 }); PR.path(range(0, N).map((i) => at(w + (4 * t() * i) / N, (t() * i) / N)), { stroke: paint('blue'), 'stroke-width': 2 }); } PL.dot(at(rad(), 0), 5, paint('ink'), WHITE); PL.dot(at(rad(), t() / n), 6, paint('yellow'), WHITE); PR.dot(at(w + 4 * t(), t()), 6, paint('blue'), WHITE); } else { PL.dot([0, 0], 6, paint('yellow'), WHITE); PR.dot([0, 0], 6, paint('blue'), WHITE); }
        const l = lines(fig, 312); l(48, `group: turns by 360°/${n}`, bold('violet')); l(84, R.v ? `w: ${dec(t(), 2)} times around` : 'w stays at 0', bold('blue')); l(108, R.v ? `z turns by ${dec((360 * t()) / n, 0)}°` : 'z stays at 0', bold('yellow')); l(144, home() ? 'z is back' : t() % 1 ? 'w is not back yet' : 'w is back, z is not', bold(home() ? 'green' : 'pink')); l(180, 'symmetries of the point:'); l(204, String(R.v ? 1 : n), BOLD);
      }
      const start = (/** @type {number} */ m, /** @type {number} */ u, /** @type {number} */ v) => () => { n = m; W.v = u; R.v = v; };
      const goals = fig.goals({
        state: () => [n, W.v, R.v],
        targets: [
          { goal: 'Take the group with $3$ elements and a point $z\\ne0$. Let $w$ go around until $z$ is back.', setup: start(3, 2, 2), check: () => (n !== 3 ? 'take $n=3$.' : !R.v ? 'take a point $z\\ne0$.' : W.v === 0 ? 'go around at least once.' : home() || '$z$ is not back.'), hint: 'Each trip of $w$ turns $z$ by $120^\\circ$.', why: 'After $3$ trips $z$ is back. After one trip of $w$ we are at another point of the same orbit, and the group element that connects them is what the quotient space forgets.' },
          { goal: 'Find a point with more than one symmetry.', setup: start(3, 2, 2), check: () => (R.v === 0 || 'this point has only one symmetry, the turn by $0^\\circ$.'), hint: 'Which point does not move?', why: 'Only $z=0$ is fixed by all turns. In the quotient stack this point keeps a group with $n$ elements.' },
          { goal: 'Find a point $z\\ne0$ and an $n$ for which $z$ is back after exactly one trip of $w$.', setup: start(3, 2, 2), impossible: true, check: () => (!R.v ? 'take a point $z\\ne0$.' : W.v !== 4 ? 'let $w$ go around exactly once.' : '$z$ is not back.'), why: 'After one trip $z$ has turned by $\\frac{360^\\circ}n$. For $n\\ge2$ this is not a full turn.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Choose two weights.
  weights: {
    height: 300, last: 250,
    desc: 'Three kinds of points of a weighted projective line, drawn as boxes, each with the number of its symmetries.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'sk-u', 0, () => change()), B = slider(fig, 'sk-v', 1, () => change()); const change = () => { goals.update(); draw(); }, a = () => A.v + 1, b = () => B.v + 1, g = () => gcd(a(), b());
      function draw() {
        A.show(String(a())); B.show(String(b())); fig.clear(); frame(P, 142, 126); P.path(range(0, 40).map((i) => /** @type {Pt} */ ([-104 + 5.2 * i, 18 + 26 * Math.sin((Math.PI * i) / 40)])), { stroke: paint('blue'), 'stroke-width': 2.4 });
        for (const [x, y, n, c, s] of /** @type {[number, number, number, string, string][]} */ ([[-104, 18, a(), 'yellow', '(1 : 0)'], [104, 18, b(), 'green', '(0 : 1)'], [0, 44, g(), 'blue', '(x : y)']])) { ring(P, [x, y], 17, { fill: 'var(--inset)', stroke: paint(c), 'stroke-width': 2.4 }); P.text([x, y], String(n), { ...NUM }, 0, 5); P.text([x, y], s, { ...NUM, 'font-size': 14, ...mid(c) }, 0, x ? 42 : -26); } P.text([0, -70], `t · (x, y) = (${pw(a())}x, ${pw(b())}y)`, NUM, 0, 5);
        const l = lines(fig, 312), one = (/** @type {number} */ n) => `${n} ${n === 1 ? 'symmetry' : 'symmetries'}`; l(48, 'in the circles: symmetries'); l(84, `(1 : 0): t${sup(a())} = 1`, bold('yellow')); l(108, one(a())); l(144, `(0 : 1): t${sup(b())} = 1`, bold('green')); l(168, one(b())); l(204, 'x ≠ 0, y ≠ 0: both hold', bold('blue')); l(228, one(g()));
      }
      const start = (/** @type {number} */ u, /** @type {number} */ v) => () => { A.v = u; B.v = v; };
      const goals = fig.goals({
        state: () => [A.v, B.v],
        targets: [
          { goal: 'Find weights for which no point has more than one symmetry.', setup: start(0, 1), check: () => (a() === 1 && b() === 1 || 'some point has more symmetries.'), hint: 'Both numbers must be $1$.', why: 'With the weights $1$ and $1$ we get the usual projective line $\\mathbb P^1$. This quotient is a scheme.' },
          { goal: 'Find weights for which each point has at least $2$ symmetries, but the three circles show three different numbers.', setup: start(0, 1), check: () => (g() < 2 ? 'some points have only one symmetry.' : new Set([a(), b(), g()]).size === 3 || 'two of the numbers are equal.'), hint: 'The third number is the greatest common divisor.', why: 'The weights $4$ and $6$ give the numbers $4$, $6$ and $2$. We will meet them in the next section: this is the stack of elliptic curves together with one more point.' },
          { goal: 'Find weights for which the points with $x\\ne0$, $y\\ne0$ have more symmetries than $(1:0)$.', setup: start(0, 1), impossible: true, check: () => `they have $${g()}$, and $(1:0)$ has $${a()}$.`, why: 'If $t$ is a symmetry of $(x,y)$ with $x\\ne0$, then $t^a=1$. So it is also a symmetry of $(1,0)$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Count elliptic curves.
  curves: {
    height: 300, last: 250,
    desc: 'A table of all pairs (a, b) modulo p. Each pair stands for the curve y² = x³ + ax + b. The curves that are isomorphic to the chosen one are yellow.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let p = 7, z = /** @type {Pt} */ ([1, 1]); const change = () => { goals.update(); draw(); }, show = fig.choice('sk-p', () => String(p), (/** @type {string} */ v) => { p = +v; z = [1, 1]; change(); }), O = () => same(p, z[0], z[1]), aut = () => (p - 1) / O().length;
      function draw() {
        show(); fig.clear(); frame(P, 142, 126); const S = 210 / p, X = (/** @type {number} */ a) => -96 + S * a, Y = (/** @type {number} */ b) => 88 - S * (b + 1); const o = O(); for (const a of range(0, p - 1)) { P.text([X(a) + S / 2, 98], String(a), SMALL, 0, 4); P.text([-110, Y(a) + S / 2], String(a), SMALL, 0, 4); for (const b of range(0, p - 1)) { const good = smooth(p, a, b), on = o.some((w) => w[0] === a && w[1] === b), me = z[0] === a && z[1] === b, c = corners(X(a) + 1, Y(b) + 1, S - 2, S - 2); P.path(c, { close: 1, fill: on ? wash('yellow', 55) : good ? wash('blue', 18) : 'transparent', stroke: paint(me ? 'yellow' : 'line'), 'stroke-width': me ? 2.6 : 1 }); if (!good) P.path([[X(a) + S / 2 - 4, Y(b) + S / 2 - 4], [X(a) + S / 2 + 4, Y(b) + S / 2 + 4]], { stroke: paint('mute'), 'stroke-width': 1.6 }); else P.tap(`z${a}${b}`, `the curve a = ${a}, b = ${b}`, me, c, () => { z = [a, b]; change(); }); } } P.text([-126, 98], 'b', SMALL, 0, 4); P.text([-126, 98], 'a →', SMALL, 24, -12);
        const l = lines(fig, 312); l(48, `y² = x³${z[0] ? ` + ${z[0] === 1 ? '' : z[0]}x` : ''}${z[1] ? ` + ${z[1]}` : ''}`, bold('yellow')); l(72, `modulo ${p}`); l(108, `isomorphic: ${O().length} ${O().length === 1 ? 'pair' : 'pairs'}`, bold('yellow')); l(132, `automorphisms: ${aut()}`, BOLD); l(168, `${O().length} · ${aut()} = ${p - 1}`); l(204, `blue and yellow: ${p * p - p} pairs`, bold('blue')); l(228, `${p * p - p}/${p - 1} = ${p}`, BOLD);
      }
      const start = (/** @type {number} */ q, /** @type {Pt} */ w) => () => { p = q; z = w; };
      const goals = fig.goals({
        state: () => [p, z[0], z[1]],
        targets: [
          { goal: 'Take $p=7$. Find a curve with $6$ automorphisms.', setup: start(7, [1, 1]), check: () => (p !== 7 ? 'take $p=7$.' : aut() === 6 || `this one has $${aut()}$.`), hint: 'Try $a=0$.', why: 'For $a=0$ the map $(x,y)\\mapsto(u^2x,u^3y)$ needs only $u^6=1$. Modulo $7$ this is true for all $u\\ne0$. So this curve is isomorphic only to itself in the table.' },
          { goal: 'Take $p=5$. Find a curve with $4$ automorphisms.', setup: start(5, [1, 1]), check: () => (p !== 5 ? 'take $p=5$.' : aut() === 4 || `this one has $${aut()}$.`), hint: 'Now try $b=0$.', why: 'For $b=0$ the condition is $u^4=1$, and modulo $5$ it is true for all $u\\ne0$.' },
          { goal: 'Find a curve with only one automorphism.', setup: start(7, [1, 1]), impossible: true, check: () => `this one has $${aut()}$.`, why: 'For each curve $u=-1$ gives the automorphism $(x,y)\\mapsto(x,-y)$. So each elliptic curve has at least two.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What does the coarse space see?
  forget: {
    height: 300, last: 250,
    desc: 'Three points of a stack above, each with its number of symmetries, and the three points of its coarse space below.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let s = [1, 1, 1]; const change = () => { goals.update(); draw(); }, m = () => mass(s), X = [-90, 0, 90], show = (/** @type {Pt} */ q) => (q[1] === 1 ? String(q[0]) : `${q[0]}/${q[1]}`);
      function draw() {
        fig.clear(); frame(P, 142, 126); P.text([0, 104], 'the stack', { ...NUM, ...mid('yellow') }, 0, 5); P.text([0, -108], 'its coarse space', { ...NUM, ...mid('blue') }, 0, 5); P.path([[-128, -74], [128, -74]], { stroke: paint('blue'), 'stroke-width': 1.6 }); X.forEach((x, i) => { for (const k of range(0, s[i] - 1)) { const t = Math.PI / 2 + (2 * Math.PI * k) / s[i]; P.path([[x, 44], [x + 30 * Math.cos(t), 44 + 30 * Math.sin(t)]], { stroke: paint('yellow'), 'stroke-width': 2 }); } ring(P, [x, 44], 15, { fill: 'var(--inset)', stroke: paint('yellow'), 'stroke-width': 2.2 }); P.text([x, 44], String(s[i]), { ...NUM, 'pointer-events': 'none' }, 0, 5); P.tap(`x${i}`, `the point ${i + 1}: ${s[i]} ${s[i] === 1 ? 'symmetry' : 'symmetries'}`, false, corners(x - 32, 12, 64, 64), () => { s = s.map((v, j) => (j === i ? (v % 6) + 1 : v)); change(); }); go(P, [x, 4], [x, -66], 0, 'mute'); P.dot([x, -74], 6, paint('blue'), WHITE); });
        const l = lines(fig, 312); l(48, 'symmetries:', bold('yellow')); l(72, s.join(', '), bold('yellow')); l(108, 'weighted number of points:'); l(132, `${s.map((v) => (v === 1 ? '1' : `1/${v}`)).join(' + ')} = ${show(m())}`, BOLD); l(168, 'points below: 3', bold('blue')); l(204, 'tap a point: 1 to 6');
      }
      const start = () => { s = [1, 1, 1]; };
      const goals = fig.goals({
        state: () => [...s],
        targets: [
          { goal: 'Choose the symmetries so that the weighted number is $1$.', setup: start, check: () => (m()[0] === 1 && m()[1] === 1 || (m()[1] === 1 ? `it is $${m()[0]}$.` : `it is $\\frac{${m()[0]}}{${m()[1]}}$.`)), hint: 'For example three equal fractions.', why: 'There are three ways: $\\frac13+\\frac13+\\frac13$, $\\frac12+\\frac14+\\frac14$ and $\\frac12+\\frac13+\\frac16$. The coarse space is the same for all of them.' },
          { goal: 'Make the weighted number $\\frac56$.', setup: start, check: () => (m()[0] === 5 && m()[1] === 6 || (m()[1] === 1 ? `it is $${m()[0]}$.` : `it is $\\frac{${m()[0]}}{${m()[1]}}$.`)), hint: 'Begin with $\\frac12$. What is missing is $\\frac13=\\frac16+\\frac16$.', why: '$\\frac12+\\frac16+\\frac16$, $\\frac13+\\frac13+\\frac16$ and $\\frac13+\\frac14+\\frac14$ all give $\\frac56$. So even this number does not determine the groups.' },
          { goal: 'Change the symmetries so that the coarse space below changes.', setup: start, impossible: true, check: () => 'it has three points, as before.', why: 'The coarse space knows only the classes of points. All symmetries are forgotten.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
