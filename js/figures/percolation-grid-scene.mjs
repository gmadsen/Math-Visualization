// ABOUTME: The pictures of the percolation page made of links that are open or closed, as data: five modes (build, couple,
// ABOUTME: circuit, dual, graph) with their clusters, crossings and circuits, goals or question, readout and SVG.
// @ts-check
//
// No DOM and no library: the build draws the static form with draw() and the
// live figure (percolation-grid.mjs) uses the same call. A point of a grid is
// numbered column + columns·row, row 0 at the top. Unit tests:
// scripts/test-percolation-grid.mjs.

/** @typedef {'build' | 'couple' | 'circuit' | 'dual' | 'graph'} Mode */
/** @typedef {[number, number]} Pt */
/** @typedef {{ a: number, b: number, across: boolean }} Link */
/**
 * @typedef {object} Net
 * @property {number} cols @property {number} rows @property {number} n  number of points
 * @property {Link[]} links
 */
/**
 * @typedef {object} State
 * @property {number} sample  which of the fixed random samples is shown
 * @property {boolean[]} open  which links are open, where the reader sets them
 * @property {boolean[]} start  the same when the goal began
 * @property {number} p  the slider: a probability, or in `graph` the mean number of links at a point
 * @property {number | null} low  couple: the least p at which the reader has seen the centre reach the edge
 * @property {number} tries @property {number} hits  dual: random patterns drawn, and how many crossed
 */

// ---------------------------------------------------------------------------
// Grids, and what is joined to what.
// ---------------------------------------------------------------------------

/** @param {number} cols @param {number} rows @param {{ sides?: boolean }} [opts]  `sides: false` leaves out the links along the left and right side @returns {Net} */
export function grid(cols, rows, { sides = true } = {}) {
  const links = /** @type {Link[]} */ ([]);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = i + cols * j;
    if (i + 1 < cols) links.push({ a, b: a + 1, across: true });
    if (j + 1 < rows && (sides || (i > 0 && i < cols - 1))) links.push({ a, b: a + cols, across: false });
  }
  return { cols, rows, n: cols * rows, links };
}
/** Random numbers in [0, 1) that are the same on every visit (mulberry32). @param {number} seed */
export function random(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** The number of the cluster each point is in. @param {Net} net @param {(link: number) => boolean} open @returns {number[]} */
export function clusters(net, open) {
  const root = Array.from({ length: net.n }, (_, i) => i);
  const find = (/** @type {number} */ x) => { while (root[x] !== x) { root[x] = root[root[x]]; x = root[x]; } return x; };
  net.links.forEach(({ a, b }, e) => { if (open(e)) root[find(a)] = find(b); });
  return root.map((_, i) => find(i));
}
/** @param {Net} net */
const leftSide = (net) => Array.from({ length: net.rows }, (_, j) => net.cols * j);
/** @param {Net} net */
const rightSide = (net) => leftSide(net).map((v) => v + net.cols - 1);
/** @param {Net} net */
const topSide = (net) => Array.from({ length: net.cols }, (_, i) => i);
/** @param {Net} net */
const bottomSide = (net) => topSide(net).map((v) => v + net.cols * (net.rows - 1));
/** The clusters that touch both sets of points. @param {number[]} of @param {number[]} from @param {number[]} to */
export const joining = (of, from, to) => [...new Set(from.map((v) => of[v]))].filter((c) => to.some((v) => of[v] === c));
/** The clusters that cross from left to right. @param {Net} net @param {number[]} of */
export const acrossClusters = (net, of) => joining(of, leftSide(net), rightSide(net));
/** The clusters that cross from top to bottom. @param {Net} net @param {number[]} of */
export const downClusters = (net, of) => joining(of, topSide(net), bottomSide(net));

/**
 * The cheapest way from a set of nodes to another, where a step costs 0 or 1.
 * @param {number} n @param {{ to: number, link: number, cost: 0 | 1 }[][]} steps @param {number[]} from @param {(v: number) => boolean} goal
 * @returns {{ cost: number, links: number[], nodes: number[] } | null}
 */
export function cheapest(n, steps, from, goal) {
  const dist = Array(n).fill(Infinity), far = Array(n).fill(Infinity), via = /** @type {([number, number] | null)[]} */ (Array(n).fill(null)), queue = [...from], done = new Set();
  for (const v of from) { dist[v] = 0; far[v] = 0; }
  while (queue.length) {
    // The nearest by cost, then by length, so that a drawn path is a short one.
    let k = 0;
    for (let i = 1; i < queue.length; i++) if (dist[queue[i]] < dist[queue[k]] || (dist[queue[i]] === dist[queue[k]] && far[queue[i]] < far[queue[k]])) k = i;
    const v = queue.splice(k, 1)[0];
    if (done.has(v)) continue;
    done.add(v);
    if (goal(v)) {
      const links = [], nodes = [v];
      for (let at = v, s = via[at]; s; s = via[at]) { links.push(s[1]); at = s[0]; nodes.push(at); }
      return { cost: dist[v], links: links.reverse(), nodes: nodes.reverse() };
    }
    for (const { to, link, cost } of steps[v]) {
      const d = dist[v] + cost;
      if (d < dist[to] || (d === dist[to] && far[v] + 1 < far[to])) { dist[to] = d; far[to] = far[v] + 1; via[to] = [v, link]; queue.push(to); }
    }
  }
  return null;
}
/** The way from left to right that needs the fewest closed links opened. @param {Net} net @param {boolean[]} open */
export function openCrossing(net, open) {
  const steps = /** @type {{ to: number, link: number, cost: 0 | 1 }[][]} */ (Array.from({ length: net.n }, () => []));
  net.links.forEach(({ a, b }, e) => { const cost = open[e] ? 0 : 1; steps[a].push({ to: b, link: e, cost }); steps[b].push({ to: a, link: e, cost }); });
  const right = new Set(rightSide(net));
  return /** @type {{ cost: number, links: number[], nodes: number[] }} */ (cheapest(net.n, steps, leftSide(net), (v) => right.has(v)));
}
/**
 * The way from top to bottom between the points that crosses the fewest open
 * links. Its nodes are the squares of the grid, with a row above and one below.
 * @param {Net} net @param {boolean[]} open
 */
export function closedCrossing(net, open) {
  const w = net.cols - 1, h = net.rows + 1, at = (/** @type {number} */ i, /** @type {number} */ j) => i + w * (j + 1);
  const steps = /** @type {{ to: number, link: number, cost: 0 | 1 }[][]} */ (Array.from({ length: w * h }, () => []));
  net.links.forEach(({ a, across }, e) => {
    const i = a % net.cols, j = Math.floor(a / net.cols), cost = open[e] ? 1 : 0;
    if (!across && (i === 0 || i === net.cols - 1)) return;
    const u = across ? at(i, j - 1) : at(i - 1, j), v = at(i, j);
    steps[u].push({ to: v, link: e, cost }); steps[v].push({ to: u, link: e, cost });
  });
  return /** @type {{ cost: number, links: number[], nodes: number[] }} */ (cheapest(w * h, steps, Array.from({ length: w }, (_, i) => i), (v) => v >= w * (h - 1)));
}

/** The point in the middle. @param {Net} net */
export const centre = (net) => ((net.cols - 1) / 2) + net.cols * ((net.rows - 1) / 2);
/** @param {Net} net @param {number} v */
const onEdge = (net, v) => { const i = v % net.cols, j = Math.floor(v / net.cols); return i === 0 || j === 0 || i === net.cols - 1 || j === net.rows - 1; };
/** Whether the cluster of the centre comes to the edge of the box. @param {Net} net @param {number[]} of */
export const reaches = (net, of) => of.some((c, v) => c === of[centre(net)] && onEdge(net, v));
/**
 * The links between the cluster of the centre and what lies outside it: they
 * are closed, and their dual links form one closed circuit round the centre.
 * Null if the cluster comes to the edge. Holes in the cluster do not count.
 * @param {Net} net @param {number[]} of @returns {number[] | null}
 */
export function circuit(net, of) {
  if (reaches(net, of)) return null;
  const inside = of.map((c) => c === of[centre(net)]), out = of.map((_, v) => onEdge(net, v)), queue = out.flatMap((o, v) => (o ? [v] : []));
  const next = /** @type {number[][]} */ (Array.from({ length: net.n }, () => []));
  for (const { a, b } of net.links) { next[a].push(b); next[b].push(a); }
  while (queue.length) for (const v of next[/** @type {number} */ (queue.pop())]) if (!inside[v] && !out[v]) { out[v] = true; queue.push(v); }
  return net.links.flatMap(({ a, b }, e) => ((inside[a] && out[b]) || (inside[b] && out[a]) ? [e] : []));
}

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

export const POINTS = 60;
/** @type {Record<Exclude<Mode, 'graph'>, Net>} */
export const NETS = { build: grid(7, 5), couple: grid(23, 15), circuit: grid(9, 9), dual: grid(5, 4, { sides: false }) };
/** The samples the "new sample" button goes through: in each one every goal can be met. @type {{ couple: number[], graph: number[] }} */
export const SAMPLES = { couple: [25, 100, 205, 299, 355, 393], graph: [9, 19, 28, 49, 86, 100] };
/** Random patterns the goals of the click-to-open modes begin with: seed and probability. */
const FIRST = { cross: [1, 0.4], cut: [14, 0.6], round: [227, 0.55], dual: [4, 0.5] };
/** @param {Net} net @param {number[]} spec */
export const pattern = (net, [seed, p]) => { const r = random(seed); return net.links.map(() => r() < p); };
/** @type {Partial<Record<Mode, { label: string, min: number, max: number, step: number }>>} */
export const SLIDER = { couple: { label: 'probability $p$', min: 0, max: 1, step: 0.01 }, graph: { label: 'mean number of links $c$', min: 0, max: 3, step: 0.05 } };

/** @param {Mode} mode @returns {State} */
export function opening(mode) {
  const open = mode === 'build' ? pattern(NETS.build, FIRST.cross) : mode === 'circuit' ? pattern(NETS.circuit, FIRST.round) : mode === 'dual' ? pattern(NETS.dual, FIRST.dual) : [];
  return { sample: 0, open, start: open, p: mode === 'graph' ? 0.5 : 0.3, low: null, tries: 0, hits: 0 };
}
/** @param {State} s @param {boolean[]} open @returns {State} */
export const begin = (s, open) => ({ ...s, open, start: open });
/** @param {State} s @param {number} e @returns {State} */
export const toggled = (s, e) => ({ ...s, open: s.open.map((o, i) => (i === e ? !o : o)) });
/** How many links differ from the pattern the goal began with. @param {State} s */
export const changes = (s) => s.open.filter((o, e) => o !== s.start[e]).length;

/** The random heights of a sample: a link is open when its height is below p. @type {Map<string, number[]>} */
const heights = new Map();
/** @param {'couple' | 'graph'} mode @param {number} sample */
export function levels(mode, sample) {
  const key = `${mode}${sample}`;
  let h = heights.get(key);
  if (!h) {
    const r = random(SAMPLES[mode][sample]);
    h = Array.from({ length: mode === 'couple' ? NETS.couple.links.length : (POINTS * (POINTS - 1)) / 2 }, r);
    heights.set(key, h);
  }
  return h;
}
/** @type {Map<string, { of: number[], joined: boolean, across: number[] }>} */
const boxes = new Map();
/** The box of `couple` at p. @param {{ sample: number, p: number }} s */
export function box({ sample, p }) {
  const key = `${sample}/${p}`;
  let b = boxes.get(key);
  if (!b) {
    const h = levels('couple', sample), of = clusters(NETS.couple, (e) => h[e] < p);
    b = { of, joined: reaches(NETS.couple, of), across: acrossClusters(NETS.couple, of) };
    boxes.set(key, b);
  }
  return b;
}
/** Every pair of the POINTS points. */
const PAIRS = /** @type {Net} */ ({ cols: 0, rows: 0, n: POINTS, links: Array.from({ length: POINTS }, (_, a) => Array.from({ length: POINTS - 1 - a }, (_, k) => ({ a, b: a + 1 + k, across: false }))).flat() });
/** The random graph of `graph`: its links and its clusters, largest first. @param {{ sample: number, p: number }} s */
export function graph({ sample, p }) {
  const h = levels('graph', sample), open = PAIRS.links.map((_, e) => h[e] < p / POINTS), of = clusters(PAIRS, (e) => open[e]);
  const size = new Map();
  for (const c of of) size.set(c, (size.get(c) ?? 0) + 1);
  const order = [...size].sort((x, y) => y[1] - x[1]);
  return { links: PAIRS.links.filter((_, e) => open[e]), of, order, sizes: order.map((x) => x[1]) };
}

/** After a change of slider or sample. @param {Mode} mode @param {State} s @returns {State} */
export function settled(mode, s) {
  if (mode !== 'couple') return s;
  return box(s).joined ? { ...s, low: Math.min(s.low ?? 1, s.p) } : s;
}
/** The state with the slider at p. @param {Mode} mode @param {State} s @param {number} p */
export const slid = (mode, s, p) => settled(mode, { ...s, p });
/** The next sample. @param {Mode} mode @param {State} s */
export const resampled = (mode, s) => settled(mode, { ...s, low: null, sample: (s.sample + 1) % SAMPLES[/** @type {'couple' | 'graph'} */ (mode)].length });
/** A pattern of `dual` with every link open with probability 1/2, counted. @param {State} s @param {() => number} rnd @returns {State} */
export function drawn(s, rnd) {
  const open = NETS.dual.links.map(() => rnd() < 0.5);
  return { ...s, open, start: open, tries: s.tries + 1, hits: s.hits + (openCrossing(NETS.dual, open).cost === 0 ? 1 : 0) };
}

// ---------------------------------------------------------------------------
// Goals: a check returns true, or one sentence saying what is still wrong.
// ---------------------------------------------------------------------------

const many = (/** @type {number} */ n, /** @type {string} */ one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
const two = (/** @type {number} */ p) => p.toFixed(2);
/** @param {boolean[]} open */
const buildState = (open) => { const of = clusters(NETS.build, (e) => open[e]); return { of, across: acrossClusters(NETS.build, of), down: downClusters(NETS.build, of) }; };
const CROSS = pattern(NETS.build, FIRST.cross), CUT = pattern(NETS.build, FIRST.cut), ROUND = pattern(NETS.circuit, FIRST.round);
/** The least numbers of changes that meet the goals below. */
export const LEAST = { cross: openCrossing(NETS.build, CROSS).cost, cut: closedCrossing(NETS.build, CUT).cost, round: 2 };
/** Which links the reader sets when a goal begins. @type {Partial<Record<Mode, boolean[][]>>} */
export const STARTS = { build: [CROSS, CUT, CROSS], circuit: [ROUND, ROUND, ROUND] };

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Partial<Record<Mode, Goal[]>>} */
export const GOALS = {
  build: [
    {
      goal: `Change at most $${LEAST.cross}$ links, so that an open path runs from the left side to the right side.`,
      check: (s) => (changes(s) > LEAST.cross ? `you have changed ${many(changes(s), 'link')}.` : buildState(s.open).across.length ? true : 'no open path crosses the box.'),
      why: 'A few links in the right places join clusters that were already large.',
      hint: 'Look for a gap where one link joins two large clusters.',
    },
    {
      goal: `More links are open now. Change at most $${LEAST.cut}$, so that no open path runs from left to right.`,
      check: (s) => (changes(s) > LEAST.cut ? `you have changed ${many(changes(s), 'link')}.` : buildState(s.open).across.length ? 'an open path still crosses.' : true),
      why: 'The links that are closed now can be crossed by a curve from top to bottom that touches no open link. Section 6 turns this into a theorem.',
      hint: 'Look for a way from top to bottom between the points that crosses few open links.',
    },
    {
      goal: 'Open and close what you like. Make one cluster that joins left and right, and a different one that joins top and bottom.',
      impossible: true,
      check: (s) => { const b = buildState(s.open); return !b.across.length ? 'no cluster joins left and right.' : !b.down.length ? 'no cluster joins top and bottom.' : 'it is the same cluster.'; },
      why: 'In the plane a path from left to right meets every path from top to bottom. The links of this grid cross only at points, so the two paths share a point.',
    },
  ],
  couple: [
    {
      goal: 'Find the smallest $p$ on the slider at which the centre is joined to the edge of the box.',
      check: (s) => (!box(s).joined ? 'the cluster of the centre stops inside the box.' : box({ ...s, p: +(s.p - 0.01).toFixed(2) }).joined ? 'a smaller $p$ will do.' : true),
      why: 'Between two steps of the slider a few links opened, and one of them made the connection. The value depends on the sample: try another.',
    },
    {
      goal: 'Find a $p$ at which some cluster crosses from left to right, but the centre is not in it.',
      check: (s) => { const b = box(s); return !b.across.length ? 'no cluster crosses.' : b.across.includes(b.of[centre(NETS.couple)]) ? 'the centre is in the cluster that crosses.' : true; },
      why: 'A large cluster can exist and miss the centre. That is why we shall keep two probabilities apart: that there is an infinite cluster, and that a given point is in one.',
      hint: 'Look just above the value of $p$ at which the first cluster crosses.',
    },
    {
      goal: 'Raise $p$ so that the centre loses its connection to the edge.',
      impossible: true,
      check: (s) => (s.low === null ? 'raise $p$ until the centre is joined to the edge.' : box(s).joined ? `the centre is still joined to the edge at $p=${two(s.p)}$.` : `at $p=${two(s.p)}$ it is not joined, but it was joined at $p=${two(s.low)}$, and that is no smaller.`),
      why: 'Raising $p$ opens links and closes none. A path that was open stays open.',
    },
  ],
  circuit: [
    {
      goal: `Change at most $${LEAST.round}$ links, so that the cluster of the centre no longer comes to the edge of the box.`,
      check: (s) => (changes(s) > LEAST.round ? `you have changed ${many(changes(s), 'link')}.` : round(s) ? true : 'the cluster of the centre comes to the edge of the box.'),
      why: 'As soon as the cluster is cut off, a circuit of closed links runs round it. There is one round every finite cluster.',
      hint: 'Look for a narrow place in the cluster, away from the centre.',
    },
    {
      goal: 'Change what you like, so that the circuit has exactly $10$ links.',
      check: (s) => { const c = round(s); return !c ? 'there is no circuit.' : c.length === 10 ? true : `the circuit has $${c.length}$ links.`; },
      why: 'A circuit of $10$ links surrounds between $4$ and $6$ points. Its length says how many links must be closed at once.',
      hint: 'A cluster of $2$ points has a circuit of $6$ links.',
    },
    {
      goal: 'Make a circuit with exactly $9$ links.',
      impossible: true,
      check: (s) => { const c = round(s); return !c ? 'there is no circuit.' : `the circuit has $${c.length}$ links.`; },
      why: 'A closed walk on the dual grid takes as many steps to the left as to the right, and as many up as down. So its length is even.',
    },
  ],
};
/** @param {State} s */
export const round = (s) => circuit(NETS.circuit, clusters(NETS.circuit, (e) => s.open[e]));

// ---------------------------------------------------------------------------
// What is true now.
// ---------------------------------------------------------------------------

/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  const count = (/** @type {number} */ c, /** @type {number[]} */ of) => of.filter((x) => x === c).length;
  if (mode === 'build') {
    const b = buildState(s.open), open = s.open.filter(Boolean).length;
    return `${open} of ${s.open.length} links are open. ${b.across.length ? 'A cluster crosses from left to right.' : 'No cluster crosses from left to right.'} Changed: ${changes(s)}.`;
  }
  if (mode === 'couple') {
    const b = box(s), size = count(b.of[centre(NETS.couple)], b.of);
    return `$p=${two(s.p)}$. The centre is joined to ${many(size - 1, 'other point')}${b.joined ? ' and to the edge of the box' : ''}. ${b.across.length ? 'A cluster crosses from left to right.' : 'No cluster crosses.'}`;
  }
  if (mode === 'circuit') {
    const of = clusters(NETS.circuit, (e) => s.open[e]), c = circuit(NETS.circuit, of), size = count(of[centre(NETS.circuit)], of);
    return c ? `The cluster of the centre has ${many(size, 'point')}, and a circuit of $${c.length}$ closed links runs round it. Changed: ${changes(s)}.` : `The cluster of the centre comes to the edge. There is no closed circuit round it. Changed: ${changes(s)}.`;
  }
  if (mode === 'dual') {
    const crossed = openCrossing(NETS.dual, s.open).cost === 0;
    return `${crossed ? 'Open path from left to right: yes. Dual path from top to bottom: no.' : 'Open path from left to right: no. Dual path from top to bottom: yes.'}${s.tries ? ` Random patterns: ${s.hits} of ${s.tries} had an open path across.` : ''}`;
  }
  const g = graph(s);
  return `${POINTS} points, ${many(g.links.length, 'link')}, $c=${two(s.p)}$. The largest cluster has ${many(g.sizes[0], 'point')}, the second ${many(g.sizes[1] ?? 0, 'point')}.`;
}

// ---------------------------------------------------------------------------
// The picture, in units of the drawing: neighbours in a grid are STEP apart.
// ---------------------------------------------------------------------------

export const STEP = 40;
const MARGIN = 26;
/** @param {Mode} mode @returns {[number, number]} */
export function sizeOf(mode) {
  if (mode === 'graph') return [760, 440];
  const { cols, rows } = NETS[mode];
  return [(cols - 1) * STEP + 2 * MARGIN, (rows - 1) * STEP + 2 * MARGIN];
}
/** The places of the points of `graph`: a loose grid, so that no two are close. @type {Pt[]} */
export const PLACES = (() => {
  const r = random(7);
  return Array.from({ length: POINTS }, (_, v) => /** @type {Pt} */ ([48 + 73.5 * (v % 10) + 40 * (r() - 0.5), 48 + 69 * Math.floor(v / 10) + 40 * (r() - 0.5)]));
})();
/** @param {Mode} mode @param {number} v @returns {Pt} */
export function place(mode, v) {
  if (mode === 'graph') return PLACES[v];
  const { cols } = NETS[mode];
  return [MARGIN + STEP * (v % cols), MARGIN + STEP * Math.floor(v / cols)];
}
/** The middle of a link. @param {Mode} mode @param {number} e @returns {Pt} */
export function middle(mode, e) {
  const { a, b } = NETS[/** @type {'build'} */ (mode)].links[e], p = place(mode, a), q = place(mode, b);
  return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
}
/** The dual link that crosses link e. @param {Mode} mode @param {number} e @returns {[Pt, Pt]} */
function crossing(mode, e) {
  const [x, y] = middle(mode, e), r = STEP / 2;
  return NETS[/** @type {'build'} */ (mode)].links[e].across ? [[x, y - r], [x, y + r]] : [[x - r, y], [x + r, y]];
}
/** The link nearest to `e` in a direction, for the arrow keys. @param {Mode} mode @param {number} e @param {number} dx @param {number} dy */
export function neighbour(mode, e, dx, dy) {
  const [x, y] = middle(mode, e);
  let best = e, least = Infinity;
  NETS[/** @type {'build'} */ (mode)].links.forEach((_, k) => {
    const [u, v] = middle(mode, k), along = (u - x) * dx + (v - y) * dy, off = Math.abs((u - x) * dy) + Math.abs((v - y) * dx);
    // Left and right stay in a row of links; up and down go to the next row, half a step away.
    const cost = along + (dy ? 0.5 : 2) * off;
    if (along > 1 && cost < least) { least = cost; best = k; }
  });
  return best;
}
/** @param {Mode} mode @param {State} s @param {number} e */
export function describe(mode, s, e) {
  const net = NETS[/** @type {'build'} */ (mode)], { a, across } = net.links[e];
  return `Link from column ${(a % net.cols) + 1}, row ${Math.floor(a / net.cols) + 1}, ${across ? 'to the right' : 'down'}: ${s.open[e] ? 'open' : 'closed'}`;
}

const seg = (/** @type {Pt} */ p, /** @type {Pt} */ q) => `M${p.map((v) => +v.toFixed(1)).join(' ')}L${q.map((v) => +v.toFixed(1)).join(' ')}`;
/** @param {string} d @param {string} color @param {number} width @param {string} [more] */
const stroke = (d, color, width, more = '') => (d ? `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"${more}/>` : '');
/** @param {Pt[]} ps @param {number} r @param {string} fill */
const discs = (ps, r, fill) => ps.map(([x, y]) => `<circle cx="${+x.toFixed(1)}" cy="${+y.toFixed(1)}" r="${r}" fill="${fill}"/>`).join('');
const OPEN = 'color-mix(in srgb, var(--ink) 62%, var(--panel))', FAINT = 'color-mix(in srgb, var(--mute) 45%, var(--panel))';

/**
 * The inside of the figure's SVG. `focus` is the link the Tab key comes to;
 * null leaves the links without buttons (the static form).
 * @param {Mode} mode @param {State} s @param {number | null} [focus]
 */
export function draw(mode, s, focus = null) {
  if (mode === 'graph') return drawGraph(s);
  const net = NETS[mode], at = (/** @type {number} */ v) => place(mode, v);
  const open = mode === 'couple' ? levels('couple', s.sample).map((h) => h < s.p) : s.open;
  const of = mode === 'couple' ? box(s).of : clusters(net, (e) => open[e]);
  const path = (/** @type {(e: number) => boolean} */ keep) => net.links.map(({ a, b }, e) => (keep(e) ? seg(at(a), at(b)) : '')).join('');
  const all = Array.from({ length: net.n }, (_, v) => v), [w, h] = sizeOf(mode), out = /** @type {string[]} */ ([]);
  const wide = mode === 'couple' ? 7 : 6, r = mode === 'couple' ? 3.5 : 5;
  if (mode === 'dual') {
    const bar = (/** @type {Pt} */ a, /** @type {Pt} */ b, /** @type {string} */ c) => stroke(seg(a, b), c, 5);
    out.push(bar([MARGIN, MARGIN], [MARGIN, h - MARGIN], 'var(--yellow)'), bar([w - MARGIN, MARGIN], [w - MARGIN, h - MARGIN], 'var(--yellow)'));
    const y0 = MARGIN - STEP / 2, x0 = MARGIN + STEP / 2;
    out.push(bar([x0, y0], [w - x0, y0], 'var(--pink)'), bar([x0, h - y0], [w - x0, h - y0], 'var(--pink)'));
    const across = openCrossing(net, open), down = closedCrossing(net, open);
    const win = new Set(across.cost === 0 ? across.links : down.links), dual = (/** @type {(e: number) => boolean} */ keep) => net.links.map((_, e) => (keep(e) ? seg(...crossing(mode, e)) : '')).join('');
    const soft = (/** @type {string} */ c) => `color-mix(in srgb, var(--${c}) 50%, var(--panel))`;
    out.push(stroke(dual((e) => !open[e] && !win.has(e)), soft('pink'), 3.5, ' stroke-dasharray="1 8"'), stroke(path((e) => open[e] && !win.has(e)), soft('yellow'), 4));
    out.push(stroke(path((e) => open[e] && win.has(e)), 'var(--yellow)', 8), stroke(dual((e) => !open[e] && win.has(e)), 'var(--pink)', 7, ' stroke-dasharray="1 10"'));
    out.push(discs(all.map(at), r, 'var(--ink)'));
    out.push(discs(Array.from({ length: (net.cols - 1) * (net.rows + 1) }, (_, k) => /** @type {Pt} */ ([x0 + STEP * (k % (net.cols - 1)), y0 + STEP * Math.floor(k / (net.cols - 1))])), 3, 'var(--pink)'));
  } else {
    const c = centre(net), marked = mode === 'build' ? acrossClusters(net, of) : [of[c]];
    const hot = (/** @type {number} */ v) => marked.includes(of[v]), second = mode === 'couple' ? box(s).across.filter((x) => x !== of[c]) : [];
    if (mode !== 'couple') out.push(stroke(path((e) => !open[e]), FAINT, 1.5, ' stroke-dasharray="3 5"'));
    else out.push(`<rect x="${MARGIN}" y="${MARGIN}" width="${w - 2 * MARGIN}" height="${h - 2 * MARGIN}" fill="none" stroke="var(--line)" stroke-width="2"/>`);
    out.push(stroke(path((e) => open[e] && !hot(net.links[e].a) && !second.includes(of[net.links[e].a])), OPEN, mode === 'couple' ? 4 : wide));
    out.push(stroke(path((e) => open[e] && second.includes(of[net.links[e].a])), 'var(--blue)', wide));
    out.push(stroke(path((e) => open[e] && hot(net.links[e].a)), 'var(--yellow)', wide + 1));
    const ring = mode === 'circuit' ? circuit(net, of) : null;
    if (ring) out.push(stroke(ring.map((e) => seg(...crossing(mode, e))).join(''), 'var(--pink)', 5));
    if (mode !== 'couple') out.push(discs(all.filter((v) => !hot(v)).map(at), r, OPEN), discs(all.filter(hot).map(at), r + 1, 'var(--yellow)'));
    if (mode !== 'build') { const [x, y] = at(c); out.push(`<circle cx="${x}" cy="${y}" r="10" fill="var(--panel)" stroke="var(--yellow)" stroke-width="5"/>`); }
  }
  if (focus !== null) {
    out.push(net.links.map(({ a, b }, e) => `<g role="button" class="mv-link" data-link="${e}" tabindex="${e === focus ? 0 : -1}" aria-pressed="${open[e]}" aria-label="${describe(mode, s, e)}">${pad(at(a), at(b))}</g>`).join(''));
  }
  return out.join('');
}
/** The middle part of a link, as wide as a finger: what a press must hit. @param {Pt} p @param {Pt} q */
function pad(p, q) {
  const long = STEP * 0.8, thick = 22, x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2, [w, h] = p[1] === q[1] ? [long, thick] : [thick, long];
  return `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${thick / 2}"/>`;
}

/** @param {State} s */
function drawGraph(s) {
  const g = graph(s), first = g.order[0][0], second = g.order[1] && g.order[1][1] > 1 ? g.order[1][0] : -1;
  const color = (/** @type {number} */ v) => (g.of[v] === first ? 'var(--yellow)' : g.of[v] === second ? 'var(--blue)' : OPEN);
  const part = (/** @type {string} */ c) => g.links.filter((l) => color(l.a) === c).map((l) => seg(PLACES[l.a], PLACES[l.b])).join('');
  return [stroke(part(OPEN), OPEN, 2), stroke(part('var(--blue)'), 'var(--blue)', 2.5), stroke(part('var(--yellow)'), 'var(--yellow)', 2.5),
    ...PLACES.map(([x, y], v) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="8" fill="${color(v)}" stroke="var(--panel)" stroke-width="1.5"/>`)].join('');
}
