// ABOUTME: The figures of the page on the Ricci flow: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/shrink-planes.mjs for the live figures.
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
/** The radius at the time t of a round n-sphere that starts with the radius r; 0 when it is gone. @param {number} r @param {number} t @param {number} n */
export const ball = (r, t, n = 3) => Math.sqrt(Math.max(0, r * r - 2 * (n - 1) * t));
/** The place s of the mark x on a circle of length 2π when x(s) = s + a·sin s has run for the time t under the heat equation. @param {number} x @param {number} a @param {number} t */
export const mark = (x, a, t) => { const k = a * Math.exp(-t); let lo = x - 1, hi = x + 1; for (let i = 0; i < 50; i += 1) { const m = (lo + hi) / 2; if (m + k * Math.sin(m) < x) lo = m; else hi = m; } return (lo + hi) / 2; };
export const marks = (/** @type {number} */ a, /** @type {number} */ t) => range(0, 11).map((i) => mark((Math.PI * i) / 6, a, t));
/** The largest gap between neighbours, divided by the smallest. @param {number[]} s */
export const uneven = (s) => { const g = s.map((x, i) => (i + 1 < s.length ? s[i + 1] : s[0] + 2 * Math.PI) - x); return Math.max(...g) / Math.min(...g); };
/** The mark with the label x on Hamilton's cigar at the time t: distance from the tip, length of the circle, curvature. @param {number} x @param {number} t */
export const cigar = (x, t) => { const s = Math.asinh(x / Math.exp(2 * t)); return { s, round: 2 * Math.PI * Math.tanh(s), K: 2 / Math.cosh(s) ** 2 }; };
/** Four balls with necks between them: pieces, and necks that are not needed to hold the pieces together. @param {[number, number][]} necks */
export const pieces = (necks) => { const p = range(0, 3), root = (/** @type {number} */ x) => { while (p[x] !== x) x = p[x]; return x; }; for (const [a, b] of necks) p[root(a)] = root(b); const n = p.filter((x, i) => x === i).length; return { n, loops: necks.length - 4 + n, root: p.map((_, i) => root(i)) }; };
/** How the squares of the three radii change. @param {number[]} v @returns {number[]} */
export const rate = ([a, b, c]) => [(4 * ((b - c) ** 2 - a * a)) / (b * c), (4 * ((a - c) ** 2 - b * b)) / (a * c), (4 * ((a - b) ** 2 - c * c)) / (a * b)];
/** The flow of a squashed 3-sphere with the radii r: all states, until it is almost gone. @param {number[]} r @returns {{ t: number, v: number[] }[]} */
export const squash = (r) => { let v = r.map((x) => x * x), t = 0; const out = [{ t, v }], end = 1e-4 * Math.max(...v), add = (/** @type {number[]} */ x, /** @type {number[]} */ y, /** @type {number} */ h) => x.map((z, i) => z + h * y[i]); while (Math.max(...v) > end) { const k1 = rate(v), h = 0.02 * Math.min(...v.map((x, i) => x / Math.abs(k1[i]))), k2 = rate(add(v, k1, h / 2)); v = add(v, k2, h); t += h; out.push({ t, v }); } return out; };
/** The three radii when the share u of the life is over. @param {{ t: number, v: number[] }[]} run @param {number} u */
export const shape = (run, u) => { const t = u * run[run.length - 1].t; return (run.find((s) => s.t >= t) ?? run[run.length - 1]).v.map(Math.sqrt); };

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
  // When does a sphere vanish?
  spheres: {
    height: 300, last: 250,
    desc: 'Two round spheres at the same time.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'f'; const A = slider(fig, 'rk-a', 5, () => change()), B = slider(fig, 'rk-b', 6, () => change()), T = slider(fig, 'rk-t', 0, () => change()); const change = () => { goals.update(); draw(); }; const t = () => T.v / 16, r = () => [A.v / 2, B.v / 2], now = () => r().map((x) => (k === 'f' ? ball(x, t()) : x));
      const seen1 = fig.choice('rk-k', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        seen1(); A.show(dec(A.v / 2, 1)); B.show(dec(B.v / 2, 1)); T.show(dec(t(), 4)); fig.clear(); frame(P, 142, 126); const R = now(); [-69, 69].forEach((x, i) => { const c = ['blue', 'yellow'][i]; ring(P, [x, 0], 21 * r()[i], { stroke: paint('mute'), 'stroke-dasharray': '4 5' }); if (R[i] > 0.01) ring(P, [x, 0], 21 * R[i], { fill: wash(c, 22), stroke: paint(c), 'stroke-width': 3 }); else P.text([x, 0], 'gone', SMALL, 0, 5); });
        const l = lines(fig, 312); R.forEach((x, i) => { const c = bold(['blue', 'yellow'][i]); l(48 + 64 * i, x > 0.01 ? `radius: ${dec(x, 2)}` : 'the sphere is gone', c); l(70 + 64 * i, x > 0.01 ? `curvature: ${dec(1 / (x * x), 2)}` : '', START); });
      }
      const start = () => { k = 'f'; A.v = 5; B.v = 6; T.v = 0; };
      const goals = fig.goals({
        state: () => [k, A.v, B.v, T.v],
        targets: [
          { goal: 'Make a sphere vanish exactly at the time $t=1$.', setup: start, check: () => (k !== 'f' ? 'choose the Ricci flow.' : T.v !== 16 ? 'go to $t=1$.' : r().includes(2) || 'no sphere vanishes at this moment.'), why: 'The radius $2$. The square of the radius falls by $4$ in each unit of time.' },
          { goal: 'Choose two radii, so that one sphere lives four times as long as the other.', setup: start, check: () => (Math.max(...r()) === 2 * Math.min(...r()) || 'the ratio is different.'), why: 'One radius must be twice the other, because the life is $\\frac{r^2}4$.' },
          { goal: 'Keep the volume fixed, and make a sphere vanish.', setup: start, impossible: true, check: () => (k !== 'v' ? 'choose the fixed volume.' : now().some((x) => x < 0.01) || 'both spheres are still there.'), why: 'A round sphere stays round, and its volume fixes its radius. So nothing changes at all.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Does the shape change, or only the names of its points?
  gauge: {
    height: 300, last: 250,
    desc: 'A circle with twelve marks.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'r'; const A = slider(fig, 'rk-c', 9, () => change()), T = slider(fig, 'rk-d', 0, () => change()); const change = () => { goals.update(); draw(); }; const t = () => T.v / 4, S = () => marks(A.v / 10, k === 'r' ? 0 : t()), X = () => uneven(S());
      const seen1 = fig.choice('rk-j', () => k, (/** @type {string} */ v) => { k = v; change(); });
      function draw() {
        seen1(); A.show(dec(A.v / 10, 1)); T.show(dec(t(), 2)); fig.clear(); frame(P, 142, 126); ring(P, [0, 0], 86, { stroke: paint('blue'), 'stroke-width': 4 }); S().forEach((s, i) => { const u = [Math.cos(s), Math.sin(s)]; P.path([[80 * u[0], 80 * u[1]], [94 * u[0], 94 * u[1]]], { stroke: paint('yellow'), 'stroke-width': i ? 2.5 : 5 }); });
        const l = lines(fig, 312); l(48, 'length: 6.283', bold('blue')); l(84, 'largest gap : smallest gap', START); l(106, dec(X(), 2), bold('yellow'));
      }
      const start = () => { k = 'r'; A.v = 9; T.v = 0; };
      const goals = fig.goals({
        state: () => [k, A.v, T.v],
        targets: [
          { goal: 'Start with $a=0.9$, and get the quotient of the gaps below $1.2$.', setup: start, check: () => (A.v !== 9 ? 'take $a=0.9$.' : X() < 1.2 || `the quotient is $${dec(X(), 2)}$.`), why: 'With the correction, at $t=2.25$ or later. The marks spread out like heat.' },
          { goal: 'Ricci flow without correction: go to $t=3$, with a quotient below $2$.', setup: start, check: () => (k !== 'r' ? 'choose the plain Ricci flow.' : T.v !== 12 ? 'go to $t=3$.' : X() < 2 || `the quotient is $${dec(X(), 2)}$.`), why: 'We can only start with a smaller $a$. A circle has no curvature of its own, so the plain flow moves nothing.' },
          { goal: 'Change the length of the circle.', setup: start, impossible: true, check: () => 'the length is still $6.283$.', why: 'The correction only moves the marks along the circle. The circle stays the same.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Which part vanishes first?
  neck: {
    height: 300, last: 250,
    desc: 'Two balls connected by a neck.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const N = slider(fig, 'rk-n', 5, () => change()), R = slider(fig, 'rk-r', 12, () => change()), T = slider(fig, 'rk-u', 0, () => change()); const change = () => { goals.update(); draw(); }; const t = () => T.v / 16, n = () => N.v / 4, r = () => R.v / 4, Tn = () => n() ** 2 / 2, Tr = () => r() ** 2 / 4;
      function draw() {
        N.show(dec(n(), 2)); R.show(dec(r(), 2)); T.show(dec(t(), 4)); fig.clear(); frame(P, 142, 126); const a = ball(n(), t(), 2), b = ball(r(), t()), c = 20;
        if (b > 0.01) { const S = (/** @type {number} */ g) => { const k = Math.min(a, b) / b, w = a > 0.01 ? Math.asin(k) : 0; return range(0, 48).map((i) => { const d = w + ((2 * Math.PI - 2 * w) * i) / 48; return /** @type {Pt} */ ([g * (78 - c * b * Math.cos(d)), g * c * b * Math.sin(d)]); }); }; if (a > 0.01) P.path([...S(1), ...S(-1)], { close: 1, fill: wash('blue', 22), stroke: paint('blue'), 'stroke-width': 3 }); else [1, -1].forEach((g) => P.path(S(g), { close: 1, fill: wash('blue', 22), stroke: paint('blue'), 'stroke-width': 3 })); } else if (a > 0.01) P.path(corners(-78, -c * a, 156, 2 * c * a), { close: 1, fill: wash('yellow', 22), stroke: 'none' });
        if (a > 0.01) P.path([[0, -c * a], [0, c * a]], { stroke: paint('yellow'), 'stroke-width': 4 });
        const l = lines(fig, 312); l(48, a > 0.01 ? `neck: radius ${dec(a, 2)}` : 'the neck is gone', bold('yellow')); l(70, `lives until t = ${dec(Tn(), 3)}`, START); l(106, b > 0.01 ? `balls: radius ${dec(b, 2)}` : 'the balls are gone', bold('blue')); l(128, `live until t = ${dec(Tr(), 3)}`, START); if (a > 0.01) { l(164, 'neck: curvature · time left', START); l(186, `${dec(1 / (a * a), 2)} · ${dec(Tn() - t(), 3)} = ${dec((Tn() - t()) / (a * a), 2)}`, BOLD); }
      }
      const start = () => { N.v = 5; R.v = 12; T.v = 0; };
      const goals = fig.goals({
        state: () => [N.v, R.v, T.v],
        targets: [
          { goal: 'Make the neck vanish exactly at $t=0.5$.', setup: start, check: () => (T.v !== 8 ? 'go to $t=0.5$.' : n() === 1 || 'the neck does not vanish at this moment.'), why: 'The radius $1$. The square of the radius falls by $2$ in each unit of time, because only two of the three directions are curved.' },
          { goal: 'Choose the radii so that the balls vanish first.', setup: start, check: () => (Tr() < Tn() || 'the neck vanishes first.'), why: 'For example $n=1.5$ and $r=2$. The balls shrink twice as fast, so they can vanish first even if they are a little thicker.' },
          { goal: 'Take balls at least twice as thick as the neck, which vanish first.', setup: start, impossible: true, check: () => (r() < 2 * n() ? 'the balls are not twice as thick.' : Tr() < Tn() || 'the neck vanishes first.'), why: 'If $r\\ge2n$, then $\\frac{r^2}4\\ge n^2$. This is twice the life $\\frac{n^2}2$ of the neck.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What moves on a shape that never changes?
  cigar: {
    height: 300, last: 250,
    desc: 'A surface like a cigar with four circles on it.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const X = slider(fig, 'rk-x', 2, () => change()), T = slider(fig, 'rk-y', 0, () => change()); const change = () => { goals.update(); draw(); }; const t = () => T.v / 10, C = () => cigar(X.v, t());
      const far = (/** @type {number} */ s) => { let z = 0; const n = 40; for (let i = 0; i < n; i += 1) { const u = ((i + 0.5) * s) / n; z += (Math.sqrt(1 - Math.cosh(u) ** -4) * s) / n; } return z; };
      function draw() {
        X.show(String(X.v)); T.show(dec(t(), 1)); fig.clear(); frame(P, 142, 126); const u = 78, x0 = -118, top = range(0, 40).map((i) => { const s = (3.8 * i) / 40; return /** @type {Pt} */ ([x0 + u * far(s), u * Math.tanh(s)]); }).filter(([x]) => x <= 138); P.path([...top.slice().reverse(), ...top.map(([x, y]) => /** @type {Pt} */ ([x, -y]))], { stroke: paint('blue'), 'stroke-width': 3 });
        for (const m of [1, 2, 4, 8].concat([1, 2, 4, 8].includes(X.v) ? [] : [X.v])) { const s = cigar(m, t()).s, x = x0 + u * far(s), h = u * Math.tanh(s), on = m === X.v; if (x > 134) continue; P.path(range(0, 36).map((i) => /** @type {Pt} */ ([x + 0.18 * h * Math.cos((Math.PI * i) / 18), h * Math.sin((Math.PI * i) / 18)])), { close: 1, stroke: paint(on ? 'yellow' : 'mute'), 'stroke-width': on ? 3.5 : 1.3 }); if (on) P.text([x, 102], String(m), { ...NUM, fill: paint('yellow') }, 0, 5); }
        const l = lines(fig, 312), c = C(); l(48, `circle with the label ${X.v}`, bold('yellow')); l(72, `distance from the tip: ${dec(c.s, 2)}`, START); l(94, `length: ${dec(c.round, 3)}`, START); l(116, `curvature: ${dec(c.K, 3)}`, START);
      }
      const start = () => { X.v = 2; T.v = 0; };
      const goals = fig.goals({
        state: () => [X.v, T.v],
        targets: [
          { goal: 'Bring the circle with the label $8$ closer than $1.2$ to the tip.', setup: start, check: () => (X.v !== 8 ? 'take the label $8$.' : C().s < 1.2 || `the distance is $${dec(C().s, 2)}$.`), why: '$t=0.9$. Every circle moves toward the tip, and the surface looks the same as before.' },
          { goal: 'At the time $t=0.3$, find a circle where the curvature is below $0.1$.', setup: start, check: () => (T.v !== 3 ? 'go to $t=0.3$.' : C().K < 0.1 || `the curvature is $${dec(C().K, 3)}$.`), why: 'The label $8$. Far from the tip the surface is almost a cylinder, and a cylinder is not curved.' },
          { goal: 'Find a circle with a length of $2\\pi$ or more.', setup: start, impossible: true, check: () => (C().round >= 2 * Math.PI || `the length is $${dec(C().round, 3)}$.`), why: 'The length is $2\\pi\\tanh s$ at the distance $s$ from the tip, and $\\tanh s$ is always below $1$. The longest circles never get longer or shorter.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What remains after cutting the necks?
  surgery: {
    height: 300, last: 250,
    desc: 'Four balls and four necks.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const CUT = new Set(['d']), E = /** @type {Record<string, [number, number]>} */ ({ a: [0, 1], b: [1, 2], c: [0, 2], d: [2, 3] }); const change = () => { goals.update(); draw(); }; const left = () => Object.keys(E).filter((k) => !CUT.has(k)).map((k) => E[k]), X = () => pieces(left());
      fig.press('rk-e', (/** @type {string} */ v) => { if (CUT.has(v)) CUT.delete(v); else CUT.add(v); change(); });
      function draw() {
        fig.clear(); frame(P, 142, 126); const V = /** @type {Pt[]} */ ([[-94, 62], [-94, -62], [0, 0], [98, 0]]), x = X(), HUE = ['blue', 'green', 'violet', 'orange'], of = (/** @type {number} */ i) => paint(HUE[x.root[i]]);
        for (const k of Object.keys(E)) { const [p, q] = E[k].map((i) => V[i]), d = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], at = (/** @type {number} */ s) => /** @type {Pt} */ ([p[0] + e[0] * s, p[1] + e[1] * s]); if (CUT.has(k)) { P.path([at(20), at(d / 2 - 15)], { stroke: of(E[k][0]), 'stroke-width': 14, 'stroke-linecap': 'round' }); P.path([at(d / 2 + 15), at(d - 20)], { stroke: of(E[k][1]), 'stroke-width': 14, 'stroke-linecap': 'round' }); } else P.path([at(20), at(d - 20)], { stroke: of(E[k][0]), 'stroke-width': 14 }); const m = at(d / 2), s = k === 'c' || k === 'd' ? -1 : 1; P.text([m[0] + 20 * e[1] * s, m[1] - 20 * e[0] * s], k, { ...NUM, fill: 'var(--ink)' }, 0, 5); }
        V.forEach((z, i) => P.dot(z, 27, of(i)));
        const l = lines(fig, 312); l(48, `cuts: ${CUT.size}`, START); l(72, pts(x.n, 'piece'), BOLD); l(96, x.loops ? 'one piece has a closed way' : 'no piece has a closed way', bold(x.loops ? 'pink' : 'green'));
      }
      const start = () => { CUT.clear(); CUT.add('d'); };
      const goals = fig.goals({
        state: () => [[...CUT].sort().join()],
        targets: [
          { goal: 'Get one piece without a closed way.', setup: start, check: () => (X().n > 1 ? `there are $${X().n}$ pieces.` : X().loops === 0 || 'there is a closed way.'), why: 'Connect $d$ again, and cut $a$, $b$ or $c$. Such a cut does not separate anything. It only opens the closed way.' },
          { goal: 'Get four pieces.', setup: start, check: () => (X().n === 4 || `the number of pieces is $${X().n}$.`), why: 'All four necks must be cut. The first cut in the triangle opens the closed way, and each of the other three separates something.' },
          { goal: 'Get three pieces, and keep the closed way.', setup: start, impossible: true, check: () => (X().n !== 3 ? `the number of pieces is $${X().n}$.` : X().loops > 0 || 'the closed way is gone.'), why: 'The closed way holds three balls together. Only the fourth ball can be separated from them.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Does a squashed sphere become round?
  squash: {
    height: 300, last: 250,
    desc: 'Three circles for the three directions of a squashed sphere.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); const Q = ['rk-f', 'rk-g', 'rk-h'].map((i) => slider(fig, i, 2, () => { run = squash(Q.map((s) => s.v)); change(); })), U = slider(fig, 'rk-i', 0, () => change()); let run = squash([2, 2, 2]); const change = () => { goals.update(); draw(); }; const now = () => shape(run, U.v / 20), q = (/** @type {number[]} */ v) => Math.max(...v) / Math.min(...v), first = () => Q.map((s) => s.v);
      function draw() {
        Q.forEach((s) => s.show(String(s.v))); U.show(`${5 * U.v} %`); fig.clear(); frame(P, 142, 126); const v = now(), C = ['blue', 'green', 'pink']; v.map((r, i) => ({ r, i })).sort((x, y) => y.r - x.r).forEach(({ r, i }, j) => ring(P, [0, 0], Math.max(2, 29 * r), { stroke: paint(C[i]), 'stroke-width': 7 - 2 * j }));
        const l = lines(fig, 312); v.forEach((r, i) => l(48 + 22 * i, `radius: ${dec(r, 2)}`, bold(C[i]))); l(128, 'largest : smallest', START); l(150, dec(q(v), 2), BOLD);
      }
      const start = () => { Q.forEach((s) => { s.v = 2; }); U.v = 0; run = squash([2, 2, 2]); };
      const goals = fig.goals({
        state: () => [...first(), U.v],
        targets: [
          { goal: 'Start with the radii $1$, $2$ and $4$, and get the quotient below $1.3$.', setup: start, check: () => (first().slice().sort().join() !== '1,2,4' ? 'take the radii $1$, $2$ and $4$.' : q(now()) < 1.3 || `the quotient is $${dec(q(now()), 2)}$.`), why: 'After $75\\,\\%$ of its life or later. The sphere becomes smaller and at the same time rounder.' },
          { goal: 'Find a moment when one radius is larger than at the start.', setup: start, check: () => (now().some((r, i) => r > first()[i] + 1e-6) || 'all radii are smaller or the same.'), why: 'For example $1$, $2$ and $4$, after a short time. The smallest radius grows first. Some Ricci curvature is negative there.' },
          { goal: 'Make the quotient larger than at the start.', setup: start, impossible: true, check: () => (q(now()) > q(first()) + 1e-6 || 'the quotient is not larger.'), why: 'Let $A\\le B\\le C$ be the squares of the radii. Then $\\ln\\frac CA$ changes at the rate $-8\\frac{(C-A)(A+C-B)}{ABC}$, and this is never positive.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
