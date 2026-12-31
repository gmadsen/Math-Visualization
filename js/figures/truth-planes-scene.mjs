// ABOUTME: The figures of the page on Heyting algebras and toposes: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/truth-planes.mjs for the live figures.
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
/**
 * A subset of the line from 0 to 10, as a list for the places 0 to 20: an even place 2n is the point n, an odd place is the open interval between two such points. The two ends 0 and 10 never belong to the line.
 * @typedef {boolean[]} Sub
 */
/** The open set that consists of the intervals from a to b. @param {Pt[]} list @returns {Sub} */
export const opens = (list) => range(0, 20).map((i) => i > 0 && i < 20 && list.some(([a, b]) => 2 * a < i && i < 2 * b));
/** The largest open part of a set. @param {Sub} s @returns {Sub} */
export const interior = (s) => s.map((v, i) => i > 0 && i < 20 && v && (i % 2 === 1 || (s[i - 1] && s[i + 1])));
/** The implication of two open sets: the interior of the points that are outside u or inside v. @param {Sub} u @param {Sub} v */
export const arrow = (u, v) => interior(u.map((x, i) => !x || v[i]));
/** The negation, for open sets or for all sets. @param {Sub} u @param {boolean} [all] */
export const not = (u, all) => (all ? u.map((x, i) => i > 0 && i < 20 && !x) : arrow(u, u.map(() => false)));
const join = (/** @type {Sub} */ u, /** @type {Sub} */ v) => u.map((x, i) => x || v[i]);
const same = (/** @type {Sub} */ u, /** @type {Sub} */ v) => u.every((x, i) => x === v[i]);
const inside = (/** @type {Sub} */ u, /** @type {Sub} */ v) => u.every((x, i) => !x || v[i]);
const LINE = range(0, 20).map((i) => i > 0 && i < 20);

/** The worlds above each world, itself included: two worlds in a row, a fork, a diamond. */
export const FRAMES = /** @type {Record<string, number[][]>} */ ({ c: [[0, 1], [1]], v: [[0, 1, 2], [1], [2]], d: [[0, 1, 2, 3], [1, 3], [2, 3], [3]] });
/** The worlds in which a formula holds. @param {string} frame @param {string} k @param {boolean[]} p @param {boolean[]} q */
export function holds(frame, k, p, q) {
  const up = FRAMES[frame], to = (/** @type {boolean[]} */ a, /** @type {boolean[]} */ b) => up.map((w) => w.every((x) => !a[x] || b[x])), no = up.map(() => false), or = (/** @type {boolean[]} */ a, /** @type {boolean[]} */ b) => a.map((x, i) => x || b[i]), n = to(p, no);
  return k === 'm' ? or(p, n) : k === 'd' ? to(to(n, no), p) : k === 'l' ? or(to(p, q), to(q, p)) : or(n, to(n, no));
}
/** Truth values in time: true from the time p on, and 4 means never. @param {number} p @param {number} q */
export const later = (p, q) => (q <= p ? 0 : q);

/** The open set where a function is positive, negative or zero on a whole interval. The function is linear between the heights at 0, 2, 4, 6 and 8. @param {number[]} h @param {(sign: number) => boolean} ok @returns {Pt[]} */
export function where(h, ok) {
  const cut = [0]; for (const i of range(0, h.length - 2)) { const [a, b] = [h[i], h[i + 1]]; if (a * b < 0) cut.push(2 * i + (2 * a) / (a - b)); cut.push(2 * i + 2); }
  const f = (/** @type {number} */ x) => { const i = Math.min(h.length - 2, Math.floor(x / 2)); return h[i] + ((h[i + 1] - h[i]) * (x - 2 * i)) / 2; }, sign = (/** @type {number} */ x) => (Math.abs(f(x)) < 1e-9 ? 0 : Math.sign(f(x)));
  const out = /** @type {Pt[]} */ ([]); for (const i of range(0, cut.length - 2)) { const [a, b] = [cut[i], cut[i + 1]]; if (!ok(sign((a + b) / 2))) continue; const last = out.at(-1); if (last && Math.abs(last[1] - a) < 1e-9 && ok(sign(a))) last[1] = b; else out.push([a, b]); }
  return out;
}

const EDGES = [[0, 1], [1, 3], [2, 3], [0, 2]];
/** The negation of an open set in a square of four rooms: four rooms, four walls between two rooms, and the point in the middle. @param {boolean[]} u */
export const rooms = (u) => { const r = u.slice(0, 4).map((x) => !x); return [...r, ...EDGES.map(([a, b]) => r[a] && r[b]), r.every(Boolean)]; };
/** The places in the pieces (0, 4) and (5, 9) where the border of the set from a to b lies. @param {number} a @param {number} b */
export const borders = (a, b) => (a < b ? [a, b].filter((x) => (x > 0 && x < 4) || (x > 5 && x < 9)) : []);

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

/** The axes of a plane. @param {any} P @param {number} w @param {number} h */
const axes = (P, w, h) => { P.path([[-w, 0], [w, 0]], { stroke: paint('line') }); P.path([[0, -h], [0, h]], { stroke: paint('line') }); };
/** A set on a line: thick where the set is, with an open circle at a missing end and a full one at an end that belongs to it. @param {any} P @param {number} y @param {{ a: number, b: number, l: number, r: number }[]} segs @param {(x: number) => number} X @param {string} color @param {Pt} ends */
const band = (P, y, segs, X, color, ends) => { P.path([[X(ends[0]), y], [X(ends[1]), y]], { stroke: paint('line'), 'stroke-width': 2 }); for (const s of segs) if (s.b > s.a) P.path([[X(s.a), y], [X(s.b), y]], { stroke: paint(color), 'stroke-width': 6 }); for (const s of segs) for (const [x, on] of [[s.a, s.l], [s.b, s.r]]) if (x > ends[0] && x < ends[1]) ring(P, [X(x), y], 4.4, { fill: on ? paint(color) : 'var(--inset)', stroke: paint(color), 'stroke-width': 1.8 }); };
/** The runs of a set of places. @param {boolean[]} s */
const runs = (s) => { const out = /** @type {{ a: number, b: number, l: number, r: number }[]} */ ([]); for (let i = 1; i < 20; i++) if (s[i]) { let j = i; while (s[j + 1]) j++; out.push({ a: i % 2 ? (i - 1) / 2 : i / 2, b: j % 2 ? (j + 1) / 2 : j / 2, l: i % 2 ? 0 : 1, r: j % 2 ? 0 : 1 }); i = j; } return out; };
const loose = (/** @type {Pt[]} */ list) => list.map(([a, b]) => ({ a, b, l: 0, r: 0 }));
const TEN = (/** @type {number} */ x) => 24 * (x - 5) + 10;

export const FIGURES = {
  // Negation of an open set.
  line: {
    height: 300, last: 250,
    desc: 'Four lines, one above the other. The first shows a set U made of two intervals, with ends that can be dragged. Below are its negation, its double negation, and the union of U and its negation.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), v = [2, 4, 6, 8]; let all = false; const change = () => { goals.update(); draw(); }, fit = (/** @type {number[]} */ w, /** @type {number} */ i, /** @type {number} */ x) => Math.max(i ? w[i - 1] : 0, Math.min(i < 3 ? w[i + 1] : 10, x)), show = fig.choice('hy-m', () => (all ? 's' : 'o'), (/** @type {string} */ x) => { all = x === 's'; change(); }), U = () => opens([[v[0], v[1]], [v[2], v[3]]]), N = () => not(U(), all), D = () => not(N(), all), J = () => join(U(), N()), empty = () => !U().some(Boolean), miss = () => LINE.filter((x, i) => x && !J()[i]).length;
      const knobs = (/** @type {number[]} */ v, /** @type {number} */ from, /** @type {number} */ y, /** @type {string} */ name, /** @type {string} */ color) => (v[from] === 10 ? [1, 0] : [0, 1]).forEach((j) => { const i = from + j; P.drag(`${name}${j}`, `the ${j ? 'right' : 'left'} end of ${name}`, [TEN(v[i]), y], { step: 24, r: 6.5, color: paint(color), ok: () => true, by: (/** @type {Pt} */ d) => [TEN(fit(v, i, v[i] + Math.sign(d[0]))), y], say: () => `${v[i]}` }, (/** @type {Pt} */ w) => { const x = fit(v, i, Math.round((w[0] - 10) / 24 + 5)); if (x === v[i]) return; v[i] = x; change(); }); });
      function draw() {
        show(); fig.clear(); frame(P, 142, 126); for (const [t, y, s, c] of /** @type {[string, number, boolean[], string][]} */ ([['U', 84, U(), 'yellow'], ['¬U', 28, N(), 'blue'], ['¬¬U', -28, D(), 'green'], ['U ∪ ¬U', -84, J(), 'violet']])) { P.text([t.length > 3 ? -108 : -122, y + 22], t, { ...NUM, 'font-size': 14 }, 0, 5); band(P, y, runs(s), TEN, c, [0, 10]); } const first = () => knobs(v, 0, 84, 'U', 'yellow'), second = () => knobs(v, 2, 84, 'U′', 'yellow'); if (v[2] === 10) { second(); first(); } else { first(); second(); } // at the right edge the lowest end lies on top, because only it can move
        const l = lines(fig, 312); l(48, all ? 'all sets: complement' : 'open sets: interior', bold('blue')); l(72, all ? 'of U' : 'of the complement'); l(108, `¬¬U ${same(D(), U()) ? '=' : '≠'} U`, bold(same(D(), U()) ? 'green' : 'pink')); l(144, 'missing from U ∪ ¬U:'); l(168, miss() ? pts(miss(), 'point') : 'nothing', bold(miss() ? 'pink' : 'green'));
      }
      const start = () => { v.splice(0, 4, 2, 4, 6, 8); all = false; };
      const goals = fig.goals({
        state: () => [...v, all ? 1 : 0],
        targets: [
          { goal: 'Find an open set $U$ with $\\neg\\neg U\\ne U$.', setup: start, check: () => (all ? 'work with open sets.' : !same(D(), U()) || 'the two sets are equal.'), hint: 'Let the two intervals touch.', why: 'Now $U$ misses a single point between the two intervals. No open interval lies in the complement there, so $\\neg U$ misses the point too. The second negation gives it back.' },
          { goal: 'Work with open sets. Make $U\\cup\\neg U$ the whole line, with $U$ not empty.', setup: start, check: () => (all ? 'work with open sets.' : empty() ? 'the set $U$ is empty.' : miss() === 0 || `there ${miss() === 1 ? 'is $1$ missing point' : `are $${miss()}$ missing points`}.`), hint: 'Is there a set without an end inside the line?', why: 'Each end of $U$ inside the line is missing in both sets. So $U$ must have no such end, and then it is the whole line.' },
          { goal: 'Find an open set $U$ with $\\neg\\neg\\neg U\\ne\\neg U$.', setup: start, impossible: true, check: () => (all ? 'work with open sets.' : 'the two sets are equal.'), why: 'A larger set has a smaller negation. From $U\\subseteq\\neg\\neg U$ we get $\\neg\\neg\\neg U\\subseteq\\neg U$. And $\\neg U$ lies in its own double negation. So both are equal.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // The implication of two open sets.
  arrow: {
    height: 300, last: 250,
    desc: 'Four lines with the open intervals U, V and W, and below them the open set of the implication from U to V.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), u = [2, 6], v = [4, 8], w = [0, 2], fit = (/** @type {number[]} */ s, /** @type {number} */ i, /** @type {number} */ x) => Math.max(i ? s[0] : 0, Math.min(i ? 10 : s[1], x)), change = () => { goals.update(); draw(); }, S = (/** @type {number[]} */ s) => opens([[s[0], s[1]]]), I = () => arrow(S(u), S(v)), low = () => S(w).every((x, i) => !x || !S(u)[i] || S(v)[i]), under = () => inside(S(w), I()), empty = (/** @type {number[]} */ s) => s[0] === s[1];
      const knobs = (/** @type {number[]} */ v, /** @type {number} */ from, /** @type {number} */ y, /** @type {string} */ name, /** @type {string} */ color) => (v[from] === 10 ? [1, 0] : [0, 1]).forEach((j) => { const i = from + j; P.drag(`${name}${j}`, `the ${j ? 'right' : 'left'} end of ${name}`, [TEN(v[i]), y], { step: 24, r: 6.5, color: paint(color), ok: () => true, by: (/** @type {Pt} */ d) => [TEN(fit(v, i, v[i] + Math.sign(d[0]))), y], say: () => `${v[i]}` }, (/** @type {Pt} */ w) => { const x = fit(v, i, Math.round((w[0] - 10) / 24 + 5)); if (x === v[i]) return; v[i] = x; change(); }); });
      function draw() {
        fig.clear(); frame(P, 142, 126); for (const [t, y, s, c] of /** @type {[string, number, boolean[], string][]} */ ([['U', 84, S(u), 'yellow'], ['V', 28, S(v), 'blue'], ['W', -28, S(w), low() ? 'green' : 'pink'], ['U ⇒ V', -84, I(), 'violet']])) { P.text([t.length > 3 ? -108 : -122, y + 22], t, { ...NUM, 'font-size': 14 }, 0, 5); band(P, y, runs(s), TEN, c, [0, 10]); } knobs(u, 0, 84, 'U', 'yellow'); knobs(v, 0, 28, 'V', 'blue'); knobs(w, 0, -28, 'W', low() ? 'green' : 'pink');
        const l = lines(fig, 312); l(48, `W ∩ U ${low() ? '⊆' : '⊄'} V`, bold(low() ? 'green' : 'pink')); l(72, `W ${under() ? '⊆' : '⊄'} U ⇒ V`, bold(under() ? 'green' : 'pink')); l(108, `U ${inside(S(u), S(v)) ? '⊆' : '⊄'} V`); l(144, same(I(), LINE) ? 'U ⇒ V is the whole line' : 'U ⇒ V is not everything', bold('violet'));
      }
      const start = () => { u.splice(0, 2, 2, 6); v.splice(0, 2, 4, 8); w.splice(0, 2, 0, 2); };
      const goals = fig.goals({
        state: () => [...u, ...v, ...w],
        targets: [
          { goal: 'Make $U\\Rightarrow V$ the whole line, with $U$ not empty.', setup: start, check: () => (empty(u) ? 'the set $U$ is empty.' : same(I(), LINE) || 'some points are missing.'), why: 'This happens exactly if $U\\subseteq V$. So the implication is completely true if the first set lies in the second one.' },
          { goal: 'Make $U\\Rightarrow V$ equal to $V$, with $V$ not the whole line and not empty.', setup: start, check: () => (empty(v) ? 'the set $V$ is empty.' : same(S(v), LINE) ? 'here $V$ is the whole line.' : same(I(), S(v)) || 'the two sets are different.'), hint: 'Outside $U$ the implication is true. So this part should not add anything to $V$.', why: 'The set $U\\Rightarrow V$ always contains $V$. The part outside $U$ added nothing here.' },
          { goal: 'Find $W$ with $W\\cap U\\subseteq V$ and $W\\not\\subseteq(U\\Rightarrow V)$.', setup: start, impossible: true, check: () => (!low() ? '$W\\cap U$ does not lie in $V$.' : '$W$ lies in $U\\Rightarrow V$.'), why: 'Each point of $W$ is outside $U$ or in $V$. Since $W$ is open, it lies in the interior of the set of all such points. This interior is $U\\Rightarrow V$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Truth in worlds that learn more.
  worlds: {
    height: 300, last: 250,
    desc: 'Worlds as circles, joined by lines from below to above. In each world two small boxes show if p and q are known there. A green world is one in which the formula holds.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), POS = /** @type {Record<string, Pt[]>} */ ({ c: [[0, -62], [0, 58]], v: [[0, -62], [-74, 58], [74, 58]], d: [[0, -88], [-78, 0], [78, 0], [0, 88]] }), LINKS = /** @type {Record<string, number[][]>} */ ({ c: [[0, 1]], v: [[0, 1], [0, 2]], d: [[0, 1], [0, 2], [1, 3], [2, 3]] }), TEXT = /** @type {Record<string, string>} */ ({ m: 'p ∨ ¬p', d: '¬¬p ⇒ p', l: '(p ⇒ q) ∨ (q ⇒ p)', w: '¬p ∨ ¬¬p' }); let g = 'c', k = 'm', p = [false, false], q = [false, false]; const change = () => { goals.update(); draw(); }, show = [fig.choice('hy-f', () => g, (/** @type {string} */ v) => { g = v; p = FRAMES[g].map(() => false); q = p.slice(); change(); }), fig.choice('hy-k', () => k, (/** @type {string} */ v) => { k = v; change(); })], H = () => holds(g, k, p, q), flip = (/** @type {boolean[]} */ s, /** @type {number} */ i) => s.map((x, j) => (s[i] ? x && !FRAMES[g][j].includes(i) : x || FRAMES[g][i].includes(j)));
      function draw() {
        show.forEach((f) => f()); const h = H(); fig.clear(); frame(P, 142, 126); for (const [a, b] of LINKS[g]) P.path([POS[g][a], POS[g][b]], { stroke: paint('mute'), 'stroke-width': 1.8 }); POS[g].forEach((z, i) => { ring(P, z, 32, { fill: 'var(--inset)' }); ring(P, z, 32, { fill: wash(h[i] ? 'green' : 'pink', 22), stroke: paint(h[i] ? 'green' : 'pink'), 'stroke-width': 2 }); for (const [n, s, x, c] of /** @type {[string, boolean[], number, string][]} */ ([['p', p, -13, 'yellow'], ['q', q, 13, 'blue']])) { const box = corners(z[0] + x - 11, z[1] - 11, 22, 22); P.path(box, { close: 1, fill: s[i] ? paint(c) : 'var(--inset)', stroke: paint(c), 'stroke-width': 1.6 }); P.text([z[0] + x, z[1]], n, { ...NUM, 'font-size': 14, fill: s[i] ? 'var(--on-accent)' : 'var(--ink)', 'pointer-events': 'none' }, 0, 5); P.tap(`${n}${i}`, `${n} in the world ${i + 1}`, s[i], box, () => { if (n === 'p') p = flip(p, i); else q = flip(q, i); change(); }); } });
        const l = lines(fig, 312); l(48, TEXT[k], BOLD); l(84, h[0] ? 'holds in the lowest world' : 'fails in the lowest world', bold(h[0] ? 'green' : 'pink')); l(120, `holds in ${h.filter(Boolean).length} of ${pts(h.length, 'world')}`); l(156, 'a full box: known here,'); l(180, 'and in all worlds above');
      }
      const start = () => { g = 'c'; k = 'm'; p = [false, false]; q = [false, false]; };
      const goals = fig.goals({
        state: () => [g.charCodeAt(0), k.charCodeAt(0), ...p.map(Number), ...q.map(Number)],
        targets: [
          { goal: 'Make $p\\vee\\neg p$ fail in the lowest world.', setup: start, check: () => (k !== 'm' ? 'take the formula $p\\vee\\neg p$.' : !H()[0] || 'it holds there.'), hint: 'We may learn $p$ later.', why: 'In the lowest world $p$ is not known. But $\\neg p$ does not hold there either, because $p$ is known in a world above.' },
          { goal: 'Make $\\neg p\\vee\\neg\\neg p$ fail in the lowest world.', setup: start, check: () => (k !== 'w' ? 'take the formula $\\neg p\\vee\\neg\\neg p$.' : !H()[0] || 'it holds there.'), hint: 'We need two worlds that never meet again.', why: 'In one branch $p$ becomes known, and in the other one it never does. So the lowest world can promise neither.' },
          { goal: 'Take the two worlds in a row. Make $(p\\Rightarrow q)\\vee(q\\Rightarrow p)$ fail in the lowest world.', setup: start, impossible: true, check: () => (g !== 'c' ? 'take the two worlds in a row.' : k !== 'l' ? 'take the formula with $p$ and $q$.' : 'it holds there.'), why: 'The sets of worlds with $p$ and with $q$ are the empty set, the upper world or both worlds. Of two such sets one contains the other. So one of the implications holds everywhere.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Truth values that begin at some time.
  time: {
    height: 300, last: 250,
    desc: 'Seven rows with four times each. A filled cell means that the statement is true at this time.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), A = slider(fig, 'hy-p', 0, () => change()), B = slider(fig, 'hy-q', 2, () => change()), change = () => { goals.update(); draw(); }, neg1 = (/** @type {number} */ p) => later(p, 4), word = (/** @type {number} */ p) => (p === 4 ? 'never' : `from time ${p}`);
      function draw() {
        const p = A.v, q = B.v; A.show(word(p)); B.show(word(q)); fig.clear(); frame(P, 142, 126); const rows = /** @type {[string, number, string][]} */ ([['p', p, 'yellow'], ['q', q, 'blue'], ['p ∧ q', Math.max(p, q), 'green'], ['p ∨ q', Math.min(p, q), 'green'], ['p ⇒ q', later(p, q), 'violet'], ['¬p', neg1(p), 'violet'], ['¬¬p', neg1(neg1(p)), 'violet']]); rows.forEach(([t, from, c], r) => { const y = 92 - 29 * r; P.text([-96, y], t, { ...NUM, 'font-size': 14 }, 0, 5); for (const i of range(0, 3)) P.path(corners(-50 + 44 * i, y - 11, 40, 22), { close: 1, fill: i >= from ? wash(c, 60) : 'var(--inset)', stroke: paint('line') }); }); for (const i of range(0, 3)) P.text([-30 + 44 * i, -106], `time ${i}`, { ...SMALL, 'font-size': 12 }, 0, 4);
        const l = lines(fig, 312); l(48, `p: ${word(p)}`, bold('yellow')); l(72, `q: ${word(q)}`, bold('blue')); l(108, `p ⇒ q: ${word(later(p, q))}`, bold('violet')); l(132, `¬p: ${word(neg1(p))}`, bold('violet')); l(156, `¬¬p: ${word(neg1(neg1(p)))}`, bold('violet'));
      }
      const start = () => { A.v = 0; B.v = 2; };
      const goals = fig.goals({
        state: () => [A.v, B.v],
        targets: [
          { goal: 'Find $p$ with $\\neg\\neg p\\ne p$.', setup: start, check: () => (neg1(neg1(A.v)) !== A.v || 'here they are equal.'), why: 'The statement $\\neg p$ is true now if $p$ will never be true. So $\\neg\\neg p$ is true from the beginning if $p$ becomes true at some time.' },
          { goal: 'Make $p\\Rightarrow q$ true from the beginning, with $p\\ne q$ and with $p$ true at some time.', setup: start, check: () => (A.v === 4 ? 'here $p$ is never true.' : A.v === B.v ? 'here $p=q$.' : later(A.v, B.v) === 0 || 'it becomes true only later.'), why: 'This happens if $q$ comes before $p$. Whenever $p$ is true, $q$ is true already.' },
          { goal: 'Find $p$ and $q$ such that $p\\wedge(p\\Rightarrow q)$ is true at a time when $q$ is false.', setup: start, impossible: true, check: () => (Math.max(A.v, later(A.v, B.v)) < B.v || 'whenever both are true, $q$ is true.'), why: 'If $q$ comes before $p$ or at the same time, then $p$ already gives $q$. Otherwise $p\\Rightarrow q$ begins together with $q$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Statements about a function, true on open sets.
  function: {
    height: 300, last: 250,
    desc: 'The graph of a function f on an interval, with five heights that can be dragged. Below it a line shows where the chosen statement is true.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), h = [2, 1, -1, -2, -1], H = (/** @type {number} */ x) => 30 * (x - 4) + 6, Y = (/** @type {number} */ y) => 26 * y + 44; let k = 'o'; const change = () => { goals.update(); draw(); }, show = fig.choice('hy-s', () => k, (/** @type {string} */ v) => { k = v; change(); }), T = (/** @type {string} */ c) => { const z = where(h, (s) => s === 0), n = where(h, (s) => s !== 0); return c === 'z' || c === 'n' ? z : c === 'i' ? n : [...z, ...n].sort((a, b) => a[0] - b[0]); }, whole = (/** @type {Pt[]} */ s) => s.length === 1 && s[0][0] === 0 && s[0][1] === 8, NAME = /** @type {Record<string, string>} */ ({ z: 'f = 0', i: 'f has an inverse', o: 'f = 0 or f has an inverse', n: 'not: f has an inverse' });
      function draw() {
        show(); fig.clear(); frame(P, 142, 126); P.path([[H(0), Y(0)], [H(8), Y(0)]], { stroke: paint('mute'), 'stroke-width': 1.4 }); P.path(h.map((y, i) => /** @type {Pt} */ ([H(2 * i), Y(y)])), { stroke: paint('yellow'), 'stroke-width': 2.4, fill: 'none' }); band(P, -84, loose(T(k)), H, 'green', [0, 8]); P.text([-100, -60], 'true on', { ...SMALL, 'font-size': 13 }, 0, 4); h.forEach((y, i) => P.drag(`h${i}`, `the height of f at the place ${2 * i}`, [H(2 * i), Y(y)], { step: 26, r: 7, color: paint('yellow'), ok: () => true, by: (/** @type {Pt} */ d) => [H(2 * i), Y(Math.max(-2, Math.min(2, y + Math.sign(d[1]))))], say: () => `f(${2 * i}) = ${neg(h[i])}` }, (/** @type {Pt} */ w) => { const n = Math.max(-2, Math.min(2, Math.round((w[1] - 44) / 26) || 0)); if (n === h[i]) return; h[i] = n; change(); }));
        const l = lines(fig, 312), t = T(k); l(48, NAME[k], BOLD); l(84, whole(t) ? 'true everywhere' : t.length ? 'true on a part' : 'true nowhere', bold(whole(t) ? 'green' : 'pink')); l(120, 'the green set is always open'); l(156, `f(4) = ${neg(h[2])}`, bold('yellow'));
      }
      const start = () => { h.splice(0, 5, 2, 1, -1, -2, -1); k = 'o'; };
      const goals = fig.goals({
        state: () => [...h, k.charCodeAt(0)],
        targets: [
          { goal: 'Make the statement "$f=0$ or $f$ has an inverse" true everywhere.', setup: start, check: () => (k !== 'o' ? 'choose this statement.' : whole(T('o')) || 'it is not true everywhere.'), why: 'Now $f$ is never $0$, or it is $0$ everywhere. At a place where $f$ changes between the two cases neither part of the statement is true around it.' },
          { goal: 'Make the statement "$f=0$" true on a part of the line, but not everywhere.', setup: start, check: () => (k !== 'z' ? 'choose the statement $f=0$.' : whole(T('z')) ? 'it is true everywhere.' : T('z').length > 0 || 'it is true nowhere.'), hint: 'One zero is not enough.', why: 'A single zero does not count: the statement must be true in a whole neighborhood.' },
          { goal: 'Find a function for which "not: $f$ has an inverse" and "$f=0$" are true on different sets.', setup: start, impossible: true, check: () => 'the two sets are equal.', why: 'The negation is true on the open intervals in which $f$ has no inverse at any place. There $f(x)=0$ for all $x$. So inside this world a number without an inverse is $0$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Roots exist on arcs, not always on the circle.
  root: {
    height: 300, last: 250,
    desc: 'A circle and, around it, several curves that stand for the n-th roots of a function z. An arc of the circle is marked, and over it one root is followed.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'hy-n', 2, () => change()), W = slider(fig, 'hy-w', 1, () => change()), L = slider(fig, 'hy-l', 5, () => change()), change = () => { goals.update(); draw(); }, closed = () => W.v % N.v === 0, full = () => L.v === 12, good = () => !full() || closed();
      function draw() {
        const n = N.v, w = W.v, len = L.v; N.show(String(n)); W.show(String(w)); L.show(full() ? 'the whole circle' : `${30 * len}°`); fig.clear(); frame(P, 142, 126); const R = (/** @type {number} */ s) => 52 + (60 * s) / Math.max(1, n), s0 = 0.9, at = (/** @type {number} */ t, /** @type {number} */ s) => /** @type {Pt} */ ([R(s) * Math.cos(s0 + t), R(s) * Math.sin(s0 + t)]), curve = (/** @type {number} */ i, /** @type {number} */ end) => range(0, 60).map((q) => { const u = (q / 60) * end, to = (i + w) % n, v = u < 0.7 ? 0 : (u - 0.7) / 0.3, e = v * v * (3 - 2 * v); return at(2 * Math.PI * u, i + (to - i) * e); });
        ring(P, [0, 0], 34, { stroke: paint('line'), 'stroke-width': 3, fill: 'none' }); P.path(range(0, 60).map((q) => { const t = s0 + (2 * Math.PI * len * q) / 720; return [34 * Math.cos(t), 34 * Math.sin(t)]; }), { stroke: paint('blue'), 'stroke-width': 5, fill: 'none' }); for (const i of range(0, n - 1)) P.path(curve(i, 1), { stroke: paint('mute'), 'stroke-width': 1.4, fill: 'none' }); P.path(curve(0, len / 12), { stroke: paint(good() ? 'yellow' : 'pink'), 'stroke-width': 3.4, fill: 'none' }); P.dot(at(0, 0), 5, paint('yellow')); if (full() && !closed()) P.dot(at(0, w % n), 5, paint('pink'));
        const l = lines(fig, 312); l(48, `z turns ${w === 1 ? 'once' : `${w} times`}`, bold('blue')); l(72, `y${'⁰¹²³⁴'[n]} = z: ${pts(n, 'solution')} per point`); l(108, full() ? 'on the whole circle:' : 'on the blue arc:'); l(132, good() ? 'a continuous solution y' : 'no continuous solution y', bold(good() ? 'yellow' : 'pink'));
      }
      const start = () => { N.v = 2; W.v = 1; L.v = 5; };
      const goals = fig.goals({
        state: () => [N.v, W.v, L.v],
        targets: [
          { goal: 'Find $n\\ge2$ and a function $z$ with at least one turn, such that $y^n=z$ has a continuous solution on the whole circle.', setup: start, check: () => (!full() ? 'the arc is not the whole circle.' : N.v < 2 ? 'take a larger $n$.' : W.v === 0 ? 'here $z$ does not turn.' : closed() || 'the solution does not close.'), why: 'If $z$ turns $w$ times, then $y$ makes $\\frac wn$ turns. This must be a whole number.' },
          { goal: 'Take $n=3$. Find a function $z$ without a continuous solution on the whole circle.', setup: start, check: () => (N.v !== 3 ? 'take $n=3$.' : !full() ? 'the arc is not the whole circle.' : !closed() || 'there is a solution.'), why: 'After one turn we arrive at another solution than the one we started with.' },
          { goal: 'Find an arc that is not the whole circle, and a function $z$ without a continuous solution on this arc.', setup: start, impossible: true, check: () => (full() ? 'this is the whole circle.' : 'there is a solution on this arc.'), why: 'On an arc $z$ can be written as $e^{ig}$ with a continuous real function $g$. Then $e^{ig/n}$ is a solution. So solutions exist locally.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Double negation fills walls.
  rooms: {
    height: 300, last: 250,
    desc: 'A square with four rooms, four walls between them and a point in the middle. Clicked parts belong to the open set U. Two small squares show the negation and the double negation.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let u = [true, false, false, false, false, false, false, false, false], note = ''; const change = () => { goals.update(); draw(); }, N = () => rooms(u), D = () => rooms(N()), same9 = (/** @type {boolean[]} */ a, /** @type {boolean[]} */ b) => a.every((x, i) => x === b[i]), all = (/** @type {boolean[]} */ a) => a.every(Boolean);
      const PLACE = /** @type {Pt[]} */ ([[-1, 1], [1, 1], [-1, -1], [1, -1]]), WALL = /** @type {Pt[]} */ ([[0, 1], [1, 0], [0, -1], [-1, 0]]);
      function flip(/** @type {number} */ i) {
        note = ''; const v = u.slice(); if (i < 4) { v[i] = !v[i]; if (!v[i]) { EDGES.forEach((e, j) => { if (e.includes(i)) v[4 + j] = false; }); v[8] = false; } } else if (i < 8) { if (!EDGES[i - 4].every((r) => v[r])) note = 'first add both rooms'; else { v[i] = !v[i]; if (!v[i]) v[8] = false; } } else if (!v.slice(0, 8).every(Boolean)) note = 'first add all walls'; else v[8] = !v[8]; u = v; change();
      }
      function square(/** @type {Pt} */ c, /** @type {number} */ s, /** @type {boolean[]} */ v, /** @type {string} */ color, /** @type {boolean} */ big) {
        const w = big ? 7 : 3.5, off = { fill: 'var(--inset)', stroke: 'none' }; P.path(corners(c[0] - s, c[1] - s, 2 * s, 2 * s), { close: 1, ...off }); const part = (/** @type {number} */ i) => /** @type {number[]} */ (i < 4 ? [c[0] + (PLACE[i][0] < 0 ? -s : w), c[1] + (PLACE[i][1] < 0 ? -s : w), s - w, s - w] : i < 8 ? (WALL[i - 4][0] === 0 ? [c[0] - w, c[1] + (WALL[i - 4][1] < 0 ? -s : w), 2 * w, s - w] : [c[0] + (WALL[i - 4][0] < 0 ? -s : w), c[1] - w, s - w, 2 * w]) : [c[0] - w, c[1] - w, 2 * w, 2 * w]);
        for (const i of range(0, 8)) { const [x, y, a, b] = part(i); P.path(corners(x, y, a, b), { close: 1, fill: v[i] ? wash(color, 65) : 'var(--inset)', stroke: v[i] ? 'none' : paint('mute'), 'stroke-width': big ? 1.4 : 0.9 }); } if (big) for (const i of range(0, 8)) { const [x, y, a, b] = part(i); P.tap(`r${i}`, i < 4 ? `room ${i + 1}` : i < 8 ? `wall ${i - 3}` : 'the point in the middle', v[i], corners(x, y, a, b), () => flip(i)); }
      }
      function draw() {
        fig.clear(); frame(P, 142, 126); square([-46, 0], 76, u, 'yellow', true); square([92, 48], 34, N(), 'blue', false); square([92, -58], 34, D(), 'green', false); P.text([-46, 92], 'U', { ...NUM, 'font-size': 15 }, 0, 5); P.text([92, 96], '¬U', { ...NUM, 'font-size': 15 }, 0, 5); P.text([92, -10], '¬¬U', { ...NUM, 'font-size': 15 }, 0, 5);
        const l = lines(fig, 312); l(48, `¬¬U ${same9(D(), u) ? '=' : '≠'} U`, bold(same9(D(), u) ? 'green' : 'pink')); l(84, all(D()) ? '¬¬U is the whole square' : '¬¬U is not the whole square'); l(108, all(u) ? 'U is the whole square' : 'U is not the whole square'); if (note) l(144, note, bold('pink'));
      }
      const start = () => { u = [true, false, false, false, false, false, false, false, false]; note = ''; };
      const goals = fig.goals({
        state: () => [...u.map(Number), note.length],
        targets: [
          { goal: 'Find an open set $U$ with $\\neg\\neg U\\ne U$.', setup: start, check: () => (!same9(D(), u) || 'the two sets are equal.'), hint: 'Leave a wall between two rooms.', why: 'A wall between two rooms of $U$ is too thin for an open set. So it is not in $\\neg U$, and it is in $\\neg\\neg U$. The same holds for the point in the middle.' },
          { goal: 'Make $\\neg\\neg U$ the whole square, but $U$ not.', setup: start, check: () => (!all(D()) ? '$\\neg\\neg U$ is not the whole square.' : !all(u) || 'here $U$ is the whole square.'), why: 'Such an open set is called dense: it meets every open set that is not empty. All four rooms are in it.' },
          { goal: 'Find an open set $U$ such that $\\neg\\neg U$ contains a room that does not lie in $U$.', setup: start, impossible: true, check: () => 'each room of $\\neg\\neg U$ lies in $U$.', why: 'A room outside $U$ is open. So it lies in $\\neg U$, and then it does not lie in $\\neg\\neg U$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Pulling back a negation.
  pull: {
    height: 300, last: 250,
    desc: 'The graph of a function f with five heights that can be dragged. Three lines below show where f is positive, where it is negative, and the interior of the set where it is not positive.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), h = [2, 1, -1, -2, -1], H = (/** @type {number} */ x) => 30 * (x - 4) + 6, Y = (/** @type {number} */ y) => 26 * y + 44, change = () => { goals.update(); draw(); }, A = () => where(h, (s) => s > 0), B = () => where(h, (s) => s < 0), C = () => where(h, (s) => s <= 0), eq = () => JSON.stringify(B()) === JSON.stringify(C());
      function draw() {
        fig.clear(); frame(P, 142, 126); P.path([[H(0), Y(0)], [H(8), Y(0)]], { stroke: paint('mute'), 'stroke-width': 1.4 }); P.path(h.map((y, i) => /** @type {Pt} */ ([H(2 * i), Y(y)])), { stroke: paint('yellow'), 'stroke-width': 2.4, fill: 'none' }); for (const [t, y, s, c] of /** @type {[string, number, Pt[], string][]} */ ([['1', -42, A(), 'blue'], ['2', -74, B(), 'green'], ['3', -106, C(), 'violet']])) { P.text([-130, y], t, { ...NUM, 'font-size': 13 }, 0, 5); band(P, y, loose(s), H, c, [0, 8]); } h.forEach((y, i) => P.drag(`h${i}`, `the height of f at the place ${2 * i}`, [H(2 * i), Y(y)], { step: 26, r: 7, color: paint('yellow'), ok: () => true, by: (/** @type {Pt} */ d) => [H(2 * i), Y(Math.max(-2, Math.min(2, y + Math.sign(d[1]))))], say: () => `f(${2 * i}) = ${neg(h[i])}` }, (/** @type {Pt} */ w) => { const n = Math.max(-2, Math.min(2, Math.round((w[1] - 44) / 26) || 0)); if (n === h[i]) return; h[i] = n; change(); }));
        const l = lines(fig, 312); l(48, '1: f⁻¹(U), here f > 0', bold('blue')); l(72, '2: f⁻¹(¬U), here f < 0', bold('green')); l(96, '3: ¬f⁻¹(U)', bold('violet')); l(132, eq() ? '2 and 3 are equal' : '2 and 3 are different', bold(eq() ? 'green' : 'pink'));
      }
      const start = () => { h.splice(0, 5, 2, 1, -1, -2, -1); };
      const goals = fig.goals({
        state: () => [...h],
        targets: [
          { goal: 'Find a function for which $f^{-1}(\\neg U)$ and $\\neg f^{-1}(U)$ are different.', setup: start, check: () => (!eq() || 'the two sets are equal.'), hint: 'Let $f$ touch the height $0$ from below, or stay there.', why: 'The function has values $0$ and does not become positive near them. The height $0$ belongs neither to $U$ nor to $\\neg U$.' },
          { goal: 'Make $f^{-1}(\\neg U)$ empty and $\\neg f^{-1}(U)$ the whole line.', setup: start, check: () => (B().length ? '$f$ has negative values.' : (C().length === 1 && C()[0][0] === 0 && C()[0][1] === 8) || '$f$ has positive values.'), why: 'The function is constant with the value $0$. So the two sets are as different as they can be.' },
          { goal: 'Find a function for which $f^{-1}(\\neg U)$ does not lie in $\\neg f^{-1}(U)$.', setup: start, impossible: true, check: () => 'it lies in $\\neg f^{-1}(U)$.', why: 'The set $f^{-1}(\\neg U)$ is open, because $f$ is continuous, and it has no point in common with $f^{-1}(U)$. The negation is the largest open set with this property.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A choice that must not jump.
  choice: {
    height: 300, last: 250,
    desc: 'Two separate intervals and a set U in them. Two rows show the value that a choice gives to the first and to the second class at each place. Jumps are marked.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), u = [1, 3], X = (/** @type {number} */ x) => 26 * (x - 4.5) + 6, fit = (/** @type {number} */ i, /** @type {number} */ x) => Math.max(i ? u[0] : 0, Math.min(i ? 9 : u[1], x)); let c = 0; const change = () => { goals.update(); draw(); }, show = fig.choice('hy-c', () => String(c), (/** @type {string} */ v) => { c = +v; change(); }), jumps = () => borders(u[0], u[1]), empty = () => ![[0, 4], [5, 9]].some(([a, b]) => Math.max(a, u[0]) < Math.min(b, u[1]));
      function draw() {
        show(); fig.clear(); frame(P, 142, 126); for (const [a, b] of [[0, 4], [5, 9]]) { P.path([[X(a), 88], [X(b), 88]], { stroke: paint('line'), 'stroke-width': 3 }); const l = Math.max(a, u[0]), r = Math.min(b, u[1]); if (l < r) P.path([[X(l), 88], [X(r), 88]], { stroke: paint('yellow'), 'stroke-width': 6 }); for (const [k, y] of /** @type {Pt[]} */ ([[0, 22], [1, -72]])) { const low = l < r ? /** @type {number[][]} */ ([[a, l, k], [l, r, c], [r, b, k]]) : [[a, b, k]]; for (const [s, e, v] of low) if (s < e) P.path([[X(s), y + 34 * v], [X(e), y + 34 * v]], { stroke: paint(k ? 'green' : 'blue'), 'stroke-width': 3.6 }); if (k !== c) for (const j of jumps()) if (j > a && j < b) P.path([[X(j), y - 5], [X(j), y + 39]], { stroke: paint('pink'), 'stroke-width': 2.4, 'stroke-dasharray': '4 3' }); } }
        P.text([-128, 88], 'U', { ...NUM, 'font-size': 14 }, 0, 5); for (const y of [22, -72]) for (const v of [0, 1]) P.text([-128, y + 34 * v], String(v), { ...SMALL, 'font-size': 12 }, 0, 4); (u[0] === 9 ? [1, 0] : [0, 1]).forEach((i) => P.drag(`U${i}`, `the ${i ? 'right' : 'left'} end of U`, [X(u[i]), 88], { step: 26, r: 6.5, color: paint('yellow'), ok: () => true, by: (/** @type {Pt} */ d) => [X(fit(i, u[i] + Math.sign(d[0]))), 88], say: () => `${u[i]}` }, (/** @type {Pt} */ w) => { const x = fit(i, Math.round((w[0] - 6) / 26 + 4.5)); if (x === u[i]) return; u[i] = x; change(); }));
        const l = lines(fig, 312), n = jumps().length; l(48, 'above: value for [0]', bold('blue')); l(72, 'below: value for [1]', bold('green')); l(96, 'on U: [0] = [1]', bold('yellow')); l(132, n ? pts(n, 'jump') : 'no jump', bold(n ? 'pink' : 'green')); l(156, n ? 'not a continuous choice' : 'a continuous choice', bold(n ? 'pink' : 'green'));
      }
      const start = () => { u.splice(0, 2, 1, 3); c = 0; };
      const goals = fig.goals({
        state: () => [...u, c],
        targets: [
          { goal: 'Find a set $U$ that is not empty and has a choice without a jump.', setup: start, check: () => (empty() ? 'the set $U$ is empty.' : jumps().length === 0 || 'there is still a jump.'), hint: 'The two intervals are separate pieces.', why: 'The set $U$ consists of whole pieces. So it has no end inside the space, and $U\\cup\\neg U$ is everything.' },
          { goal: 'Find a set $U$ with exactly one jump.', setup: start, check: () => (jumps().length === 1 || `the number of jumps is $${jumps().length}$.`), why: 'At one end $U$ stops inside a piece. There one of the two values must change, whichever value we choose on $U$.' },
          { goal: 'Find a set $U$ that has an end inside one of the two pieces, and a choice without a jump.', setup: start, impossible: true, check: () => (jumps().length ? 'there is a jump.' : '$U$ has no end inside a piece.'), why: 'Near the end, outside $U$, the values are $0$ and $1$. On $U$ they are equal. So one of them changes at the end.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
