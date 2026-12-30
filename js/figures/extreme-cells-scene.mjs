// ABOUTME: The boards of the extreme value theory page as data: two modes (records, clusters) with what each press does, the
// ABOUTME: goals, the readout and the SVG picture.
// @ts-check
//
// No DOM and no library: the build draws the static form with draw() and the
// live figure (extreme-cells.mjs) uses the same call. Unit tests:
// scripts/test-extreme-cells.mjs.

/** @typedef {'records' | 'clusters'} Mode */
/**
 * @typedef {object} State
 * @property {number[]} Q  records: the values 1 to 6 in the order of the years
 * @property {boolean[]} Z  clusters: whether a storm begins on day 1, …, 11
 */

// ---------------------------------------------------------------------------
// records: a value is a record if it is larger than all before it.
// ---------------------------------------------------------------------------

/** The places of the records, counted from 0. @param {number[]} Q */
export const records = (Q) => Q.flatMap((v, i) => (Q.slice(0, i).every((u) => u < v) ? [i] : []));

// ---------------------------------------------------------------------------
// clusters: each storm keeps the water high on its day and on the next one.
// ---------------------------------------------------------------------------

export const DAYS = 12, MOST = 4;
/** Whether the water is high, for each day. @param {boolean[]} Z */
export const high = (Z) => Array.from({ length: DAYS }, (_, d) => !!Z[d] || !!Z[d - 1]);
/** The lengths of the clusters: the runs of days with high water. @param {boolean[]} Z */
export const clusters = (Z) => high(Z).map((v) => (v ? 'x' : ' ')).join('').split(/ +/).filter(Boolean).map((r) => r.length);

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @param {Mode} [_mode] @returns {State} */
export const opening = (_mode) => ({ Q: [2, 4, 1, 3, 6, 5], Z: Array.from({ length: DAYS - 1 }, (_, d) => d === 1 || d === 6) });
/** @param {Mode} mode @returns {[number, number]} */
export const sizeOf = (mode) => [480, mode === 'records' ? 214 : 196];
const count = (/** @type {State} */ s) => s.Z.filter(Boolean).length;
const days = (/** @type {State} */ s) => high(s.Z).filter(Boolean).length;
/** The buttons there are now. @param {Mode} mode @param {State} s @returns {number[]} */
export const buttons = (mode, s) => (mode === 'records' ? s.Q.map((_, i) => i) : s.Z.flatMap((v, i) => (v || count(s) < MOST ? [i] : [])));
/** The state after button k. @param {Mode} mode @param {State} s @param {number} k @returns {State} */
export function pressed(mode, s, k) {
  if (!buttons(mode, s).includes(k)) return s;
  if (mode === 'clusters') return { ...s, Z: s.Z.map((v, i) => (i === k ? !v : v)) };
  const i = Math.min(k, s.Q.length - 2), Q = [...s.Q];
  [Q[i], Q[i + 1]] = [Q[i + 1], Q[i]];
  return { ...s, Q };
}
/** The button next to k in a direction, or k itself at the end. @param {Mode} mode @param {number} k @param {number} dx @param {number} dy @param {State} s */
export function neighbour(mode, k, dx, dy, s) {
  const list = buttons(mode, s), i = list.indexOf(k) + dx + dy;
  return list[Math.min(list.length - 1, Math.max(0, i))];
}
/** @param {Mode} mode @param {State} s @param {number} k */
export const settle = (mode, s, k) => { const list = buttons(mode, s); return list.includes(k) ? k : list.filter((j) => j < k).pop() ?? list[0] ?? -1; };

const some = (/** @type {number} */ n, /** @type {string} */ word) => `$${n}$ ${word}${n === 1 ? '' : 's'}`;
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'records') { const r = records(s.Q); return `There ${r.length === 1 ? 'is' : 'are'} ${some(r.length, 'record')}: in ${r.length === 1 ? 'year' : 'the years'} ${r.map((i) => `$${i + 1}$`).join(', ')}.`; }
  const c = clusters(s.Z);
  return `Storms: $${count(s)}$. The water is high on ${some(days(s), 'day')}, in ${some(c.length, 'cluster')}.${c.length ? ` The mean length of a cluster is $${(days(s) / c.length).toFixed(1)}$ days.` : ''}`;
}
/** What a button is, for a screen reader. @param {Mode} mode @param {State} s @param {number} k */
export const describe = (mode, s, k) => (mode === 'clusters' ? `day ${k + 1}: ${s.Z[k] ? 'a storm begins' : 'no storm begins'}; press to change it` : `year ${k + 1}: value ${s.Q[k]}${records(s.Q).includes(k) ? ', a record' : ''}; press to exchange it with the ${k < s.Q.length - 1 ? 'next' : 'previous'} one`);

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
const three = (/** @type {State} */ s) => (count(s) === 3 ? '' : `there ${count(s) === 1 ? 'is' : 'are'} ${some(count(s), 'storm')}, not $3$.`);
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  records: [
    {
      goal: 'Order the values so that there is only one record.',
      check: ({ Q }) => records(Q).length === 1 || `there are $${records(Q).length}$ records.`,
      why: 'The largest value must come first. The order of the others does not matter. In a random order this happens with probability $\\tfrac16$.',
      hint: 'Which value is always a record?',
    },
    {
      goal: 'Make exactly four records, the last of them in year $4$.',
      check: ({ Q }) => (records(Q).length !== 4 ? `there ${records(Q).length === 1 ? 'is' : 'are'} ${some(records(Q).length, 'record')}.` : Q[3] === 6 || `the last record is in year $${records(Q)[3] + 1}$.`),
      why: 'The last record is always the largest value, so $6$ stands in year $4$. All years before must be records too, so the values rise from the start.',
      hint: 'Which value is the last record?',
    },
    {
      goal: 'Put the largest value into the last year, and make only one record.',
      impossible: true,
      check: ({ Q }) => (Q[5] !== 6 ? 'the largest value is not in the last year.' : `there are $${records(Q).length}$ records.`),
      why: 'The first value is always a record, since there is nothing before it. The largest value is always a record too. So there are at least two, if the largest is not the first.',
    },
  ],
  clusters: [
    {
      goal: 'Let three storms come so that the water is high on as few days as possible.',
      check: (s) => three(s) || days(s) === 4 || `the water is high on ${some(days(s), 'day')}, and less is possible.`,
      why: 'Three storms on three days in a row give one cluster of four days. One storm more adds at least one day.',
      hint: 'Let the storms overlap.',
    },
    {
      goal: 'Let three storms come so that the water is high on $6$ days, in only two clusters.',
      check: (s) => three(s) || (days(s) !== 6 ? `the water is high on ${some(days(s), 'day')}.` : clusters(s.Z).length === 2 || `there ${clusters(s.Z).length === 1 ? 'is' : 'are'} ${some(clusters(s.Z).length, 'cluster')}.`),
      why: 'Two storms at a distance of two days do not overlap, but their high water has no gap. From outside, a cluster does not show how many storms made it.',
      hint: 'Let one storm begin directly after the high water of another.',
    },
    {
      goal: 'Let three storms come so that there are three clusters, and high water on fewer than $6$ days.',
      impossible: true,
      check: (s) => three(s) || (clusters(s.Z).length !== 3 ? `there ${clusters(s.Z).length === 1 ? 'is' : 'are'} ${some(clusters(s.Z).length, 'cluster')}.` : `the water is high on ${some(days(s), 'day')}.`),
      why: 'Each cluster contains a whole storm, so it is at least two days long. Extreme days never come alone here. This is what the number $\\theta$ below measures.',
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
/** @param {number} x @param {number} y @param {number} w @param {number} h @param {string} hue */
const rect = (x, y, w, h, hue) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${hue ? wash(hue) : 'var(--panel)'}" stroke="var(--${hue || 'mute'})"/>`;

/**
 * The shapes of the picture; with `focus` null (the static form) no part is a button.
 * @param {Mode} mode @param {State} s @param {number | null} [focus]
 */
export function draw(mode, s, focus = null) {
  const out = /** @type {string[]} */ ([]), list = buttons(mode, s);
  /** @param {number} k @param {number} x @param {number} y @param {number} w @param {string} shapes */
  const press = (k, x, y, w, shapes) => out.push(focus === null || !list.includes(k) ? shapes : `<g role="button" class="mv-cell" data-cell="${k}" tabindex="${k === focus ? 0 : -1}" aria-label="${describe(mode, s, k)}">${shapes}<rect class="mv-cell-pad" x="${x}" y="${y}" width="${w}" height="42" rx="5"/></g>`);
  if (mode === 'records') {
    const U = 66, X = (/** @type {number} */ i) => 42 + U * i, R = records(s.Q), H = 13.5;
    out.push(text(42, 13, 'press a value: it changes places with the next one', SOFT, 13));
    s.Q.forEach((v, i) => { const r = R.includes(i); out.push(rect(X(i) + 14, 120 - H * v, U - 28, H * v, r ? 'yellow' : ''), r ? text(X(i) + U / 2, 114 - H * v, 'record', MID, 12) : ''); });
    s.Q.forEach((v, i) => press(i, X(i), 126, U, rect(X(i) + 2, 126, U - 4, 42, R.includes(i) ? 'yellow' : 'blue') + text(X(i) + U / 2, 153, v, MID, 17)));
    s.Q.forEach((_, i) => out.push(text(X(i) + U / 2, 186, i + 1, MID + SOFT, 13)));
    out.push(text(240, 206, 'year', MID + SOFT, 13));
    return out.join('');
  }
  const U = 36, X = (/** @type {number} */ d) => 24 + U * d, wet = high(s.Z);
  out.push(text(24, 13, 'press a day: a storm begins or not (at most four storms)', SOFT, 13));
  for (let d = 0; d < DAYS - 1; d++) press(d, X(d), 20, U, rect(X(d) + 1, 20, U - 2, 42, s.Z[d] ? 'yellow' : '') + text(X(d) + U / 2, 46, d + 1, MID + (s.Z[d] ? '' : SOFT), 15));
  out.push(text(X(DAYS - 1) + U / 2, 46, DAYS, MID + SOFT, 15));
  for (let d = 0; d < DAYS; d++) out.push(rect(X(d) + 3, wet[d] ? 88 : 136, U - 6, wet[d] ? 62 : 14, wet[d] ? 'blue' : ''));
  out.push(`<path d="M24 112H${X(DAYS)}" stroke="var(--pink)" stroke-width="1.5" stroke-dasharray="5 4"/>`, text(24, 82, 'water level, and the line of high water', SOFT, 13));
  let d = 0;
  for (const n of clusters(s.Z)) { while (!wet[d]) d++; out.push(`<path d="M${X(d) + 4} 158v6H${X(d + n) - 4}v-6" fill="none" stroke="var(--mute)"/>`, text((X(d) + X(d + n)) / 2, 182, `${n} days`, MID, 13)); d += n; }
  return out.join('');
}
