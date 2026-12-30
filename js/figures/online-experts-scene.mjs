// ABOUTME: The boards of the online learning page as data: four modes (leader, halving, hedge, arms) with the learner's
// ABOUTME: rule, its loss, the goals, the readout and the SVG picture.
// @ts-check
//
// No DOM and no library: the build draws the static form with draw() and the
// live figure (online-experts.mjs) uses the same call. Unit tests:
// scripts/test-online-experts.mjs.

/** @typedef {'leader' | 'halving' | 'hedge' | 'arms'} Mode */
/**
 * @typedef {object} State
 * @property {number[]} who  leader, hedge: for each round the expert (0 or 1) who errs in it
 * @property {number} eta  hedge: the learning rate
 * @property {number[]} truth  halving: the outcome of each day, 0 or 1
 * @property {number[]} n  arms: how often each arm has been pulled
 * @property {number} streak  arms: pulls in a row that the rule would have made
 * @property {{ arm: number, before: number, after: number } | null} last  arms: the last pull, and the bound of that arm before and after it
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

export const ROUNDS = 10;
/** The losses of the two experts, in total. @param {number[]} who @returns {[number, number]} */
export const totals = (who) => [who.filter((w) => w === 0).length, who.filter((w) => w === 1).length];
/** The expert that follow-the-leader follows in each round: the one with fewer errors so far, A if they are level. @param {number[]} who */
export const followed = (who) => who.map((_, t) => { const [a, b] = totals(who.slice(0, t)); return a <= b ? 0 : 1; });
/** The probability that Hedge gives to expert A in each round. @param {number[]} who @param {number} eta */
export const weightsOnA = (who, eta) => who.map((_, t) => { const [a, b] = totals(who.slice(0, t)); return 1 / (1 + Math.exp(eta * (a - b))); });
/** The learner's loss in each round (for Hedge the expected one). @param {'leader' | 'hedge'} mode @param {State} s */
export const losses = (mode, s) => {
  if (mode === 'leader') return followed(s.who).map((f, t) => (f === s.who[t] ? 1 : 0));
  return weightsOnA(s.who, s.eta).map((p, t) => (s.who[t] === 0 ? p : 1 - p));
};
/** The learner's loss, the loss of the better expert, and the difference. @param {'leader' | 'hedge'} mode @param {State} s */
export const regret = (mode, s) => { const total = losses(mode, s).reduce((x, y) => x + y, 0), best = Math.min(...totals(s.who)); return { total, best, regret: total - best }; };
/** The bound for Hedge with two experts. @param {number} eta */
export const hedgeBound = (eta) => Math.LN2 / eta + (eta * ROUNDS) / 8;

/** What each of eight experts says on five days. */
export const ADVICE = ['10000', '10100', '00111', '11001', '01111', '10111', '00000', '01110'].map((r) => [...r].map(Number));
export const DAYS = 5;
/** Majority vote among the experts without an error so far. If none is left, all vote again. @param {number[]} truth */
export function halving(truth) {
  let alive = ADVICE.map(() => true), mistakes = 0;
  /** @type {{ alive: boolean[], ones: number, count: number, guess: number }[]} */
  const days = [];
  truth.forEach((y, t) => {
    const voters = alive.some(Boolean) ? alive : alive.map(() => true), count = voters.filter(Boolean).length, ones = ADVICE.filter((a, i) => voters[i] && a[t]).length, guess = 2 * ones >= count ? 1 : 0;
    days.push({ alive, ones, count, guess });
    if (guess !== y) mistakes++;
    alive = alive.map((v, i) => v && ADVICE[i][t] === y);
  });
  return { days, mistakes, alive };
}

/** The mean rewards of the three arms. In this figure each pull pays exactly the mean. */
export const MEANS = [0.8, 0.6, 0.3];
/** The upper confidence bounds after the counts n. @param {number[]} n */
export const bounds = (n) => { const t = n.reduce((a, b) => a + b, 0); return n.map((k, i) => MEANS[i] + Math.sqrt((2 * Math.log(t)) / k)); };
/** The arm the rule pulls next. @param {number[]} n */
export const choice = (n) => { const b = bounds(n); return b.indexOf(Math.max(...b)); };

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

const ONES = Array(ROUNDS).fill(1), START = [6, 4, 4];
/** @param {Mode} mode @returns {State} */
export const opening = (mode) => ({ who: mode === 'hedge' ? [0, 0, 1, 1, 0, 0, 1, 1, 0, 0] : [...ONES], eta: 0.7, truth: [1, 0, 1, 0, 1], n: [...START], streak: 0, last: null });
export const SLIDER = { hedge: { label: 'learning rate $\\eta$', min: 0.1, max: 5, step: 0.1 } };
/** The size of the picture. @param {Mode} mode @returns {[number, number]} */
export const sizeOf = (mode) => (mode === 'halving' ? [480, 390] : mode === 'arms' ? [480, 246] : [480, 172]);
/** How many buttons a mode has. @param {Mode} mode */
export const buttons = (mode) => (mode === 'halving' ? DAYS : mode === 'arms' ? MEANS.length : 2 * ROUNDS);

/** The state after button k: a cell of the loss table, a day, or an arm. @param {Mode} mode @param {State} s @param {number} k @returns {State} */
export function pressed(mode, s, k) {
  if (mode === 'halving') return { ...s, truth: s.truth.map((y, t) => (t === k ? 1 - y : y)) };
  if (mode === 'arms') {
    const n = s.n.map((c, i) => (i === k ? c + 1 : c));
    return { ...s, n, streak: choice(s.n) === k ? s.streak + 1 : 0, last: { arm: k, before: bounds(s.n)[k], after: bounds(n)[k] } };
  }
  const e = Math.floor(k / ROUNDS), t = k % ROUNDS;
  return { ...s, who: s.who.map((w, i) => (i === t ? e : w)) };
}
/** The button next to k in a direction, or k itself at the end. @param {Mode} mode @param {number} k @param {number} dx @param {number} dy */
export function neighbour(mode, k, dx, dy) {
  if (mode === 'arms') return Math.min(MEANS.length - 1, Math.max(0, k + dx + dy));
  const cols = mode === 'halving' ? DAYS : ROUNDS, rows = mode === 'halving' ? 1 : 2;
  return Math.min(cols - 1, Math.max(0, (k % cols) + dx)) + cols * Math.min(rows - 1, Math.max(0, Math.floor(k / cols) + dy));
}

const NAME = ['A', 'B'];
/** A sum of expected losses with two decimals. @param {number} v */
const two = (v) => v.toFixed(2);
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'halving') {
    const { mistakes, alive } = halving(s.truth), left = alive.filter(Boolean).length;
    return `The majority errs on $${mistakes}$ of $${DAYS}$ days. ${left === 0 ? 'No expert is right on all days.' : left === 1 ? `Expert $${alive.indexOf(true) + 1}$ is right on all days.` : `$${left}$ experts are right on all days.`}`;
  }
  if (mode === 'arms') return `$t=${s.n.reduce((a, b) => a + b, 0)}$ pulls so far.${s.last ? ` The last pull took the bound of arm $${s.last.arm + 1}$ from $${s.last.before.toFixed(3)}$ to $${s.last.after.toFixed(3)}$.` : ''}`;
  const [a, b] = totals(s.who), r = regret(mode, s);
  if (mode === 'leader') return `Errors: A $${a}$, B $${b}$, learner $${r.total}$. Regret $${r.total}-${r.best}=${r.regret}$.`.replace(/=-/, '=-');
  return `$\\eta=${s.eta.toFixed(1)}$. Errors: A $${a}$, B $${b}$; learner $${two(r.total)}$ in expectation. Regret $${two(r.regret)}$; the bound of this section gives $${two(hedgeBound(s.eta))}$.`;
}
/** What a button is, for a screen reader. @param {Mode} mode @param {State} s @param {number} k */
export function describe(mode, s, k) {
  if (mode === 'halving') return `day ${k + 1}, outcome ${s.truth[k]}; press to change it`;
  if (mode === 'arms') return `pull arm ${k + 1}: average reward ${MEANS[k]}, pulled ${s.n[k]} times, upper bound ${bounds(s.n)[k].toFixed(2)}`;
  const e = Math.floor(k / ROUNDS), t = k % ROUNDS;
  return `round ${t + 1}, expert ${NAME[e]} ${s.who[t] === e ? 'errs' : 'is right; press to let it err'}`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  leader: [
    {
      goal: 'Make the learner err in all $10$ rounds.',
      check: (s) => { const { total } = regret('leader', s); return total === ROUNDS || `the learner errs $${total}$ times.`; },
      why: 'The rule is known, so you know whom the learner will follow, and you let that expert err. Each expert errs only $5$ times, so the regret is $5$: half of the number of rounds.',
      hint: 'The bottom row shows whom the learner follows. Let that expert err, round by round.',
    },
    {
      goal: 'Let expert A err at least $8$ times and the learner at most once.',
      check: (s) => { const [a] = totals(s.who), { total } = regret('leader', s); return a < 8 ? `A errs $${a}$ times.` : total <= 1 || `the learner errs $${total}$ times.`; },
      why: 'If one expert is clearly better, the leader does not change, and to follow it is a good rule. The rule fails only when the lead keeps changing.',
      hint: 'Do not let the lead change more than once.',
    },
    {
      goal: 'Make the regret at least $6$.',
      impossible: true,
      check: (s) => `the regret is $${regret('leader', s).regret}$.`,
      why: 'Each error of the learner is also an error of the expert who was leading. So the errors of A and B stay close to each other: if the learner errs $L$ times, the better expert errs at least $\\frac{L-1}2$ times. The regret is at most $\\frac{L+1}2$, and $L\\le10$.',
    },
  ],
  halving: [
    {
      goal: 'Choose the outcomes so that some expert is right on all days and the majority errs $3$ times.',
      check: (s) => { const h = halving(s.truth); return !h.alive.some(Boolean) ? 'no expert is right on all days.' : h.mistakes === 3 || `the majority errs $${h.mistakes}$ times.`; },
      why: 'Each error of the majority removes at least half of the experts still trusted: $8\\to4\\to2\\to1$ is the slowest way down. After that one expert is left, and the vote is always right.',
      hint: 'On days when the vote is split, let the majority be wrong. Then look at who is left.',
    },
    {
      goal: 'Choose the outcomes so that the majority never errs.',
      check: (s) => { const { mistakes } = halving(s.truth); return mistakes === 0 || `the majority errs on $${mistakes}$ of the days.`; },
      why: 'You let the majority be right each day. Fewer experts leave, but the learner does not mind.',
      hint: 'Go from left to right and let the outcome agree with the vote.',
    },
    {
      goal: 'Choose the outcomes so that some expert is right on all days and the majority errs $4$ times.',
      impossible: true,
      check: (s) => { const h = halving(s.truth); return !h.alive.some(Boolean) ? 'no expert is right on all days.' : `the majority errs $${h.mistakes}$ times.`; },
      why: 'After four errors at most $8/2^4=\\frac12$ experts would be left, so none, and yet the perfect expert always stays.',
    },
  ],
  hedge: [
    {
      goal: 'Make the regret greater than $3$. You may change $\\eta$.',
      check: (s) => { const { regret: r } = regret('hedge', s); return r > 3 || `the regret is $${two(r)}$.`; },
      why: 'With a small $\\eta$ the learner hardly reacts. When one expert errs all the time, it stays near $\\frac12$ for too long.',
      hint: 'Make the learner slow to react, and let one expert be much better than the other.',
    },
    {
      goal: 'Keep $\\eta\\ge2$ and make the regret greater than $2$.',
      check: (s) => { const { regret: r } = regret('hedge', s); return s.eta < 2 ? '$\\eta$ is less than $2$.' : r > 2 || `the regret is $${two(r)}$.`; },
      why: 'With a large $\\eta$ the learner is almost follow-the-leader again, and errors in turn hurt it.',
      hint: 'Which errors hurt follow-the-leader in section 1?',
    },
    {
      goal: 'Keep $\\eta=0.7$ and make the regret greater than $2$.',
      impossible: true,
      check: (s) => (s.eta !== 0.7 ? '$\\eta$ is not $0.7$.' : `the regret is $${two(regret('hedge', s).regret)}$.`),
      why: 'For $\\eta=0.7$ the bound below gives $\\frac{\\ln2}{0.7}+\\frac{0.7\\cdot10}8\\approx1.87$ for all $2^{10}$ sequences of errors.',
    },
  ],
  arms: [
    {
      goal: 'Pull the arm with the greatest upper bound, $5$ times in a row.',
      check: (s) => s.streak >= 5 || (s.last && s.streak === 0 ? 'the last pull was not the one with the greatest bound.' : `$${s.streak}$ of $5$.`),
      why: 'The arm you pull gets a shorter bar, and the bars of the others grow a little. So the lead changes hands, and the better arms get more pulls.',
      hint: 'Compare the numbers at the right ends of the bars.',
    },
    {
      goal: 'Make the bound of arm $3$ the greatest of the three.',
      check: (s) => choice(s.n) === 2 || `arm $${choice(s.n) + 1}$ has the greatest bound.`,
      why: 'Arm $3$ is the worst, but it has not been tried for long, so the rule gives it another chance. For each of these chances the total number of pulls must grow by a factor, so they become rare.',
      hint: 'Pull the other two arms.',
    },
    {
      goal: 'Pull an arm so that its own bound goes up.',
      impossible: true,
      check: (s) => (s.last ? `the bound of arm $${s.last.arm + 1}$ went down by $${(s.last.before - s.last.after).toFixed(3)}$.` : 'pull an arm.'),
      why: 'A pull divides by $N_a+1$ in place of $N_a$, and $\\ln t$ grows much less than that. Here each pull pays exactly the mean. With random rewards a lucky pull can raise the average and with it the bound.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

/** @param {number} x @param {number} y @param {string} t @param {string} [more] */
const text = (x, y, t, more = '') => `<text x="${x}" y="${y}" font-size="15"${more}>${t}</text>`;
const MID = ' text-anchor="middle"', SOFT = ' fill="var(--mute)"';
/** @param {number} x @param {number} y @param {number} w @param {number} h @param {string} fill @param {string} [line] */
const rect = (x, y, w, h, fill, line = 'var(--line)') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${fill}" stroke="${line}"/>`;
const WASH = { pink: 'color-mix(in srgb, var(--pink) 28%, var(--panel))', yellow: 'color-mix(in srgb, var(--yellow) 28%, var(--panel))' };
/** @param {Mode} mode @param {State} s @param {number} k @param {number} focus @param {string} shapes @param {[number, number, number, number]} box */
const button = (mode, s, k, focus, shapes, [x, y, w, h]) => `<g role="button" class="mv-cell" data-cell="${k}" tabindex="${k === focus ? 0 : -1}" aria-label="${describe(mode, s, k)}">${shapes}<rect class="mv-cell-pad" x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/></g>`;

/**
 * The shapes of the picture; with `focus` null (the static form) no part is a button.
 * @param {Mode} mode @param {State} s @param {number | null} [focus]
 */
export function draw(mode, s, focus = null) {
  const out = /** @type {string[]} */ ([]);
  const cell = (/** @type {number} */ k, /** @type {string} */ shapes, /** @type {[number, number, number, number]} */ box) => out.push(focus === null ? shapes : button(mode, s, k, focus, shapes, box));
  if (mode === 'halving') {
    const { days } = halving(s.truth), X = 112, W = 72, H = 30, mid = (/** @type {number} */ t) => X + W * t + (W - 4) / 2;
    ADVICE.forEach((row, i) => {
      const y = 26 + H * i, out1 = days.findIndex((d) => !d.alive[i]);
      out.push(text(2, y + 19, `expert ${i + 1}`));
      row.forEach((v, t) => {
        const gone = out1 >= 0 && t >= out1, wrong = !gone && v !== s.truth[t];
        out.push(rect(X + W * t, y, W - 4, H - 4, wrong ? WASH.pink : 'var(--panel)', gone ? 'transparent' : 'var(--line)'));
        out.push(gone ? text(mid(t), y + 19, '–', MID + SOFT) : text(mid(t), y + 19, String(v), MID));
      });
    });
    s.truth.forEach((y, t) => {
      const top = 26 + H * 8;
      out.push(text(mid(t), 16, `day ${t + 1}`, MID + SOFT));
      out.push(rect(X + W * t, top + 6, W - 4, H, days[t].guess === y ? 'var(--panel)' : WASH.pink), text(mid(t), top + 26, String(days[t].guess), MID));
      cell(t, rect(X + W * t, top + 44, W - 4, 40, WASH.yellow, 'var(--yellow)') + text(mid(t), top + 69, String(y), MID), [X + W * t, top + 44, W - 4, 40]);
    });
    out.push(text(2, 292, 'majority says'), text(2, 335, 'outcome'));
    out.push(text(112, 372, days.every((d, t) => d.guess === s.truth[t]) ? 'the majority is right each day' : 'pink: an error', SOFT));
  } else if (mode === 'arms') {
    const b = bounds(s.n), X = 104, k = (440 - X) / 2;
    MEANS.forEach((m, i) => {
      const y = 12 + 78 * i, bar = X + k * Math.min(2, b[i]);
      cell(i, rect(2, y, 476, 66, 'var(--panel)') + text(12, y + 28, `arm ${i + 1}`) + text(12, y + 50, `${s.n[i]} pulls`, SOFT)
        + `<rect x="${X}" y="${y + 24}" width="${(k * m).toFixed(1)}" height="18" fill="var(--blue)"/><rect x="${(X + k * m).toFixed(1)}" y="${y + 24}" width="${(bar - X - k * m).toFixed(1)}" height="18" fill="color-mix(in srgb, var(--yellow) 60%, var(--panel))" stroke="var(--yellow)"/>`
        + text(+(X + k * m).toFixed(1), y + 59, m.toFixed(1), MID) + text(+(bar + 4).toFixed(1), y + 19, b[i].toFixed(2), ' text-anchor="end"'), [2, y, 476, 66]);
    });
  } else {
    const X = 82, W = 39.6, H = 40, y0 = 26, mid = (/** @type {number} */ t) => X + W * t + (W - 4) / 2, lost = losses(mode, s), pick = followed(s.who), pa = weightsOnA(s.who, s.eta);
    for (let t = 0; t < ROUNDS; t++) out.push(text(mid(t), 16, String(t + 1), MID + SOFT));
    for (let e = 0; e < 2; e++) {
      out.push(text(2, y0 + H * e + 24, `expert ${NAME[e]}`));
      for (let t = 0; t < ROUNDS; t++) {
        const err = s.who[t] === e, x = X + W * t, y = y0 + H * e;
        cell(e * ROUNDS + t, rect(x, y, W - 4, H - 4, err ? WASH.pink : 'var(--panel)') + text(mid(t), y + 24, err ? '1' : '0', MID + (err ? '' : SOFT)), [x, y, W - 4, H - 4]);
      }
    }
    const y = y0 + 2 * H + 10;
    out.push(text(2, y + 24, 'learner'));
    for (let t = 0; t < ROUNDS; t++) {
      const x = X + W * t;
      if (mode === 'leader') out.push(rect(x, y, W - 4, H - 4, lost[t] ? WASH.pink : 'var(--panel)'), text(mid(t), y + 24, NAME[pick[t]], MID));
      else out.push(rect(x, y, W - 4, H - 4, 'var(--panel)'), `<rect x="${x}" y="${(y + (H - 4) * (1 - pa[t])).toFixed(1)}" width="${W - 4}" height="${((H - 4) * pa[t]).toFixed(1)}" fill="color-mix(in srgb, var(--blue) 45%, var(--panel))"/>`);
    }
    out.push(text(X, y + 52, mode === 'leader' ? 'whom the learner follows; pink: an error' : 'blue: the probability of following A', SOFT));
  }
  return out.join('');
}
