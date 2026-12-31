// ABOUTME: The figures of the extremal combinatorics page: what each one draws, its controls and its goals.
// ABOUTME: The build runs them for the static forms, js/figures/forbidden-planes.mjs for the live figures.
//
// Each `draw(fig)` keeps its own state and draws the whole picture after each
// change; js/figures/plane-scene.mjs record() says what `fig` offers.

import { complete, cycle, degrees, drawGraph, edge, edgeTaps, joined, round, toggled } from './graph-kit.mjs';
import { THICK, corners, mid, onWash, paint, wash } from './plane-kit.mjs';
import { circle } from './plane-scene.mjs';

/** @typedef {[number, number]} Pt */
/** @typedef {[number, number]} Edge */

// ---- mathematics, tested in scripts/test-plane-figures.mjs ----

/** The triangles of a graph. @param {number} n @param {Edge[]} E */
export const triangles = (n, E) => { const T = /** @type {number[][]} */ ([]); for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (joined(E, i, j)) for (let k = j + 1; k < n; k++) if (joined(E, i, k) && joined(E, j, k)) T.push([i, j, k]); return T; };
/** Whether each further edge would make a triangle. @param {number} n @param {Edge[]} E */
export const full = (n, E) => complete(Array.from({ length: n }, (_, i) => i)).every(([i, j]) => joined(E, i, j) || triangles(n, toggled(E, i, j)).length > triangles(n, E).length);
/** A cycle with five vertices, one of them doubled: no triangle, and no edge can be added. */
export const SEVEN = /** @type {Edge[]} */ ([...cycle([0, 1, 2, 3, 4]), [1, 5], [4, 5]]);
/** All pairs of vertices in different groups. @param {number[]} g the group of each vertex @returns {Edge[]} */
export const between = (g) => complete(g.map((_, i) => i)).filter(([i, j]) => g[i] !== g[j]);
/** The rows and columns of a rectangle whose four corners are 1, or null. @param {number[][]} M */
export function rectangle(M) { for (let a = 0; a < M.length; a++) for (let b = a + 1; b < M.length; b++) { const c = M[a].flatMap((x, j) => (x && M[b][j] ? [j] : [])); if (c.length > 1) return [a, b, c[0], c[1]]; } return null; }
/** The number of pairs. @param {number} d */
export const pairs = (d) => (d * (d - 1)) / 2;
/** Three graphs with places. @type {Record<string, { E: Edge[], at: Pt[] }>} */
export const PATTERNS = {
  octa: { E: complete([0, 1, 2, 3, 4, 5]).filter(([i, j]) => j - i !== 3), at: round(6, 1.4) },
  five: { E: cycle([0, 1, 2, 3, 4]), at: round(5, 1.4) },
  wheel: { E: [...cycle([0, 1, 2, 3, 4]), [0, 5], [1, 5], [2, 5], [3, 5], [4, 5]], at: [...round(5, 1.4), [0, 0]] },
};
/** Edges whose ends have the same group; 0 means no group yet. @param {Edge[]} E @param {number[]} g */
export const inside = (E, g) => E.filter(([i, j]) => g[i] && g[i] === g[j]);
/** x, y, x + y of one colour, or null; c[k] is the colour of k + 1, 0 for none. @param {number[]} c */
export function schur(c) { for (let x = 1; x <= c.length; x++) for (let y = x; x + y <= c.length; y++) if (c[x - 1] && c[x - 1] === c[y - 1] && c[x - 1] === c[x + y - 1]) return [x, y, x + y]; return null; }
/** @param {number} m a subset of {1, 2, 3, 4} as bits */
export function size(m) { return [0, 1, 2, 3].filter((i) => (m >> i) & 1).length; }
/** @param {number} m */
export function word(m) { return [0, 1, 2, 3].filter((i) => (m >> i) & 1).map((i) => i + 1).join('') || '∅'; }
/** The subsets of {1, 2, 3, 4} by size. */
export const SETS = Array.from({ length: 16 }, (_, m) => m).sort((a, b) => size(a) - size(b) || word(a).localeCompare(word(b)));
/** Whether no set of the family lies in another one. @param {number[]} F */
export const loose = (F) => F.every((a) => F.every((b) => a === b || (a & b) !== a));
/** The sets that could be added. @param {number[]} F */
export const fits = (F) => SETS.filter((m) => !F.includes(m) && loose([...F, m]));
/** Four triangles on a common edge, and the octahedron with its eight triangles. @type {Record<string, { E: Edge[], at: Pt[] }>} */
export const CLOSED = {
  book: { E: [[0, 1], ...[2, 3, 4, 5].flatMap((k) => /** @type {Edge[]} */ ([[0, k], [1, k]]))], at: [[0, 1.4], [0, -1.4], [-2.6, 0], [-1.25, 0], [1.25, 0], [2.6, 0]] },
  octa: { E: complete([0, 1, 2, 3, 4, 5]).filter(([i, j]) => j - i !== 3), at: round(6, 1.5) },
};

const HUES = ['mute', 'blue', 'orange', 'green', 'pink'], many = (/** @type {number} */ k, /** @type {string} */ s) => `${k} ${s}${k === 1 ? '' : 's'}`, flip = (/** @type {number[]} */ S, /** @type {number} */ i) => (S.includes(i) ? S.filter((x) => x !== i) : [...S, i]);

export const FIGURES = {
  // Edges without a triangle.
  triangle: {
    height: 370,
    desc: 'Six vertices on a circle with edges that can be added and removed. The edges of triangles are pink.',
    draw(fig) {
      const P = fig.plane(290, 132, 74, 2.7, 1.72, true), at = round(6, 1.4); let E = SEVEN;
      const change = () => { goals.update(); draw(); }, taps = edgeTaps(() => E, (F) => { E = F; }, () => change()), T = () => triangles(6, E).length;
      function draw() {
        fig.clear(); const t = triangles(6, E), d = degrees(6, E);
        drawGraph(P, at, E, { pick: taps.pick, r: 14, color: () => 'blue', line: ([i, j]) => (t.some((x) => x.includes(i) && x.includes(j)) ? { color: 'pink', width: 4 } : { color: 'blue', width: 2.5 }), tap: taps.tap });
        fig.write(290, 290, taps.note, mid(taps.pick < 0 ? 'mute' : 'yellow')); fig.write(290, 320, `${many(E.length, 'edge')}, ${t.length ? many(t.length, 'triangle') : 'no triangle'}`, { ...THICK, ...mid(t.length ? 'pink' : 'green') }); fig.write(290, 350, t.length ? `degrees: ${d.join(', ')}` : full(6, E) ? 'each new edge makes a triangle' : 'some edge can still be added', mid('mute'));
      }
      const setup = () => { E = SEVEN; taps.pick = -1; }, now = () => (T() ? `there ${T() === 1 ? 'is a triangle' : `are $${T()}$ triangles`}.` : `$${E.length}$ edges and no triangle.`);
      const goals = fig.goals({
        state: () => E,
        targets: [
          { goal: 'Have $9$ edges and no triangle.', setup, check: () => (E.length === 9 && !T()) || now(), hint: 'You must take some edges away first. Divide the vertices into two groups of three.', why: 'Each vertex of one group is joined to each vertex of the other group. At the beginning no edge could be added, but the graph was still not the best one.' },
          { goal: 'Have only $5$ edges and no triangle, such that each new edge makes a triangle.', setup, check: () => (T() ? now() : E.length !== 5 ? `there are $${E.length}$ edges.` : full(6, E) || 'some edge can still be added.'), hint: 'If two vertices have a common neighbour, then they cannot be joined. Can one vertex be the common neighbour of all pairs?', why: 'One vertex is joined to all others. Any other edge closes a triangle with it. So “nothing can be added” and “as many as possible” are different things.' },
          { goal: 'Have $10$ edges and no triangle.', setup, impossible: true, check: () => now(), why: 'If $u$ and $v$ are joined, they have no common neighbour, so their degrees have a sum of at most $6$. Take $u$ and $v$ and their edges away: at most $5$ edges are gone. Four vertices without a triangle have at most $4$ edges, for the same reason. This gives at most $9$.' },
        ],
        onSelect: () => { taps.pick = -1; draw(); },
      });
      draw();
    },
  },
  // Complete graphs between groups.
  groups: {
    height: 390,
    desc: 'Eight vertices on a circle. Each one belongs to one of four groups, shown by its number and colour. Two vertices are joined exactly if they belong to different groups.',
    draw(fig) {
      const P = fig.plane(290, 142, 74, 2.7, 1.85, true), at = round(8, 1.55), START = [1, 1, 1, 1, 2, 2, 3, 3]; let g = START;
      const change = () => { goals.update(); draw(); }, used = () => new Set(g).size, count = () => between(g).length, sizes = () => [1, 2, 3, 4].map((k) => g.filter((x) => x === k).length);
      function draw() {
        fig.clear(); drawGraph(P, at, between(g), { s: (i) => String(g[i]), r: 15, color: (i) => HUES[g[i]], line: () => ({ color: 'mute', width: 1.2 }), tap: (i) => { g = g.map((x, k) => (k === i ? (x % 4) + 1 : x)); change(); }, say: (i) => `vertex ${i + 1}, group ${g[i]}` });
        fig.write(290, 310, 'tap a vertex to move it to the next group', mid('mute')); fig.write(290, 340, `sizes: ${sizes().filter(Boolean).join(' + ')}, edges: ${count()}`, THICK); fig.write(290, 370, `at most ${many(used(), 'vertex').replace('vertexs', 'vertices')} all joined`, mid('mute'));
      }
      const setup = () => { g = START; }, now = () => `there ${used() === 1 ? 'is $1$ group' : `are $${used()}$ groups`} and $${count()}$ edges.`;
      const goals = fig.goals({
        state: () => g,
        targets: [
          { goal: 'With at most three groups, reach $21$ edges.', setup, check: () => (used() < 4 && count() === 21) || now(), hint: 'Which sizes are as equal as possible?', why: 'The sizes are $3,3,2$. If one group had two vertices more than another one, then moving a vertex would give one more edge.' },
          { goal: 'With at most three groups, reach $22$ edges.', setup, impossible: true, check: () => now(), why: 'There are $28$ pairs. We lose the pairs inside the groups. Three groups with $8$ vertices lose at least $3+3+1=7$ pairs, so $21$ edges are the most.' },
          { goal: 'With four groups, get as many edges as possible.', setup, check: () => (used() === 4 && count() === 24) || now(), hint: 'Make all groups equal.', why: 'Four groups of two lose only one pair each: $28-4=24$. No five vertices are all joined, since two of them would be in the same group.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Ones in a table without a rectangle.
  ones: {
    height: 400,
    desc: 'A table with four rows and four columns. The reader puts ones into it. If four ones are the corners of a rectangle, they are pink. On the right of each row stands the number of pairs of ones in it.',
    draw(fig) {
      const P = fig.plane(290, 152, 58, 3, 2.55, true), START = [[1, 1, 0, 0], [0, 1, 1, 0], [0, 0, 1, 1], [0, 0, 0, 1]]; let M = START;
      const change = () => { goals.update(); draw(); }, total = () => M.flat().reduce((a, b) => a + b, 0), rows = () => M.map((r) => r.reduce((a, b) => a + b, 0)), sum = () => rows().reduce((s, d) => s + pairs(d), 0), set = (/** @type {number} */ i, /** @type {number} */ j) => M.map((r, a) => r.map((x, b) => (a === i && b === j ? 1 - x : x))), closed = () => !rectangle(M) && M.every((r, i) => r.every((x, j) => x || rectangle(set(i, j))));
      function draw() {
        fig.clear(); const q = rectangle(M);
        M.forEach((r, i) => {
          r.forEach((x, j) => { const o = corners(-2.3 + 1.1 * j, 1.15 - 1.1 * i, 1, 1), hot = !!q && (i === q[0] || i === q[1]) && (j === q[2] || j === q[3]); P.path(o, { close: 1, stroke: paint(x ? (hot ? 'pink' : 'blue') : 'line'), 'stroke-width': 1.5, fill: x ? wash(hot ? 'pink' : 'blue', 25) : 'var(--inset)' }); if (x) P.text([-1.8 + 1.1 * j, 1.65 - 1.1 * i], '1', { ...THICK, 'font-size': 18, ...onWash(hot ? 'pink' : 'blue') }, 0, 6); P.tap(`c${i}${j}`, `row ${i + 1}, column ${j + 1}: ${x}`, !!x, o, () => { M = set(i, j); change(); }); });
          P.text([2.65, 1.65 - 1.1 * i], String(pairs(rows()[i])), { 'font-size': 15, ...mid('mute') }, 0, 5);
        });
        P.text([2.65, 2.25], 'pairs', { 'font-size': 13, ...mid('mute') }, 0, 5);
        fig.write(290, 322, `${many(total(), 'one')}, ${q ? 'with a rectangle' : 'no rectangle'}`, { ...THICK, ...mid(q ? 'pink' : 'green') }); fig.write(290, 352, `pairs in the rows: ${rows().map(pairs).join(' + ')} = ${sum()}`, THICK); fig.write(290, 382, 'there are 6 pairs of columns', mid('mute'));
      }
      const setup = () => { M = START; }, now = () => (rectangle(M) ? 'there is a rectangle.' : `${total() === 1 ? 'there is $1$ one' : `there are $${total()}$ ones`} and no rectangle.`);
      const goals = fig.goals({
        state: () => M,
        targets: [
          { goal: 'Put in $9$ ones without a rectangle.', setup, check: () => (total() === 9 && !rectangle(M)) || now(), hint: 'One row gets three ones, the others get two. Each pair of columns may be used only once.', why: 'The rows contain $3+1+1+1=6$ pairs of ones. So each of the $6$ pairs of columns is used exactly once.' },
          { goal: 'Put in $10$ ones without a rectangle.', setup, impossible: true, check: () => now(), why: 'With $10$ ones in four rows there are at least $3+3+1+1=8$ pairs of ones in the rows. But there are only $6$ pairs of columns. So two rows use the same pair of columns, and this is a rectangle.' },
          { goal: 'Put in only $7$ ones without a rectangle, such that each further one makes a rectangle.', setup, check: () => (rectangle(M) ? now() : total() !== 7 ? now() : closed() || 'a further one is still possible.'), hint: 'Fill one row and one column.', why: 'With fewer ones than in the first goal the table is already blocked. A greedy choice can end far from the best one.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Does a graph fit between r groups?
  fit: {
    height: 370,
    desc: 'A small graph. The reader puts each vertex into one of the groups 1 to 4. Edges between two vertices of the same group are pink and thick.',
    draw(fig) {
      const P = fig.plane(290, 132, 74, 2.7, 1.72, true); let set = 'octa', g = Array(6).fill(0);
      const change = () => { goals.update(); draw(); }, choose = (/** @type {string} */ k) => { set = k; g = Array(PATTERNS[k].at.length).fill(0); }, b = fig.choice('ft-h', () => set, (/** @type {string} */ k) => { choose(k); change(); }), bad = () => inside(PATTERNS[set].E, g), used = () => new Set(g.filter(Boolean)).size, all = () => g.every(Boolean);
      function draw() {
        fig.clear(); const { E, at } = PATTERNS[set], x = bad();
        drawGraph(P, at, E, { s: (i) => (g[i] ? String(g[i]) : ''), r: 16, color: (i) => HUES[g[i]], line: ([i, j]) => (joined(x, i, j) ? { color: 'pink', width: 5 } : { color: 'mute', width: 2 }), tap: (i) => { g = g.map((y, k) => (k === i ? (y + 1) % 5 : y)); change(); }, say: (i) => `vertex ${i + 1}, ${g[i] ? `group ${g[i]}` : 'no group'}` });
        fig.write(290, 290, 'tap a vertex to change its group', mid('mute')); fig.write(290, 320, `in groups: ${g.filter(Boolean).length} of ${g.length}, groups: ${used()}`, THICK); fig.write(290, 350, x.length ? `${many(x.length, 'edge')} inside a group` : 'no edge inside a group', { ...THICK, ...mid(x.length ? 'pink' : 'green') }); b();
      }
      const now = () => (bad().length ? `$${bad().length}$ edge${bad().length === 1 ? ' lies' : 's lie'} inside a group.` : !all() ? 'some vertices have no group yet.' : `$${used()}$ groups are used.`), done = (/** @type {string} */ k, /** @type {number} */ n) => set === k && all() && !bad().length && used() <= n;
      const goals = fig.goals({
        state: () => ({ set, g }),
        targets: [
          { goal: 'Put the octahedron into three groups, with no edge inside a group.', setup: () => choose('octa'), check: () => done('octa', 3) || now(), hint: 'Which pairs of vertices are not joined?', why: 'Opposite vertices are not joined, and they form the groups. So the octahedron lies in each graph with three groups of at least two vertices, if all pairs from different groups are joined.' },
          { goal: 'Put the cycle with five vertices into two groups, with no edge inside a group.', setup: () => choose('five'), impossible: true, check: () => now(), why: 'Along the cycle the groups would have to take turns. After five steps we are back at the beginning, but in the wrong group.' },
          { goal: 'Put the wheel into four groups, with no edge inside a group.', setup: () => choose('wheel'), check: () => done('wheel', 4) || now(), hint: 'The vertex in the middle needs a group for itself.', why: 'The cycle outside needs three groups, and the middle needs a fourth one. So a graph with only three groups never contains the wheel.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Colours without x + y = z.
  sums: {
    height: 330,
    desc: 'The numbers from 1 to n in boxes, in rows of seven. The reader gives each number a colour. If two numbers and their sum have the same colour, these boxes get a thick frame, and the sum is written below.',
    draw(fig) {
      const P = fig.plane(290, 118, 68, 3.9, 1.35, true); let n = 4, c = /** @type {number[]} */ (Array(4).fill(0));
      const change = () => { goals.update(); draw(); }, choose = (/** @type {number} */ k) => { n = k; c = Array(k).fill(0); }, b = fig.choice('sc-n', () => n, (/** @type {string} */ k) => { choose(+k); change(); }), most = () => (n > 5 ? 3 : 2), left = () => c.filter((x) => !x).length;
      function draw() {
        fig.clear(); const q = schur(c), rows = n > 7 ? 2 : 1;
        c.forEach((x, i) => { const r = Math.floor(i / 7), w = r ? n - 7 : Math.min(n, 7), X = ((i % 7) - (w - 1) / 2) * 1.05, Y = rows === 1 ? 0 : 0.6 - 1.2 * r, o = corners(X - 0.45, Y - 0.45, 0.9, 0.9), hot = !!q?.includes(i + 1); P.path(o, { close: 1, stroke: paint(hot ? 'yellow' : x ? HUES[x] : 'line'), 'stroke-width': hot ? 5 : 2, fill: x ? wash(HUES[x], 28) : 'var(--inset)' }); P.text([X, Y], String(i + 1), { ...THICK, 'font-size': 18, ...(x ? onWash(HUES[x]) : {}) }, 0, 6); P.tap(`n${i}`, `the number ${i + 1}, colour ${x || 'none'}`, null, o, () => { c = c.map((y, k) => (k === i ? (y + 1) % (most() + 1) : y)); change(); }); });
        fig.write(290, 240, `${most()} colours; tap a number to change its colour`, mid('mute')); fig.write(290, 272, q ? `${q[0]} + ${q[1]} = ${q[2]} in one colour` : 'no sum in one colour', { ...THICK, ...mid(q ? 'pink' : 'green') }); fig.write(290, 304, left() ? `without a colour: ${left()}` : 'all numbers have a colour', mid('mute')); b();
      }
      const now = () => { const q = schur(c); return q ? `$${q[0]}+${q[1]}=${q[2]}$ is in one colour.` : left() ? `$${left()}$ number${left() === 1 ? ' has' : 's have'} no colour yet.` : `for $n=${n}$ this is done.`; }, done = (/** @type {number} */ k) => n === k && !left() && !schur(c);
      const goals = fig.goals({
        state: () => ({ n, c }),
        targets: [
          { goal: 'Colour $1,\\dots,4$ with two colours, such that no sum has one colour.', setup: () => choose(4), check: () => done(4) || now(), hint: '$1+1=2$, so $1$ and $2$ have different colours. Go on with $2+2$.', why: '$1$ and $4$ have one colour, $2$ and $3$ have the other one. There is no other way.' },
          { goal: 'Do the same for $1,\\dots,5$.', setup: () => choose(5), impossible: true, check: () => now(), why: 'As before, $1$ and $4$ have one colour, and $2$ and $3$ have the other one. But $1+4=5$ and $2+3=5$, so $5$ can have neither of them.' },
          { goal: 'Colour $1,\\dots,13$ with three colours, such that no sum has one colour.', setup: () => choose(13), check: () => done(13) || now(), hint: 'Give the numbers $5,6,7,8,9$ one colour. Each sum of two of them is at least $10$. For the others begin as in the first goal.', why: 'For $14$ numbers this is not possible any more.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Families that cannot grow.
  family: {
    height: 420,
    desc: 'The sixteen subsets of the set with the elements 1, 2, 3, 4, in five rows by their size. The word 13 means the set with the elements 1 and 3. Chosen sets are violet, or orange if one lies in another one. Sets that could still be added have a green frame.',
    draw(fig) {
      const P = fig.plane(290, 162, 78, 3, 2.06, true), row = (/** @type {number} */ k) => SETS.filter((m) => size(m) === k), at = SETS.map((m) => { const r = row(size(m)); return /** @type {Pt} */ ([(r.indexOf(m) - (r.length - 1) / 2) * 0.98, 0.8 * (size(m) - 2)]); }), up = /** @type {Edge[]} */ (SETS.flatMap((a, i) => SETS.flatMap((b, j) => ((a & b) === a && size(b) === size(a) + 1 ? [[i, j]] : [])))); let F = [3];
      const change = () => { goals.update(); draw(); };
      function draw() {
        fig.clear(); const ok = loose(F), more = ok ? fits(F) : [], bad = F.filter((a) => F.some((b) => a !== b && ((a & b) === a || (a & b) === b)));
        drawGraph(P, at, up, { s: (i) => word(SETS[i]), r: (i) => (i === 15 ? 19 : 15), reach: 0.37, color: (i) => (bad.includes(SETS[i]) ? 'orange' : F.includes(SETS[i]) ? 'violet' : more.includes(SETS[i]) ? 'green' : 'mute'), on: (i) => F.includes(SETS[i]), line: () => ({ color: 'line', width: 1.5 }), tap: (i) => { F = flip(F, SETS[i]); change(); }, say: (i) => `the set ${word(SETS[i])}` });
        fig.write(290, 336, 'tap sets to choose them', mid('mute')); fig.write(290, 366, `${many(F.length, 'set')}, ${ok ? (F.length ? 'none in another one' : 'nothing chosen') : 'one lies in another'}`, { ...THICK, ...mid(ok ? 'violet' : 'orange') }); fig.write(290, 396, !ok ? 'take one of the orange sets away' : more.length ? `can still be added: ${more.length}` : 'nothing can be added', { ...THICK, ...mid(!ok ? 'orange' : more.length ? 'green' : 'mute') });
      }
      const setup = () => { F = [3]; }, now = () => (!loose(F) ? 'one of the sets lies in another one.' : fits(F).length ? `$${F.length}$ set${F.length === 1 ? '' : 's'}, and something can still be added.` : `nothing can be added, and there ${F.length === 1 ? 'is $1$ set' : `are $${F.length}$ sets`}.`), done = (/** @type {number} */ k) => loose(F) && F.length === k && !fits(F).length;
      const goals = fig.goals({
        state: () => F,
        targets: [
          { goal: 'Choose exactly two sets, such that nothing can be added.', setup, check: () => done(2) || now(), hint: 'Choose a set and the set of all other elements. Which sizes work?', why: 'One set has one element, and the other one has the remaining three. Each other set contains the first one or lies in the second one.' },
          { goal: 'Choose exactly five sets, such that nothing can be added.', setup, impossible: true, check: () => now(), why: 'If all sets have two elements, then the sixth such set can be added. If a set has one element, then the others lie among the remaining three elements, and there at most three sets are possible. If a set has three elements, look at all complements. So one gets at most four sets, or six.' },
          { goal: 'Choose exactly three sets, such that nothing can be added.', setup, check: () => done(3) || now(), hint: 'Begin with $1$ and $2$. What is left?', why: 'Two sets with one element fit together with the pair of the other two elements. The complements of these three sets are another solution. So a family that cannot grow may have half the largest size.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
  // Removing edges until no triangle is left.
  removal: {
    height: 400,
    desc: 'A graph with triangles. The reader takes edges away and puts them back. Edges in a triangle are pink, other edges are green, and edges that have been taken away are thin and dashed.',
    draw(fig) {
      const P = fig.plane(290, 146, 80, 3, 1.8, true); let set = 'book', off = /** @type {number[]} */ ([]);
      const change = () => { goals.update(); draw(); }, choose = (/** @type {string} */ k) => { set = k; off = []; }, b = fig.choice('rm-g', () => set, (/** @type {string} */ k) => { choose(k); change(); }), E = () => CLOSED[set].E.filter((_, k) => !off.includes(k)), T = () => triangles(6, E());
      function draw() {
        fig.clear(); const { E: all, at } = CLOSED[set], now = E(), t = T();
        drawGraph(P, at, all, { s: () => '', r: 9, line: ([i, j]) => (!joined(now, i, j) ? { color: 'mute', width: 1.5, dash: '3 6' } : t.some((x) => x.includes(i) && x.includes(j)) ? { color: 'pink', width: 4 } : { color: 'green', width: 4 }) });
        all.forEach(([i, j], k) => P.tap(`e${k}`, `edge ${k + 1}`, !off.includes(k), circle([(at[i][0] + at[j][0]) / 2, (at[i][1] + at[j][1]) / 2], 0.31, 16), () => { off = flip(off, k); change(); }));
        fig.write(290, 312, 'tap the middle of an edge to take it away', mid('mute')); fig.write(290, 342, `triangles: ${t.length}`, { ...THICK, ...mid(t.length ? 'pink' : 'green') }); fig.write(290, 372, `edges taken away: ${off.length}`, THICK); b();
      }
      const now = () => `$${off.length}$ edge${off.length === 1 ? ' is' : 's are'} taken away, and there ${T().length === 1 ? 'is $1$ triangle' : `are $${T().length}$ triangles`} left.`, done = (/** @type {string} */ k, /** @type {number} */ n) => set === k && !T().length && off.length <= n;
      const goals = fig.goals({
        state: () => ({ set, off }),
        targets: [
          { goal: 'First graph: destroy all triangles by taking away one edge.', setup: () => choose('book'), check: () => done('book', 1) || now(), hint: 'Which edge belongs to all triangles?', why: 'There are four triangles, but they all have an edge in common. So the number of triangles does not say how many edges we must take away.' },
          { goal: 'Second graph: destroy all triangles by taking away only three edges.', setup: () => choose('octa'), impossible: true, check: () => now(), why: 'Take every second triangle of the eight faces. These four triangles have no common edges, and each of them needs its own edge.' },
          { goal: 'Second graph: destroy all triangles by taking away four edges.', setup: () => choose('octa'), check: () => done('octa', 4) || now(), hint: 'The vertices form three opposite pairs. Take away all edges between two of these pairs.', why: 'Four triangles without common edges need four edges, and four are also enough. Each of the edges belongs to two triangles, and all eight are destroyed.' },
        ],
        onSelect: () => draw(),
      });
      draw();
    },
  },
};
