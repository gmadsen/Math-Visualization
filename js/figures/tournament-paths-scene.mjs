// ABOUTME: The mathematics and the tournament picture of the tournament-paths figure, with no DOM and no library:
// ABOUTME: random tournaments, their Hamilton path counts, and the SVG the static form and the live figure both show.
// @ts-check

/** @typedef {{ n: number, beats: boolean[][], count: number, path: number[] }} Tournament */

export const N_MIN = 3, N_MAX = 8, SIZE = 330;

/** The largest Hamilton path count of a tournament on n vertices (OEIS A038375). @type {Record<number, number>} */
export const MOST = { 3: 3, 4: 5, 5: 15, 6: 45, 7: 189, 8: 661 };

/** The mean count over all tournaments on n vertices, n!/2^(n−1). @param {number} n */
export function meanCount(n) {
  let v = 1;
  for (let i = 2; i <= n; i++) v *= i / 2;
  return v;
}

/**
 * The tournament on n vertices whose edge i → j or j → i (i < j, in order)
 * is chosen by successive calls of `coin`, with its Hamilton paths counted.
 * @param {number} n @param {() => boolean} coin @returns {Tournament}
 */
export function tournament(n, coin) {
  const beats = Array.from({ length: n }, () => Array(n).fill(false));
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (coin()) beats[i][j] = true; else beats[j][i] = true;
  // ways[s][v]: directed paths that visit exactly the set s and end at v
  const full = (1 << n) - 1, ways = Array.from({ length: full + 1 }, () => Array(n).fill(0));
  for (let v = 0; v < n; v++) ways[1 << v][v] = 1;
  for (let s = 1; s <= full; s++) for (let v = 0; v < n; v++) if (ways[s][v]) for (let w = 0; w < n; w++) {
    if (!((s >> w) & 1) && beats[v][w]) ways[s | (1 << w)][w] += ways[s][v];
  }
  // One path, walked back from the full set (Rédei: there is always one).
  let s = full, v = ways[s].findIndex((c) => c > 0);
  const path = [v];
  while (s !== 1 << v) {
    const rest = s ^ (1 << v), last = v;
    v = ways[rest].findIndex((c, u) => c > 0 && beats[u][last]);
    path.unshift(v);
    s = rest;
  }
  return { n, beats, count: ways[full].reduce((a, b) => a + b, 0), path };
}

/** The tournament the figure opens on, still or live. */
export const START = (() => {
  const coins = [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1];
  return tournament(6, () => coins.shift() === 1);
})();

/** The picture of a tournament: its vertices on a circle, one Hamilton path in yellow. @param {Tournament} t @param {string} id */
export function tournamentSvg({ n, beats, count, path }, id) {
  const c = SIZE / 2, r = 120;
  const at = Array.from({ length: n }, (_, k) => [c + r * Math.sin((2 * Math.PI * k) / n), 150 - r * Math.cos((2 * Math.PI * k) / n)]);
  const step = new Set(path.slice(1).map((v, i) => `${path[i]}>${v}`));
  const arrow = (/** @type {number} */ i, /** @type {number} */ j, /** @type {boolean} */ on) => {
    const [dx, dy] = [at[j][0] - at[i][0], at[j][1] - at[i][1]], d = Math.hypot(dx, dy), a = 16 / d, b = 1 - 18 / d;
    const p = (/** @type {number} */ s) => `${(at[i][0] + s * dx).toFixed(1)} ${(at[i][1] + s * dy).toFixed(1)}`;
    return `<path d="M${p(a)}L${p(b)}" stroke="var(--${on ? 'yellow' : 'mute'})" stroke-width="${on ? 2.8 : 1}" marker-end="url(#${id}-${on ? 'path' : 'edge'})"/>`;
  };
  const edges = [[], []];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (beats[i][j]) {
    const on = step.has(`${i}>${j}`);
    /** @type {string[]} */ (edges[on ? 1 : 0]).push(arrow(i, j, on));
  }
  const marker = (/** @type {string} */ name, /** @type {string} */ hue, /** @type {number} */ px) => `<marker id="${id}-${name}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="${px}" markerHeight="${px}" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--${hue})"/></marker>`;
  return `<svg viewBox="0 0 ${SIZE} 312" width="${SIZE}" height="312" role="img"><title>A tournament on ${n} vertices with ${count} Hamilton path${count === 1 ? '' : 's'}, one of them marked: ${path.map((v) => v + 1).join(', ')}</title>`
    + `<defs>${marker('edge', 'mute', 9)}${marker('path', 'yellow', 12)}</defs>${edges.flat().join('')}`
    + at.map(([x, y], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="14" fill="var(--panel2)" stroke="var(--violet)" stroke-width="1.6"/><text x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}" text-anchor="middle" font-size="13" font-weight="700">${i + 1}</text>`).join('')
    + `<text x="${c}" y="304" text-anchor="middle" font-size="13" fill="var(--yellow)">yellow: ${count === 1 ? 'its only Hamilton path' : `one of its ${count} Hamilton paths`}</text></svg>`;
}

/**
 * The bins of the counts on n vertices: edges 0, w, 2w, … past the largest
 * count, w even, so an odd count (they all are, by Rédei) is never on an edge.
 * @param {number} n
 */
export function binEdges(n) {
  const w = 2 * Math.ceil((MOST[n] + 1) / 2 / 34), k = Math.ceil((MOST[n] + 1) / w);
  return Array.from({ length: k + 1 }, (_, i) => i * w);
}

/** @param {Tournament} t @param {{ total: number, reached: number, best: number }} s */
export function readoutTeX(t, { total, reached, best }) {
  return `This tournament has $X = ${t.count}$. Of ${total} drawn, ${reached} reached the mean $n!/2^{n-1} = ${meanCount(t.n)}$; the best has $${best}$.`;
}
