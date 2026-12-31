// ABOUTME: The figures of the forcing page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/forcing-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { THICK, corners, mid, onWash, paint, wash } from './plane-kit.mjs';
import { circle } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** Three sets of finite strings of bits. The first two are dense, the third one is not. @type {{ s: string, has: (p: string) => boolean }[]} */
export const SETS = [
  { s: '111 occurs', has: (p) => p.includes('111') },
  { s: 'at least five 0s', has: (p) => [...p].filter((x) => x === '0').length >= 5 },
  { s: 'no equal neighbours', has: (p) => !/00|11/.test(p) },
];

/** All strings with at most three bits, in the order of their length. */
export const NODES = ['', '0', '1', '00', '01', '10', '11', '000', '001', '010', '011', '100', '101', '110', '111'];
/** Whether one string is the beginning of the other one. @param {string} p @param {string} q */
export const together = (p, q) => p.startsWith(q) || q.startsWith(p);
/** The shorter beginnings that a filter must contain, but that are not chosen. @param {string[]} F */
export const below = (F) => NODES.filter((q) => !F.includes(q) && F.some((p) => p.startsWith(q)));
/** Pairs of chosen strings that contradict each other. @param {string[]} F */
export const clashes = (F) => F.flatMap((p, i) => F.slice(i + 1).flatMap((q) => (together(p, q) ? [] : [[p, q]])));

/** Statements about the new sequence. `force` says if a condition forces the statement (true), its negation (false) or neither (null). @type {{ s: string, force: (p: string) => boolean | null }[]} */
export const SAYS = [
  { s: 'place 2 has a 1', force: (p) => (p.length > 2 ? p[2] === '1' : null) },
  { s: 'first 1 at an even place', force: (p) => (p.includes('1') ? p.indexOf('1') % 2 === 0 : null) },
  { s: '000 occurs somewhere', force: () => true },
  { s: 'only finitely many 1s', force: () => false },
  { s: 'places 0 and 3 are equal', force: (p) => (p.length > 3 ? p[0] === p[3] : null) },
];

/** The beginnings of four old sequences. */
export const OLD = ['0010110', '0111010', '1001101', '1100011'];
/** The first place at which p differs from s, or −1. @param {string} p @param {string} s */
export const differs = (p, s) => [...p].findIndex((x, i) => x !== s[i]);

/** Whether a condition on the rows separates the rows i and j. @param {(number | null)[][]} g @param {number} i @param {number} j */
export const apart = (g, i, j) => g[i].some((x, c) => x !== null && g[j][c] !== null && x !== g[j][c]);

/** Three functions on the places 0 to 6. */
export const FUNS = [[0, 1, 2, 3, 3, 4, 4], [4, 3, 3, 2, 2, 1, 1], [1, 3, 1, 3, 1, 3, 1]];
/** The least value that is allowed at the place n. @param {number[]} promised @param {number} n */
export const least = (promised, n) => Math.max(0, ...promised.map((f) => FUNS[f][n] + 1));

const many = (/** @type {number} */ k, /** @type {string} */ s) => `${k} ${s}${k === 1 ? '' : 's'}`;
const show = (/** @type {string} */ p) => p || '∅';

/** A row of boxes for a string with at most `max` bits; the first `fixed` ones are given. @param {any} P @param {string} p @param {number} max @param {number} fixed @param {number} y @param {number} w */
function bits(P, p, max, fixed, y, w) {
  for (let i = 0; i < max; i++) {
    const c = i < fixed ? 'blue' : 'yellow', on = i < p.length, x = (i - max / 2) * w;
    P.path(corners(x + 0.04, y - 0.3, w - 0.08, 0.6), { close: 1, stroke: paint(on ? c : 'line'), 'stroke-width': on ? 2.5 : 1.2, fill: on ? wash(c, 18) : 'none' });
    if (on) P.text([x + w / 2, y], p[i], { ...THICK, 'font-size': 17, ...onWash(c) }, 0, 6); P.text([x + w / 2, y + 0.3], String(i), { 'font-size': 12, ...mid('mute') }, 0, -6);
  }
}
/** Where the strings with at most three bits stand. @param {string} p @returns {Pt} */
const spot = (p) => { const n = p.length, k = n ? parseInt(p, 2) : 0; return [((k + 0.5) / 2 ** n - 0.5) * 7.2, 1.65 - 1.1 * n]; };
/** The tree of strings. @param {any} P @param {(p: string) => { color: string, on: boolean, miss?: boolean, ring?: boolean }} look @param {(p: string) => void} tap */
function tree(P, look, tap) {
  for (const p of NODES) if (p) P.path([spot(p.slice(0, -1)), spot(p)], { stroke: paint('line'), 'stroke-width': 2 });
  for (const p of NODES) {
    const { color, on, miss, ring } = look(p), z = spot(p); if (ring) P.dot(z, 16, 'var(--panel)', { stroke: paint('violet'), 'stroke-width': 2 }); P.dot(z, 12.5, 'var(--panel)');
    P.dot(z, 12.5, on ? wash(color, 28) : 'var(--inset)', { stroke: paint(color), 'stroke-width': on || miss ? 2.5 : 1.2, ...(miss ? { 'stroke-dasharray': '4 3' } : {}) });
    P.text(z, show(p), { 'font-size': 12, ...(on ? { ...THICK, ...onWash(color) } : mid(color === 'line' ? 'mute' : color)) }, 0, 4); P.tap(`t${p || 'top'}`, p ? `the string ${p}` : 'the empty string', on, circle(z, 0.42, 16), () => tap(p));
  }
}

export const FIGURES = {
  // Extending a finite condition into a set.
  dense: {
    height: 380,
    desc: 'A row of nine boxes. The given bits are blue, the bits that the reader has added are yellow. Below it, three sets of strings, and whether the string lies in them.',
    draw(fig) {
      const P = fig.plane(290, 150, 74, 3.65, 1.95, true); let from = '010', p = '010', note = '';
      const change = () => { goals.update(); draw(); };
      fig.press('de-b', (/** @type {string} */ v) => { note = ''; if (v === 'back') { if (p.length > from.length) p = p.slice(0, -1); else note = 'the blue bits stay'; } else if (p.length < 9) p += v; else note = 'there are only nine boxes here'; change(); });
      function draw() {
        fig.clear(); bits(P, p, 9, from.length, 1.2, 0.78);
        SETS.forEach((D, i) => { const on = D.has(p), y = 0.2 - 0.72 * i, c = on ? 'green' : 'mute'; P.path(corners(-3.45, y - 0.3, 6.9, 0.6), { close: 1, stroke: paint(on ? 'green' : 'line'), 'stroke-width': on ? 2.5 : 1.2, fill: on ? wash('green', 12) : 'none' }); P.text([-3.25, y], `D${'₁₂₃'[i]}: ${D.s}`, { 'text-anchor': 'start', 'font-size': 14, ...THICK, ...(on ? onWash('green') : mid('ink')) }, 0, 5); P.text([3.25, y], on ? 'yes' : 'not yet', { 'text-anchor': 'end', 'font-size': 14, ...THICK, ...(on ? onWash('green') : mid(c)) }, 0, 5); });
        fig.write(290, 330, `the condition: ${p}`, { ...THICK, ...mid('yellow') }); fig.write(290, 360, note || `${many(p.length - from.length, 'new bit')}`, mid('mute'));
      }
      const setup = (/** @type {string} */ s) => () => { from = s; p = s; note = ''; }, start = (/** @type {string} */ s) => from === s && p.startsWith(s), now = (/** @type {number[]} */ I) => `the condition is not in ${I.filter((i) => !SETS[i].has(p)).map((i) => `$D_${i + 1}$`).join(' and not in ')}.`;
      const goals = fig.goals({
        state: () => [from, p],
        targets: [
          { goal: 'Extend $010$ to a condition in $D_1$.', setup: setup('010'), check: () => (!start('010') ? 'start with $010$.' : SETS[0].has(p) || now([0])), hint: 'Which bits would you like to see at the end?', why: 'We can add $111$ to every string. So each condition has an extension in $D_1$: this set is dense.' },
          { goal: 'Extend $011$ to a condition in $D_3$.', setup: setup('011'), impossible: true, check: () => (!start('011') ? 'start with $011$.' : now([2])), why: 'The two equal neighbours in $011$ stay forever. One condition without an extension in $D_3$ is enough: this set is not dense.' },
          { goal: 'Extend $011$ to a condition that lies in $D_1$ and in $D_2$.', setup: setup('011'), check: () => (!start('011') ? 'start with $011$.' : (SETS[0].has(p) && SETS[1].has(p)) || now([0, 1])), hint: 'First go into one of the sets. Then you can still go into the other one.', why: 'One step after the other: once we are in $D_1$, all extensions are in $D_1$ too, and from there we go into $D_2$. In the same way we can meet three, four, or any finite number of such sets.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Filters in the tree.
  filter: {
    height: 432,
    desc: 'The tree of all strings with at most three bits, the empty string on top. Chosen strings are blue. Strings that a filter must contain too are pink and dashed. Violet rings mark the strings in which 00 occurs.',
    draw(fig) {
      const P = fig.plane(290, 163, 74, 3.75, 2.2, true); let F = ['01'];
      const change = () => { goals.update(); draw(); }, good = () => F.length > 0 && !below(F).length && !clashes(F).length, meets = () => F.some((p) => p.includes('00'));
      function draw() {
        fig.clear(); const m = below(F), c = clashes(F), bad = c.flat(); tree(P, (p) => ({ color: m.includes(p) || bad.includes(p) ? 'pink' : F.includes(p) ? 'blue' : 'line', on: F.includes(p), miss: m.includes(p), ring: p.includes('00') }), (p) => { F = F.includes(p) ? F.filter((q) => q !== p) : [...F, p]; change(); });
        fig.write(290, 352, good() ? 'this is a filter' : F.length ? 'not a filter' : 'nothing is chosen', { ...THICK, ...mid(good() ? 'green' : 'pink') }); fig.write(290, 382, c.length ? `${c[0][0]} and ${c[0][1]} are incompatible` : m.length ? `missing: ${m.map(show).join(', ')}` : 'nothing is missing', THICK); fig.write(290, 412, 'violet rings: 00 occurs', mid('violet'));
      }
      const setup = (/** @type {string[]} */ s) => () => { F = s; }, now = () => (good() ? 'this is a filter.' : clashes(F).length ? 'two of the strings contradict each other.' : F.length ? 'a shorter string is missing.' : 'nothing is chosen.');
      const goals = fig.goals({
        state: () => F,
        targets: [
          { goal: 'Choose a filter that contains $101$.', setup: setup([]), check: () => (!F.includes('101') ? '$101$ is not chosen.' : good() || now()), hint: 'What do we know already, if we know $101$?', why: 'With $101$ all its beginnings belong to the filter, up to the empty string. In this tree a filter is a path that starts at the top.' },
          { goal: 'Choose a filter that contains $10$ and $11$.', setup: setup(['', '1', '10']), impossible: true, check: () => (!F.includes('10') || !F.includes('11') ? '$10$ and $11$ must be chosen.' : now()), why: 'A filter would have to contain a common extension of $10$ and $11$. There is none: the second bit cannot be $0$ and $1$.' },
          { goal: 'Choose a filter that contains a string with a violet ring.', setup: setup(['', '1']), check: () => (!meets() ? 'no chosen string has a violet ring.' : good() || now()), hint: 'Go down from the top until you come to a ring.', why: 'This filter meets the set of all strings in which $00$ occurs. This set is dense, so from each point of the tree a path leads into it, perhaps further down than the figure shows.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // What does a condition force?
  decide: {
    height: 400,
    desc: 'A row of six boxes with the bits of the condition. Below it, five statements about the new sequence, each with the answer yes, no or open.',
    draw(fig) {
      const P = fig.plane(290, 163, 74, 3.65, 2.15, true); let p = '1', note = '';
      const change = () => { goals.update(); draw(); }, V = () => SAYS.map((s) => s.force(p));
      fig.press('fr-b', (/** @type {string} */ v) => { note = ''; if (v === 'back') { if (p) p = p.slice(0, -1); else note = 'there are no bits'; } else if (p.length < 6) p += v; else note = 'there are only six boxes here'; change(); });
      function draw() {
        fig.clear(); bits(P, p, 6, 0, 1.45, 0.78);
        V().forEach((v, i) => { const y = 0.6 - 0.6 * i, c = v === null ? 'mute' : v ? 'green' : 'pink'; P.text([-3.4, y], SAYS[i].s, { 'text-anchor': 'start', 'font-size': 14 }, 0, 5); P.text([2.75, y], v === null ? 'open' : v ? 'yes' : 'no', { ...THICK, 'font-size': 15, ...mid(c) }, 0, 5); if (i) P.path([[-3.45, y + 0.3], [3.45, y + 0.3]], { stroke: paint('line'), 'stroke-width': 1 }); });
        const n = V().filter((v) => v === null).length; fig.write(290, 350, n ? `${many(n, 'statement')} still open` : 'everything is decided', { ...THICK, ...mid(n ? 'yellow' : 'green') }); fig.write(290, 380, note || `the condition: ${show(p)}`, mid('mute'));
      }
      const setup = (/** @type {string} */ s) => () => { p = s; note = ''; }, now = () => { const n = V().filter((v) => v === null).length; return `$${n}$ statement${n === 1 ? ' is' : 's are'} still open.`; };
      const goals = fig.goals({
        state: () => p,
        targets: [
          { goal: 'Find a condition that forces “first 1 at an even place” and the negation of “place 2 has a 1”.', setup: setup(''), check: () => { const [a, b] = V(); return b !== true ? 'it does not force that the first $1$ is at an even place.' : a !== false ? 'it does not force that place $2$ has a $0$.' : true; }, hint: 'The first place has the number $0$, and $0$ is even.', why: 'These two facts are fixed by a few bits. However the sequence goes on, they stay as they are.' },
          { goal: 'Find a condition that decides all five statements.', setup: setup('0'), check: () => V().every((v) => v !== null) || now(), hint: 'For one statement we need to see a $1$. For another one we need place $3$.', why: 'Four bits are enough, if one of them is a $1$. With $0000$ we would not know where the first $1$ will be.' },
          { goal: 'Find a condition that forces “only finitely many 1s”.', setup: setup('10'), impossible: true, check: () => 'the negation is forced.', why: 'Every condition can be extended by a further $1$. So for each $n$ the set of strings with at least $n$ ones is dense, and a generic sequence has infinitely many ones. Even the empty condition forces this.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Different from the old sequences.
  old: {
    height: 420,
    desc: 'A table with the first seven bits of four old sequences, and below them the condition. In each row the first place at which the condition differs is green.',
    draw(fig) {
      const P = fig.plane(290, 165, 74, 3.65, 2.15, true); let p = '0', note = '';
      const change = () => { goals.update(); draw(); }, D = () => OLD.map((s) => differs(p, s));
      fig.press('ol-b', (/** @type {string} */ v) => { note = ''; if (v === 'back') { if (p) p = p.slice(0, -1); else note = 'there are no bits'; } else if (p.length < 7) p += v; else note = 'there are only seven boxes here'; change(); });
      function draw() {
        fig.clear(); const d = D(), x = (/** @type {number} */ i) => -1.85 + 0.75 * i;
        OLD.forEach((s, r) => { const y = 1.75 - 0.72 * r; P.text([-2.9, y], `s${'₀₁₂₃'[r]}`, { ...THICK, 'font-size': 16, ...mid(d[r] >= 0 ? 'green' : 'mute') }, 0, 5); [...s].forEach((b, i) => { const hot = d[r] === i; P.path(corners(x(i) - 0.35, y - 0.29, 0.7, 0.58), { close: 1, stroke: paint(hot ? 'green' : 'line'), 'stroke-width': hot ? 3 : 1, fill: hot ? wash('green', 22) : 'none' }); P.text([x(i), y], b, { 'font-size': 16, ...(hot ? { ...THICK, ...onWash('green') } : mid(i < p.length ? 'ink' : 'mute')) }, 0, 5); }); });
        P.text([-2.9, -1.4], 'p', { ...THICK, 'font-size': 17, ...mid('yellow') }, 0, 5); for (let i = 0; i < 7; i++) { const on = i < p.length; P.path(corners(x(i) - 0.35, -1.69, 0.7, 0.58), { close: 1, stroke: paint(on ? 'yellow' : 'line'), 'stroke-width': on ? 2.5 : 1.2, fill: on ? wash('yellow', 18) : 'none' }); if (on) P.text([x(i), -1.4], p[i], { ...THICK, 'font-size': 17, ...onWash('yellow') }, 0, 6); }
        const n = d.filter((k) => k >= 0).length; fig.write(290, 354, `different from ${n} of the 4 sequences`, { ...THICK, ...mid(n === 4 ? 'green' : 'yellow') }); fig.write(290, 382, `also old: ${p}000…`, THICK); fig.write(290, 410, note || 'green: the first difference', mid('mute'));
      }
      const setup = (/** @type {string} */ s) => () => { p = s; note = ''; }, all = () => D().every((k) => k >= 0), now = () => `$p$ is still a beginning of ${D().filter((k) => k < 0).length === 1 ? 'one' : `$${D().filter((k) => k < 0).length}$`} of the four sequences.`;
      const goals = fig.goals({
        state: () => p,
        targets: [
          { goal: 'Find a condition with exactly three bits that differs from all four sequences.', setup: setup(''), check: () => (!all() ? now() : p.length === 3 || 'it does not have three bits.'), hint: 'Write down how the four sequences begin. Which strings of three bits are left?', why: 'Four of the eight strings with three bits are beginnings of these sequences, and the other four are free. With two bits it would not work, since the four sequences begin in all four ways.' },
          { goal: 'Find a condition that is not the beginning of any old sequence at all.', setup: setup('01'), impossible: true, check: () => `$${p}000\\dots$ is an old sequence, and it begins with the condition.`, why: 'The world $M$ contains many simple sequences. Each finite string, followed by zeros only, is one of them. A finite condition can never do everything. Only the infinite path avoids all old sequences.' },
          { goal: 'Let $p$ differ from $s_0$ at place $0$, from $s_1$ at place $1$, from $s_2$ at place $2$, and from $s_3$ at place $3$.', setup: setup(''), check: () => { const bad = OLD.findIndex((s, i) => i >= p.length || p[i] === s[i]); return bad < 0 || `at place $${bad}$ there is no difference from $s_${bad}$ yet.`; }, hint: 'Read the table along the diagonal.', why: 'This is the diagonal argument of Cantor. It gives a sequence that is not in a given list. A generic sequence does more: it avoids all sequences of $M$, and it does not need a list.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Several new sequences at once.
  rows: {
    height: 400,
    desc: 'A table with three rows for three new sequences and five columns for the places 0 to 4. Each cell is empty, 0 or 1. Below it stands each pair of rows, with a question mark as long as the condition does not separate them.',
    draw(fig) {
      const P = fig.plane(290, 148, 74, 3.65, 1.95, true), R = ['α', 'β', 'γ'], none = () => R.map(() => /** @type {(number | null)[]} */ (Array(5).fill(null))); let g = none(); g[0][1] = 1;
      const change = () => { goals.update(); draw(); }, count = () => g.flat().filter((x) => x !== null).length, PAIRS = /** @type {Pt[]} */ ([[0, 1], [0, 2], [1, 2]]);
      function draw() {
        fig.clear(); const x = (/** @type {number} */ c) => -1.7 + 1.05 * c, y = (/** @type {number} */ r) => 0.95 - 0.8 * r;
        for (let c = 0; c < 5; c++) P.text([x(c), 1.62], String(c), { 'font-size': 14, ...mid('mute') }, 0, 5);
        R.forEach((s, r) => { P.text([-2.9, y(r)], `row ${s}`, { ...THICK, 'font-size': 15 }, 0, 5); g[r].forEach((v, c) => { const on = v !== null, box = corners(x(c) - 0.48, y(r) - 0.35, 0.96, 0.7); P.path(box, { close: 1, stroke: paint(on ? 'yellow' : 'line'), 'stroke-width': on ? 2.5 : 1.2, fill: on ? wash('yellow', 18) : 'var(--inset)' }); if (on) P.text([x(c), y(r)], String(v), { ...THICK, 'font-size': 18, ...onWash('yellow') }, 0, 6); P.tap(`c${r}${c}`, `row ${s}, place ${c}: ${on ? v : 'empty'}`, on, box, () => { g = g.map((q, i) => q.map((w, j) => (i === r && j === c ? (w === null ? 0 : w === 0 ? 1 : null) : w))); change(); }); }); });
        PAIRS.forEach(([i, j], k) => { const on = apart(g, i, j); P.text([(k - 1) * 2.3, -1.55], `${R[i]} ≠ ${R[j]}${on ? '' : ' ?'}`, { 'font-size': 14, ...THICK, ...mid(on ? 'green' : 'mute') }, 0, 5); });
        const n = PAIRS.filter(([i, j]) => apart(g, i, j)).length; fig.write(290, 330, `${many(count(), 'cell')} filled`, { ...THICK, ...mid('yellow') }); fig.write(290, 358, `${many(n, 'pair')} separated`, THICK); fig.write(290, 386, 'tap a cell: 0, then 1, then empty', mid('mute'));
      }
      const setup = () => { g = none(); }, all = () => PAIRS.every(([i, j]) => apart(g, i, j)), size = (/** @type {number} */ n) => count() === n || `$${count()}$ cell${count() === 1 ? ' is' : 's are'} filled.`;
      const goals = fig.goals({
        state: () => g,
        targets: [
          { goal: 'With exactly three cells, show that $r_\\gamma$ is different from $r_\\alpha$ and from $r_\\beta$.', setup, check: () => (!apart(g, 0, 2) || !apart(g, 1, 2) ? '$r_\\gamma$ is not separated from both others.' : size(3)), hint: 'All three cells can be in the same column.', why: 'One column does it: the same bit in the rows $\\alpha$ and $\\beta$, and the other bit in the row $\\gamma$. These cells do not yet show a difference between $r_\\alpha$ and $r_\\beta$. But the filter is generic, so the two sequences will differ somewhere.' },
          { goal: 'Force that $r_\\alpha=r_\\beta$.', setup, impossible: true, check: () => (apart(g, 0, 1) ? 'the two rows are already different.' : 'nothing is said about the places further to the right.'), why: 'A condition has only finitely many cells. At a place that is empty in both rows we can still write $0$ and $1$. So the conditions that separate $\\alpha$ and $\\beta$ are dense, and the two sequences are different.' },
          { goal: 'With exactly five cells, show that all three sequences are different.', setup, check: () => (!all() ? 'some pair is not separated yet.' : size(5)), hint: 'A column with three bits separates two of the pairs.', why: 'With two bits, a column always has two equal entries among three. So one column separates at most two pairs, and a second column with two cells does the rest.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Antichains in the tree.
  antichain: {
    height: 432,
    desc: 'The tree of all strings with at most three bits. Chosen strings are blue, or pink if two of them are compatible. Strings that are compatible with no chosen one are yellow.',
    draw(fig) {
      const P = fig.plane(290, 163, 74, 3.75, 2.2, true); let F = ['00'];
      const change = () => { goals.update(); draw(); }, pairs = () => F.flatMap((p, i) => F.slice(i + 1).flatMap((q) => (together(p, q) ? [[p, q]] : []))), free = () => NODES.filter((q) => !F.some((p) => together(p, q)));
      function draw() {
        fig.clear(); const c = pairs(), bad = c.flat(), f = free(); tree(P, (p) => ({ color: bad.includes(p) ? 'pink' : F.includes(p) ? 'blue' : f.includes(p) ? 'yellow' : 'line', on: F.includes(p) }), (p) => { F = F.includes(p) ? F.filter((q) => q !== p) : [...F, p]; change(); });
        fig.write(290, 352, c.length ? `${show(c[0][0])} and ${show(c[0][1])} are compatible` : `an antichain with ${many(F.length, 'string')}`, { ...THICK, ...mid(c.length ? 'pink' : 'green') }); fig.write(290, 382, f.length ? `${many(f.length, 'yellow string')} can be added` : 'nothing can be added', THICK); fig.write(290, 412, 'yellow: compatible with no chosen one', mid('mute'));
      }
      const setup = (/** @type {string[]} */ s) => () => { F = s; }, now = () => (pairs().length ? 'two chosen strings are compatible.' : `this is an antichain with $${F.length}$ element${F.length === 1 ? '' : 's'}.`), full = () => !pairs().length && !free().length;
      const goals = fig.goals({
        state: () => F,
        targets: [
          { goal: 'Choose an antichain with nine strings from this picture.', setup: setup(['000']), impossible: true, check: () => now(), why: 'Each string has some of the eight lowest ones among its extensions, or is one of them. Two strings of an antichain never share one. So there are at most eight. In the whole infinite tree there is no such bound, but there are only countably many strings.' },
          { goal: 'Choose an antichain with exactly five strings to which nothing can be added.', setup: setup([]), check: () => (F.length === 5 && full()) || (pairs().length ? now() : free().length ? 'something can still be added.' : now()), hint: 'Begin with $0$ and $1$. Then replace a string by its two extensions, again and again.', why: 'If we replace a string by its two extensions, the number grows by one, and still nothing can be added. After three steps there are five strings.' },
          { goal: 'Choose an antichain that contains $0$ and $101$ and to which nothing can be added.', setup: setup(['0']), check: () => (!F.includes('0') || !F.includes('101') ? '$0$ and $101$ must be chosen.' : full() || (pairs().length ? now() : 'something can still be added.')), hint: 'Yellow strings can be added.', why: 'Now each string of the tree is compatible with a chosen one. A generic path goes through exactly one of the chosen strings.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // A function above many others.
  above: {
    height: 400,
    desc: 'The places 0 to 6 from left to right and the values 0 to 5 upwards. Three given functions are thin lines in blue, violet and orange. The values of g that are chosen so far are green squares.',
    draw(fig) {
      const P = fig.plane(290, 150, 74, 3.65, 1.95, true), C = ['blue', 'violet', 'orange'], N = ['f₁', 'f₂', 'f₃']; /** @typedef {{ g: number[], at: (number | null)[] }} State */ const zero = () => /** @type {State} */ ({ g: [], at: [null, null, null] }); let s = zero(), past = /** @type {State[]} */ ([]), note = '';
      const change = () => { goals.update(); draw(); }, held = () => [0, 1, 2].filter((f) => s.at[f] !== null), go = (/** @type {State} */ t) => { past = [...past, s]; s = t; };
      fig.press('ab-v', (/** @type {string} */ v) => { note = ''; if (v === 'back') { if (past.length) { s = past[past.length - 1]; past = past.slice(0, -1); } else note = 'there is no step to undo'; } else if (s.g.length > 6) note = 'all seven places are filled'; else if (+v < least(held(), s.g.length)) note = `a promise asks for at least ${least(held(), s.g.length)} here`; else go({ g: [...s.g, +v], at: s.at }); change(); });
      fig.press('ab-p', (/** @type {string} */ v) => { note = ''; if (s.at[+v] !== null) note = `${N[+v]} has been promised already`; else go({ g: s.g, at: s.at.map((x, i) => (i === +v ? s.g.length : x)) }); change(); });
      function draw() {
        fig.clear(); const x = (/** @type {number} */ n) => -2.85 + 0.94 * n, y = (/** @type {number} */ v) => -1.35 + 0.6 * v;
        for (let n = 0; n < 7; n++) { P.path([[x(n), y(0)], [x(n), y(5)]], { stroke: paint('line'), 'stroke-width': n === s.g.length ? 5 : 1 }); P.text([x(n), y(0)], String(n), { 'font-size': 13, ...mid('mute') }, 0, 26); } for (const v of [0, 5]) P.text([x(0), y(v)], String(v), { 'font-size': 13, ...mid('mute') }, -26, 5);
        FUNS.forEach((f, i) => { const on = s.at[i] !== null, o = 0.05 * (i - 1); P.path(f.map((v, n) => /** @type {Pt} */ ([x(n) + o, y(v) + o])), { stroke: paint(C[i]), 'stroke-width': on ? 4 : 1.8 }); P.text([x(6) + o, y(f[6]) + o], N[i], { ...THICK, 'font-size': 14, ...mid(C[i]) }, 20, i === 1 ? 14 : i === 2 ? -4 : 5); });
        s.g.forEach((v, n) => P.path(corners(x(n) - 0.12, y(v) - 0.12, 0.24, 0.24), { close: 1, stroke: paint('panel'), 'stroke-width': 1.5, fill: paint('green') }));
        fig.write(290, 326, s.g.length ? `g begins with ${s.g.join(', ')}` : 'g has no values yet', { ...THICK, ...mid('green') }); fig.write(290, 354, held().length ? `promised: ${held().map((f) => N[f]).join(', ')}` : 'nothing is promised', THICK); fig.write(290, 382, note || 'thick lines are promised', mid('mute'));
      }
      const setup = () => { s = zero(); past = []; note = ''; }, all = () => held().length === 3;
      const goals = fig.goals({
        state: () => [s.g, s.at],
        targets: [
          { goal: 'Promise all three functions before the first value. Then choose all seven values.', setup, check: () => (!s.at.every((a) => a === 0) ? 'promise all three functions before the first value.' : s.g.length === 7 || `$${s.g.length}$ of $7$ values are chosen.`), hint: 'At each place the value must be larger than the largest of the three.', why: 'With finitely many promises there is always a value that is large enough. So we can always go on to the next place: the conditions with at least $n$ values are dense.' },
          { goal: 'Let $g(5)=0$, and promise all three functions in the end.', setup, check: () => (s.g[5] !== 0 ? (s.g.length > 5 ? '$g(5)$ is not $0$.' : 'the place $5$ has no value yet.') : all() || 'not all three functions are promised.'), hint: 'A promise is only about the places that come later.', why: 'Each function can be promised at any time. So for each $f$ the conditions that promise $f$ are dense. The price is a finite number of places at which $g$ may be too small.' },
          { goal: 'Promise $f_1$ before the first value, and then let $g(4)=2$.', setup, impossible: true, check: () => (s.at[0] !== 0 ? 'promise $f_1$ before the first value.' : s.g.length > 4 ? '$g(4)$ is not $2$.' : 'the place $4$ has no value yet.'), why: 'Since $f_1(4)=3$, the value at the place $4$ must be at least $4$. A promise holds in all extensions, as the bits of a string do.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
