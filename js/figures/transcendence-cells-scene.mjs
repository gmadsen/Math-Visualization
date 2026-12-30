// ABOUTME: The boards of the transcendence page as data: two modes (poly, sort) with what each press does, the goals, the
// ABOUTME: readout and the SVG picture.
// @ts-check
//
// No DOM and no library: the build draws the static form with draw() and the
// live figure (transcendence-cells.mjs) uses the same call. Unit tests:
// scripts/test-transcendence-cells.mjs.

/** @typedef {'poly' | 'sort'} Mode */
/**
 * @typedef {object} State
 * @property {number} goal  poly: which goal's number the polynomial is tried on
 * @property {number[]} c  poly: the coefficients, the one of x^0 first
 * @property {number[]} marks  sort: for each number 0 (not marked), 1 (algebraic), 2 (transcendental) or 3 (open)
 */

// ---------------------------------------------------------------------------
// poly: is there a polynomial with this root?
// ---------------------------------------------------------------------------

export const LIMIT = 4;
/** Each number with a relation x^n = Σ low[i]·x^i that has no shorter one; `degree` is how far the reader's polynomial may go. */
export const NUMBERS = [
  { tex: '1+\\sqrt2', svg: '1 + √2', value: 1 + Math.SQRT2, low: [1, 2], degree: 2 },
  { tex: '\\sqrt{1+\\sqrt2}', svg: '√(1 + √2)', value: Math.sqrt(1 + Math.SQRT2), low: [1, 0, 2, 0], degree: 4 },
  { tex: '\\sqrt[3]2', svg: '∛2', value: Math.cbrt(2), low: [2, 0, 0], degree: 2 },
];
/** The value P(α) written in the powers of α below its degree, exactly. @param {State} s */
export function exact({ goal, c }) {
  const { low } = NUMBERS[goal], r = c.slice();
  while (r.length > low.length) { const top = r.pop() ?? 0, at = r.length - low.length; low.forEach((a, i) => { r[at + i] += top * a; }); }
  return r;
}
/** @param {State} s */
export const isRoot = (s) => exact(s).every((v) => v === 0);
/** @param {State} s */
export const value = ({ goal, c }) => c.reduceRight((a, v) => a * NUMBERS[goal].value + v, 0);

// ---------------------------------------------------------------------------
// sort: what is known about nine numbers.
// ---------------------------------------------------------------------------

const up = (/** @type {string} */ t) => `<tspan dy="-7" font-size="13">${t}</tspan>`;
/** `kind`: 1 algebraic, 2 transcendental, 3 no accepted proof. */
export const NINE = [
  { name: 'cosine of 1 degree', svg: 'cos 1°', kind: 1 },
  { name: '2 to the power root 2', svg: `2${up('√2')}`, kind: 2 },
  { name: 'pi to the power e', svg: `π${up('e')}`, kind: 3 },
  { name: 'e to the power pi', svg: `e${up('π')}`, kind: 2 },
  { name: 'root 2 to the power root 2, and this to the power root 2', svg: `(√2${up('√2')}<tspan dy="7">)</tspan>${up('√2')}`, kind: 1 },
  { name: 'e plus pi', svg: 'e + π', kind: 3 },
  { name: 'cosine of 1', svg: 'cos 1', kind: 2 },
  { name: 'logarithm of 3 to the base 2', svg: 'log₂ 3', kind: 2 },
  { name: 'e times pi', svg: 'e · π', kind: 3 },
];
export const SUM = 5, PRODUCT = 8;
const KIND = ['?', 'algebraic', 'transcendental', 'open'];
/** e + π and e·π cannot both be algebraic. @param {State} s */
export const clash = (s) => s.marks[SUM] === 1 && s.marks[PRODUCT] === 1;

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @param {Mode} mode @param {number} [goal] @returns {State} */
export const opening = (mode, goal = 0) => ({ goal, c: mode === 'poly' ? Array.from({ length: NUMBERS[goal].degree + 1 }, (_, i) => (i === 1 ? 1 : i === 0 ? -2 : 0)) : [], marks: mode === 'sort' ? Array(9).fill(0) : [] });
/** @param {Mode} mode @returns {[number, number]} */
export const sizeOf = (mode) => (mode === 'poly' ? [480, 268] : [480, 236]);
/** The buttons there are now. In poly, 2i raises the coefficient of x^i and 2i + 1 lowers it. @param {Mode} mode @param {State} s @returns {number[]} */
export const buttons = (mode, s) => (mode === 'sort' ? s.marks.map((_, k) => k) : s.c.flatMap((v, i) => [...(v < LIMIT ? [2 * i] : []), ...(v > -LIMIT ? [2 * i + 1] : [])]));
/** The state after button k. @param {Mode} mode @param {State} s @param {number} k @returns {State} */
export function pressed(mode, s, k) {
  if (!buttons(mode, s).includes(k)) return s;
  return mode === 'sort' ? { ...s, marks: s.marks.map((v, i) => (i === k ? (v + 1) % 4 : v)) } : { ...s, c: s.c.map((v, i) => (i === k >> 1 ? v + (k % 2 ? -1 : 1) : v)) };
}
/** The button next to k in a direction, or k itself at the end. @param {Mode} mode @param {number} k @param {number} dx @param {number} dy @param {State} s */
export function neighbour(mode, k, dx, dy, s) {
  if (mode === 'sort') return Math.min(2, Math.max(0, (k % 3) + dx)) + 3 * Math.min(2, Math.max(0, Math.floor(k / 3) + dy));
  const i = Math.min(s.c.length - 1, Math.max(0, (k >> 1) - dx)), low = dy ? (dy > 0 ? 1 : 0) : k % 2, all = buttons(mode, s);
  return all.includes(2 * i + low) ? 2 * i + low : all.includes(2 * i + 1 - low) && dx ? 2 * i + 1 - low : k;
}
/** @param {Mode} mode @param {State} s @param {number} k */
export const settle = (mode, s, k) => (buttons(mode, s).includes(k) ? k : k ^ 1);

const POWER = ['', 'x', 'x²', 'x³', 'x⁴'];
/** The polynomial as text. @param {number[]} c */
export function show(c) {
  const parts = c.map((v, i) => [v, i]).reverse().filter(([v]) => v).map(([v, i]) => `${v < 0 ? '−' : '+'} ${Math.abs(v) === 1 && i ? '' : Math.abs(v)}${POWER[i]}`);
  return parts.length ? parts.join(' ').replace(/^\+ /, '').replace(/^− /, '−') : '0';
}
const tex = (/** @type {string} */ t) => t.replace(/[²³⁴]/g, (m) => `^${{ '²': 2, '³': 3, '⁴': 4 }[m]}`).replace(/−/g, '-');
const four = (/** @type {number} */ v) => v.toFixed(4).replace(/^-/, '-');
const count = (/** @type {State} */ s, /** @type {number} */ k) => s.marks.filter((v) => v === k).length;
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'sort') return `Algebraic: $${count(s, 1)}$. Transcendental: $${count(s, 2)}$. Open: $${count(s, 3)}$. Not marked: $${count(s, 0)}$.`;
  const a = NUMBERS[s.goal].tex;
  return s.c.every((v) => v === 0) ? '$P$ is the zero polynomial. It has every number as a root and says nothing.' : `$P(x)=${tex(show(s.c))}$. $P\\big(${a}\\big)${isRoot(s) ? '=0$ exactly.' : `\\approx${four(value(s))}$, not $0$.`}`;
}
/** What a button is, for a screen reader. @param {Mode} mode @param {State} s @param {number} k */
export function describe(mode, s, k) {
  if (mode === 'sort') return `${NINE[k].name}: ${s.marks[k] ? KIND[s.marks[k]] : 'not marked'}; press to change the mark`;
  return `${k % 2 ? 'lower' : 'raise'} the coefficient of x to the power ${k >> 1}, now ${s.c[k >> 1]}`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @param {State} s @returns {true | string} */
const rooted = (s) => (s.c.every((v) => v === 0) ? 'the zero polynomial does not count.' : isRoot(s) || `$P(${NUMBERS[s.goal].tex})\\approx${four(value(s))}$.`);
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  poly: [
    {
      goal: 'Find a polynomial of degree at most $2$, not $0$, with the root $1+\\sqrt2$.',
      check: rooted,
      why: 'From $x-1=\\sqrt2$ follows $(x-1)^2=2$. So $x^2-2x-1$ has this root, and so has each multiple of it.',
      hint: 'Write $x=1+\\sqrt2$, put the root alone on one side, and square.',
    },
    {
      goal: 'Find a polynomial of degree at most $4$, not $0$, with the root $\\sqrt{1+\\sqrt2}$.',
      check: rooted,
      why: 'Here $x^2=1+\\sqrt2$, so $(x^2-1)^2=2$. This is $x^4-2x^2-1=0$.',
      hint: 'What is $x^2$? Then use the first goal.',
    },
    {
      goal: 'Find a polynomial of degree at most $2$, not $0$, with the root $\\sqrt[3]2$.',
      impossible: true,
      check: rooted,
      why: '$\\sqrt[3]2$ is a root of $x^3-2$. This polynomial cannot be factored over the rational numbers, so no polynomial of smaller degree has the same root. Values near $0$ do not help.',
    },
  ],
  sort: [
    {
      goal: 'Mark all nine numbers.',
      check: (s) => { const none = count(s, 0), wrong = s.marks.filter((v, i) => v && v !== NINE[i].kind).length; return none ? `$${none}$ still without a mark.` : !wrong || `$${wrong}$ of your marks ${wrong === 1 ? 'is' : 'are'} wrong.`; },
      why: '$\\cos1^\\circ$ comes from a root of unity, and $(\\sqrt2^{\\sqrt2})^{\\sqrt2}=\\sqrt2^{\\,2}=2$. Gelfond and Schneider settle $2^{\\sqrt2}$, $e^\\pi$ and $\\log_23$, and Lindemann and Weierstrass settle $\\cos1$. For the other three see section 9.',
      hint: 'Open numbers are part of the answer. Two of the nine are algebraic.',
    },
    {
      goal: 'Suppose $e+\\pi$ were algebraic. Mark it so, and mark what would follow for $e\\cdot\\pi$.',
      check: (s) => (s.marks[SUM] !== 1 ? '$e+\\pi$ is not marked as algebraic.' : s.marks[PRODUCT] === 2 || (s.marks[PRODUCT] === 1 ? 'then $e$ would be algebraic.' : 'mark $e\\cdot\\pi$ too. It would no longer be open.')),
      why: '$e$ and $\\pi$ are the roots of $x^2-(e+\\pi)x+e\\pi$. If both coefficients were algebraic, $e$ would be algebraic too. So at least one of $e+\\pi$ and $e\\pi$ is transcendental.',
      hint: 'Which quadratic polynomial has the roots $e$ and $\\pi$?',
    },
    {
      goal: 'Mark $e+\\pi$ and $e\\cdot\\pi$ both as algebraic, without a contradiction.',
      impossible: true,
      check: (s) => (clash(s) ? '$e$ would be a root of $x^2-(e+\\pi)x+e\\pi$, a polynomial with algebraic coefficients.' : 'they are not both marked as algebraic.'),
      why: 'A root of a polynomial with algebraic coefficients is algebraic. But $e$ is transcendental.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

/** @param {number} x @param {number} y @param {string} t @param {string} [more] @param {number} [px] */
const text = (x, y, t, more = '', px = 15) => `<text x="${x}" y="${y}" font-size="${px}"${more}>${t}</text>`;
const MID = ' text-anchor="middle"', SOFT = ' fill="var(--mute)"';
const wash = (/** @type {string} */ c) => `color-mix(in srgb, var(--${c}) 28%, var(--panel))`;
/** @param {number} x @param {number} y @param {number} w @param {number} h @param {string} fill @param {string} [line] */
const rect = (x, y, w, h, fill, line = 'var(--line)') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${fill}" stroke="${line}"/>`;

/**
 * The shapes of the picture; with `focus` null (the static form) no part is a button.
 * @param {Mode} mode @param {State} s @param {number | null} [focus]
 */
export function draw(mode, s, focus = null) {
  const out = /** @type {string[]} */ ([]);
  /** @param {number} k @param {string} shapes @param {[number, number, number, number]} box */
  const cell = (k, shapes, [x, y, w, h]) => out.push(focus === null ? shapes : `<g role="button" class="mv-cell" data-cell="${k}" tabindex="${k === focus ? 0 : -1}" aria-label="${describe(mode, s, k)}">${shapes}<rect class="mv-cell-pad" x="${x}" y="${y}" width="${w}" height="${h}" rx="5"/></g>`);
  if (mode === 'sort') {
    const HUE = ['', 'blue', 'pink', 'yellow'], bad = clash(s);
    NINE.forEach((n, k) => {
      const x = 6 + 158 * (k % 3), y = 4 + 68 * Math.floor(k / 3), v = s.marks[k], hot = bad && (k === SUM || k === PRODUCT);
      cell(k, rect(x, y, 152, 62, v ? wash(HUE[v]) : 'var(--panel)', hot ? 'var(--ink)' : v ? `var(--${HUE[v]})` : 'var(--line)') + text(x + 76, y + 29, n.svg, MID, 18) + text(x + 76, y + 51, KIND[v], MID + (v ? '' : SOFT), 14), [x, y, 152, 62]);
    });
    out.push(text(240, 226, bad ? 'contradiction: e would be algebraic' : 'press to change a mark', MID + (bad ? '' : SOFT), 14));
    return out.join('');
  }
  const n = s.c.length, W = 80, left = 240 - (W * n) / 2, v = value(s), root = isRoot(s), zero = s.c.every((x) => x === 0);
  for (let j = 0; j < n; j++) {
    const i = n - 1 - j, x = left + W * j + 8, w = W - 16, list = buttons(mode, s);
    if (list.includes(2 * i)) cell(2 * i, rect(x, 28, w, 40, wash('yellow'), 'var(--yellow)') + text(x + w / 2, 54, '+', MID, 18), [x, 28, w, 40]);
    out.push(text(x + w / 2, 93, String(s.c[i]).replace('-', '−'), MID, 20), text(x + w / 2, 18, i ? POWER[i] : '1', MID + SOFT));
    if (list.includes(2 * i + 1)) cell(2 * i + 1, rect(x, 104, w, 40, wash('yellow'), 'var(--yellow)') + text(x + w / 2, 130, '−', MID, 18), [x, 104, w, 40]);
  }
  const at = (/** @type {number} */ t) => 240 + 50 * t, y = 224, out4 = Math.abs(v) > 4;
  out.push(text(240, 176, `P(${NUMBERS[s.goal].svg})${root && !zero ? ' = 0' : ''}`, MID));
  out.push(`<line x1="${at(-4.4)}" y1="${y}" x2="${at(4.4)}" y2="${y}" stroke="var(--mute)" stroke-width="1.5"/>`);
  for (let t = -4; t <= 4; t++) out.push(`<line x1="${at(t)}" y1="${y - (t ? 4 : 9)}" x2="${at(t)}" y2="${y + (t ? 4 : 9)}" stroke="var(--mute)" stroke-width="1.5"/>`, text(at(t), y + 26, String(t).replace('-', '−'), MID + SOFT, 13));
  const cx = +at(Math.max(-4.5, Math.min(4.5, v))).toFixed(1), d = Math.sign(v), hue = root && !zero ? 'green' : 'pink';
  out.push(out4 ? `<path d="M${cx + 9 * d} ${y}L${cx - 5 * d} ${y - 9}V${y + 9}Z" fill="var(--${hue})"/>` : `<circle cx="${cx}" cy="${y}" r="7" fill="var(--${hue})" stroke="var(--panel)" stroke-width="1.5"/>`);
  return out.join('');
}
