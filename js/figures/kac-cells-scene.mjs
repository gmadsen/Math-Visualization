// ABOUTME: The boards of the conformal field theory page as data: the table of weights of a minimal model, and the product of
// ABOUTME: two fields, with what each press does, the goals, the readout and the SVG picture.
// @ts-check
//
// No DOM and no library: the build draws the static form with draw() and the
// live figure (kac-cells.mjs) uses the same call. Unit tests:
// scripts/test-kac-cells.mjs.

/** @typedef {'weights' | 'product'} Mode */
/** @typedef {[number, number]} Cell  row r = 1 … m−1, column s = 1 … m */
/**
 * @typedef {object} State
 * @property {number} m  the model has the central charge 1 − 6/(m(m+1))
 * @property {Cell} a  weights: the chosen field; product: the first factor
 * @property {Cell} b  product: the second factor
 * @property {boolean} second  product: whether the next press sets the second factor
 */

export const MODELS = [3, 4, 5, 6];

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { while (b) [a, b] = [b, a % b]; return a; };
/** @param {number} p @param {number} q @returns {[number, number]} */
const reduced = (p, q) => { const g = gcd(Math.abs(p), q) || 1; return [p / g, q / g]; };
/** The central charge as a reduced fraction. @param {number} m */
export const charge = (m) => reduced(m * (m + 1) - 6, m * (m + 1));
/** The weight h of the field in row r and column s, as a reduced fraction. @param {number} m @param {Cell} cell */
export const weight = (m, [r, s]) => reduced((r * (m + 1) - s * m) ** 2 - 1, 4 * m * (m + 1));
/** The other cell with the same field. @param {number} m @param {Cell} cell @returns {Cell} */
export const partner = (m, [r, s]) => [m - r, m + 1 - s];
/** One cell for each field: the one with the smaller row, and in the middle row the smaller column. @param {number} m @param {Cell} cell @returns {Cell} */
export function field(m, cell) {
  const p = partner(m, cell);
  return cell[0] < p[0] || (cell[0] === p[0] && cell[1] <= p[1]) ? cell : p;
}
/** All cells of the table. @param {number} m @returns {Cell[]} */
export const cells = (m) => Array.from({ length: (m - 1) * m }, (_, i) => [Math.floor(i / m) + 1, (i % m) + 1]);
const steps = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ top) => { const out = []; for (let k = Math.abs(x - y) + 1; k <= Math.min(x + y - 1, 2 * top - 1 - x - y); k += 2) out.push(k); return out; };
/** The fields in the product of two fields, ordered by weight. @param {number} m @param {Cell} a @param {Cell} b @returns {Cell[]} */
export function product(m, a, b) {
  const found = new Map();
  for (const r of steps(a[0], b[0], m)) for (const s of steps(a[1], b[1], m + 1)) { const f = field(m, [r, s]); found.set(f.join(), f); }
  const value = (/** @type {Cell} */ f) => { const [p, q] = weight(m, f); return p / q; };
  return [...found.values()].sort((x, y) => value(x) - value(y));
}

// ---------------------------------------------------------------------------
// What a press does.
// ---------------------------------------------------------------------------

/** Buttons: 10r + s for a cell, 100 + m for a model. @param {Cell} cell */
const code = ([r, s]) => 10 * r + s;
/** @param {number} k @returns {Cell} */
const cellAt = (k) => [Math.floor(k / 10), k % 10];
/** @param {Mode} mode @param {State} s */
export const buttons = (mode, s) => [...(mode === 'weights' ? MODELS.map((m) => 100 + m) : []), ...cells(s.m).map(code)];
/** @param {Mode} mode @returns {State} */
export const opening = (mode) => (mode === 'weights' ? { m: 4, a: [1, 1], b: [1, 1], second: false } : { m: 4, a: [1, 2], b: [1, 1], second: false });
/** @param {Mode} mode @param {State} s @param {number} k @returns {State} */
export function pressed(mode, s, k) {
  if (!buttons(mode, s).includes(k)) return s;
  if (k > 100) return { ...s, m: k - 100, a: [1, 1] };
  if (mode === 'weights') return { ...s, a: cellAt(k) };
  return s.second ? { ...s, b: cellAt(k), second: false } : { ...s, a: cellAt(k), second: true };
}
/** The next button in a direction, or k itself at the edge. @param {Mode} mode @param {number} k @param {number} dx @param {number} dy @param {State} s */
export function neighbour(mode, k, dx, dy, s) {
  if (k > 100) return dy > 0 ? code([1, Math.min(s.m, k - 100 - MODELS[0] + 1)]) : dy < 0 ? k : 100 + Math.min(MODELS[MODELS.length - 1], Math.max(MODELS[0], k - 100 + dx));
  const [r, c] = cellAt(k);
  if (r + dy < 1) return mode === 'weights' ? 100 + MODELS[Math.min(MODELS.length, c) - 1] : k;
  return code([Math.min(s.m - 1, r + dy), Math.min(s.m, Math.max(1, c + dx))]);
}
/** @param {Mode} mode @param {State} s @param {number} k */
export const settle = (mode, s, k) => (buttons(mode, s).includes(k) ? k : mode === 'weights' && k > 100 ? 100 + s.m : code([1, 1]));
/** @returns {[number, number]} */
export const sizeOf = (/** @type {Mode} */ mode) => (mode === 'weights' ? [480, 326] : [480, 222]);

const plain = (/** @type {[number, number]} */ [p, q]) => (q === 1 ? `${p}` : `${p}/${q}`);
const tex = (/** @type {[number, number]} */ [p, q]) => (q === 1 ? `${p}` : `\\tfrac{${p}}{${q}}`);
const name = (/** @type {number} */ m, /** @type {Cell} */ f) => { const h = weight(m, f); return h[0] ? `\\phi_{${plain(h)}}` : '1'; };
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'weights') {
    const h = weight(s.m, s.a);
    return `$m=${s.m}$, $c=${tex(charge(s.m))}$, ${cells(s.m).length / 2} fields. The field in row $r=${s.a[0]}$ and column $s=${s.a[1]}$ has $h=${tex(h)}$. With $\\bar h=h$ its scaling dimension is $${tex(reduced(2 * h[0], h[1]))}$.`;
  }
  return `$${name(s.m, s.a)}\\times ${name(s.m, s.b)}=${product(s.m, s.a, s.b).map((f) => name(s.m, f)).join('+')}$. The next press sets the ${s.second ? 'second' : 'first'} factor.`;
}

const same = (/** @type {number} */ m, /** @type {Cell} */ x, /** @type {Cell} */ y) => field(m, x).join() === field(m, y).join();
const says = (/** @type {State} */ s) => `this one has $h=${tex(weight(s.m, s.a))}$.`;
const list = (/** @type {State} */ s) => product(s.m, s.a, s.b);
/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  weights: [
    {
      goal: 'Find a field with the weight $\\tfrac1{16}$.',
      check: (s) => weight(s.m, s.a).join() === '1,16' || says(s),
      why: 'This is the model with $m=3$ and $c=\\tfrac12$, the magnet of section 1. The spin has $h=\\bar h=\\tfrac1{16}$, so its scaling dimension is $\\tfrac18$.',
      hint: 'The first section says which scaling dimension the spin of the magnet has. Try other values of $m$.',
    },
    {
      goal: 'Find a field with the weight $3$.',
      check: (s) => weight(s.m, s.a).join() === '3,1' || says(s),
      why: 'It is in the model with $m=5$ and $c=\\tfrac45$. A field with $h=3$ and $\\bar h=0$ gives a new symmetry, besides the conformal one. A magnet with three states in place of two has this symmetry at its critical point.',
      hint: 'The largest weights are in the corners.',
    },
    {
      goal: 'Find a field with a negative weight.',
      impossible: true,
      check: says,
      why: 'In the formula $r(m+1)-sm$ is a whole number, and it is never $0$ inside the table. So its square is at least $1$, and $h\\ge0$.',
    },
  ],
  product: [
    {
      goal: 'Find a field, but not $1$, whose product with itself is only $1$.',
      check: (s) => (!same(s.m, s.a, s.b) ? 'the two factors are not the same field.' : same(s.m, s.a, [1, 1]) ? 'this is the field $1$.' : list(s).length === 1 || `the product has ${list(s).length} fields.`),
      why: 'It is the field with the weight $\\tfrac32$. Its product with any field is a single field, so it only permutes the fields. Such a field stands for a symmetry of the model.',
      hint: 'Press the same field twice. Try the corners.',
    },
    {
      goal: 'Choose two fields whose product has four fields.',
      check: (s) => list(s).length === 4 || `the product has ${list(s).length === 1 ? 'one field' : `${list(s).length} fields`}.`,
      why: 'The field with the weight $\\tfrac3{80}$ is in the middle of the table. From there one can go in both directions, by rows and by columns.',
      hint: 'A field at the edge of the table has fewer ways to go.',
    },
    {
      goal: 'Find a field whose product with itself does not contain $1$.',
      impossible: true,
      check: (s) => (same(s.m, s.a, s.b) ? 'the product contains $1$.' : 'the two factors are not the same field.'),
      why: 'If it did not, the field would have the correlation $0$ with itself at any distance. In these models such a field does not exist.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

/** The shapes of the picture; with `focus` null (the static form) no part is a button. @param {Mode} mode @param {State} s @param {number | null} [focus] */
export function draw(mode, s, focus = null) {
  const W = 66, H = 46, top = mode === 'weights' ? 92 : 40, left = 240 - (s.m * W) / 2 + 12;
  const text = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ t, fill = 'var(--ink)', px = 18) => `<text x="${x}" y="${y}" font-size="${px}" text-anchor="middle" dominant-baseline="central" fill="${fill}">${t}</text>`;
  const button = (/** @type {number} */ k, /** @type {string} */ label, /** @type {boolean} */ on, /** @type {string} */ inside, /** @type {string} */ pad) => (focus === null ? inside : `<g role="button" class="mv-cell" data-cell="${k}" tabindex="${k === focus ? 0 : -1}" aria-pressed="${on}" aria-label="${label}">${inside}${pad}</g>`);
  const out = [];
  if (mode === 'weights') MODELS.forEach((m, i) => {
    const x = 84 + 84 * i, on = m === s.m, box = `x="${x}" y="8" width="72" height="34" rx="6"`;
    out.push(button(100 + m, `model m = ${m}`, on, `<rect ${box} fill="${on ? 'var(--yellow)' : 'var(--panel)'}" stroke="var(--line)" stroke-width="1.5"/>${text(x + 36, 26, `m = ${m}`, on ? 'var(--on-accent)' : 'var(--ink)')}`, `<rect ${box} class="mv-cell-pad"/>`));
  });
  for (let c = 1; c <= s.m; c++) out.push(text(left + W * (c - 0.5), top - 14, c === 1 ? 's = 1' : `${c}`, 'var(--mute)'));
  for (let r = 1; r < s.m; r++) out.push(text(left - 28, top + H * (r - 0.5), r === 1 ? 'r = 1' : `${r}`, 'var(--mute)'));
  const result = mode === 'product' ? list(s) : [];
  for (const cell of cells(s.m)) {
    const [r, c] = cell, x = left + W * (c - 1), y = top + H * (r - 1), h = plain(weight(s.m, cell)), box = `x="${x + 2}" y="${y + 2}" width="${W - 4}" height="${H - 4}" rx="5"`;
    const isA = same(s.m, cell, s.a), isB = mode === 'product' && same(s.m, cell, s.b), hit = result.some((f) => same(s.m, f, cell));
    const chosen = mode === 'weights' && cell.join() === s.a.join();
    const fill = chosen ? 'var(--yellow)' : hit ? 'color-mix(in srgb, var(--green) 24%, var(--panel))' : 'var(--panel)';
    let shape = `<rect ${box} fill="${fill}" stroke="${isA && !chosen ? 'var(--yellow)' : isB ? 'var(--blue)' : 'var(--line)'}" stroke-width="${isA || isB ? 3 : 1.5}"/>`;
    if (isA && isB) shape += `<rect x="${x + 6}" y="${y + 6}" width="${W - 12}" height="${H - 12}" rx="3" fill="none" stroke="var(--blue)" stroke-width="2.5"/>`;
    const role = [isA && mode === 'product' ? 'first factor' : '', isB ? 'second factor' : '', hit ? 'in the product' : ''].filter(Boolean).join(', ');
    out.push(button(code(cell), `row ${r}, column ${c}, weight ${h}${role ? `, ${role}` : ''}`, isA || isB, shape + text(x + W / 2, y + H / 2 + 1, h, chosen ? 'var(--on-accent)' : 'var(--ink)'), `<rect ${box} class="mv-cell-pad"/>`));
  }
  if (mode === 'product') {
    const key = (/** @type {number} */ x, /** @type {string} */ t, /** @type {string} */ paint) => out.push(`<rect x="${x}" y="190" width="22" height="22" rx="4" ${paint}/><text x="${x + 30}" y="202" font-size="18" dominant-baseline="central" fill="var(--ink)">${t}</text>`);
    key(84, 'first', 'fill="none" stroke="var(--yellow)" stroke-width="3"'); key(194, 'second', 'fill="none" stroke="var(--blue)" stroke-width="3"'); key(324, 'product', 'fill="color-mix(in srgb, var(--green) 24%, var(--panel))" stroke="var(--line)" stroke-width="1.5"');
  }
  return out.join('');
}
