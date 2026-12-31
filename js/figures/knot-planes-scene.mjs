// ABOUTME: The figures of the page on knot polynomials: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/knot-planes.mjs for the live figures.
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

/** @typedef {Map<number, number>} Poly  a polynomial with whole exponents of both signs: exponent to coefficient */
/** @typedef {{ t: [number, number], z: Pt }} Cross  a crossing: the two times at which the curve passes, and the place */
/** @typedef {{ P: Pt[], X: Cross[], order: { i: number, w: number, t: number }[], arc: number[][] }} Curve */
const range = (/** @type {number} */ a, /** @type {number} */ b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
const clamp = (/** @type {number} */ x, /** @type {number} */ a, /** @type {number} */ b) => Math.max(a, Math.min(b, x)), M = 480;
/** A closed curve as a polygon with its crossings. The arcs run from one passage of a crossing to the next one. @param {(t: number) => Pt} f @returns {Curve} */
export function trace(f) {
  const P = range(0, M - 1).map((i) => f((2 * Math.PI * i) / M)), X = /** @type {Cross[]} */ ([]);
  for (let i = 0; i < M; i++) for (let j = i + 2; j < M; j++) {
    if (!i && j === M - 1) continue;
    const a = P[i], b = P[i + 1], c = P[j], d = P[(j + 1) % M], r = [b[0] - a[0], b[1] - a[1]], q = [d[0] - c[0], d[1] - c[1]], n = r[0] * q[1] - r[1] * q[0], s = ((c[0] - a[0]) * q[1] - (c[1] - a[1]) * q[0]) / n, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / n;
    if (s >= 0 && s < 1 && u >= 0 && u < 1) X.push({ t: [i + s, j + u], z: [a[0] + s * r[0], a[1] + s * r[1]] });
  }
  const order = X.flatMap((c, i) => [0, 1].map((w) => ({ i, w, t: c.t[w] }))).sort((a, b) => a.t - b.t), arc = X.map(() => [0, 0]); order.forEach((e, k) => { arc[e.i][e.w] = k; });
  return { P, X, order, arc };
}
export const CURVES = /** @type {Record<string, Curve>} */ ({
  three: trace((t) => [29 * (Math.sin(t) + 2 * Math.sin(2 * t)), 29 * (Math.cos(t) - 2 * Math.cos(2 * t))]),
  four: trace((t) => { const r = 48 * (1.2 + Math.cos(2 * t)); return [r * Math.cos(3 * t), r * Math.sin(3 * t)]; }),
});
/** The four arcs at each crossing, counted against the clock from the arriving lower strand, and the signs. If over[i] is 0, the first passage of the crossing i runs above. @param {Curve} K @param {number[]} over */
export function code(K, over) {
  const n = K.order.length, way = (/** @type {number} */ t) => { const i = Math.floor(t), a = K.P[i], b = K.P[(i + 1) % M]; return [b[0] - a[0], b[1] - a[1]]; };
  return K.X.map((c, i) => { const o = over[i], u = 1 - o, p = way(c.t[u]), q = way(c.t[o]), left = p[0] * q[1] - p[1] * q[0] > 0, out = K.arc[i][u], top = K.arc[i][o], back = (/** @type {number} */ k) => (k + n - 1) % n; return { four: left ? [back(out), back(top), out, top] : [back(out), top, out, back(top)], sign: left ? -1 : 1 }; });
}
const plus = (/** @type {Poly} */ p, /** @type {number} */ e, /** @type {number} */ c) => { const v = (p.get(e) ?? 0) + c; if (v) p.set(e, v); else p.delete(e); };
/** The circles of a state: for each arc the smallest arc of its circle. cuts[i] is 0 for a cut of the first kind and 1 for the second kind. @param {{ four: number[] }[]} D @param {number[]} cuts */
export function circles(D, cuts) {
  const p = range(0, 2 * D.length - 1), find = (/** @type {number} */ x) => { while (p[x] !== x) x = p[x]; return x; }, join = (/** @type {number} */ a, /** @type {number} */ b) => { const [x, y] = [find(a), find(b)]; p[Math.max(x, y)] = Math.min(x, y); };
  D.forEach(({ four: [a, b, c, d] }, i) => { if (cuts[i]) { join(a, d); join(b, c); } else { join(a, b); join(c, d); } });
  return p.map((_, i) => find(i));
}
const bits = (/** @type {number} */ s, /** @type {number} */ n) => range(0, n - 1).map((i) => (s >> i) & 1), sum = (/** @type {number[]} */ a) => a.reduce((x, y) => x + y, 0);
/** The bracket of Kauffman as a sum over all states. @param {{ four: number[] }[]} D @returns {Poly} */
export function bracket(D) {
  const n = D.length, out = /** @type {Poly} */ (new Map());
  for (const s of range(0, 2 ** n - 1)) { const c = bits(s, n), k = new Set(circles(D, c)).size; let term = /** @type {Poly} */ (new Map([[n - 2 * sum(c), 1]])); for (let i = 1; i < k; i++) { const next = /** @type {Poly} */ (new Map()); for (const [e, v] of term) { plus(next, e + 2, -v); plus(next, e - 2, -v); } term = next; } for (const [e, v] of term) plus(out, e, v); }
  return out;
}
/** The Jones polynomial, in t. @param {Curve} K @param {number[]} over @returns {Poly} */
export function jones(K, over) { const D = code(K, over), w = sum(D.map((c) => c.sign)), out = /** @type {Poly} */ (new Map()); for (const [e, v] of bracket(D)) plus(out, (3 * w - e) / 4, w % 2 ? -v : v); return out; }
const word = (/** @type {Poly} */ p) => [...p].sort((a, b) => a[0] - b[0]).map(([e, v]) => `${e}:${v}`).join(' ');
/** The name of a knot with at most four crossings; its Jones polynomial is enough to know it. @param {Poly} v */
export const name = (v) => /** @type {Record<string, string>} */ ({ '0:1': 'no knot', '1:1 3:1 4:-1': 'the right trefoil', '-4:-1 -3:1 -1:1': 'the left trefoil', '-2:1 -1:-1 0:1 1:-1 2:1': 'the figure eight' })[word(v)] ?? '?';
/** The first invariant of Vassiliev, from the second derivative of the Jones polynomial at 1. @param {Poly} v */
export const second = (v) => -sum([...v].map(([e, c]) => c * e * (e - 1))) / 6;
/** The same for a curve with double points (2 in the list): signs are summed over both ways to solve each double point. @param {Curve} K @param {number[]} over @returns {number} */
export function singular(K, over) { const i = over.indexOf(2); if (i < 0) return second(jones(K, over)); const at = (/** @type {number} */ x) => { const o = over.map((y, j) => (j === i ? x : y)), s = code(K, o.map((y) => (y === 2 ? 0 : y)))[i].sign; return s * singular(K, o); }; return at(0) + at(1); }
/** The strands of a diagram between two lower passages: for each arc the number of its strand. @param {Curve} K @param {number[]} over */
export function strands(K, over) { const n = K.order.length, out = Array(n).fill(0); let k = 0; for (const i of range(0, n - 1)) { const e = K.order[i]; if (over[e.i] !== e.w) k++; out[i] = k; } return out.map((x) => x % (n / 2)); }
/** For each crossing the strand above and the two strands below. @param {Curve} K @param {number[]} over */
export const meets = (K, over) => { const s = strands(K, over), n = s.length; return K.X.map((_, i) => { const o = K.arc[i][over[i]], u = K.arc[i][1 - over[i]]; return [s[o], s[(u + n - 1) % n], s[u]]; }); };
/** The rank of a matrix modulo a large prime number. @param {number[][]} A */
function rank(A) { const p = 32003, m = A.map((r) => r.map((x) => ((x % p) + p) % p)); let k = 0; const inv = (/** @type {number} */ x) => { let r = 1, b = x, e = p - 2; while (e) { if (e & 1) r = (r * b) % p; b = (b * b) % p; e >>= 1; } return r; }; for (let c = 0; c < (m[0]?.length ?? 0) && k < m.length; c++) { const i = m.findIndex((r, j) => j >= k && r[c]); if (i < 0) continue; [m[k], m[i]] = [m[i], m[k]]; const v = inv(m[k][c]); for (let j = k + 1; j < m.length; j++) if (m[j][c]) { const f = (m[j][c] * v) % p; for (let l = c; l < m[j].length; l++) m[j][l] = (m[j][l] + (p - f) * m[k][l]) % p; } k++; } return k; }
/** Khovanov homology with rational numbers: 'i,j' to dimension. @param {Curve} K @param {number[]} over @returns {Map<string, number>} */
export function khovanov(K, over) {
  const D = code(K, over), n = D.length, up = D.filter((c) => c.sign > 0).length, down = n - up, base = /** @type {Map<string, { s: number, x: number, roots: number[] }[]>} */ (new Map()), at = /** @type {Map<string, number>} */ (new Map());
  // A basis: a state together with a letter 1 or X on each of its circles (the bits of x).
  const C = range(0, 2 ** n - 1).map((s) => { const c = circles(D, bits(s, n)); return { c, roots: [...new Set(c)] }; });
  C.forEach(({ roots }, s) => { const h = sum(bits(s, n)); for (const x of range(0, 2 ** roots.length - 1)) { const j = roots.length - 2 * sum(bits(x, roots.length)) + h + up - 2 * down, key = `${h - down},${j}`, l = base.get(key) ?? []; at.set(`${s},${x}`, l.length); l.push({ s, x, roots }); base.set(key, l); } });
  const d = (/** @type {number} */ i, /** @type {number} */ j) => { const A = base.get(`${i},${j}`), B = base.get(`${i + 1},${j}`); if (!A || !B) return 0; const m = A.map(() => Array(B.length).fill(0));
    A.forEach(({ s, x, roots }, row) => { for (const e of range(0, n - 1)) if (!((s >> e) & 1)) { const s2 = s | (1 << e), sg = sum(bits(s, e)) % 2 ? -1 : 1, T = C[s2], letter = new Map(roots.map((r, k) => [r, (x >> k) & 1])), [a, b] = [C[s].c[D[e].four[0]], C[s].c[D[e].four[2]]], put = (/** @type {Map<number, number>} */ m2) => { const y = sum(T.roots.map((r, k) => (m2.get(r) ?? 0) << k)); m[row][/** @type {number} */ (at.get(`${s2},${y}`))] += sg; }, rest = new Map([...letter].filter(([r]) => r !== a && r !== b).map(([r, v]) => [T.c[r], v]));
      if (a !== b) { const v = (letter.get(a) ?? 0) + (letter.get(b) ?? 0); if (v < 2) put(new Map([...rest, [T.c[a], v]])); }
      else { const p = T.c[D[e].four[0]], q = T.c[D[e].four[2]]; if (letter.get(a)) put(new Map([...rest, [p, 1], [q, 1]])); else { put(new Map([...rest, [p, 1], [q, 0]])); put(new Map([...rest, [p, 0], [q, 1]])); } } } });
    return rank(m); };
  const out = /** @type {Map<string, number>} */ (new Map()); for (const [key, l] of base) { const [i, j] = key.split(',').map(Number), v = l.length - d(i, j) - d(i - 1, j); if (v) out.set(key, v); } return out;
}
/** The number a in the Alexander polynomial at + (1 − 2a) + a/t of a knot that bounds two disks with three twisted bands. @param {number} p @param {number} q @param {number} r */
export const bands = (p, q, r) => (p * q + q * r + r * p + 1) / 4;
/** Two strands with n half twists, closed: the polynomial in a and z, as 'power of a, power of z' to coefficient. @param {number} n @returns {Map<string, number>} */
export function twisted(n) {
  if (Math.abs(n) === 1) return new Map([['0,0', 1]]); if (!n) return new Map([['1,-1', 1], ['-1,-1', -1]]);
  const up = n > 0, A = twisted(up ? n - 2 : n + 2), B = twisted(up ? n - 1 : n + 1), out = /** @type {Map<string, number>} */ (new Map()), s = up ? -1 : 1, add = (/** @type {Map<string, number>} */ p, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ c) => { for (const [k, v] of p) { const [e, f] = k.split(',').map(Number), key = `${e + x},${f + y}`, w = (out.get(key) ?? 0) + c * v; if (w) out.set(key, w); else out.delete(key); } };
  add(A, 2 * s, 0, 1); add(B, s, 1, up ? 1 : -1); return out;
}
/** Two neighbours of three spins meet: the matrix R with the parameter q. @param {number} q @param {number} k @param {Record<string, number>} v @returns {Record<string, number>} */
export function meet(q, k, v) { const out = /** @type {Record<string, number>} */ ({}), add = (/** @type {string} */ s, /** @type {number} */ c) => { out[s] = (out[s] ?? 0) + c; }; for (const [s, c] of Object.entries(v)) { const a = s[k], b = s[k + 1], t = s.slice(0, k) + b + a + s.slice(k + 2); if (a === b) add(s, q * c); else { add(t, c); if (a > b) add(s, (q - 1 / q) * c); } } return Object.fromEntries(Object.entries(out).filter(([, c]) => Math.abs(c) > 1e-12)); }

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
const UP = /** @type {Record<string, string>} */ ({ '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }), high = (/** @type {number} */ e) => [...String(e)].map((c) => UP[c]).join(''), pow = (/** @type {string} */ x, /** @type {number} */ e) => (!e ? '' : e === 1 ? x : x + high(e));
/** A sum of terms as text. @param {[string, number][]} l */
const terms = (l) => l.map(([m, c], i) => `${c < 0 ? '−' : i ? '+' : ''}${c < 0 || i ? (i ? ' ' : '') : ''}${Math.abs(c) === 1 && m ? '' : Math.abs(c)}${m}`).join(' ') || '0';
const poly = (/** @type {Poly} */ p, /** @type {string} */ x) => terms([...p].sort((a, b) => a[0] - b[0]).map(([e, c]) => [pow(x, e), c]));
/** A part of a closed curve from the time a to the time b. @param {Curve} K @param {number} a @param {number} b @param {Pt} o @returns {Pt[]} */
const part = (K, a, b, o) => range(0, Math.max(2, Math.round(b - a))).map((i, _, l) => { const t = (((a + ((b - a) * i) / (l.length - 1)) % M) + M) % M, k = Math.floor(t), u = K.P[k], v = K.P[(k + 1) % M]; return /** @type {Pt} */ ([o[0] + u[0] + (t - k) * (v[0] - u[0]), o[1] + u[1] + (t - k) * (v[1] - u[1])]); });
const GAP = 8;
/** The time that the curve needs from a crossing to the distance r. @param {Curve} K @param {number} t @param {number} dir @param {number} r */
const away = (K, t, dir, r) => { const z = part(K, t, t + 0.001, [0, 0])[0]; let s = 0; while (s < 60) { s += 0.5; const q = part(K, t + dir * s, t + dir * s + 0.001, [0, 0])[0]; if (Math.hypot(q[0] - z[0], q[1] - z[1]) >= r) break; } return s; };
/** The arcs of a diagram with gaps at the lower passages; 2 in the list makes a double point. @param {any} P @param {Curve} K @param {number[]} over @param {Pt} o @param {(arc: number) => string} color */
const diagram = (P, K, over, o, color) => K.order.forEach((e, k) => { const f = K.order[(k + 1) % K.order.length], b = f.t + (k === K.order.length - 1 ? M : 0), low = (/** @type {{ i: number, w: number }} */ x) => over[x.i] !== 2 && over[x.i] !== x.w; P.path(part(K, e.t + (low(e) ? away(K, e.t, 1, GAP) : 0), b - (low(f) ? away(K, f.t, -1, GAP) : 0), o), { stroke: paint(color(k)), 'stroke-width': 3.4, fill: 'none', 'pointer-events': 'none' }); });
/** An arrow head on a curve, to show the direction. @param {any} P @param {Curve} K @param {Pt} o @param {number} t */
const heading = (P, K, o, t) => { const [a, b] = [part(K, t, t + 0.001, o)[0], part(K, t + 3, t + 3.001, o)[0]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; P.path([[a[0] + 6 * u[0], a[1] + 6 * u[1]], [a[0] - 5 * u[0] + 5 * u[1], a[1] - 5 * u[1] - 5 * u[0]], [a[0] - 5 * u[0] - 5 * u[1], a[1] - 5 * u[1] + 5 * u[0]]], { close: 1, fill: paint('ink'), stroke: 'none', 'pointer-events': 'none' }); };
/** The places at which one can tap the crossings. @param {any} P @param {Curve} K @param {Pt} o @param {(i: number) => string} say @param {(i: number) => void} act */
const taps = (P, K, o, say, act) => K.X.forEach((c, i) => { const z = /** @type {Pt} */ ([o[0] + c.z[0], o[1] + c.z[1]]); ring(P, z, 15, { fill: 'none', stroke: paint('mute'), 'stroke-dasharray': '3 3', 'pointer-events': 'none' }); P.tap(`x${i}`, say(i), false, corners(z[0] - 15, z[1] - 15, 30, 30), () => act(i)); });
const ZERO = /** @type {Pt} */ ([0, 0]), signs = (/** @type {number} */ n) => (n > 0 ? `+${n}` : neg(n));

export const FIGURES = {
  // Which knot is it?
  cross: {
    height: 300, last: 250,
    desc: 'A closed curve that crosses itself three or four times. Each crossing can be tapped to change which strand runs above.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let k = 'three', over = [0, 1, 0]; const change = () => { goals.update(); draw(); }, show = fig.choice('kn-c', () => k, (/** @type {string} */ v) => { k = v; over = v === 'three' ? [0, 1, 0] : [0, 1, 0, 0]; change(); }), K = () => CURVES[k], who = () => name(jones(K(), over));
      function draw() {
        show(); fig.clear(); frame(P, 142, 126); taps(P, K(), ZERO, (i) => `the crossing ${i + 1}: put the lower strand above`, (i) => { over = over.map((x, j) => (j === i ? 1 - x : x)); change(); }); diagram(P, K(), over, ZERO, () => 'blue');
        const l = lines(fig, 312), w = who(); l(48, `${over.length} crossings in the picture`); l(84, 'this is', { ...SMALL, 'text-anchor': 'start', 'font-size': 14 }); l(108, w === 'no knot' ? 'the unknot' : w, bold(w === 'no knot' ? 'green' : 'yellow')); l(144, w === 'no knot' ? 'one can pull it apart' : 'one cannot untie it');
      }
      const start = () => { k = 'three'; over = [0, 1, 0]; };
      const goals = fig.goals({
        state: () => [k.length, ...over],
        targets: [
          { goal: 'Turn the trefoil into the unknot.', setup: start, check: () => (who() === 'no knot' || `this is ${who()}.`), hint: 'Change one crossing.', why: 'One change is enough here. A picture with crossings can still show the unknot.' },
          { goal: 'Take the curve with four crossings and make a trefoil out of it.', setup: start, check: () => (k !== 'four' ? 'take the curve with four crossings.' : who().includes('trefoil') || (who() === 'no knot' ? 'this is the unknot.' : `this is ${who()}.`)), hint: 'Change two crossings of the figure eight.', why: 'If we move the string in a suitable way, one of the four crossings disappears. The same knot has many pictures, and the trefoil needs only three crossings.' },
          { goal: 'Take the curve with three crossings and make the figure eight out of it.', setup: start, impossible: true, check: () => (k !== 'three' ? 'take the curve with three crossings.' : who() === 'no knot' ? 'this is the unknot.' : `this is ${who()}.`), why: 'There are only eight ways to choose the crossings. Two of them give trefoils, and six give the unknot. The figure eight needs four crossings.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Three movements.
  moves: {
    height: 300, last: 250,
    desc: 'A small part of a picture of a knot with one, two or three strands, before, during and after a movement.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = slider(fig, 'kn-s', 0, () => change()); let k = 'one'; const change = () => { goals.update(); draw(); }, show = fig.choice('kn-m', () => k, (/** @type {string} */ v) => { k = v; S.v = 0; change(); });
      /** The strands from the bottom to the top. @returns {Pt[][]} */
      const height = () => [-56, -34, 18, 38, 56][S.v], threads = () => { const s = S.v; if (k === 'one') { const a = 1.5 - 0.75 * s, e = 60 / 33, wide = Math.min(34, 122 / (e ** 3 - a * e)); return [range(-60, 60).map((i) => { const t = i / 33; return [wide * (t ** 3 - a * t), 26 * t * t - 55]; })]; } if (k === 'two') return [range(-55, 55).map((i) => [-45, 2 * i]), range(-55, 55).map((i) => [-100 + 25 * s + (i * i) / 26, 2 * i])]; const y = height(); return [[[-110, y - 8], [110, y + 8]], [[-90, -90], [90, 90]], [[-90, 90], [90, -90]]]; };
      /** The places where strands cross, with the numbers of the lower and the upper strand and the sign. @returns {{ z: Pt, low: number, top: number, sign: number }[]} */
      const spots = () => { const s = S.v; if (k === 'one') { const a = 1.5 - 0.75 * s; return a > 0 ? [{ z: [0, 26 * a - 55], low: 0, top: 0, sign: -1 }] : []; } if (k === 'two') { const h = (55 - 25 * s) * 26; return h > 0 ? [-1, 1].map((e) => ({ z: /** @type {Pt} */ ([-45, 2 * e * Math.sqrt(h)]), low: 0, top: 1, sign: e })) : []; } const y = height(), e = 8 / 110; return [{ z: /** @type {Pt} */ ([y / (1 - e), y / (1 - e)]), low: 0, top: 1, sign: -1 }, { z: /** @type {Pt} */ ([-y / (1 + e), y / (1 + e)]), low: 0, top: 2, sign: 1 }, { z: ZERO, low: 1, top: 2, sign: 1 }]; }, w = () => sum(spots().map((c) => c.sign)), first = () => (k === 'one' ? [1, -1] : k === 'two' ? [2, 0] : [3, 1]);
      function draw() {
        const c = spots(), T = threads(), color = ['blue', 'yellow', 'green']; show(); S.show(['before', '', k === 'three' ? '' : 'half way', '', 'after'][S.v] ?? ''); fig.clear(); frame(P, 142, 126);
        T.forEach((q, i) => { const full = q.length > 2 ? q : range(0, 220).map((j) => /** @type {Pt} */ ([q[0][0] + ((q[1][0] - q[0][0]) * j) / 220, q[0][1] + ((q[1][1] - q[0][1]) * j) / 220])); let run = /** @type {Pt[]} */ ([]); const flush = () => { if (run.length > 1) P.path(run, { fill: 'none', stroke: paint(color[i]), 'stroke-width': 3.4 }); run = []; }; full.forEach((z, j) => { const under = c.some((x) => x.low === i && Math.hypot(x.z[0] - z[0], x.z[1] - z[1]) < 9 && (k !== 'one' || j < full.length / 2)); if (under) flush(); else run.push(z); }); flush(); const [a, b] = [full[full.length - 5], full[full.length - 1]]; go(P, a, b, -4, color[i], 3); });
        for (const x of c) P.text([x.z[0] + (k === 'three' ? -7 * Math.sign(x.z[0]) : 18), x.z[1] + (k === 'three' ? 18 * Math.sign(x.z[1] || -height()) : 0)], x.sign > 0 ? '+' : '−', { ...NUM, 'font-size': 17 }, 0, 6);
        const l = lines(fig, 312), [n0, w0] = first(); l(48, pts(c.length, 'crossing')); l(72, `sum of the signs: ${signs(w())}`, BOLD); l(108, `before: ${pts(n0, 'crossing')},`); l(132, `sum of the signs ${signs(w0)}`);
      }
      const start = () => { k = 'one'; S.v = 0; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(1), S.v],
        targets: [
          { goal: 'Find a movement that changes the sum of the signs.', setup: start, check: () => (w() !== first()[1] || 'the sum has not changed.'), hint: 'One movement removes a single crossing.', why: 'The first movement removes one crossing with its sign. The two other movements keep the sum.' },
          { goal: 'Find a movement that removes two crossings.', setup: start, check: () => (first()[0] - spots().length === 2 || (first()[0] === spots().length ? 'no crossing is gone.' : 'only one crossing is gone.')), hint: 'Pull a strand away from another one.', why: 'The two crossings have different signs. So the sum of the signs is the same as before.' },
          { goal: 'Take the third movement, and change the number of crossings.', setup: start, impossible: true, check: () => (k !== 'three' ? 'take the third movement.' : 'there are still three crossings.'), why: 'The blue strand lies below the two others, and it passes their crossing. Each pair of strands crosses once before and once after.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Three colours.
  colors: {
    height: 300, last: 250,
    desc: 'A picture of a knot whose strands have one of three colours. A strand ends where it runs under another one. Crossings that break the rule are marked.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), C = ['blue', 'yellow', 'green'], KIND = /** @type {Record<string, [string, number[]]>} */ ({ t: ['three', [0, 1, 0]], u: ['three', [0, 1, 1]], e: ['four', [0, 1, 0, 0]] }); let k = 't', c = [0, 0, 1, 2]; const change = () => { goals.update(); draw(); }, show = fig.choice('kn-k', () => k, (/** @type {string} */ v) => { k = v; c = [0, 0, 1, 2]; change(); }), K = () => CURVES[KIND[k][0]], over = () => KIND[k][1], used = () => new Set(c.slice(0, K().X.length)).size, bad = () => meets(K(), over()).map((t) => new Set(t.map((s) => c[s])).size === 2), fine = () => !bad().some(Boolean);
      function draw() {
        show(); fig.clear(); frame(P, 142, 126); const s = strands(K(), over()), n = K().order.length; K().X.forEach((x, i) => { if (bad()[i]) ring(P, x.z, 15, { fill: wash('pink', 30), stroke: paint('pink'), 'stroke-width': 1.6 }); }); diagram(P, K(), over(), ZERO, (a) => C[c[s[a]]]);
        for (const j of range(0, n / 2 - 1)) { const long = range(0, n - 1).filter((a) => s[a] === j).map((a) => { const e = K().order[a].t, f = K().order[(a + 1) % n].t + (a === n - 1 ? M : 0); return { e, f }; }).sort((x, y) => y.f - y.e - (x.f - x.e))[0], z = part(K(), (long.e + long.f) / 2, (long.e + long.f) / 2 + 0.001, ZERO)[0]; ring(P, z, 9, { fill: paint(C[c[j]]), stroke: 'var(--inset)', 'stroke-width': 2, 'pointer-events': 'none' }); P.tap(`s${j}`, `strand ${j + 1} is ${C[c[j]]}: take the next colour`, false, corners(z[0] - 14, z[1] - 14, 28, 28), () => { c = c.map((x, i) => (i === j ? (x + 1) % 3 : x)); change(); }); }
        const l = lines(fig, 312), b = bad().filter(Boolean).length; l(48, fine() ? 'the rule holds everywhere' : `the rule is broken at ${pts(b, 'crossing')}`, bold(fine() ? 'green' : 'pink')); l(84, `${pts(used(), 'colour')} used`); l(120, 'at each crossing: one colour'); l(144, 'or all three colours');
      }
      const start = () => { k = 't'; c = [0, 0, 1, 2]; };
      const goals = fig.goals({
        state: () => [k.charCodeAt(0), ...c],
        targets: [
          { goal: 'Colour the trefoil by the rule, with more than one colour.', setup: start, check: () => (k !== 't' ? 'take the trefoil.' : !fine() ? 'the rule is broken.' : used() > 1 || 'only one colour is used.'), hint: 'At each crossing of this picture all three strands meet.', why: 'Each strand has its own colour. So the trefoil can be coloured with three colours.' },
          { goal: 'Colour the figure eight by the rule.', setup: start, check: () => (k !== 'e' ? 'take the figure eight.' : fine() || 'the rule is broken.'), hint: 'What happens if all strands have the same colour?', why: 'With one colour the rule always holds, for each knot. This tells us nothing.' },
          { goal: 'Colour the figure eight by the rule, with more than one colour.', setup: start, impossible: true, check: () => (k !== 'e' ? 'take the figure eight.' : !fine() ? 'the rule is broken.' : 'only one colour is used.'), why: 'If two strands have different colours, the rule gives the colours of the two others, and then one crossing breaks the rule.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Cut all crossings open.
  states: {
    height: 300, last: 250,
    desc: 'A trefoil whose three crossings are cut open in one of two ways. The result is a number of circles in different colours.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let cuts = [0, 0, 1], seen = new Set(['001']); const K = CURVES.three, over = [0, 1, 0], D = code(K, over), C = ['blue', 'yellow', 'green', 'violet', 'orange']; const change = () => { seen.add(cuts.join('')); goals.update(); draw(); }, count = () => new Set(circles(D, cuts)).size;
      function draw() {
        fig.clear(); frame(P, 142, 126); const c = circles(D, cuts), roots = [...new Set(c)], col = (/** @type {number} */ a) => C[roots.indexOf(c[a])], n = K.order.length;
        taps(P, K, ZERO, (i) => `the crossing ${i + 1}, cut ${cuts[i] ? 'B' : 'A'}: take the other cut`, (i) => { cuts = cuts.map((x, j) => (j === i ? 1 - x : x)); change(); });
        const end = (/** @type {number} */ arc, /** @type {boolean} */ last) => { const e = K.order[last ? (arc + 1) % n : arc], g = last ? -1 : 1, t = e.t + g * away(K, e.t, g, 11); return part(K, t, t + 0.001, ZERO)[0]; };
        K.order.forEach((e, k) => { const f = K.order[(k + 1) % n], b = f.t + (k === n - 1 ? M : 0); P.path(part(K, e.t + away(K, e.t, 1, 11), b - away(K, f.t, -1, 11), ZERO), { stroke: paint(col(k)), 'stroke-width': 3.4, fill: 'none', 'pointer-events': 'none' }); });
        D.forEach(({ four }, i) => { const z = K.X[i].z, ins = [K.arc[i][0], K.arc[i][1]].map((o) => (o + n - 1) % n), pair = cuts[i] ? [[0, 3], [1, 2]] : [[0, 1], [2, 3]]; for (const [a, b] of pair) { const p = end(four[a], ins.includes(four[a])), q = end(four[b], ins.includes(four[b])), m = [0, 1].map((x) => 0.175 * (p[x] + q[x]) + 0.65 * z[x]); P.path(range(0, 12).map((s) => { const t = s / 12, u = 1 - t; return /** @type {Pt} */ ([0, 1].map((x) => u * u * p[x] + 2 * u * t * m[x] + t * t * q[x])); }), { stroke: paint(col(four[a])), 'stroke-width': 3.4, fill: 'none', 'pointer-events': 'none' }); } P.text([z[0] * 1.62, z[1] * 1.62], cuts[i] ? 'B' : 'A', { ...NUM, 'pointer-events': 'none' }, 0, 5); });
        const l = lines(fig, 312), e = 3 - 2 * sum(cuts), k = count(); l(48, `cuts: ${cuts.map((x) => (x ? 'B' : 'A')).join(', ')}`); l(72, pts(k, 'circle'), BOLD); l(108, `term: ${terms([[pow('A', e), 1]])}${k > 1 ? ' · ' + pow('d', k - 1) : ''}`, bold('yellow')); l(144, `states seen: ${seen.size} of 8`); if (seen.size === 8) { l(168, 'the sum of all 8 terms is'); l(192, poly(bracket(D), 'A'), bold('green')); }
      }
      const start = () => { cuts = [0, 0, 1]; };
      const goals = fig.goals({
        state: () => [...cuts, seen.size],
        targets: [
          { goal: 'Find a state with three circles.', setup: start, check: () => (count() === 3 || `here ${count() === 1 ? 'there is $1$ circle' : `there are $${count()}$ circles`}.`), hint: 'Take the same cut at all crossings.', why: 'All cuts are of the same kind here. If all cuts are of the other kind, there are two circles.' },
          { goal: 'See all eight states.', setup: () => { cuts = [0, 0, 1]; seen = new Set([cuts.join("")]); }, check: () => (seen.size === 8 || `you have seen ${pts(seen.size, 'state')}.`), hint: 'Three crossings with two cuts each give $2\\cdot2\\cdot2$ states.', why: 'The sum of the eight terms is the bracket of this picture.' },
          { goal: 'Change one cut without changing the number of circles.', setup: start, impossible: true, check: () => 'each change of a cut changes the number.', why: 'A new cut joins two circles to one, or it cuts one circle into two. So the number changes by exactly $1$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Change a crossing.
  flip: {
    height: 300, last: 250,
    desc: 'A closed curve with four crossings that can be changed by tapping, with its sum of signs and its Jones polynomial.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let over = [0, 1, 0, 0]; const K = CURVES.four, change = () => { goals.update(); draw(); }, V = () => jones(K, over), w = () => sum(code(K, over).map((c) => c.sign)), one = () => V().size === 1, same = () => { const v = V(); return [...v].every(([e, c]) => v.get(-e) === c); };
      function draw() {
        fig.clear(); frame(P, 142, 126); taps(P, K, ZERO, (i) => `the crossing ${i + 1}: put the lower strand above`, (i) => { over = over.map((x, j) => (j === i ? 1 - x : x)); change(); }); diagram(P, K, over, ZERO, () => 'blue'); K.order.forEach((e, i) => { if (i % 3 === 0) heading(P, K, ZERO, e.t + 22); }); code(K, over).forEach((c, i) => { const z = K.X[i].z, d = Math.hypot(z[0], z[1]); P.text([z[0] - (24 * z[0]) / d, z[1] - (24 * z[1]) / d], c.sign > 0 ? '+' : '−', { ...NUM, 'font-size': 17, 'pointer-events': 'none' }, 0, 6); });
        const l = lines(fig, 312), v = V(), all = [...v].sort((a, b) => a[0] - b[0]), t = (/** @type {number} */ a, /** @type {number} */ b) => poly(new Map(all.slice(a, b)), 't'); l(48, `sum of the signs w = ${signs(w())}`); l(84, 'V(t) =', { ...BOLD }); l(108, t(0, 3), bold('yellow')); if (all.length > 3) l(132, `${all[3][1] > 0 ? '+ ' : ''}${t(3, 9)}`, bold('yellow')); l(168, name(v) === 'no knot' ? 'the unknot' : name(v), BOLD);
      }
      const start = () => { over = [0, 1, 0, 0]; };
      const goals = fig.goals({
        state: () => [...over],
        targets: [
          { goal: 'Get $V=1$.', setup: start, check: () => (one() || 'here $V$ has several terms.'), hint: 'One change is enough.', why: 'This is a picture of the unknot. The sum of the signs can be different from $0$, but $V$ does not notice this.' },
          { goal: 'Get a polynomial that changes if we replace $t$ by $t^{-1}$.', setup: start, check: () => (!same() || 'here the polynomial does not change.'), hint: 'Make all four signs equal.', why: 'This is a trefoil. Its mirror image has the polynomial with $t^{-1}$ in place of $t$. So a trefoil is different from its mirror image.' },
          { goal: 'Make a knot with $V=1$ that is not the unknot.', setup: start, impossible: true, check: () => (one() ? 'this is the unknot.' : 'here $V$ is not $1$.'), why: 'In this picture $V=1$ occurs only for the unknot.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A knot as the border of a surface.
  bands: {
    height: 300, last: 250,
    desc: 'A surface made of two disks and three twisted bands. Its border is a knot.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), S = ['p', 'q', 'r'].map((x, i) => slider(fig, 'kn-' + x, [0, 0, 0][i], () => change())), v = () => S.map((s) => 2 * s.v + 1), change = () => { goals.update(); draw(); }, c = () => bands(v()[0], v()[1], v()[2]);
      function draw() {
        fig.clear(); frame(P, 142, 126); S.forEach((s, i) => s.show(neg(v()[i]))); const Y = 66, W = 13, X = [-84, 0, 84];
        for (const e of [1, -1]) { const lid = [[-97, e * Y], [-97, e * (Y + 14)], [-85, e * (Y + 30)], [85, e * (Y + 30)], [97, e * (Y + 14)], [97, e * Y]]; P.path(lid, { close: 1, fill: wash(e > 0 ? 'blue' : 'green', 26), stroke: 'none' }); P.path(lid, { fill: 'none', stroke: paint('yellow'), 'stroke-width': 3.2 }); for (const i of [0, 1]) P.path([[X[i] + W, e * Y], [X[i + 1] - W, e * Y]], { stroke: paint('yellow'), 'stroke-width': 3.2 }); }
        v().forEach((n, i) => { const m = Math.abs(n), at = (/** @type {number} */ y, /** @type {number} */ s) => /** @type {Pt} */ ([X[i] + s * W * Math.cos((Math.PI * m * (Y - y)) / (2 * Y)), y]);
          for (const s of [1, -1]) { let run = /** @type {Pt[]} */ ([]); const flush = () => { if (run.length > 1) P.path(run, { fill: 'none', stroke: paint('yellow'), 'stroke-width': 3.2 }); run = []; }; for (const j of range(0, 264)) { const y = Y - j / 2, z = at(y, s), t = (m * (Y - y)) / (2 * Y), k = Math.floor(t), near = Math.abs(t - k - 0.5) * ((2 * Y) / m), low = (k % 2 ? -s : s) * Math.sign(n) > 0; if (low && near < Math.min(5, (0.3 * 2 * Y) / m)) flush(); else run.push(z); } flush(); } });
        const l = lines(fig, 312), b = c(); l(48, `half twists: ${v().map(neg).join(', ')}`); l(84, `c = ${neg(b)}`, BOLD); l(120, 'Alexander polynomial:'); l(144, terms(/** @type {[string, number][]} */ ([['t', b], ['', 1 - 2 * b], ['t⁻¹', b]]).filter((x) => x[1])), bold('green')); l(180, `at t = 1: ${neg(b + 1 - 2 * b + b)}`);
      }
      const start = () => { S.forEach((s) => { s.v = 0; }); };
      const goals = fig.goals({
        state: () => v(),
        targets: [
          { goal: 'Get the polynomial $-t+3-t^{-1}$ of the figure eight.', setup: start, check: () => (c() === -1 || `here $c=${neg(c())}$.`), hint: 'Two bands with one half twist and one band with $-3$.', why: 'The number $c$ is $-1$. The knot is the figure eight, or another knot with the same polynomial.' },
          { goal: 'Get the polynomial $1$, but with at least three half twists in each band.', setup: start, check: () => (S.some((s) => Math.abs(2 * s.v + 1) < 3) ? 'a band has only one half twist.' : c() === 0 || `here $c=${neg(c())}$.`), hint: 'Take $5$ and $7$ for two of the bands.', why: 'This knot is not the unknot, but the Alexander polynomial can not see it.' },
          { goal: 'Get a polynomial whose value at $t=1$ is not $1$.', setup: start, impossible: true, check: () => 'the value is $1$.', why: 'At $t=1$ we get $c+(1-2c)+c=1$. The value is $1$ for the Alexander polynomial of each knot.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // One crossing, three pictures.
  skein: {
    height: 300, last: 250,
    desc: 'Three closed braids of two strands. They differ in one place: a positive crossing, a negative crossing, and no crossing.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), N = slider(fig, 'kn-n', 2, () => change()), change = () => { goals.update(); draw(); }, text = (/** @type {number} */ n) => { const l = [...twisted(n)].map(([k, c]) => { const [e, f] = k.split(',').map(Number); return { e, f, c }; }).sort((x, y) => y.f - x.f || y.e - x.e); return terms(l.map((x) => [pow('z', x.f) + pow('a', x.e), x.c])); };
      function draw() {
        const n = N.v; N.show(neg(n)); fig.clear(); frame(P, 142, 126);
        [n, n - 2, n - 1].forEach((k, i) => { const x0 = 92 * (i - 1), m = Math.abs(k), H = 60, W = 11, c = ['green', 'pink', 'blue'][i]; P.text([x0, 100], ['L₊', 'L₋', 'L₀'][i], { ...NUM, 'font-size': 16, ...mid(c) }, 0, 5); P.text([x0, -106], k % 2 ? '1 piece' : '2 pieces', { ...SMALL, 'font-size': 13 }, 0, 4);
          const run = (/** @type {number} */ s) => { let r = /** @type {Pt[]} */ ([]); const flush = () => { if (r.length > 1) P.path(r, { fill: 'none', stroke: paint(c), 'stroke-width': 3 }); r = []; }; for (const j of range(0, 240)) { const y = H - j / 2, t = (m * (H - y)) / (2 * H), q = Math.floor(t), near = m ? Math.abs(t - q - 0.5) * ((2 * H) / m) : 99, low = (q % 2 ? -s : s) * Math.sign(k) < 0; if (low && near < 5) flush(); else r.push([x0 - 13 + s * W * Math.cos(Math.PI * t), y]); } flush(); }; run(1); run(-1);
          for (const [w, r] of [[W, 8], [-W, 22]]) { const X0 = x0 - 13 + w, X1 = x0 + 6 + (w < 0 ? 24 : 8); P.path([[X0, H], [X0, H + r - 4], [X0 + 4, H + r], [X1 - 4, H + r], [X1, H + r - 4], [X1, -H - r + 4], [X1 - 4, -H - r], [X0 + 4, -H - r], [X0, -H - r + 4], [X0, -H]], { fill: 'none', stroke: paint(c), 'stroke-width': 3 }); } });
        const l = lines(fig, 312); l(48, 'P(L₊) ='); l(72, text(n), bold('green')); l(108, 'P(L₋) ='); l(132, text(n - 2), bold('pink')); l(168, 'P(L₀) ='); l(192, text(n - 1), bold('blue'));
      }
      const start = () => { N.v = 2; };
      const goals = fig.goals({
        state: () => [N.v],
        targets: [
          { goal: 'Find a knot that is not the unknot and becomes the unknot when we change the crossing.', setup: start, check: () => (N.v % 2 === 0 ? 'here $L_+$ has two pieces.' : text(N.v) === '1' ? 'here $L_+$ is the unknot.' : text(N.v - 2) === '1' || 'here $L_-$ is not the unknot.'), hint: 'How many crossings does the trefoil need?', why: 'The right trefoil becomes the unknot. In place of the trefoil we now have to compute two simpler pictures.' },
          { goal: 'Find a trefoil on the other side, as $L_-$.', setup: start, check: () => (N.v === -1 || 'here $L_-$ is not a trefoil.'), hint: 'The left trefoil has three negative crossings.', why: 'Here $L_+$ is the unknot. So the relation gives the polynomial of the left trefoil.' },
          { goal: 'Find a number $n$ such that $L_+$, $L_-$ and $L_0$ are all knots.', setup: start, impossible: true, check: () => (N.v % 2 ? 'here $L_0$ has two pieces.' : 'here $L_+$ and $L_-$ have two pieces.'), why: 'If we remove a crossing of a knot in this way, we get two pieces. The smaller pictures are often links with several pieces.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Two braids, the same numbers.
  spin: {
    height: 300, last: 250,
    desc: 'Three strands with arrows up or down enter two braids at the top. Below, bars show the numbers that belong to the possible arrows at the bottom.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true), Q = slider(fig, 'kn-w', 2, () => change()); let s = '010'; const change = () => { goals.update(); draw(); }, q = () => 1 + Q.v / 4, run = (/** @type {number[]} */ w) => w.reduce((v, k) => meet(q(), k, v), /** @type {Record<string, number>} */ ({ [s]: 1 })), ALL = range(0, 7).map((i) => bits(i, 3).join('')), left = () => run([0, 1, 0]), right = () => run([1, 0, 1]), out = () => Object.keys(left()).length, arrow = (/** @type {Pt} */ z, /** @type {boolean} */ up, /** @type {number} */ h, /** @type {string} */ c) => go(P, [z[0], z[1] - (up ? h : -h)], [z[0], z[1] + (up ? h : -h)], -2, c, 2.2);
      function draw() {
        Q.show(dec(q(), 2)); fig.clear(); frame(P, 142, 126); [[0, 1, 0], [1, 0, 1]].forEach((w, b) => { const x0 = b ? 70 : -70, X = (/** @type {number} */ i) => x0 + 30 * (i - 1), pos = [0, 1, 2], T = [0, 1, 2].map((i) => /** @type {Pt[]} */ ([[X(i), 78]])), C = ['blue', 'yellow', 'green'];
          w.forEach((k, step) => { const y = 78 - 34 * step, low = pos.indexOf(k), up = pos.indexOf(k + 1); for (const i of [0, 1, 2]) { const from = pos[i], to = from === k ? k + 1 : from === k + 1 ? k : from; if (from === to) T[i].push([X(to), y - 34]); else { const f = (/** @type {number} */ t) => /** @type {Pt} */ ([X(from) + (X(to) - X(from)) * t, y - 34 * t]); if (i === low) { P.path([...T[i], f(0.36)], { fill: 'none', stroke: paint(C[i]), 'stroke-width': 3 }); T[i] = [f(0.64), f(1)]; } else T[i].push(f(1)); } } pos[low] = k + 1; pos[up] = k; });
          T.forEach((t, i) => P.path(t, { fill: 'none', stroke: paint(C[i]), 'stroke-width': 3 }));
          [...s].forEach((c, i) => { arrow([X(i), 98], c === '1', 9, 'ink'); if (!b) P.tap(`t${i}`, `the arrow ${i + 1} at the top points ${c === '1' ? 'up' : 'down'}: turn it`, false, corners(X(i) - 14, 82, 28, 34), () => { s = [...s].map((x, j) => (j === i ? (x === '1' ? '0' : '1') : x)).join(''); change(); }); });
          const v = b ? right() : left(), keys = ALL.filter((x) => sum([...x].map(Number)) === sum([...s].map(Number))); keys.forEach((x, i) => { const cx = x0 + 45 * (i - (keys.length - 1) / 2), n = v[x] ?? 0; P.path(corners(cx - 9, -88, 18, Math.max(0.5, 6.5 * n)), { close: 1, fill: wash('violet', 45), stroke: paint('violet') }); [...x].forEach((c, j) => arrow([cx + 13 * (j - 1), -106], c === '1', 8, 'ink')); }); });
        const l = lines(fig, 312), v = left(), sort = Object.entries(v).sort((a, b) => (a[0] < b[0] ? -1 : 1)); l(48, `q = ${dec(q(), 2)}`, BOLD); l(84, 'numbers on the left:'); l(108, sort.map((x) => dec(x[1], 2)).join(', '), bold('violet')); l(144, 'numbers on the right:'); const r = right(); l(168, Object.keys(r).sort().map((x) => dec(r[x], 2)).join(', '), bold('violet')); l(204, `${pts(out(), 'possible result')}`);
      }
      const start = () => { Q.v = 2; s = '010'; };
      const goals = fig.goals({
        state: () => [Q.v, ...s].map(Number),
        targets: [
          { goal: 'Find arrows at the top that have three possible results.', setup: start, check: () => (out() === 3 || (out() === 1 ? 'there is only one result.' : 'there are two results.')), hint: 'Two equal arrows next to each other, and then a different one.', why: 'At a crossing two different arrows can go through or change places. So the arrows can come out in several orders.' },
          { goal: 'Find a number $q$ for which each choice of arrows has only one result.', setup: start, check: () => (Q.v === 0 || 'some choices have several results.'), hint: 'Look at the slider.', why: 'For $q=1$ the arrows just follow the strands. Then the numbers forget which strand runs above, and they can\'t tell knots apart.' },
          { goal: 'Find a setting in which the two braids give different numbers.', setup: start, impossible: true, check: () => 'the numbers are equal.', why: 'This is the equation of Yang and Baxter. It says that the numbers do not change under the third Reidemeister move.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Double points.
  double: {
    height: 300, last: 250,
    desc: 'A closed curve with four crossings. Each of them can be positive, negative or a double point, in which the strands meet.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let over = [2, 1, 0, 0]; const K = CURVES.four, change = () => { goals.update(); draw(); }, twice = () => over.filter((x) => x === 2).length, value = () => singular(K, over);
      function draw() {
        fig.clear(); frame(P, 142, 126); taps(P, K, ZERO, (i) => `the crossing ${i + 1}: ${over[i] === 2 ? 'make a crossing of the double point' : over[i] ? 'make a double point' : 'change the crossing'}`, (i) => { over = over.map((x, j) => (j === i ? (x + 1) % 3 : x)); change(); }); diagram(P, K, over, ZERO, () => 'blue'); over.forEach((x, i) => { if (x === 2) P.dot(K.X[i].z, 7, paint('pink')); });
        const l = lines(fig, 312), k = twice(); l(48, k ? pts(k, 'double point') : 'no double point', bold('pink')); l(84, `v = ${neg(value())}`, BOLD); if (k) { l(120, `sum over ${2 ** k} knots,`); l(144, 'each with its sign'); } else l(120, name(jones(K, over)) === 'no knot' ? 'the unknot' : name(jones(K, over)));
      }
      const start = () => { over = [2, 1, 0, 0]; };
      const goals = fig.goals({
        state: () => [...over],
        targets: [
          { goal: 'Find a knot without double points and with $v=-1$.', setup: start, check: () => (twice() ? 'there is a double point.' : value() === -1 || `here $v=${neg(value())}$.`), hint: 'The two trefoils have $v=1$.', why: 'This is the figure eight. So $v$ tells the figure eight from the trefoils and from the unknot.' },
          { goal: 'Find a curve with two double points and $v\\ne0$.', setup: start, check: () => (twice() !== 2 ? 'take two double points.' : value() !== 0 || 'here $v=0$.'), hint: 'Choose the two double points well.', why: 'With two double points $v$ depends only on the order in which the curve passes them: first, second, first, second. The two other crossings do not matter.' },
          { goal: 'Find a curve with three double points and $v\\ne0$.', setup: start, impossible: true, check: () => (twice() !== 3 ? 'take three double points.' : 'here $v=0$.'), why: 'The invariant $v$ has the order $2$. It is $0$ for all curves with more than two double points.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A table in place of a polynomial.
  table: {
    height: 300, last: 250,
    desc: 'A closed curve with four crossings and a table with the dimensions of its Khovanov homology.',
    draw(fig) {
      const P = fig.plane(152, 140, 1, 142, 126, true); let over = [0, 1, 0, 0]; const K = CURVES.four, S = 0.52, O = /** @type {Pt} */ ([-81, 0]), change = () => { goals.update(); draw(); }, H = () => khovanov(K, over), total = () => sum([...H().values()]), small = { ...K, P: K.P.map((z) => /** @type {Pt} */ ([S * z[0], S * z[1]])), X: K.X.map((c) => ({ ...c, z: /** @type {Pt} */ ([S * c.z[0], S * c.z[1]]) })) };
      function draw() {
        fig.clear(); frame(P, 142, 126); taps(P, small, O, (i) => `the crossing ${i + 1}: put the lower strand above`, (i) => { over = over.map((x, j) => (j === i ? 1 - x : x)); change(); }); diagram(P, small, over, O, () => 'blue');
        const h = H(), at = [...h.keys()].map((x) => x.split(',').map(Number)), [i0, i1] = [Math.min(...at.map((x) => x[0])), Math.max(...at.map((x) => x[0]))], [j0, j1] = [Math.min(...at.map((x) => x[1])), Math.max(...at.map((x) => x[1]))], c = 26, rows = (j1 - j0) / 2 + 1, x0 = 66 - (c * (i1 - i0 + 1)) / 2, y0 = (-c * rows) / 2;
        for (const i of range(i0, i1)) P.text([x0 + c * (i - i0 + 0.5), y0 + c * rows + 12], neg(i), { ...SMALL, 'font-size': 13 }, 0, 4); for (const r of range(0, rows - 1)) { const j = j0 + 2 * r; P.text([x0 - 14, y0 + c * (r + 0.5)], neg(j), { ...SMALL, 'font-size': 13 }, 0, 4); for (const i of range(i0, i1)) { const d = h.get(`${i},${j}`), x = x0 + c * (i - i0), y = y0 + c * r; P.path(corners(x, y, c, c), { close: 1, fill: d ? wash(i % 2 ? 'pink' : 'green', 35) : 'var(--inset)', stroke: paint('line') }); if (d) P.text([x + c / 2, y + c / 2], String(d), NUM, 0, 5); } }
        const l = lines(fig, 312), v = jones(K, over), n = name(v); l(48, n === 'no knot' ? 'the unknot' : n, BOLD); l(84, `sum of all entries: ${total()}`, bold('yellow')); l(120, 'across: i, up: j'); l(144, 'green counts +, pink −');
      }
      const start = () => { over = [0, 1, 0, 0]; };
      const goals = fig.goals({
        state: () => [...over],
        targets: [
          { goal: 'Get a table with only two entries.', setup: start, check: () => (total() === 2 || `the sum of all entries is $${total()}$.`), hint: 'Which knot is the simplest one?', why: 'This is the table of the unknot. Only the unknot has it.' },
          { goal: 'Get a table in which $i$ is never negative, for a knot that is not the unknot.', setup: start, check: () => (total() === 2 ? 'this is the unknot.' : [...H().keys()].every((x) => +x.split(',')[0] >= 0) || 'some $i$ is negative.'), hint: 'Use the figure in section 5 to find a trefoil whose signs are all positive.', why: 'This is the right trefoil. All its crossings are positive.' },
          { goal: 'Get a table with only one entry.', setup: start, impossible: true, check: () => (total() === 2 ? 'the unknot has two entries.' : `the sum of all entries is $${total()}$.`), why: 'The entries with an even $i$, minus the entries with an odd $i$, always give $2$.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
