// ABOUTME: The figures of the page on microlocal analysis: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/covector-planes.mjs for the live figures.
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
/** A smooth window that is 0 outside of (−1, 1). @param {number} s */
export const bump = (s) => (Math.abs(s) >= 1 ? 0 : Math.exp(1 - 1 / (1 - s * s)));
/** |∫ b(s) e^(−iws) ds| over s > from. @param {number} from @param {number} w */
export const wave = (from, w) => { const a = Math.max(-1, from), n = 800, h = (1 - a) / n; let x = 0, y = 0; if (a >= 1) return 0; for (let i = 0; i <= n; i++) { const s = a + h * i, g = bump(s) * (i % n ? (i % 2 ? 4 : 2) : 1); x += g * Math.cos(w * s); y -= g * Math.sin(w * s); } return (Math.hypot(x, y) * h) / 3; };
/** R times the probe at distance d from the edge, in the direction t from the normal, for the frequency R. @param {number} d @param {number} t @param {number} R */
export const probe = (d, t, R) => R * wave(-d, R * Math.cos(t)) * wave(-1, R * Math.sin(t));
/** The symbols of the four operators at the frequency k. */
export const SYMBOLS = /** @type {Record<string, (k: number) => number>} */ ({ d: (k) => k * k, e: (k) => 1 + k * k, r: (k) => Math.sqrt(1 + k * k), i: (k) => 1 / (1 + k * k) });
/** The ray for the speed y that starts at (0, 1) at the angle a: point and direction at the time t. @param {number} a @param {number} t */
export const ray = (a, t) => { const f = (a - Math.PI / 2) / 2, c = Math.cos(f), s = Math.sin(f), r = Math.exp(t), n = c * c + s * s * r * r; return { x: (c * s * (1 - r * r)) / n, y: r / n, angle: Math.PI / 2 - 2 * Math.atan2(-s * r, c) }; };
/** The angles in [0, 180) where a cos² + b sin² is 0. @param {number} a @param {number} b */
export const zeros = (a, b) => { if (!a && !b) return []; if (!a) return [0]; if (!b) return [90]; if (a * b > 0) return []; const t = (Math.atan(Math.sqrt(-a / b)) * 180) / Math.PI; return [t, 180 - t]; };
/** The front that moved inwards by d from the ellipse with half axes a, b, at the angle t. @param {number} a @param {number} b @param {number} t @param {number} d */
export const front = (a, b, t, d) => { const n = Math.hypot(b * Math.cos(t), a * Math.sin(t)); return [a * Math.cos(t) - (d * b * Math.cos(t)) / n, b * Math.sin(t) - (d * a * Math.sin(t)) / n]; };
/** Has this front cusps? @param {number} a @param {number} b @param {number} d */
export const cusps = (a, b, d) => a !== b && d > (b * b) / a && d < (a * a) / b;
/** Is a direction (in degrees, modulo 180) among those from s to s + w? @param {number} g @param {number} s @param {number} w */
export const among = (g, s, w) => w >= 180 || ((((g - s) % 180) + 180) % 180) <= w + 1e-9;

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
  // Where and in which direction is the edge?
  probe: {
    height: 300, last: 250,
    desc: 'A square with a straight edge, a round window and an arrow, and next to it five bars.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'wv-d', 6, () => change()), T = slider(fig, 'wv-t', 3, () => change()), RS = [8, 16, 32, 64, 128]; const change = () => { goals.update(); draw(); }; const d = () => (S.v - 4) / 4, t = () => (T.v * Math.PI) / 12, V = () => RS.map((R) => probe(d(), t(), R)), slow = () => V()[4] > 0.05;
      function draw() {
        S.show(dec(d(), 2)); T.show(`${15 * T.v}°`); fig.clear(); frame(P, 142, 126); const u = 34, c = /** @type {Pt} */ ([-72 + u * d(), 6]); P.path(corners(-72, -104, 66, 220), { close: 1, fill: wash('blue', 26), stroke: 'none' }); P.path([[-72, -104], [-72, 116]], { stroke: paint('blue'), 'stroke-width': 2.4 }); ring(P, c, u, { fill: 'none', stroke: 'var(--ink)', 'stroke-width': 1.6 }); go(P, c, [c[0] + 33 * Math.cos(t()), c[1] + 33 * Math.sin(t())], 0, 'yellow', 3); P.dot(c, 4, 'var(--ink)'); V().forEach((v, i) => { const h = Math.min(170, 60 * v), x = 20 + 24 * i; P.path(corners(x, -88, 16, h), { close: 1, fill: paint(slow() ? 'pink' : 'green'), stroke: 'none' }); P.text([x + 8, -103], String(RS[i]), SMALL, 0, 4); }); P.path([[14, -88], [136, -88]], { stroke: paint('mute'), 'stroke-width': 1.2 });
        const l = lines(fig, 312); l(48, Math.abs(d()) >= 1 ? 'the window misses the edge' : 'the window meets the edge', BOLD); l(84, slow() ? 'the bars do not go to 0' : 'the bars go to 0', bold(slow() ? 'pink' : 'green'));
      }
      const start = () => { S.v = 6; T.v = 3; };
      const goals = fig.goals({
        state: () => [S.v, T.v],
        targets: [
          { goal: 'Find a probe for which the bars do not go to $0$.', setup: start, check: () => (slow() || 'the bars go to $0$.'), why: 'The window must meet the edge, and the arrow must be perpendicular to it.' },
          { goal: 'Put the window exactly on the edge, so that the bars go to $0$.', setup: start, check: () => (d() !== 0 ? 'the center of the window is not on the edge.' : !slow() || 'the bars do not go to $0$.'), why: 'Take any direction other than $0^\\circ$ and $180^\\circ$. Along this direction the picture looks smooth.' },
          { goal: 'Find a probe that misses the edge, with bars that do not go to $0$.', setup: start, impossible: true, check: () => (Math.abs(d()) < 1 ? 'the window meets the edge.' : 'the bars go to $0$.'), why: 'There the product of the picture and the window is smooth. So its Fourier transform goes to $0$ faster than each power of the frequency, in every direction.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What does an operator do with a wave?
  symbol: {
    height: 300, last: 250,
    desc: 'Two waves, one above the other.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'wv-k', 2, () => change()); let o = 'd'; const change = () => { goals.update(); draw(); }; const p = () => SYMBOLS[o](S.v), showO = fig.choice('wv-o', () => o, (/** @type {string} */ v) => { o = v; change(); });
      function draw() {
        S.show(String(S.v)); showO(); fig.clear(); frame(P, 142, 126); const curve = (/** @type {number} */ y, /** @type {number} */ h, /** @type {'blue' | 'yellow'} */ col) => { P.path([[-134, y], [134, y]], { stroke: paint('line') }); P.path(range(0, 268).map((i) => /** @type {Pt} */ ([-134 + i, y + h * Math.cos((S.v * (i - 134)) / 21.33)])), { stroke: paint(col), 'stroke-width': 2.2, fill: 'none' }); }; curve(74, 16, 'blue'); curve(-42, Math.min(72, 16 * Math.min(p(), 4.5)), 'yellow');
        const l = lines(fig, 312); l(48, `factor: ${dec(p(), 3)}`, bold('yellow')); if (p() > 4.5) l(84, 'drawn smaller than it is', START);
      }
      const start = () => { S.v = 2; o = 'd'; };
      const goals = fig.goals({
        state: () => [S.v, o.charCodeAt(0)],
        targets: [
          { goal: 'Find an operator and a frequency with the factor $10$.', setup: start, check: () => (Math.abs(p() - 10) < 1e-9 || `the factor is $${dec(p(), 3)}$.`), why: '$1+D^2$ with $k=3$, because $1+3^2=10$.' },
          { goal: 'Find an operator and a frequency for which the factor is less than $0.05$, but not $0$.', setup: start, check: () => (p() === 0 ? 'the factor is $0$.' : p() < 0.05 || `the factor is $${dec(p(), 3)}$.`), why: '$(1+D^2)^{-1}$ with $k\\ge5$. The factor is $\\frac1{26}$ or less.' },
          { goal: 'Find a frequency for which $(1+D^2)^{-1}$ makes the wave larger.', setup: start, impossible: true, check: () => (o !== 'i' ? 'take $(1+D^2)^{-1}$.' : 'the wave does not get larger.'), why: 'The factor $\\frac1{1+k^2}$ is never larger than $1$. High frequencies get weak, so the result is smoother.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // How does a singularity move?
  ray: {
    height: 300, last: 250,
    desc: 'A curved path above a line, with an arrow at its end.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'wv-a', 3, () => change()), T = slider(fig, 'wv-s', 2, () => change()); const change = () => { goals.update(); draw(); }; const a = () => (15 * (S.v - 4) * Math.PI) / 180, t = () => T.v / 4, Z = () => ray(a(), t()), down = () => Math.sin(Z().angle) < -1e-9;
      function draw() {
        S.show(`${neg(15 * (S.v - 4))}°`); T.show(dec(t(), 2)); fig.clear(); frame(P, 142, 126); const u = 58, at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([-122 + u * x, -104 + u * y]); for (const y of [0.5, 1, 1.5, 2, 2.5, 3, 3.5]) P.path([at(-0.2, y), at(4.4, y)], { stroke: paint('line') }); P.path([at(-0.2, 0), at(4.4, 0)], { stroke: paint('mute'), 'stroke-width': 2 }); const n = Math.max(1, 6 * T.v); if (T.v) P.path(range(0, n).map((i) => { const q = ray(a(), (t() * i) / n); return at(q.x, q.y); }), { stroke: paint('blue'), 'stroke-width': 2.4, fill: 'none' }); P.dot(at(0, 1), 4.5, 'var(--ink)'); const z = Z(), c = at(z.x, z.y), L = Math.min(62, 20 / z.y), e = /** @type {Pt} */ ([c[0] + L * Math.cos(z.angle), Math.max(-122, c[1] + L * Math.sin(z.angle))]); go(P, c, e, 0, 'yellow', 3.2); P.dot(c, 5.5, paint('blue'));
        const l = lines(fig, 312); l(48, `x = ${dec(z.x, 2)}, y = ${dec(z.y, 2)}`, bold('blue')); l(84, `|ξ| = ${dec(1 / z.y, 2)}`, bold('yellow')); l(108, `speed · |ξ| = 1`, START);
      }
      const start = () => { S.v = 3; T.v = 2; };
      const goals = fig.goals({
        state: () => [S.v, T.v],
        targets: [
          { goal: 'Let the ray start upwards and arrive downwards.', setup: start, check: () => (S.v < 5 ? 'it does not start upwards.' : down() || 'it is not on the way down.'), why: 'The ray is a half circle. Above, waves are faster, and this bends the ray down.' },
          { goal: 'Reach a place with $|\\xi|\\gt5$ after a start upwards.', setup: start, check: () => (S.v < 5 ? 'it does not start upwards.' : 1 / Z().y > 5 || '$|\\xi|$ is smaller.'), why: 'For example $15^\\circ$ and $t=2.75$. Near the bottom the speed is small, and the waves get short.' },
          { goal: 'Reach the bottom line $y=0$.', setup: start, impossible: true, check: () => '$y$ is larger than $0$.', why: 'Near the line the speed $y$ goes to $0$. The ray comes closer and closer but needs infinite time.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // In which directions is the symbol zero?
  directions: {
    height: 300, last: 250,
    desc: 'A circle of directions. Some of them are marked.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'wv-p', 2, () => change()), T = slider(fig, 'wv-q', 0, () => change()); const change = () => { goals.update(); draw(); }; const a = () => S.v, b = () => T.v, Z = () => zeros(a(), b()), none = () => !a() && !b();
      function draw() {
        S.show(neg(a())); T.show(neg(b())); fig.clear(); frame(P, 142, 126); axes(P, 128, 112); const at = (/** @type {number} */ t, /** @type {number} */ r) => /** @type {Pt} */ ([r * Math.cos((t * Math.PI) / 180), r * Math.sin((t * Math.PI) / 180)]); for (let t = 0; t < 360; t += 5) { const v = a() * Math.cos((t * Math.PI) / 180) ** 2 + b() * Math.sin((t * Math.PI) / 180) ** 2; P.path([at(t - 2.6, 80), at(t + 2.6, 80)], { stroke: paint(Math.abs(v) < 1e-9 ? 'mute' : v > 0 ? 'blue' : 'orange'), 'stroke-width': 7 }); } for (const z of Z()) { P.path([at(z, 104), at(z + 180, 104)], { stroke: paint('pink'), 'stroke-width': 2 }); P.dot(at(z, 80), 7, paint('pink')); P.dot(at(z + 180, 80), 7, paint('pink')); }
        const l = lines(fig, 312); l(48, `p = ${neg(a()).replace(/1$/, '')}ξ₁² ${b() < 0 ? '−' : '+'} ${Math.abs(b())}ξ₂²`, BOLD); l(84, none() ? 'p is 0 everywhere' : Z().length ? 'not elliptic' : 'elliptic', bold(none() || Z().length ? 'pink' : 'green')); if (Z().length) l(108, `p = 0 at ${Z().map((z) => `${dec(z, 1)}°`).join(', ')}`, bold('pink'));
      }
      const start = () => { S.v = 2; T.v = 0; };
      const goals = fig.goals({
        state: () => [a(), b()],
        targets: [
          { goal: 'Find an elliptic operator with $a\\lt0$.', setup: start, check: () => (a() >= 0 ? '$a$ is not negative.' : !Z().length || 'it is not elliptic.'), why: '$b$ must be negative too. Then $p\\lt0$ in all directions.' },
          { goal: 'Find an operator with $a\\lt0$ and $p=0$ exactly at $45^\\circ$ and $135^\\circ$.', setup: start, check: () => (a() >= 0 ? '$a$ is not negative.' : Z().length === 2 && Math.abs(Z()[0] - 45) < 1e-9 || '$p$ is $0$ at other angles, or nowhere.'), why: '$b=-a$. This is the operator of the wave equation, with one direction as the time.' },
          { goal: 'Find an elliptic operator with $a\\gt0$ and $b\\lt0$.', setup: start, impossible: true, check: () => (a() <= 0 || b() >= 0 ? 'take $a\\gt0$ and $b\\lt0$.' : 'it is not elliptic.'), why: '$p$ is positive at $0^\\circ$ and negative at $90^\\circ$. So it is $0$ somewhere between.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What happens to a wave front?
  front: {
    height: 300, last: 250,
    desc: 'An oval curve and a second curve at a fixed distance, with short lines between them.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'wv-f', 5, () => change()); let k = 'e'; const change = () => { goals.update(); draw(); }; const d = () => (S.v - 4) / 2, ab = () => (k === 'e' ? [3, 2] : [2, 2]), sharp = () => cusps(ab()[0], ab()[1], d()), showK = fig.choice('wv-c', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(neg(d())); showK(); fig.clear(); frame(P, 142, 126); const u = 26, [a, b] = ab(), at = (/** @type {number} */ i, /** @type {number} */ m) => { const [x, y] = front(a, b, (2 * Math.PI * i) / 120, m); return /** @type {Pt} */ ([u * x, u * y]); }; P.path(range(0, 120).map((i) => at(i, 0)), { stroke: paint('blue'), 'stroke-width': 2, fill: 'none' }); for (let i = 0; i < 120; i += 6) P.path([at(i, 0), at(i, d())], { stroke: paint('line'), 'stroke-width': 1.4 }); P.path(range(0, 120).map((i) => at(i, d())), { stroke: paint('yellow'), 'stroke-width': 3, fill: 'none' }); if (k === 'k' && d() === 2) P.dot([0, 0], 6, paint('yellow'));
        const l = lines(fig, 312); l(48, d() < 0 ? `outwards by ${-d()}` : d() > 0 ? `inwards by ${d()}` : 'at the start', bold('yellow')); l(84, sharp() ? 'the front has 4 corners' : k === 'k' && d() === 2 ? 'the front is one point' : 'the front is smooth', bold(sharp() || (k === 'k' && d() === 2) ? 'pink' : 'green'));
      }
      const start = () => { S.v = 5; k = 'e'; };
      const goals = fig.goals({
        state: () => [S.v, k.charCodeAt(0)],
        targets: [
          { goal: 'Find a front that is one point.', setup: start, check: () => (k === 'k' && d() === 2 || 'the front is a curve.'), why: 'The circle, inwards by its radius. All parts of the wave meet in the center.' },
          { goal: 'Find a front with sharp corners.', setup: start, check: () => (sharp() || 'there are no sharp corners.'), why: 'The ellipse, inwards by more than $\\frac43$ and less than $\\frac92$. The corners run along the centers of curvature.' },
          { goal: 'Find a front with sharp corners outside the first curve.', setup: start, impossible: true, check: () => (d() >= 0 ? 'the front does not go outwards.' : 'there are no sharp corners.'), why: 'The lines perpendicular to a convex curve move apart on the outside. They meet only on the inside.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which edges does a scanner see?
  scan: {
    height: 300, last: 250,
    desc: 'A shape in the middle, some parts of its edge are green, others pink; outside the used directions.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'wv-g', 5, () => change()), T = slider(fig, 'wv-w', 2, () => change()); let k = 's'; const change = () => { goals.update(); draw(); }; const s = () => 15 * S.v, w = () => 15 * T.v, edge = () => (k === 's' ? [0, 90, 180, 270] : range(0, 71).map((i) => 5 * i)), sees = (/** @type {number} */ n) => among(n + 90, s(), w()), all = () => edge().every(sees), showK = fig.choice('wv-b', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        S.show(`${s()}°`); T.show(`${w()}°`); showK(); fig.clear(); frame(P, 142, 126); const at = (/** @type {number} */ t, /** @type {number} */ r) => /** @type {Pt} */ ([r * Math.cos((t * Math.PI) / 180), r * Math.sin((t * Math.PI) / 180)]); for (const h of [0, 180]) P.path([at(s() + h, 104), ...range(0, Math.max(1, T.v * 3)).map((i) => at(s() + h + (w() * i) / Math.max(1, T.v * 3), 104))], { stroke: paint('yellow'), 'stroke-width': 7, fill: 'none' }); P.path([at(s(), 104), at(s() + 180, 104)], { stroke: paint('yellow'), 'stroke-width': 1.4, 'stroke-dasharray': '4 5' }); P.path([at(s() + w(), 104), at(s() + w() + 180, 104)], { stroke: paint('yellow'), 'stroke-width': 1.4, 'stroke-dasharray': '4 5' }); for (const n of edge()) { const e = k === 's' ? [at(n - 45, 70), at(n + 45, 70)] : [at(n - 2.7, 56), at(n + 2.7, 56)]; P.path(e, { stroke: paint(sees(n) ? 'green' : 'pink'), 'stroke-width': 6 }); }
        const l = lines(fig, 312); l(48, `lines from ${s()}° to ${s() + w()}°`, bold('yellow')); l(84, all() ? 'all edges are visible' : 'some edges are invisible', bold(all() ? 'green' : 'pink'));
      }
      const start = () => { S.v = 5; T.v = 2; k = 's'; };
      const goals = fig.goals({
        state: () => [S.v, T.v, k.charCodeAt(0)],
        targets: [
          { goal: 'Make all edges of the square visible, with a range of $90^\\circ$.', setup: start, check: () => (k !== 's' ? 'take the square.' : w() !== 90 ? `the range is $${w()}^\\circ$.` : all() || 'some edges are invisible.'), why: 'The range from $0^\\circ$ to $90^\\circ$, or from $90^\\circ$ to $180^\\circ$. The lines must be parallel to each edge at least once.' },
          { goal: 'Find a range of $60^\\circ$ for which no edge of the square is visible.', setup: start, check: () => (k !== 's' ? 'take the square.' : w() !== 60 ? `the range is $${w()}^\\circ$.` : !edge().some(sees) || 'some edges are visible.'), why: 'Start at $15^\\circ$ or $105^\\circ$. The range must not contain $0^\\circ$ or $90^\\circ$.' },
          { goal: 'Make all edges of the disk visible with a range below $170^\\circ$.', setup: start, impossible: true, check: () => (k !== 'k' ? 'take the disk.' : w() >= 170 ? 'the range is too large.' : 'some edges are invisible.'), why: 'The edge of the disk has every direction. So the lines must have every direction too, that is, the range must be $180^\\circ$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
