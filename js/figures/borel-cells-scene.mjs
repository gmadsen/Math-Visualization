// ABOUTME: The boards of the descriptive set theory page as data: three modes (code, derive, game) with what each press
// ABOUTME: does, the goals, the readout and the SVG picture.
// @ts-check
//
// No DOM and no library: the build draws the static form with draw() and the
// live figure (borel-cells.mjs) uses the same call. Unit tests:
// scripts/test-borel-cells.mjs.

/** @typedef {'code' | 'derive' | 'game'} Mode */
/**
 * @typedef {object} State
 * @property {boolean[]} f  code: outer operation is an intersection, inner operation is an intersection, m ≤ n (not m ≥ n), x_m = 0 (not 1)
 * @property {number} k @property {number} c @property {number} d  derive: the rank and the number of parts of the set that was built, and the steps since
 * @property {boolean[]} A  game: for each of the eight runs, whether it is in A
 */

// ---------------------------------------------------------------------------
// code: a set of sequences from two operations.
// ---------------------------------------------------------------------------

/** Sequences to try the set on: the digit at place m. @type {{ name: string, at: (m: number) => number }[]} */
export const TRIED = [
  { name: '0000000…', at: () => 0 },
  { name: '1000000…', at: (m) => +(m === 0) },
  { name: '1111111…', at: () => 1 },
  { name: '0111111…', at: (m) => +(m > 0) },
  { name: '0101010…', at: (m) => m % 2 },
  { name: '0100100001…', at: (m) => +(Number.isInteger(Math.sqrt(m)) && m > 0) },
];
const N = 12, M = 200;
/** Whether x is in the set. Each sequence tried has, after place N, either no change or both digits before place M, so finitely many places decide it. @param {boolean[]} f @param {(m: number) => number} x */
export function member([outer, inner, low, zero], x) {
  const good = (/** @type {number} */ m) => x(m) === (zero ? 0 : 1);
  const part = (/** @type {number} */ n) => { const from = low ? 0 : n, to = low ? n : M; for (let m = from; m <= to; m++) if (good(m) !== inner) return !inner; return inner; };
  for (let n = 0; n <= N; n++) if (part(n) !== outer) return !outer;
  return outer;
}
/** The six answers as a string. @param {boolean[]} f */
export const members = (f) => TRIED.map((t) => +member(f, t.at)).join('');
export const OFTEN = [true, false, false, false];
/** What the form of the set shows about it: the leaves are clopen, a finite operation keeps this, and then the first infinite one counts. @param {boolean[]} f */
export function levels([outer, inner, low]) {
  const first = low ? 'clopen' : inner ? 'closed' : 'open';
  return [first, outer ? (first === 'open' ? 'G_\\delta' : 'closed') : first === 'closed' ? 'F_\\sigma' : 'open'];
}

// ---------------------------------------------------------------------------
// derive: a countable closed set and its isolated points.
// ---------------------------------------------------------------------------

export const TOP = 3, PARTS = 3;
/** The rank of what is left, −1 if nothing is. @param {State} s */
export const left = (s) => Math.max(-1, s.k - s.d);
/**
 * The points of one part of rank r between two places, each with its own rank; copies too small to see are left out.
 * @param {number} r @param {number} a @param {number} b @returns {[number, number][]}
 */
export function points(r, a, b) {
  if (r < 0) return [];
  const out = /** @type {[number, number][]} */ ([[a, r]]);
  if (r > 0) for (let end = b; end - a > 3; end = a + (end - a) / 2) out.push(...points(r - 1, a + (end - a) * 0.56, end));
  return out;
}

// ---------------------------------------------------------------------------
// game: two players, three moves.
// ---------------------------------------------------------------------------

/** Player I wins from the position after the moves in `run` (0s and 1s). @param {boolean[]} A @param {string} [run] @returns {boolean} */
export function wins(A, run = '') {
  if (run.length === 3) return A[parseInt(run, 2)];
  const next = [wins(A, `${run}0`), wins(A, `${run}1`)];
  return run.length === 1 ? next[0] && next[1] : next[0] || next[1];
}
const size = (/** @type {State} */ s) => s.A.filter(Boolean).length;

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ f: [false, false, false, false], k: 0, c: 1, d: 0, A: [0, 4].reduce((a, i) => { a[i] = true; return a; }, Array(8).fill(false)) });
/** @param {Mode} mode @returns {[number, number]} */
export const sizeOf = (mode) => (mode === 'code' ? [480, 292] : mode === 'derive' ? [480, 176] : [480, 226]);
/** The buttons there are now. @param {Mode} mode @param {State} s @returns {number[]} */
export const buttons = (mode, s) => (mode === 'code' ? [0, 1, 2, 3] : mode === 'game' ? s.A.map((_, i) => i) : [...(s.k < TOP ? [0] : []), ...(s.c < PARTS ? [1] : []), ...(left(s) >= 0 ? [2] : [])]);
/** The state after button k. @param {Mode} mode @param {State} s @param {number} k @returns {State} */
export function pressed(mode, s, k) {
  if (!buttons(mode, s).includes(k)) return s;
  const flip = (/** @type {boolean[]} */ a) => a.map((v, i) => (i === k ? !v : v));
  if (mode === 'code') return { ...s, f: flip(s.f) };
  if (mode === 'game') return { ...s, A: flip(s.A) };
  return k === 0 ? { ...s, k: s.k + 1, c: 1, d: 0 } : k === 1 ? { ...s, c: s.c + 1, d: 0 } : { ...s, d: s.d + 1 };
}
/** The button next to k in a direction, or k itself at the end. @param {Mode} mode @param {number} k @param {number} dx @param {number} dy @param {State} s */
export function neighbour(mode, k, dx, dy, s) {
  const list = buttons(mode, s), i = list.indexOf(k) + dx + dy;
  return list[Math.min(list.length - 1, Math.max(0, i))];
}
/** @param {Mode} mode @param {State} s @param {number} k */
export const settle = (mode, s, k) => { const list = buttons(mode, s); return list.includes(k) ? k : list[list.length - 1] ?? -1; };

const HOW = ['no point', 'one point', 'two points', 'three points'];
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'code') {
    const [outer, inner, low, zero] = s.f;
    return `All $x$ such that for ${outer ? 'every' : 'some'} $n$, ${inner ? 'every' : 'some'} $m\\${low ? 'le' : 'ge'} n$ has $x_m=${zero ? 0 : 1}$. This form shows a set that is $${levels(s.f)[1].replace(/^(open|closed)$/, '\\text{$1}')}$.`;
  }
  if (mode === 'game') return `$A$ has $${size(s)}$ of the $8$ runs. ${wins(s.A) ? 'Player I' : 'Player II'} has a winning strategy.`;
  const r = left(s);
  return `Steps: $${s.d}$. ${r < 0 ? 'The set is empty.' : r === 0 ? `The set has ${HOW[s.c]}.` : `The set is infinite. After one more step ${r === 1 ? `it has ${HOW[s.c]}` : 'it is still infinite'}.`}`;
}
/** What a button is, for a screen reader. @param {Mode} mode @param {State} s @param {number} k */
export function describe(mode, s, k) {
  if (mode === 'code') return `${['outer operation', 'inner operation', 'range of m', 'condition'][k]}: ${[['union', 'intersection'], ['union', 'intersection'], ['m at least n', 'm at most n'], ['digit m is 1', 'digit m is 0']][k][+s.f[k]]}; press to change it`;
  if (mode === 'game') return `run ${[...k.toString(2).padStart(3, '0')].join(' ')}, ${s.A[k] ? 'in A' : 'not in A'}; press to change it`;
  return ['make a limit of copies of the set', 'put one more part beside it', 'take away the isolated points'][k];
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** Which sequence tells the set from "infinitely many 1s". @param {boolean[]} f @returns {true | string} */
function same(f) {
  const i = [...members(f)].findIndex((v, j) => v !== members(OFTEN)[j]);
  return i < 0 || `the sequence $${TRIED[i].name.replace('…', '\\dots')}$ is ${members(f)[i] === '1' ? 'in your set, but it has only finitely many $1$s' : 'not in your set, but it has infinitely many $1$s'}.`;
}
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  code: [
    {
      goal: 'Build the set of all sequences with infinitely many $1$s.',
      check: ({ f }) => same(f),
      why: 'However far you go, there is still a $1$ to come: for every $n$ there is some $m\\ge n$ with $x_m=1$. An intersection of open sets, so the set is $G_\\delta$.',
      hint: 'Say it with "for every" and "there is".',
    },
    {
      goal: 'Take $\\bigcup$ outside and $\\bigcap$ inside. Build an open set.',
      check: ({ f }) => (f[0] || !f[1] ? 'the operations are not the ones asked for.' : f[2] || 'the inner operation is infinite and gives closed sets. Their union need not be open.'),
      why: 'With $m\\le n$ each inner intersection is finite, and it keeps clopen sets clopen. The first infinite operation is the outer $\\bigcup$. So the set is open.',
      hint: 'Which operation is the first one with infinitely many parts?',
    },
    {
      goal: 'Build the set of all sequences with infinitely many $1$s with $\\bigcup$ outside.',
      impossible: true,
      check: ({ f }) => (f[0] ? 'the outer operation is $\\bigcap$.' : same(f)),
      why: 'With $\\bigcup$ outside we get only $F_\\sigma$ sets. This set is not $F_\\sigma$, whatever closed sets we take. Section 5 has the proof.',
    },
  ],
  derive: [
    {
      goal: 'Build an infinite set that has exactly three points after one step.',
      check: (s) => (s.k === 1 && s.c === 3 && s.d === 1) || (s.d === 0 ? 'no step has been made.' : `after $${s.d}$ ${s.d === 1 ? 'step' : 'steps'} ${left(s) < 0 ? 'the set is empty' : left(s) > 0 ? 'the set is still infinite' : `the set has ${HOW[s.c]}`}${s.d > 1 ? ', but only one step was allowed' : ''}.`),
      why: 'Each part is a sequence with its limit. The points of the sequence are isolated and go away. The three limits stay.',
      hint: 'Which point survives in a sequence with its limit?',
    },
    {
      goal: 'Build a set that is empty after three steps, but not after two.',
      check: (s) => (s.k === 2 && s.d === 3) || (left(s) >= 0 ? 'the set is not empty yet.' : `it was empty after $${s.k + 1}$ ${s.k ? 'steps' : 'step'}.`),
      why: 'After one step the limits of the first kind become isolated, and after two steps their limit does. Each time we make a limit of copies, one more step is needed.',
      hint: 'How many steps does a single point need? And a sequence with its limit?',
    },
    {
      goal: 'Build a set that is not empty and that a step leaves as it is.',
      impossible: true,
      check: (s) => (left(s) < 0 ? 'the set is empty.' : 'this set has isolated points.'),
      why: 'Every set that can be built here is countable and closed. If it is not empty, it has an isolated point. A closed set without isolated points is empty or uncountable.',
    },
  ],
  game: [
    {
      goal: 'Put exactly two runs into $A$ so that player I has a winning strategy.',
      check: (s) => (size(s) !== 2 ? `$A$ has $${size(s)}$ ${size(s) === 1 ? 'run' : 'runs'}.` : wins(s.A) || 'player II can still avoid $A$.'),
      why: 'Player I chooses one half with the first move. In this half, whatever player II does, one of the two runs that are left must be in $A$.',
      hint: 'Decide first what player I plays.',
    },
    {
      goal: 'Put four runs into $A$ so that player II still has a winning strategy.',
      check: (s) => (size(s) !== 4 ? `$A$ has $${size(s)}$ ${size(s) === 1 ? 'run' : 'runs'}.` : !wins(s.A) || 'player I can force a run in $A$.'),
      why: 'After each first move, player II needs one answer after which both runs are outside $A$. So the four runs of $A$ must be in two pairs, one in each half.',
      hint: 'After $0$ and after $1$, player II needs a safe answer.',
    },
    {
      goal: 'Choose $A$ so that neither player has a winning strategy.',
      impossible: true,
      check: (s) => `${wins(s.A) ? 'player I' : 'player II'} has one.`,
      why: 'Go from the ends back to the start and mark each position by who can win from there. Each position gets a mark, and so does the start.',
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
const ink = (/** @type {string} */ c) => ` fill="color-mix(in srgb, var(--${c}) var(--accent-text-mix), var(--ink))"`;
const sub = (/** @type {string} */ t) => `<tspan dy="5" font-size="12">${t}</tspan><tspan dy="-5">&#8203;</tspan>`;
/** @param {number} x @param {number} y @param {number} w @param {number} h @param {string} fill @param {string} [line] */
const rect = (x, y, w, h, fill, line = 'var(--line)') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${fill}" stroke="${line}"/>`;
const link = (/** @type {number[]} */ ...p) => `<path d="M${p[0]} ${p[1]}L${p[2]} ${p[3]}" stroke="var(--mute)" stroke-width="1.4"/>`;

/**
 * The shapes of the picture; with `focus` null (the static form) no part is a button.
 * @param {Mode} mode @param {State} s @param {number | null} [focus]
 */
export function draw(mode, s, focus = null) {
  const out = /** @type {string[]} */ ([]);
  /** @param {number} k @param {number} x @param {number} y @param {number} w @param {number} h @param {string} label @param {string} [hue] @param {number} [px] */
  const button = (k, x, y, w, h, label, hue = 'yellow', px = 16) => {
    const shapes = rect(x, y, w, h, hue ? wash(hue) : 'var(--panel)', hue ? `var(--${hue})` : 'var(--mute)') + text(x + w / 2, y + h / 2 + 5, label, MID, px);
    out.push(focus === null ? shapes : `<g role="button" class="mv-cell" data-cell="${k}" tabindex="${k === focus ? 0 : -1}" aria-label="${describe(mode, s, k)}">${shapes}<rect class="mv-cell-pad" x="${x}" y="${y}" width="${w}" height="${h}" rx="5"/></g>`);
  };
  if (mode === 'code') {
    const [outer, inner, low, zero] = s.f, sign = (/** @type {boolean} */ v) => (v ? '∩' : '∪'), show = levels(s.f).map((t) => t.replace('G_\\delta', 'Gδ').replace('F_\\sigma', 'Fσ'));
    [`${sign(outer)}${sub('n')}`, `${sign(inner)}${sub('m')}`, `m ${low ? '≤' : '≥'} n`, `x${sub('m')} = ${zero ? 0 : 1}`].forEach((t, k) => button(k, 40 + 102 * k, 4, 94, 34, t, 'yellow', 18));
    // The tree: the outer operation, its parts for n = 0, 1, 2, and their leaves.
    const X = [90, 200, 310];
    out.push(...X.map((x) => link(200, 74, x, 110)), link(200, 74, 372, 104));
    X.forEach((x, n) => {
      const ms = low ? Array.from({ length: n + 1 }, (_, i) => i) : [n, n + 1, n + 2], step = 30;
      ms.forEach((m, i) => { const at = x + step * (i - (ms.length - 1) / 2); out.push(link(x, 122, at, 146), text(at, 162, `x${sub(String(m))}`, MID, 14)); });
      if (!low) out.push(text(x + 46, 160, '…', SOFT, 13));
      out.push(`<circle cx="${x}" cy="116" r="13" fill="${wash('blue')}" stroke="var(--blue)"/>`, text(x, 121, sign(inner), MID, 15));
    });
    out.push(text(386, 112, '…', SOFT), `<circle cx="200" cy="66" r="14" fill="${wash('pink')}" stroke="var(--pink)"/>`, text(200, 71, sign(outer), MID, 16));
    out.push(text(222, 62, show[1], ink('pink'), 14), text(408, 121, show[0], ink('blue'), 14), text(408, 162, 'clopen', SOFT, 14));
    TRIED.forEach((t, i) => {
      const x = 40 + 210 * (i % 2), y = 206 + 30 * Math.floor(i / 2), yes = member(s.f, t.at);
      out.push(rect(x, y - 17, 196, 25, yes ? wash('green') : 'var(--panel)', yes ? 'var(--green)' : 'var(--line)'), text(x + 10, y, t.name, '', 14), text(x + 186, y, yes ? 'in the set' : 'not in it', ` text-anchor="end"${yes ? '' : SOFT}`, 13));
    });
    out.push(text(240, 288, 'yellow: press to change', MID + SOFT, 13));
    return out.join('');
  }
  if (mode === 'derive') {
    const list = buttons(mode, s), r = left(s), HUE = ['blue', 'yellow', 'pink', 'green'], W = 432 / s.c;
    ['limit of copies', 'one more part', 'take away isolated'].forEach((t, k) => { if (list.includes(k)) button(k, 24 + 146 * k, 4, 138, 34, t, k === 2 ? 'pink' : 'yellow', 14); });
    out.push(`<path d="M16 100H464" stroke="var(--line)" stroke-width="1.5"/>`);
    for (let j = 0; j < s.c; j++) for (const [x, rank] of points(r, 28 + W * j, 28 + W * j + W * 0.86)) out.push(`<path d="M${x.toFixed(1)} ${100 - 9 - 8 * rank}V${100 + 9 + 8 * rank}" stroke="var(--${HUE[rank]})" stroke-width="${rank ? 2.5 : 1.6}"/>`);
    if (r < 0) out.push(text(240, 92, 'empty', MID + SOFT, 16));
    out.push(...HUE.slice(0, Math.max(1, r + 1)).map((h, i, a) => { const x = 240 + (i - (a.length - 1) / 2) * 116; return r < 0 ? '' : `<path d="M${x - 46} 152V168" stroke="var(--${h})" stroke-width="2.5"/>` + text(x - 38, 165, i === 0 ? 'isolated' : `limit, kind ${i}`, SOFT, 13); }));
    return out.join('');
  }
  const X = (/** @type {string} */ run) => { const w = 448 / 2 ** run.length; return 16 + w * (run ? parseInt(run, 2) : 0) + w / 2; }, Y = [38, 88, 138, 184];
  const RUNS = ['', '0', '1', '00', '01', '10', '11'];
  for (const run of RUNS) for (const d of '01') {
    const from = wins(s.A, run), to = wins(s.A, run + d), mine = run.length === 1 ? !from && !to : from && to;
    const [x1, y1, x2, y2] = [X(run), Y[run.length], X(run + d), Y[run.length + 1]];
    out.push(`<path d="M${x1} ${y1}L${x2} ${y2 - 4}" stroke="${mine ? `var(--${from ? 'blue' : 'pink'})` : 'var(--mute)'}" stroke-width="${mine ? 3 : 1.4}"/>`, text((x1 + x2) / 2 + (d === '0' ? -9 : 9), (y1 + y2) / 2 - 1, d, MID + SOFT, 13));
  }
  for (const run of RUNS) { const w = wins(s.A, run), h = w ? 'blue' : 'pink'; out.push(`<circle cx="${X(run)}" cy="${Y[run.length]}" r="13" fill="${wash(h)}" stroke="var(--${h})"/>`, text(X(run), Y[run.length] + 5, w ? 'I' : 'II', MID, 14)); }
  ['I moves', 'II moves', 'I moves'].forEach((t, i) => out.push(text(6, Y[i] - 16, t, SOFT, 13)));
  s.A.forEach((v, i) => button(i, X(i.toString(2).padStart(3, '0')) - 25, 180, 50, 28, v ? 'A' : '–', v ? 'yellow' : '', 15));
  out.push(text(240, 223, 'press a run to put it into A or take it out', MID + SOFT, 13));
  return out.join('');
}
