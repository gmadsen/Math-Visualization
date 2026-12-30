// ABOUTME: The boards of the combinatorial games page as data: five modes (marks, nim, mex, domino, stalk) with what each
// ABOUTME: press does, the goals, the readout and the SVG picture.
// @ts-check
//
// No DOM and no library: the build draws the static form with draw() and the
// live figure (game-cells.mjs) uses the same call. Unit tests:
// scripts/test-game-cells.mjs.

/** @typedef {'marks' | 'nim' | 'mex' | 'domino' | 'stalk'} Mode */
/**
 * @typedef {object} State
 * @property {boolean[]} S  marks: whether taking 1, …, 6 is allowed
 * @property {number[]} h @property {number[]} from @property {number} turns @property {string} last @property {boolean} reply @property {'' | 'you' | 'computer'} won  nim: the heaps now and at the start, the reader's moves so far, the computer's last move, whether it answers, who took the last coin
 * @property {boolean[]} E @property {number} H  mex: whether G has an option of value 0, …, 4; the size of the heap beside it
 * @property {boolean[]} D  domino: which of the nine squares are in the region
 * @property {boolean[]} P  stalk: the pieces from the ground on, true for blue
 */

// ---------------------------------------------------------------------------
// marks: one heap, a set of allowed moves.
// ---------------------------------------------------------------------------

export const LAST = 23;
/** Whether the player to move loses with n coins, for n = 0, …, LAST. @param {boolean[]} S @returns {boolean[]} */
export function lost(S) {
  const out = /** @type {boolean[]} */ ([]);
  for (let n = 0; n <= LAST; n++) out.push(!S.some((ok, i) => ok && n > i && out[n - i - 1]));
  return out;
}

// ---------------------------------------------------------------------------
// nim: three heaps against the computer.
// ---------------------------------------------------------------------------

export const STARTS = [[3, 4, 6], [3, 5, 7], [2, 4, 6]];
const HEAPS = 'ABC', WIDE = 7;
/** @param {number[]} h */
export const xor = (h) => h.reduce((a, b) => a ^ b, 0);
/** The computer's move: to an even position if there is one, or one coin from the largest heap. @param {number[]} h @returns {[number, number]} */
export function answer(h) {
  const x = xor(h);
  for (let i = 0; i < h.length; i++) if ((h[i] ^ x) < h[i]) return [i, h[i] ^ x];
  const i = h.indexOf(Math.max(...h));
  return [i, h[i] - 1];
}
/** @param {State} s @param {number} i @param {number} to @returns {State} */
function take(s, i, to) {
  let h = s.h.map((v, j) => (j === i ? to : v)), won = /** @type {State['won']} */ (h.some(Boolean) ? '' : 'you'), last = '';
  if (s.reply && !won) {
    const [j, left] = answer(h);
    last = `The computer took ${h[j] - left} from heap ${HEAPS[j]}.`;
    h = h.map((v, k) => (k === j ? left : v));
    if (!h.some(Boolean)) won = 'computer';
  }
  return { ...s, h, won, last, turns: s.turns + 1 };
}

// ---------------------------------------------------------------------------
// mex: the value of a position from the values of its options.
// ---------------------------------------------------------------------------

/** @param {boolean[]} E */
export const mex = (E) => { const i = E.indexOf(false); return i < 0 ? E.length : i; };
export const TOPHEAP = 5;

// ---------------------------------------------------------------------------
// domino: Left places vertical dominoes, Right horizontal ones.
// ---------------------------------------------------------------------------

/** The dominoes of a player that fit, as pairs of squares. @param {boolean[]} D @param {boolean} left @returns {[number, number][]} */
export function fits(D, left) {
  const out = /** @type {[number, number][]} */ ([]);
  for (let k = 0; k < 9; k++) { const j = left ? k + 3 : k + 1; if (D[k] && D[j] && (left ? k < 6 : k % 3 < 2)) out.push([k, j]); }
  return out;
}
const memo = /** @type {Map<string, [number, number] | null>} */ (new Map());
/** A winning domino for the player who begins, or null. @param {boolean[]} D @param {boolean} left @returns {[number, number] | null} */
export function winning(D, left) {
  const key = D.map(Number).join('') + left, known = memo.get(key);
  if (known !== undefined) return known;
  const best = fits(D, left).find(([a, b]) => !winning(D.map((v, i) => v && i !== a && i !== b), !left)) ?? null;
  memo.set(key, best);
  return best;
}
/** @param {boolean[]} D @returns {'Left' | 'Right' | 'first' | 'second'} */
export function outcome(D) {
  const l = !!winning(D, true), r = !!winning(D, false);
  return l ? (r ? 'first' : 'Left') : r ? 'Right' : 'second';
}
const FLIP = [0, 3, 6, 1, 4, 7, 2, 5, 8];
/** The same region after exchanging rows and columns. @param {boolean[]} D */
export const mirrored = (D) => FLIP.map((k) => D[k]);

// ---------------------------------------------------------------------------
// stalk: a stalk of blue and pink pieces.
// ---------------------------------------------------------------------------

export const LONG = 6;
/** What each piece adds, in units of 1/32. @param {boolean[]} P */
export function parts(P) {
  let step = 32, changed = false;
  return P.map((v) => { if (v !== P[0]) changed = true; if (changed) step /= 2; return v ? step : -step; });
}
/** The value in units of 1/32. @param {boolean[]} P */
export const value = (P) => parts(P).reduce((a, b) => a + b, 0);
/** The best cut of a player: the value that is left, or null without a piece of that colour. @param {boolean[]} P @param {boolean} left */
export function cut(P, left) {
  const v = P.flatMap((c, i) => (c === left ? [value(P.slice(0, i))] : []));
  return v.length ? (left ? Math.max(...v) : Math.min(...v)) : null;
}
/** A number of 32nds as [sign, numerator, denominator]. @param {number} v @returns {[string, number, number]} */
function reduced(v) { let n = Math.abs(v), d = 32; while (d > 1 && n % 2 === 0) { n /= 2; d /= 2; } return [v < 0 ? '−' : '', n, d]; }
/** @param {number} v */
export const plain = (v) => { const [s, n, d] = reduced(v); return s + (d === 1 ? n : `${n}/${d}`); };
/** @param {number} v */
export const tex = (v) => { const [s, n, d] = reduced(v); return `$${s && '-'}${d === 1 ? n : `\\tfrac{${n}}{${d}}`}$`; };

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

const flags = (/** @type {number} */ n, /** @type {number[]} */ on) => Array.from({ length: n }, (_, i) => on.includes(i));
/** @param {Mode} _mode @param {number} [goal] @returns {State} */
export const opening = (_mode, goal = 0) => ({ S: flags(6, [0, 1]), h: STARTS[goal], from: STARTS[goal], turns: 0, last: '', reply: goal > 0, won: '', E: flags(5, [1]), H: 1, D: flags(9, [0, 3]), P: [true, false] });
/** @param {Mode} mode @returns {[number, number]} */
export const sizeOf = (mode) => [480, { marks: 190, nim: 246, mex: 226, domino: 200, stalk: 236 }[mode]];

/** Every button of a mode there can be, with its row and column. @param {Mode} mode @param {State} s @returns {[number, number, number][]} */
function places(mode, s) {
  if (mode === 'marks') return s.S.map((_, i) => [i, 0, i]);
  if (mode === 'nim') return s.won || (!s.reply && s.turns) ? [] : s.h.flatMap((n, i) => Array.from({ length: n }, (_, j) => /** @type {[number, number, number]} */ ([8 * i + j, i, j])));
  if (mode === 'mex') return [...s.E.map((_, i) => /** @type {[number, number, number]} */ ([i, 0, i])), ...(s.H > 0 ? [/** @type {[number, number, number]} */ ([5, 1, 0])] : []), ...(s.H < TOPHEAP ? [/** @type {[number, number, number]} */ ([6, 1, 1])] : [])];
  if (mode === 'domino') return s.D.map((_, i) => [i, Math.floor(i / 3), i % 3]);
  return [...s.P.map((_, i) => /** @type {[number, number, number]} */ ([i, 0, i])), ...(s.P.length > 1 ? [/** @type {[number, number, number]} */ ([6, 1, 0])] : []), ...(s.P.length < LONG ? [/** @type {[number, number, number]} */ ([7, 1, 1])] : [])];
}
/** The buttons there are now. @param {Mode} mode @param {State} s @returns {number[]} */
export const buttons = (mode, s) => places(mode, s).map(([k]) => k);
/** The state after button k. @param {Mode} mode @param {State} s @param {number} k @returns {State} */
export function pressed(mode, s, k) {
  if (!buttons(mode, s).includes(k)) return s;
  const flip = (/** @type {boolean[]} */ a) => a.map((v, i) => (i === k ? !v : v));
  if (mode === 'marks') return { ...s, S: flip(s.S) };
  if (mode === 'nim') return take(s, k >> 3, k & 7);
  if (mode === 'mex') return k < 5 ? { ...s, E: flip(s.E) } : { ...s, H: s.H + (k === 5 ? -1 : 1) };
  if (mode === 'domino') return { ...s, D: flip(s.D) };
  return k < 6 ? { ...s, P: flip(s.P) } : { ...s, P: k === 6 ? s.P.slice(0, -1) : [...s.P, s.P[s.P.length - 1]] };
}
/** The button next to k in a direction, or k itself at the end. @param {Mode} mode @param {number} k @param {number} dx @param {number} dy @param {State} s */
export function neighbour(mode, k, dx, dy, s) {
  const all = places(mode, s), here = all.find(([j]) => j === k);
  if (!here) return k;
  const [, row, col] = here;
  if (dx) return all.find(([, r, c]) => r === row && c === col + dx)?.[0] ?? k;
  const rows = all.filter(([, r]) => (r - row) * dy > 0);
  if (!rows.length) return k;
  const next = dy > 0 ? Math.min(...rows.map(([, r]) => r)) : Math.max(...rows.map(([, r]) => r));
  return rows.filter(([, r]) => r === next).sort((a, b) => Math.abs(a[2] - col) - Math.abs(b[2] - col))[0][0];
}
/** @param {Mode} mode @param {State} s @param {number} k */
export const settle = (mode, s, k) => { const list = buttons(mode, s); return list.includes(k) ? k : list.filter((j) => j < k).pop() ?? list[0] ?? -1; };

const WINS = { Left: 'Left wins, whoever begins.', Right: 'Right wins, whoever begins.', first: 'Whoever begins wins.', second: 'Whoever begins loses.' };
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'marks') {
    const l = lost(s.S).flatMap((v, n) => (v ? [n] : []));
    return s.S.some(Boolean) ? `The player to move loses with $${l.slice(0, 6).join(',\\ ')}${l.length > 6 ? ',\\ \\dots' : ''}$ coins.` : 'No move is allowed, so the player to move always loses.';
  }
  if (mode === 'nim') {
    if (s.won) return s.won === 'you' ? 'You took the last coin. You win.' : `${s.last} That was the last coin, so the computer wins.`;
    const x = xor(s.h);
    return `${s.last || (s.turns ? 'Your move is made.' : 'Your turn.')} ${x ? 'Some column has an odd number of $1$s.' : 'Each column has an even number of $1$s.'}`;
  }
  if (mode === 'mex') return `$G$ has the value $${mex(s.E)}$. With a heap of $${s.H}$ beside it, the player to move ${mex(s.E) === s.H ? 'loses' : 'wins'}.`;
  if (mode === 'domino') return WINS[outcome(s.D)];
  const l = cut(s.P, true), r = cut(s.P, false);
  return `Value ${tex(value(s.P))}. ${l === null ? 'Left has no move' : `Left's best cut leaves ${tex(l)}`}, ${r === null ? 'Right has no move' : `Right's best cut leaves ${tex(r)}`}.`;
}
const coins = (/** @type {number} */ n) => `${n} ${n === 1 ? 'coin' : 'coins'}`;
/** What a button is, for a screen reader. @param {Mode} mode @param {State} s @param {number} k */
export function describe(mode, s, k) {
  if (mode === 'marks') return `taking ${coins(k + 1)}: ${s.S[k] ? 'allowed' : 'not allowed'}; press to change it`;
  if (mode === 'nim') return `heap ${HEAPS[k >> 3]}, coin ${(k & 7) + 1} of ${s.h[k >> 3]}: take ${coins(s.h[k >> 3] - (k & 7))}`;
  if (mode === 'mex') return k < 5 ? `option of value ${k}: ${s.E[k] ? 'there' : 'not there'}; press to change it` : k === 5 ? 'one coin less in the heap' : 'one coin more in the heap';
  if (mode === 'domino') return `row ${Math.floor(k / 3) + 1}, column ${(k % 3) + 1}: ${s.D[k] ? 'in the region' : 'not in the region'}; press to change it`;
  return k < 6 ? `piece ${k + 1} from the ground, ${s.P[k] ? 'blue, for Left' : 'pink, for Right'}; press to change it` : k === 6 ? 'remove the last piece' : 'add a piece at the end';
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** Whether exactly the wanted numbers are lost. @param {State} s @param {(n: number) => boolean} want @returns {true | string} */
function exactly(s, want) {
  const n = lost(s.S).findIndex((v, i) => v !== want(i));
  return n < 0 || `with $${n}$ coins the player to move ${want(n) ? 'wins' : 'loses'}.`;
}
const some = (/** @type {boolean[]} */ a) => a.filter(Boolean).length;
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  marks: [
    {
      goal: 'Choose the moves so that the lost numbers are exactly $0,4,8,12,\\dots$',
      check: (s) => exactly(s, (n) => n % 4 === 0),
      why: 'From a multiple of $4$ no allowed move leads to another one. From every other number an allowed move leads down to one.',
      hint: 'With $1$, $2$ or $3$ coins the player to move must be able to take all.',
    },
    {
      goal: 'Allow at least two moves, and let the lost numbers be exactly the even ones.',
      check: (s) => (some(s.S) < 2 ? 'fewer than two moves are allowed.' : exactly(s, (n) => n % 2 === 0)),
      why: 'Only odd numbers may be taken. Then each move changes even to odd or odd to even, and with an odd number you can always take one coin.',
      hint: 'What must every move do to an even number?',
    },
    {
      goal: 'Allow at least one move, so that $0$ is the only lost number.',
      impossible: true,
      check: (s) => { const n = lost(s.S).lastIndexOf(true); return !some(s.S) ? 'no move is allowed.' : n === 0 || `$${lost(s.S).indexOf(true, 1)}$ is lost too.`; },
      why: 'Let $m$ be the largest move. If $1,\\dots,m$ are all won, then every move from $m+1$ leads to a won number. So $m+1$ is lost.',
    },
  ],
  nim: [
    {
      goal: 'Make one move after which each column has an even number of $1$s.',
      check: (s) => (s.turns ? !xor(s.h) || 'a column still has an odd number of $1$s.' : 'no move has been made.'),
      why: 'Only the column of $1$s was odd, and only heap $3=11_2$ has a $1$ there. Taking one coin leaves $2=10_2$.',
      hint: 'Which column is odd? Which heap has a $1$ in it?',
    },
    {
      goal: 'Win against the computer. You begin, and the last coin wins.',
      check: (s) => s.won === 'you' || (s.won ? 'the computer took the last coin.' : 'there are still coins.'),
      why: 'After each of your moves all columns were even. The computer had to make one odd, and you could repair it again.',
      hint: 'Make all columns even with each move.',
    },
    {
      goal: 'Win against the computer from here. You begin.',
      impossible: true,
      check: (s) => s.won === 'you' || (s.won ? 'the computer took the last coin.' : 'there are still coins.'),
      why: 'In $2,4,6$ all columns are even. Each move of yours makes one odd, and the computer repairs it.',
    },
  ],
  mex: [
    {
      goal: 'Give $G$ the value $3$ with as few options as possible.',
      check: (s) => (mex(s.E) !== 3 ? `$G$ has the value $${mex(s.E)}$.` : some(s.E) === 3 || 'one of the options is not needed.'),
      why: 'All of $0,1,2$ must be there and $3$ must not. An option of value $4$ would change nothing.',
      hint: 'The value is the smallest number that is missing.',
    },
    {
      goal: 'Give $G$ an option of value $4$, and put at least $2$ coins beside it so that the player to move loses.',
      check: (s) => (!s.E[4] ? 'there is no option of value $4$.' : s.H < 2 ? 'the heap has fewer than $2$ coins.' : mex(s.E) === s.H || 'the player to move wins.'),
      why: 'A move to the option of value $4$ does not help: the other player moves from there to a position whose value is the size of the heap.',
      hint: 'When does $G$ balance a heap?',
    },
    {
      goal: 'Give $G$ the value $2$, with an option that also has the value $2$.',
      impossible: true,
      check: (s) => (mex(s.E) !== 2 ? `$G$ has the value $${mex(s.E)}$.` : 'no option has the value $2$.'),
      why: 'The value is a number that no option has. That is why a move from two equal values always destroys the balance.',
    },
  ],
  domino: [
    {
      goal: 'Find a region where whoever begins wins.',
      check: (s) => outcome(s.D) === 'first' || WINS[outcome(s.D)].replace(/^./, (c) => c.toLowerCase()),
      why: 'Each player has a first domino after which the other one, whose turn it is, loses. So being first is worth something here.',
      hint: 'One domino should be able to spoil the plans of the other player. Try three squares.',
    },
    {
      goal: 'Find a region where both players have a move and whoever begins loses.',
      check: (s) => (!fits(s.D, true).length ? 'Left has no move.' : !fits(s.D, false).length ? 'Right has no move.' : outcome(s.D) === 'second' || WINS[outcome(s.D)].replace(/^./, (c) => c.toLowerCase())),
      why: 'Both have the same number of moves to spare. Whoever begins is the first to run out of them.',
      hint: 'Give each player a move that the other cannot disturb.',
    },
    {
      goal: 'Find a region where Left wins, whoever begins, and that looks the same after exchanging rows and columns.',
      impossible: true,
      check: (s) => (outcome(s.D) !== 'Left' ? WINS[outcome(s.D)].replace(/^./, (c) => c.toLowerCase()) : 'exchanging rows and columns changes the region.'),
      why: 'The exchange turns vertical dominoes into horizontal ones. So in such a region Left and Right have equal chances.',
    },
  ],
  stalk: [
    {
      goal: 'Build a stalk of value $\\tfrac34$.',
      check: (s) => value(s.P) === 24 || `the value is ${tex(value(s.P))}.`,
      why: 'Blue, pink, blue: $1-\\tfrac12+\\tfrac14$. After the first change of colour each piece counts half as much as the one before.',
      hint: '$\\tfrac34=1-\\tfrac12+\\tfrac14$.',
    },
    {
      goal: 'Build a stalk with more pink pieces than blue ones and a value above $1$.',
      check: (s) => (2 * some(s.P) >= s.P.length ? 'there are not more pink pieces than blue ones.' : value(s.P) > 32 || `the value is ${tex(value(s.P))}.`),
      why: 'Two blue pieces at the ground count $1$ each. The pink ones behind them count $\\tfrac12,\\tfrac14,\\dots$, which never adds up to $1$.',
      hint: 'Which pieces count fully?',
    },
    {
      goal: 'Build a stalk of value $\\tfrac13$.',
      impossible: true,
      check: (s) => `the value is ${tex(value(s.P))}.`,
      why: 'Only halves of halves are added, so the denominator is a power of $2$. Longer stalks come closer to $\\tfrac13$, but only an infinite one reaches it.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

/** @param {number} x @param {number} y @param {string | number} t @param {string} [more] @param {number} [px] */
const text = (x, y, t, more = '', px = 15) => `<text x="${x}" y="${y}" font-size="${px}"${more}>${t}</text>`;
const MID = ' text-anchor="middle"', SOFT = ' fill="var(--mute)"';
const wash = (/** @type {string} */ c) => `color-mix(in srgb, var(--${c}) 28%, var(--panel))`;
const ink = (/** @type {string} */ c) => ` fill="color-mix(in srgb, var(--${c}) var(--accent-text-mix), var(--ink))"`;
/** @param {number} x @param {number} y @param {number} w @param {number} h @param {string} fill @param {string} [line] @param {number} [r] */
const rect = (x, y, w, h, fill, line = 'var(--line)', r = 5) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${line}"/>`;

/**
 * The shapes of the picture; with `focus` null (the static form) no part is a button.
 * @param {Mode} mode @param {State} s @param {number | null} [focus]
 */
export function draw(mode, s, focus = null) {
  const out = /** @type {string[]} */ ([]), list = buttons(mode, s);
  /** @param {number} k @param {number} x @param {number} y @param {number} w @param {number} h @param {string} shapes */
  const press = (k, x, y, w, h, shapes) => { out.push(focus === null || !list.includes(k) ? shapes : `<g role="button" class="mv-cell" data-cell="${k}" tabindex="${k === focus ? 0 : -1}" aria-label="${describe(mode, s, k)}">${shapes}<rect class="mv-cell-pad" x="${x}" y="${y}" width="${w}" height="${h}" rx="5"/></g>`); };
  /** @param {number} k @param {number} x @param {number} y @param {number} w @param {string | number} label @param {string} [hue] @param {number} [px] */
  const button = (k, x, y, w, label, hue = 'yellow', px = 15) => press(k, x, y, w, 42, rect(x, y, w, 42, hue ? wash(hue) : 'var(--panel)', hue ? `var(--${hue})` : 'var(--mute)') + text(x + w / 2, y + 26, label, MID, px));
  if (mode === 'marks') {
    out.push(text(8, 28, 'You may take', SOFT, 14));
    s.S.forEach((v, i) => button(i, 110 + 60 * i, 2, 54, i + 1, v ? 'yellow' : '', 17));
    lost(s.S).forEach((v, n) => {
      const x = 9 + 38.6 * (n % 12), y = 66 + 52 * Math.floor(n / 12), h = v ? 'pink' : 'blue';
      out.push(rect(x, y, 36, 46, wash(h), `var(--${h})`), text(x + 18, y + 20, n, MID, 15), text(x + 18, y + 38, v ? 'lost' : 'won', MID, 12));
    });
    out.push(text(240, 184, 'lost or won for the player to move; yellow: allowed', MID + SOFT, 13));
    return out.join('');
  }
  if (mode === 'nim') {
    const X = [352, 396, 440], Y = (/** @type {number} */ i) => 24 + 46 * i, x = xor(s.h);
    [4, 2, 1].forEach((v, j) => out.push(text(X[j], 15, v, MID + SOFT, 14)));
    s.from.forEach((n, i) => {
      out.push(text(10, Y(i) + 26, HEAPS[i], '', 16));
      for (let j = 0; j < n; j++) {
        const at = 30 + 38 * j, there = j < s.h[i];
        press(8 * i + j, at, Y(i), 36, 42, `<circle cx="${at + 18}" cy="${Y(i) + 21}" r="15" fill="${there ? wash('yellow') : 'none'}" stroke="${there ? 'var(--yellow)' : 'var(--line)'}" stroke-width="1.6"/>`);
      }
      out.push(text(318, Y(i) + 26, s.h[i], MID, 16), ...X.map((at, j) => text(at, Y(i) + 26, (s.h[i] >> (2 - j)) & 1, MID, 17)));
    });
    out.push(`<path d="M300 165H464" stroke="var(--line)" stroke-width="1.5"/>`, text(290, 187, 'number of 1s', ' text-anchor="end"' + SOFT, 14));
    X.forEach((at, j) => { const odd = (x >> (2 - j)) & 1, h = odd ? 'pink' : 'green'; out.push(rect(at - 20, 171, 40, 26, wash(h), `var(--${h})`), text(at, 189, odd ? 'odd' : 'even', MID, 13)); });
    out.push(text(240, 220, s.won ? (s.won === 'you' ? 'You win.' : 'The computer wins.') : s.last, MID, 15), text(240, 241, list.length ? 'press a coin: it goes, with all coins to its right' : 'press Reset to start again', MID + SOFT, 13));
    return out.join('');
  }
  if (mode === 'mex') {
    const m = mex(s.E), X = (/** @type {number} */ i) => 40 + 56 * i, top = 152, even = m === s.H;
    s.E.forEach((v, i) => { if (v) out.push(`<path d="M${top} 50L${X(i)} 116" stroke="var(--yellow)" stroke-width="2.4"/>`); });
    out.push(`<circle cx="${top}" cy="32" r="22" fill="${wash('blue')}" stroke="var(--blue)"/>`, text(top, 38, m, MID, 18), text(top - 32, 38, 'G', ' text-anchor="end"', 17));
    s.E.forEach((v, i) => button(i, X(i) - 25, 114, 50, i, v ? 'yellow' : '', 17));
    out.push(text(top, 178, 'values of the options of G', MID + SOFT, 14));
    out.push(`<path d="M320 8V182" stroke="var(--line)" stroke-width="1.5"/>`, text(400, 20, `heap of ${s.H}`, MID, 15));
    for (let j = 0; j < s.H; j++) out.push(`<circle cx="${400 + 25 * (j - (s.H - 1) / 2)}" cy="60" r="10" fill="${wash('blue')}" stroke="var(--blue)" stroke-width="1.6"/>`);
    if (s.H > 0) button(5, 342, 114, 54, '−1', 'yellow', 16);
    if (s.H < TOPHEAP) button(6, 404, 114, 54, '+1', 'yellow', 16);
    out.push(rect(90, 192, 300, 28, wash(even ? 'pink' : 'green'), `var(--${even ? 'pink' : 'green'})`), text(240, 211, `G and the heap: the player to move ${even ? 'loses' : 'wins'}`, MID, 14));
    return out.join('');
  }
  if (mode === 'domino') {
    s.D.forEach((v, k) => { const x = 12 + 50 * (k % 3), y = 12 + 50 * Math.floor(k / 3); press(k, x, y, 48, 48, rect(x, y, 48, 48, v ? wash('yellow') : 'var(--panel)', v ? 'var(--yellow)' : 'var(--line)', 3)); });
    out.push(text(86, 186, 'press a square', MID + SOFT, 13));
    [true, false].forEach((left, i) => {
      const x0 = 206 + 142 * i, best = winning(s.D, left), who = best ? left : !left, h = who ? 'blue' : 'pink';
      out.push(text(x0 + 54, 24, `${left ? 'Left' : 'Right'} begins`, MID, 15));
      s.D.forEach((v, k) => { if (v) out.push(rect(x0 + 36 * (k % 3), 36 + 36 * Math.floor(k / 3), 35, 35, 'var(--panel)', 'var(--mute)', 2)); });
      if (best) { const [a, b] = best; out.push(rect(x0 + 36 * (a % 3) + 5, 41 + 36 * Math.floor(a / 3), 25 + 36 * (b % 3 - a % 3), 25 + 36 * (Math.floor(b / 3) - Math.floor(a / 3)), wash(h), `var(--${h})`, 6)); }
      out.push(rect(x0 + 2, 150, 104, 26, wash(h), `var(--${h})`), text(x0 + 54, 168, `${who ? 'Left' : 'Right'} wins`, MID, 14));
    });
    out.push(text(330, 195, 'a domino shows a winning first move', MID + SOFT, 13));
    return out.join('');
  }
  const v = value(s.P), add = parts(s.P), X = (/** @type {number} */ i) => 22 + 74 * i;
  out.push(`<path d="M16 2V52" stroke="var(--mute)" stroke-width="6"/>`);
  s.P.forEach((c, i) => {
    const h = c ? 'blue' : 'pink';
    press(i, X(i), 6, 70, 42, rect(X(i), 6, 70, 42, 'transparent', 'transparent') + `<path d="M${X(i)} 27H${X(i) + 72}" stroke="var(--${h})" stroke-width="9"/><circle cx="${X(i) + 72}" cy="27" r="6" fill="var(--panel)" stroke="var(--mute)" stroke-width="2"/>`);
    out.push(text(X(i) + 35, 70, (c ? '+' : '') + plain(add[i]), MID + ink(h), 16));
  });
  if (s.P.length > 1) button(6, 60, 88, 150, 'one piece less');
  if (s.P.length < LONG) button(7, 270, 88, 150, 'one piece more');
  const low = Math.floor(v / 32) - 1, at = (/** @type {number} */ q) => 60 + 120 * (q / 32 - low);
  out.push(`<path d="M30 184H450" stroke="var(--mute)" stroke-width="1.5"/>`);
  for (let i = 0; i < 4; i++) out.push(`<path d="M${60 + 120 * i} 177V191" stroke="var(--mute)" stroke-width="1.5"/>`, text(60 + 120 * i, 210, plain(32 * (low + i)), MID + SOFT, 14));
  out.push(`<circle cx="${at(v)}" cy="184" r="7" fill="var(--yellow)"/>`, text(at(v), 168, plain(v), MID, 16), text(240, 232, 'thick bar: the ground; press a piece to change its colour', MID + SOFT, 13));
  return out.join('');
}
