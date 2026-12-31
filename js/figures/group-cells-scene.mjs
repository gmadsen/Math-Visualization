// ABOUTME: The boards of the page on permutation groups as data: a puzzle with two moves, blocks of a hexagon, the symmetries of the
// ABOUTME: Fano plane and a tree whose branches can be swapped, with what each press does, goals, readouts and the SVG pictures.
// @ts-check
//
// No DOM and no library: the build draws the static form with draw() and the
// live figure (group-cells.mjs) uses the same call. Unit tests:
// scripts/test-group-cells.mjs.

/** @typedef {'puzzle' | 'blocks' | 'fano' | 'tree'} Mode */
/**
 * puzzle: the tile in each place. blocks: 1 for each chosen corner.
 * fano: where the points 1, 2 and 4 go, as far as chosen. tree: the leaves from left to right.
 * taken: the place that was pressed last, if a point is already there.
 * @typedef {{ v: number[], taken?: number }} State
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** The four moves of the puzzle: the place from which each place gets its tile. */
const MOVES = [[4, 0, 1, 2, 3], [1, 2, 3, 4, 0], [2, 0, 1, 3, 4], [1, 2, 0, 3, 4]];
const move = (/** @type {number[]} */ v, /** @type {number} */ k) => MOVES[k].map((i) => v[i]);
/** How many moves each order of the tiles needs from the start. @type {Map<string, number>} */
export const DISTANCE = new Map([['12345', 0]]);
for (const word of DISTANCE.keys()) for (let k = 0; k < 4; k++) { const w = move([...word].map(Number), k).join(''); if (!DISTANCE.has(w)) DISTANCE.set(w, /** @type {number} */ (DISTANCE.get(word)) + 1); }

/** The images of a set of corners under the twelve symmetries of the hexagon, each once, as bit masks. @param {number[]} v @returns {number[]} */
export function images(v) {
  const out = new Set();
  for (let r = 0; r < 6; r++) for (const s of [1, -1]) out.add(v.reduce((m, x, i) => m | (x << (((s * i + r) % 6 + 6) % 6)), 0));
  return [...out].sort((a, b) => a - b);
}
/** A block: each two images are equal or have no corner in common. @param {number[]} v */
export const isBlock = (v) => v.includes(1) && images(v).every((a, i, all) => all.every((b, j) => i === j || (a & b) === 0));

/** The points of the Fano plane are 1 to 7, and a, b, c lie on a line if a ^ b ^ c is 0. The symmetry with given images of 1, 2 and 4: the image of each point (index 0 unused), or null. @param {number[]} v @returns {number[] | null} */
export function symmetry([a, b, c]) {
  if (!a || !b || !c || a === b || c === a || c === b || c === (a ^ b)) return null;
  return [0, 1, 2, 3, 4, 5, 6, 7].map((p) => (p & 1 ? a : 0) ^ (p & 2 ? b : 0) ^ (p & 4 ? c : 0));
}

/** The leaves below each node of the tree: 1 the root, 2 and 3 its children, 4 to 7 theirs. @param {number} k @returns {[number, number]} from, how many */
export const below = (k) => { const level = Math.floor(Math.log2(k)), n = 8 >> level; return [(k - (1 << level)) * n, n]; };
/** @param {number[]} v @param {number} k */
const swap = (v, k) => { const [from, n] = below(k), h = n / 2; return [...v.slice(0, from), ...v.slice(from + h, from + n), ...v.slice(from, from + h), ...v.slice(from + n)]; };

// ---------------------------------------------------------------------------
// What a press does.
// ---------------------------------------------------------------------------

/** @type {Record<Mode, number[]>} */
const BUTTONS = { puzzle: [1, 2, 3, 4], blocks: [1, 2, 3, 4, 5, 6], fano: [1, 2, 3, 4, 5, 6, 7], tree: [1, 2, 3, 4, 5, 6, 7] };
/** @param {Mode} mode */ export const buttons = (mode) => BUTTONS[mode];
/** @param {Mode} mode @returns {State} */
export const opening = (mode) => ({ v: { puzzle: [1, 2, 3, 4, 5], blocks: [1, 1, 0, 0, 0, 0], fano: [1, 2, 4], tree: [1, 2, 3, 4, 5, 6, 7, 8] }[mode] });
/** @param {Mode} mode @param {State} s @param {number} k @returns {State} */
export function pressed(mode, s, k) {
  if (!BUTTONS[mode].includes(k)) return s;
  if (mode === 'puzzle') return { v: move(s.v, k - 1) };
  if (mode === 'blocks') return { v: s.v.map((x, i) => (i === k - 1 ? 1 - x : x)) };
  if (mode === 'tree') return { v: swap(s.v, k) };
  return s.v.length === 3 ? { v: [k] } : s.v.includes(k) ? { ...s, taken: k } : { v: [...s.v, k] };
}
/** Where the points of the Fano plane are drawn. @type {[number, number][]} */
const FANO = [[0, 0], [40, 270], [290, 270], [165, 270], [165, 53.5], [102.5, 161.75], [227.5, 161.75], [165, 197.8]];
/** @type {(k: number) => [number, number]} */
const node = (k) => { const [from, n] = below(k); return [25 + 40 * (from + (n - 1) / 2), 30 + 62 * Math.floor(Math.log2(k))]; };
/** @type {(k: number) => [number, number]} */
const corner = (k) => { const a = ((k - 1) * Math.PI) / 3; return [165 + 105 * Math.sin(a), 135 - 105 * Math.cos(a)]; };
/** @param {Mode} mode @param {number} k @param {number} dx @param {number} dy */
export function neighbour(mode, k, dx, dy) {
  if (mode === 'puzzle') return Math.min(4, Math.max(1, k + dx + dy));
  if (mode === 'blocks') return ((k - 1 + dx + dy + 6) % 6) + 1;
  if (mode === 'tree') { const level = Math.floor(Math.log2(k)); return dy < 0 ? Math.max(1, k >> 1) : dy > 0 ? (level < 2 ? 2 * k : k) : Math.min((2 << level) - 1, Math.max(1 << level, k + dx)); }
  const [x, y] = FANO[k]; let best = k, least = Infinity;
  for (const j of BUTTONS.fano) { const u = FANO[j][0] - x, v = FANO[j][1] - y, along = u * dx + v * dy, off = Math.abs(u * dy) + Math.abs(v * dx); if (along > 1 && along + 2 * off < least) { least = along + 2 * off; best = j; } }
  return best;
}
/** @param {Mode} _mode @param {State} _s @param {number} k */
export const settle = (_mode, _s, k) => (k < 1 ? 1 : k);
/** @type {Record<Mode, [number, number]>} */
const SIZES = { puzzle: [330, 170], blocks: [330, 270], fano: [330, 306], tree: [330, 250] };
/** @param {Mode} mode @returns {[number, number]} */
export const sizeOf = (mode) => SIZES[mode];

/** The place of a tile in a sentence: "1 → 3". */
const goes = (/** @type {number[]} */ m) => [1, 2, 3, 4, 5, 6, 7].map((p) => `${p}\\to${m[p]}`).join(',\\ ');
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, { v, taken }) {
  if (mode === 'puzzle') { const n = DISTANCE.get(v.join('')); return `The order is $${v.join('\\,')}$. ${n === 0 ? 'This is the start.' : `From the start it takes at least $${n}$ ${n === 1 ? 'move' : 'moves'}.`}`; }
  if (mode === 'blocks') {
    if (!v.includes(1)) return 'No corner is chosen.';
    const n = images(v).length;
    return `The set has $${n}$ ${n === 1 ? 'image' : 'images'}. ${isBlock(v) ? (n === 1 ? 'It is a block.' : 'No two of them overlap, so it is a block.') : 'Some of them overlap, so it is not a block.'}`;
  }
  if (mode === 'tree') return `The leaves are $${v.join('\\,')}$.`;
  const m = symmetry(v);
  if (m) return `$${goes(m)}$.`;
  if (v.length === 3) return `$1$ and $2$ go to $${v[0]}$ and $${v[1]}$, so $3$ goes to $${v[0] ^ v[1]}$. Then $4$ cannot go there.`;
  const next = v.length === 1 ? 2 : 4;
  return taken ? `Point $${v[0] === taken ? 1 : 2}$ is already there. Press another place for $${next}$.` : `Press the place for $${next}$.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
const count = (/** @type {number[]} */ v) => v.reduce((a, b) => a + b, 0);
/** A goal for a block with n corners. @param {number} n @returns {Goal['check']} */
const block = (n) => ({ v }) => (count(v) !== n ? `${count(v)} ${count(v) === 1 ? 'corner is' : 'corners are'} chosen.` : isBlock(v) || 'some images overlap.');
/** @param {string} word @returns {Goal['check']} */
const order = (word) => ({ v }) => v.join('') === word || `the order is $${v.join('\\,')}$.`;
const HALF = 'choose places for $1$, $2$ and $4$ first.';
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  puzzle: [
    {
      goal: 'Bring the tiles into the order $5\\,3\\,1\\,2\\,4$.',
      check: order('53124'),
      why: 'First turn the first three tiles, then all five. In the other order you get $2\\,5\\,1\\,3\\,4$. The order of the moves matters.',
      hint: 'It takes two moves.',
    },
    {
      goal: 'Exchange $1$ with $2$ and $3$ with $4$, so that the order is $2\\,1\\,4\\,3\\,5$.',
      check: order('21435'),
      why: 'Every arrangement that comes from an even number of exchanges can be reached. There are $60$ of them.',
      hint: 'The readout says how far you are from the start, and the way there is as long as the way back.',
    },
    {
      goal: 'Exchange $1$ and $2$ and leave the others in place, so that the order is $2\\,1\\,3\\,4\\,5$.',
      impossible: true,
      check: order('21345'),
      why: 'A cycle of $3$ is $2$ exchanges, a cycle of $5$ is $4$. So every move is even, and so is all that one can reach. One exchange is odd.',
    },
  ],
  blocks: [
    { goal: 'Find a block of $2$ corners.', check: block(2), why: 'A symmetry takes opposite corners to opposite corners. So the three long diagonals are only exchanged.', hint: 'Which corner belongs to a given corner in a special way?' },
    { goal: 'Find a block of $3$ corners.', check: block(3), why: 'Every second corner gives a triangle. There are two such triangles, and each symmetry keeps them or exchanges them.', hint: 'Try a triangle.' },
    { goal: 'Find a block of $4$ corners.', impossible: true, check: block(4), why: 'The images of a block cover all $6$ corners without overlap, and all have the same size. So the size divides $6$.' },
  ],
  fano: [
    {
      goal: 'Find a symmetry that leaves $1$ and $2$ in place, but not all points.',
      check: ({ v }) => { const m = symmetry(v); return !m ? HALF : m[1] !== 1 || m[2] !== 2 ? 'it moves $1$ or $2$.' : m[4] !== 4 || 'it moves nothing.'; },
      why: '$3$ stays too, because it is on the line of $1$ and $2$. For $4$ there are four places, and one of them is its own.',
      hint: 'Press $1$, then $2$, then a point off their line.',
    },
    {
      goal: 'Find a symmetry that leaves no point in place.',
      check: ({ v }) => { const m = symmetry(v); if (!m) return HALF; const p = [1, 2, 3, 4, 5, 6, 7].find((q) => m[q] === q); return p === undefined || `$${p}$ stays in place.`; },
      why: 'Such a symmetry moves all seven points in one cycle.',
      hint: 'Send $1$ to $2$ and $2$ to $4$, and then find a place for $4$.',
    },
    {
      goal: 'Find a symmetry that leaves $1$ and $2$ in place, but not $3$.',
      impossible: true,
      check: ({ v }) => { const m = symmetry(v); return !m ? HALF : m[1] !== 1 || m[2] !== 2 ? 'it moves $1$ or $2$.' : '$3$ stays in place.'; },
      why: 'A symmetry takes lines to lines, and $3$ is the only other point on the line of $1$ and $2$. So the group moves pairs freely, but not triples.',
    },
  ],
  tree: [
    { goal: 'Bring the leaf $1$ to the last place.', check: ({ v }) => v[7] === 1 || `it is in place $${v.indexOf(1) + 1}$.`, why: 'One swap on each level is enough. So the group is transitive on the leaves.', hint: 'Swap at the top, and then follow the leaf down.' },
    { goal: 'Reverse the order of all leaves.', check: order('87654321'), why: 'All seven nodes are swapped. Each node can be swapped or not, on its own. So there are $2^7=128$ arrangements.', hint: 'Every node must be swapped once.' },
    { goal: 'Exchange the leaves $2$ and $3$ and leave the others in place.', impossible: true, check: order('13245678'), why: 'The leaves $1$ and $2$ hang on the same node, and they stay together in every arrangement. Such a pair is a block.' },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

/** The shapes of the picture; with `focus` null (the static form) no part is a button. @param {Mode} mode @param {State} s @param {number | null} [focus] */
export function draw(mode, { v }, focus = null) {
  const out = /** @type {string[]} */ ([]);
  const text = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string | number} */ t, /** @type {string} */ hue, px = 16) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${px}" text-anchor="middle" dominant-baseline="central" fill="var(--${hue})">${t}</text>`;
  const line = (/** @type {number[]} */ p, /** @type {number[]} */ q, hue = 'mute', w = 1.6) => `<path d="M${p[0].toFixed(1)},${p[1].toFixed(1)}L${q[0].toFixed(1)},${q[1].toFixed(1)}" fill="none" stroke="var(--${hue})" stroke-width="${w}"/>`;
  /** A part that can be pressed. @param {number} k @param {string} label @param {string} box attributes of its shape @param {string} shape the element @param {string} css @param {string} inside */
  const cell = (k, label, box, shape, css, inside) => { const body = `<${shape} ${box} ${css}/>${inside}`; out.push(focus === null ? body : `<g role="button" class="mv-cell" data-cell="${k}" tabindex="${k === focus ? 0 : -1}" aria-label="${label}">${body}<${shape} ${box} class="mv-cell-pad"/></g>`); };
  const round = (/** @type {number[]} */ p, /** @type {number} */ r) => `cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r}"`, paint = (/** @type {string} */ fill) => `fill="${fill}" stroke="var(--line)" stroke-width="1.5"`;
  if (mode === 'puzzle') {
    v.forEach((t, i) => out.push(`<rect x="${20 + 60 * i}" y="14" width="50" height="50" rx="6" ${paint(t === i + 1 ? 'var(--green)' : 'var(--yellow)')}/>`, text(45 + 60 * i, 39, t, 'on-accent', 20)));
    [['all five', '\u2192', 'turn all five tiles to the right'], ['all five', '\u2190', 'turn all five tiles to the left'], ['first three', '\u2192', 'turn the first three tiles to the right'], ['first three', '\u2190', 'turn the first three tiles to the left']].forEach(([a, b, label], i) => {
      const x = 12 + 78 * i; cell(i + 1, label, `x="${x}" y="92" width="72" height="62" rx="6"`, 'rect', paint('var(--panel)'), text(x + 36, 111, a, 'ink', 13) + text(x + 36, 135, b, 'blue', 20));
    });
  } else if (mode === 'blocks') {
    const all = images(v), good = isBlock(v), hues = ['yellow', 'cyan', 'violet', 'green', 'pink', 'blue'], own = v.reduce((m, x, i) => m | (x << i), 0), first = [own, ...all.filter((m) => m !== own)];
    for (let k = 1; k <= 6; k++) out.push(line(corner(k), corner((k % 6) + 1)));
    for (let k = 1; k <= 6; k++) {
      const on = v[k - 1] === 1, hue = on ? 'yellow' : good ? hues[first.findIndex((m) => (m >> (k - 1)) & 1)] : null;
      cell(k, `corner ${k}: ${on ? 'chosen' : 'not chosen'}`, round(corner(k), 20), 'circle', paint(hue ? `var(--${hue})` : 'var(--panel)'), text(...corner(k), k, hue ? 'on-accent' : 'ink'));
    }
  } else if (mode === 'fano') {
    for (const [a, b] of [[1, 2], [1, 4], [2, 4], [1, 6], [2, 5], [4, 3]]) out.push(line(FANO[a], FANO[b]));
    out.push(`<circle ${round(FANO[7], 72.2)} fill="none" stroke="var(--mute)" stroke-width="1.6"/>`);
    const m = symmetry(v), at = (/** @type {number} */ q) => (m ? m.indexOf(q) : [1, 2, 4][v.indexOf(q)] ?? 0);
    for (const q of BUTTONS.fano) {
      const p = at(q), name = [0, 1, 1, 1, 1, -1, 1, 1][q], dx = q === 3 || q === 1 || q === 2 ? 0 : 27 * name, dy = q === 3 || q === 1 || q === 2 ? 27 : 0;
      cell(q, `place ${q}: ${p ? `point ${p}` : 'empty'}`, round(FANO[q], 18), 'circle', paint(p ? `var(--${p === q ? 'green' : 'yellow'})` : 'var(--panel)'), p ? text(...FANO[q], p, 'on-accent') : '');
      out.push(text(FANO[q][0] + dx, FANO[q][1] + dy, q, 'mute', 13));
    }
  } else {
    for (let k = 2; k <= 7; k++) out.push(line(node(k), node(k >> 1)));
    v.forEach((t, i) => { const x = 25 + 40 * i; out.push(line([x, 214], node(4 + (i >> 1))), `<rect x="${x - 15}" y="200" width="30" height="34" rx="5" ${paint(t === i + 1 ? 'var(--green)' : 'var(--yellow)')}/>`, text(x, 217, t, 'on-accent')); });
    for (const k of BUTTONS.tree) { const [from, n] = below(k); cell(k, `swap the two halves of the places ${from + 1} to ${from + n}`, round(node(k), 17), 'circle', paint('var(--panel)'), text(...node(k), '\u21C4', 'blue', 18)); }
  }
  return out.join('');
}
