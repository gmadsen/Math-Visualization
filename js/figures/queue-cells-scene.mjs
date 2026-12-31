// ABOUTME: The boards of the queueing theory page as data: two modes (slots, order) with what each press does, the goals,
// ABOUTME: the readout and the SVG picture.
// @ts-check
//
// No DOM and no library: the build draws the static form with draw() and the
// live figure (queue-cells.mjs) uses the same call. Unit tests:
// scripts/test-queue-cells.mjs.

/** @typedef {'slots' | 'order'} Mode */
/**
 * @typedef {object} State
 * @property {boolean[]} T  slots: whether a customer comes at minute 0, …, 9
 * @property {number[]} Q  order: the jobs in the order they are served
 */

// ---------------------------------------------------------------------------
// slots: one server, two minutes for each customer.
// ---------------------------------------------------------------------------

export const SLOTS = 10, SERVICE = 2, MOST = 5, END = 15;
/** For each customer: when they come, when they are served, when they go. @param {boolean[]} T */
export function visits(T) {
  let free = 0;
  return T.flatMap((v, t) => { if (!v) return []; const start = Math.max(t, free); free = start + SERVICE; return [{ come: t, start, go: free }]; });
}
/** How many are there in each minute. @param {boolean[]} T */
export const present = (T) => Array.from({ length: END }, (_, t) => visits(T).filter((v) => v.come <= t && t < v.go).length);
/** @param {boolean[]} T */
export const waiting = (T) => visits(T).reduce((a, v) => a + v.start - v.come, 0);
/** Minutes without work between the first arrival and the last departure. @param {boolean[]} T */
export const idle = (T) => { const v = visits(T); return v.length ? v[v.length - 1].go - v[0].come - SERVICE * v.length : 0; };

// ---------------------------------------------------------------------------
// order: four jobs that are all there at the start.
// ---------------------------------------------------------------------------

/** Minutes of work, and the cost of each minute this job waits. */
export const JOBS = [{ name: 'A', time: 6, cost: 9 }, { name: 'B', time: 1, cost: 1 }, { name: 'C', time: 3, cost: 6 }, { name: 'D', time: 2, cost: 1 }];
/** When each job of the order starts. @param {number[]} Q */
export const starts = (Q) => Q.map((_, i) => Q.slice(0, i).reduce((a, j) => a + JOBS[j].time, 0));
/** @param {number[]} Q */
export const total = (Q) => starts(Q).reduce((a, b) => a + b, 0);
/** @param {number[]} Q */
export const cost = (Q) => starts(Q).reduce((a, b, i) => a + b * JOBS[Q[i]].cost, 0);
/** @param {number[]} a @returns {number[][]} */
function orders(a) {
  return a.length < 2 ? [a] : a.flatMap((v, i) => orders([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [v, ...r]));
}
const ALL = orders([0, 1, 2, 3]);
export const LEAST = { total: Math.min(...ALL.map(total)), cost: Math.min(...ALL.map(cost)) };

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @param {Mode} [_mode] @returns {State} */
export const opening = (_mode) => ({ T: Array.from({ length: SLOTS }, (_, i) => i < 3), Q: [0, 1, 2, 3] });
/** @param {Mode} mode @returns {[number, number]} */
export const sizeOf = (mode) => [480, mode === 'slots' ? 246 : 196];
const count = (/** @type {State} */ s) => s.T.filter(Boolean).length;
/** The buttons there are now. @param {Mode} mode @param {State} s @returns {number[]} */
export const buttons = (mode, s) => (mode === 'order' ? s.Q.map((_, i) => i) : s.T.flatMap((v, i) => (v || count(s) < MOST ? [i] : [])));
/** The state after button k. @param {Mode} mode @param {State} s @param {number} k @returns {State} */
export function pressed(mode, s, k) {
  if (!buttons(mode, s).includes(k)) return s;
  if (mode === 'slots') return { ...s, T: s.T.map((v, i) => (i === k ? !v : v)) };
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

const minutes = (/** @type {number} */ n) => `$${n}$ ${n === 1 ? 'minute' : 'minutes'}`;
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'slots') return `Customers: $${count(s)}$. Together they wait ${minutes(waiting(s.T))}. The server is idle for ${minutes(idle(s.T))} between the first arrival and the last departure.`;
  return `Together the jobs wait ${minutes(total(s.Q))}. The waiting costs $${cost(s.Q)}.$`;
}
/** What a button is, for a screen reader. @param {Mode} mode @param {State} s @param {number} k */
export function describe(mode, s, k) {
  if (mode === 'slots') return `minute ${k}: ${s.T[k] ? 'a customer comes' : 'nobody comes'}; press to change it`;
  const j = JOBS[s.Q[k]];
  return `job ${j.name}, place ${k + 1}, ${j.time} min; press to exchange it with the ${k < s.Q.length - 1 ? 'next' : 'previous'} one`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
const five = (/** @type {State} */ s) => (count(s) === MOST ? '' : `there are $${count(s)}$ customers, not $5$.`);
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  slots: [
    {
      goal: 'Let five customers come so that nobody waits.',
      check: (s) => five(s) || waiting(s.T) === 0 || `they wait ${minutes(waiting(s.T))} together.`,
      why: 'Every arrival is at least two minutes after the one before. The server works at the same speed as in all other cases. Only the arrivals are regular.',
      hint: 'How long does one customer need?',
    },
    {
      goal: 'Let five customers come so that they wait at least $6$ minutes together, although the server is idle for at least $3$ minutes in between.',
      check: (s) => five(s) || (idle(s.T) < 3 ? `the server is idle for ${minutes(idle(s.T))}.` : waiting(s.T) >= 6 || `they wait ${minutes(waiting(s.T))} together.`),
      why: 'First a gap, then a crowd. Idle minutes are lost: the server cannot use them later, when the crowd is there.',
      hint: 'Let one customer come very early.',
    },
    {
      goal: 'Let five customers come so that they wait more than $10$ minutes together.',
      impossible: true,
      check: (s) => five(s) || `they wait ${minutes(waiting(s.T))} together.`,
      why: 'At most one comes per minute, and each needs two. So each customer waits at most one minute longer than the one before: at most $0+1+2+3+4=10$.',
    },
  ],
  order: [
    {
      goal: 'Find the order in which the jobs wait as little as possible together.',
      check: (s) => total(s.Q) === LEAST.total || `they wait ${minutes(total(s.Q))} together, and less is possible.`,
      why: 'Shortest first. If a longer job stands directly before a shorter one, exchange them: the short one gains more than the long one loses, and nobody else notices.',
      hint: 'Exchange two neighbours. Who gains, and who loses?',
    },
    {
      goal: 'Now find the order in which the waiting costs as little as possible.',
      check: (s) => cost(s.Q) === LEAST.cost || `the waiting costs $${cost(s.Q)}$, and less is possible.`,
      why: 'What counts is the cost per minute of work: $C$ has $\\tfrac63$, $A$ has $\\tfrac96$, $B$ has $1$ and $D$ has $\\tfrac12$. So the longest job is second.',
      hint: 'Divide the cost of each job by its time.',
    },
    {
      goal: 'Find an order in which all work is done after less than $12$ minutes.',
      impossible: true,
      check: () => 'the last job ends after $12$ minutes.',
      why: 'The order only decides who waits. The work is $6+1+3+2=12$ minutes in any order, and the server is never idle.',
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
  if (mode === 'slots') {
    const U = 30, X = (/** @type {number} */ t) => 22 + U * t;
    for (let t = 0; t < SLOTS; t++) press(t, X(t), 18, U, rect(X(t) + 1, 18, U - 2, 42, s.T[t] ? 'yellow' : '') + text(X(t) + U / 2, 44, t, MID + (s.T[t] ? '' : SOFT), 15));
    out.push(text(22, 12, 'arrivals: press a minute', SOFT, 13));
    for (let t = 0; t <= END; t++) out.push(`<path d="M${X(t)} 68V188" stroke="var(--line)"/>`);
    visits(s.T).forEach((v, i) => {
      const y = 72 + 23 * i;
      if (v.start > v.come) out.push(rect(X(v.come), y, U * (v.start - v.come), 19, 'pink'));
      out.push(rect(X(v.start), y, U * SERVICE, 19, 'blue'));
    });
    present(s.T).forEach((n, t) => out.push(text(X(t) + U / 2, 206, n, MID + (n ? '' : SOFT), 15)));
    out.push(text(240, 224, `customers there in each minute, sum ${present(s.T).reduce((a, b) => a + b, 0)}`, MID + SOFT, 13));
    out.push(`<rect x="150" y="231" width="16" height="11" rx="2" fill="${wash('pink')}" stroke="var(--pink)"/>`, text(172, 241, 'waits', SOFT, 13), `<rect x="250" y="231" width="16" height="11" rx="2" fill="${wash('blue')}" stroke="var(--blue)"/>`, text(272, 241, 'is served', SOFT, 13));
    return out.join('');
  }
  const U = 36, X = (/** @type {number} */ t) => 24 + U * t, at = starts(s.Q);
  out.push(text(24, 14, 'press a job: it changes places with the next one', SOFT, 13));
  s.Q.forEach((j, i) => press(i, X(at[i]), 22, U * JOBS[j].time, rect(X(at[i]) + 1, 22, U * JOBS[j].time - 2, 42, 'blue') + text(X(at[i]) + (U * JOBS[j].time) / 2, 49, JOBS[j].name, MID, 17)));
  for (let t = 0; t <= 12; t += 2) out.push(`<path d="M${X(t)} 68V74" stroke="var(--mute)"/>`, text(X(t), 88, t, MID + SOFT, 13));
  const C = [60, 160, 270, 390];
  ['job', 'minutes', 'cost per minute', 'waits'].forEach((t, i) => out.push(text(C[i], 108, t, MID + SOFT, 13)));
  JOBS.forEach((job, j) => { const y = 127 + 20 * j; [job.name, job.time, job.cost, at[s.Q.indexOf(j)]].forEach((t, i) => out.push(text(C[i], y, t, MID, 15))); });
  return out.join('');
}
