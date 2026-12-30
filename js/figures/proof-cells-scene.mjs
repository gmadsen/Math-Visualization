// ABOUTME: The boards of the proof theory page as data: three modes (prove, copies, hydra) with the rules of each,
// ABOUTME: the goals, the readout and the SVG picture.
// @ts-check
//
// No DOM and no library: the build draws the static form with draw() and the
// live figure (proof-cells.mjs) uses the same call. Unit tests:
// scripts/test-proof-cells.mjs.

/** @typedef {'prove' | 'copies' | 'hydra'} Mode */
/** @typedef {string | [string, any] | [string, any, any]} Formula  a letter, ['¬', A], or ['→' | '∧' | '∨', A, B] */
/** @typedef {{ left: Formula[], right: Formula[], rule?: string, kids?: Sequent[] }} Sequent */
/**
 * @typedef {object} State
 * @property {Sequent} tree  prove: the root of the derivation, its premises above it
 * @property {number[]} apart  copies: the boxes (1 to 7) whose two halves have proofs of their own
 * @property {number} presses  copies: how many cuts were removed; hydra: how many heads were cut
 * @property {number[]} necks  hydra: for each neck at the body, the number of heads on it; 0 is a head that sits on the body itself
 * @property {string[]} past  hydra: the ordinals so far
 */

// ---------------------------------------------------------------------------
// prove: sequents, read from the bottom up.
// ---------------------------------------------------------------------------

/** @param {Formula} f @param {boolean} [inner] @returns {string} */
export const show = (f, inner = false) => (typeof f === 'string' ? f : f.length === 2 ? `¬${show(f[1], true)}` : ((t) => (inner ? `(${t})` : t))(`${show(f[1], true)} ${f[0]} ${show(f[2], true)}`));
/** An atom on both sides closes a branch. @param {Sequent} s */
export const closed = (s) => s.left.some((f) => typeof f === 'string' && s.right.includes(f));
/** No connective is left, and the branch is not closed. @param {Sequent} s */
export const stuck = (s) => !closed(s) && [...s.left, ...s.right].every((f) => typeof f === 'string');
/** The premises of the rule for the formula at place i of a side, and the name of the rule. @param {Sequent} s @param {'left' | 'right'} side @param {number} i @returns {Required<Pick<Sequent, 'rule' | 'kids'>>} */
export function rule(s, side, i) {
  const f = s[side][i], rest = { left: s.left.slice(), right: s.right.slice() };
  if (typeof f === 'string') throw new Error('an atom has no rule');
  rest[side].splice(i, 1);
  const [op, a, b] = f, L = side === 'left';
  const to = (/** @type {Formula[]} */ l, /** @type {Formula[]} */ r) => ({ left: [...rest.left, ...l], right: [...r, ...rest.right] });
  const kids = op === '¬' ? [L ? to([], [a]) : to([a], [])]
    : op === '→' ? (L ? [to([], [a]), to([b], [])] : [to([a], [b])])
      : op === '∧' ? (L ? [to([a, b], [])] : [to([], [a]), to([], [b])])
        : (L ? [to([a], []), to([b], [])] : [to([], [a, b])]);
  return { rule: `${op}${L ? 'L' : 'R'}`, kids };
}
/** @param {Sequent} t @returns {Sequent[]} */
export const leaves = (t) => (t.kids ? t.kids.flatMap(leaves) : [t]);
/** @param {Sequent} t @returns {number} */
export const size = (t) => 1 + (t.kids ?? []).reduce((a, k) => a + size(k), 0);
/** The formulas that can be pressed, in the order of the picture. @param {Sequent} t */
export const targets = (t) => leaves(t).filter((s) => !closed(s)).flatMap((s) => (/** @type {const} */ (['left', 'right'])).flatMap((side) => s[side].flatMap((f, i) => (typeof f === 'string' ? [] : [{ s, side, i }]))));
/** @param {Sequent} t @param {Sequent} at @param {Partial<Sequent>} more @returns {Sequent} */
const grown = (t, at, more) => (t === at ? { ...t, ...more } : t.kids ? { ...t, kids: t.kids.map((k) => grown(k, at, more)) } : t);

const IMP = (/** @type {Formula} */ a, /** @type {Formula} */ b) => /** @type {Formula} */ (['→', a, b]);
/** The sequent of each goal. @type {Sequent[]} */
export const CLAIMS = [
  { left: [], right: [IMP(IMP(IMP('p', 'q'), 'p'), 'p')] },
  { left: [['∨', 'p', 'q']], right: [IMP(['¬', 'p'], 'q')] },
  { left: [IMP('p', 'q')], right: [IMP('q', 'p')] },
];

// ---------------------------------------------------------------------------
// copies: a proof of P(0) ⊢ P(16) from "x to x + 1" and three lemmas.
// Box 1 is the claim; box i is made of the boxes 2i and 2i + 1, each half as
// long. While the halves are not apart, they are one lemma, proved once and
// used twice (a cut). The boxes 8 to 15 are made of two single steps.
// ---------------------------------------------------------------------------

export const LEMMAS = 3;
/** Whether box i is written down, or stands for a second use of its twin. @param {number[]} apart @param {number} i @returns {boolean} */
export const written = (apart, i) => i === 1 || (written(apart, i >> 1) && (i % 2 === 0 || apart.includes(i >> 1)));
/** The boxes made with a lemma: the cuts of the proof. @param {number[]} apart */
export const cuts = (apart) => [1, 2, 3, 4, 5, 6, 7].filter((i) => written(apart, i) && !apart.includes(i));
/** How many single steps are written down. @param {number[]} apart */
export const steps = (apart) => 2 * [8, 9, 10, 11, 12, 13, 14, 15].filter((i) => written(apart, i)).length;
/** The proof after the cut in box i is removed: the second half gets a copy of the first. @param {number[]} apart @param {number} i */
export function copied(apart, i) {
  const twin = (/** @type {number} */ j) => { let d = 0; while (j >> d > 2 * i) d++; return j >> d === 2 * i ? j + (1 << d) : 0; };
  return [...new Set([...apart, i, ...apart.map(twin).filter(Boolean)])].sort((a, b) => a - b);
}

// ---------------------------------------------------------------------------
// hydra: necks with heads.
// ---------------------------------------------------------------------------

/** The ordinal of the hydra: a neck with k heads counts ω^k. @param {number[]} necks */
export function ordinal(necks) {
  const n = (/** @type {number} */ k) => necks.filter((x) => x === k).length;
  const parts = [2, 1].flatMap((k) => (n(k) ? [(k === 2 ? 'ω²' : 'ω') + (n(k) > 1 ? `·${n(k)}` : '')] : []));
  if (n(0) || !parts.length) parts.push(String(n(0)));
  return parts.join(' + ');
}
/** Which neck each head is on. @param {number[]} necks */
export const heads = (necks) => necks.flatMap((k, i) => Array(Math.max(k, 1)).fill(i));
/** The hydra after head h is cut off, as cut number n: what is left of its neck comes back in n copies. @param {number[]} necks @param {number} h @param {number} n */
export function chopped(necks, h, n) {
  const i = heads(necks)[h], k = necks[i];
  return [...necks.slice(0, i), ...(k === 0 ? [] : Array(n + 1).fill(k - 1)), ...necks.slice(i + 1)];
}

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @param {Mode} mode @param {number} [goal] @returns {State} */
export const opening = (mode, goal = 0) => ({ tree: CLAIMS[goal], apart: [], presses: 0, necks: [2], past: [] });
/** @param {Mode} mode @returns {[number, number]} */
export const sizeOf = (mode) => (mode === 'prove' ? [640, 216] : mode === 'copies' ? [480, 200] : [480, 236]);
/** The buttons there are now, from left to right. @param {Mode} mode @param {State} s @returns {number[]} */
export const buttons = (mode, s) => (mode === 'prove' ? targets(s.tree).map((_, k) => k) : mode === 'copies' ? cuts(s.apart).map((i) => 2 * i) : heads(s.necks).map((_, k) => k));
/** The state after button k. @param {Mode} mode @param {State} s @param {number} k @returns {State} */
export function pressed(mode, s, k) {
  if (!buttons(mode, s).includes(k)) return s;
  if (mode === 'prove') { const { s: at, side, i } = targets(s.tree)[k]; return { ...s, tree: grown(s.tree, at, rule(at, side, i)) }; }
  if (mode === 'copies') return { ...s, apart: copied(s.apart, k / 2), presses: s.presses + 1 };
  return { ...s, necks: chopped(s.necks, k, s.presses + 1), presses: s.presses + 1, past: [...s.past, ordinal(s.necks)] };
}
/** The next or the previous button; both directions of the keyboard do the same. @param {Mode} mode @param {number} k @param {number} dx @param {number} dy @param {State} s */
export function neighbour(mode, k, dx, dy, s) {
  const all = buttons(mode, s);
  return all.length ? all[Math.min(all.length - 1, Math.max(0, all.indexOf(k) + (dx || dy)))] : -1;
}
/** @param {Mode} mode @param {State} s @param {number} k */
export function settle(mode, s, k) { const all = buttons(mode, s); return all.includes(k) ? k : all.length ? all.reduce((a, b) => (Math.abs(b - k) < Math.abs(a - k) ? b : a)) : -1; }

/** @param {string} t */
const tex = (t) => t.replace(/→/g, '\\to ').replace(/∧/g, '\\land ').replace(/∨/g, '\\lor ').replace(/¬/g, '\\neg ').replace(/ω²/g, '\\omega^2').replace(/ω/g, '\\omega').replace(/·/g, '\\cdot ');
/** @param {Sequent} s */
const seq = (s) => `$${tex(s.left.map((f) => show(f)).join(', '))}\\vdash ${tex(s.right.map((f) => show(f)).join(', '))}$`;
const some = (/** @type {number} */ n, /** @type {string} */ word) => `$${n}$ ${word}${n === 1 ? '' : 's'}`;
/** What makes an unclosed finished branch false. @param {Sequent} s */
const falsified = (s) => { const at = (/** @type {Formula[]} */ v, /** @type {string} */ word) => (v.length ? [`$${[...new Set(v)].join('$, $')}$ ${word}`] : []); return [...at(s.left, 'true'), ...at(s.right, 'false')].join(' and '); };
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'prove') {
    const open = leaves(s.tree).filter((x) => !closed(x)), bad = open.find(stuck);
    return `Sequents: $${size(s.tree)}$. ${!open.length ? 'Every branch is closed: this is a proof.' : bad ? `Nothing is left to press in ${seq(bad)}. With ${falsified(bad)}, the claim is false.` : `Open branches: $${open.length}$.`}`;
  }
  if (mode === 'copies') { const c = cuts(s.apart).length; return `Cuts left: $${c}$. Removed so far: $${s.presses}$. Single steps written down: $${steps(s.apart)}$.`; }
  return s.necks.length ? `Heads cut: $${s.presses}$. Ordinal now: $${tex(ordinal(s.necks))}$. ${s.necks.some(Boolean) ? `A cut on a neck now brings ${s.presses ? `$${s.presses + 1}$ copies` : '$1$ copy'}.` : 'No head is on a neck, so nothing grows back.'}` : `Heads cut: $${s.presses}$. The hydra is dead, and its ordinal is $0$.`;
}
/** What a button is, for a screen reader. @param {Mode} mode @param {State} s @param {number} k */
export function describe(mode, s, k) {
  if (mode === 'prove') { const t = targets(s.tree)[k]; return `${show(t.s[t.side][t.i])}, ${t.side} of the turnstile; press to take it apart`; }
  if (mode === 'copies') return `the lemma plus ${LENGTH(k)}, used twice; press to remove its cut`;
  const i = heads(s.necks)[k];
  return `head ${k + 1}, ${s.necks[i] ? `on a neck with ${some(s.necks[i], 'head').replace(/\$/g, '')}` : 'on the body itself'}; press to cut it off`;
}
/** How far box i goes. @param {number} i */
const LENGTH = (i) => 16 >> Math.floor(Math.log2(i));

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @param {State} s @returns {true | string} */
const proved = ({ tree }) => { const open = leaves(tree).filter((x) => !closed(x)); return !open.length || (open.some(stuck) ? 'one branch is finished and not closed.' : `${some(open.length, 'branch').replace('branchs', 'branches')} still open.`); };
/** @param {State} s @returns {true | string} */
const cutFree = ({ apart }) => { const c = cuts(apart).length; return !c || `${some(c, 'cut')} left.`; };
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  prove: [
    {
      goal: 'Prove $((p\\to q)\\to p)\\to p$: close every branch.',
      check: proved,
      why: 'In the left branch two formulas stand on the right side. That is what makes this proof classical. Without it the formula cannot be proved, as section 7 explains.',
      hint: 'Press a formula with a connective in a branch that is still open.',
    },
    {
      goal: 'Prove $p\\lor q\\vdash\\neg p\\to q$ with at most five sequents.',
      check: (s) => { const p = proved(s), n = size(s.tree); return n > 5 ? `there are $${n}$ sequents. Reset and try another order.` : p; },
      why: 'The rules for $\\to$ and $\\neg$ here have one premise, and the rule for $\\lor$ on the left has two. If you split first, you take the right side apart twice.',
      hint: 'Which rule makes two branches? Leave it for the end.',
    },
    {
      goal: 'Prove $p\\to q\\vdash q\\to p$.',
      impossible: true,
      check: proved,
      why: 'A finished open branch always shows a case in which the claim is false: make its left side true and its right side false. Here this is $q$ true and $p$ false.',
    },
  ],
  copies: [
    {
      goal: 'Remove all cuts.',
      check: cutFree,
      why: 'The lemmas are gone, and all $16$ single steps are written down. With one more lemma there would be $32$.',
      hint: 'Press the yellow boxes.',
    },
    {
      goal: 'Remove all cuts by pressing only three times.',
      check: (s) => (s.presses > 3 ? `you removed $${s.presses}$ cuts. Reset and try another order.` : cutFree(s)),
      why: 'If a lemma is copied while its own proof still uses a lemma, that cut is copied too. From the top down, there is never more than one cut of each kind.',
      hint: 'Which lemma has a proof without cuts?',
    },
    {
      goal: 'Remove all cuts so that fewer than $16$ single steps are written down.',
      impossible: true,
      check: (s) => { const c = cutFree(s); return c === true ? '$16$ steps are written down.' : c; },
      why: 'Every order ends in the same proof. And no proof without cuts can be shorter: it has to use the step from $x$ to $x+1$ for each $x$ from $0$ to $15$, as the text below shows.',
    },
  ],
  hydra: [
    {
      goal: 'Kill the hydra with ten cuts.',
      check: (s) => (s.presses > 10 ? 'more than ten cuts. Reset and try again.' : !s.necks.length || `${some(heads(s.necks).length, 'head')} left.`),
      why: 'Ten is the smallest number. Cut the heads on necks as early as you can, because later cuts bring more copies.',
      hint: 'A head on the body does not grow back. Leave these for the end.',
    },
    {
      goal: 'Let the hydra live as long as you can: thirteen cuts.',
      check: (s) => (s.necks.length ? `${some(heads(s.necks).length, 'head')} left.` : s.presses === 13 || `it died after $${s.presses}$ cuts. Reset and try again.`),
      why: 'Thirteen is the largest number for this hydra. The later you cut a head on a neck, the more copies grow.',
      hint: 'Waste time first: cut the heads that sit on the body.',
    },
    {
      goal: 'Find a cut after which the ordinal is not smaller than before.',
      impossible: true,
      check: () => 'the ordinal has become smaller with every cut.',
      why: 'A cut replaces one term $\\omega^k$ by finitely many terms $\\omega^{k-1}$, or removes a $1$. However many copies grow, their sum is smaller than $\\omega^k$. So every battle ends.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

const r1 = (/** @type {number} */ v) => Math.round(v * 10) / 10;
/** @param {number} x @param {number} y @param {string} t @param {string} [more] @param {number} [px] */
const text = (x, y, t, more = '', px = 15) => `<text x="${r1(x)}" y="${r1(y)}" font-size="${px}"${more}>${t}</text>`;
const MID = ' text-anchor="middle"', SOFT = ' fill="var(--mute)"';
const wash = (/** @type {string} */ c) => `color-mix(in srgb, var(--${c}) 28%, var(--panel))`;
/** @param {number} x @param {number} y @param {number} w @param {number} h @param {string} fill @param {string} [line] @param {string} [more] */
const rect = (x, y, w, h, fill, line = 'var(--line)', more = '') => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${h}" rx="4" fill="${fill}" stroke="${line}"${more}/>`;

/** A little more than the width of a text at 16 px. @param {string} t */
const wide = (t) => [...t].reduce((a, c) => a + ('→⊢'.includes(c) ? 16 : '∧∨'.includes(c) ? 12 : '¬'.includes(c) ? 11 : '() ,'.includes(c) ? 5 : 9), 0);
const GAP = 26, ROW = 44, RULE = 26;
/** The formulas of a sequent and how wide each is. @param {Sequent} s */
function pieces(s) {
  /** @type {{ t: string, w: number, side?: 'left' | 'right', i?: number }[]} */ const out = [];
  s.left.forEach((f, i) => { if (i) out.push({ t: ',', w: 8 }); out.push({ t: show(f), w: wide(show(f)) + 10, side: 'left', i }); });
  out.push({ t: '⊢', w: 24 });
  s.right.forEach((f, i) => { if (i) out.push({ t: ',', w: 8 }); out.push({ t: show(f), w: wide(show(f)) + 10, side: 'right', i }); });
  return out;
}
/** @param {Sequent} s */
const own = (s) => pieces(s).reduce((a, p) => a + p.w, 0);
/** @param {Sequent} s @returns {number} */
export const span = (s) => Math.max(own(s) + (s.kids ? 2 * RULE : 0), (s.kids ?? []).reduce((a, k) => a + span(k) + GAP, -GAP));
/** @param {Sequent} s @returns {number} */
export const height = (s) => 1 + Math.max(0, ...(s.kids ?? []).map(height));

/**
 * The shapes of the picture; with `focus` null (the static form) no part is a button.
 * @param {Mode} mode @param {State} s @param {number | null} [focus]
 */
export function draw(mode, s, focus = null) {
  const out = /** @type {string[]} */ ([]);
  /** @param {number} k @param {string} shapes @param {[number, number, number, number]} box */
  const cell = (k, shapes, [x, y, w, h]) => out.push(focus === null ? shapes : `<g role="button" class="mv-cell" data-cell="${k}" tabindex="${k === focus ? 0 : -1}" aria-label="${describe(mode, s, k)}">${shapes}<rect class="mv-cell-pad" x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${h}" rx="4"/></g>`);
  const [W, H] = sizeOf(mode);
  if (mode === 'prove') {
    let k = 0;
    /** @param {Sequent} q @param {number} cx @param {number} y */
    const put = (q, cx, y) => {
      if (q.kids) {
        let x = cx - q.kids.reduce((a, c) => a + span(c) + GAP, -GAP) / 2;
        const mids = q.kids.map((c) => { const m = x + span(c) / 2; x += span(c) + GAP; put(c, m, y - ROW); return m; });
        const a = Math.min(cx - own(q) / 2, mids[0] - own(q.kids[0]) / 2), b = Math.max(cx + own(q) / 2, mids[mids.length - 1] + own(q.kids[q.kids.length - 1]) / 2);
        out.push(`<line x1="${r1(a)}" y1="${y - 26}" x2="${r1(b)}" y2="${y - 26}" stroke="var(--mute)" stroke-width="1.4"/>`, text(b + 4, y - 22, q.rule ?? '', SOFT, 13));
      }
      const done = !q.kids && closed(q), dead = !q.kids && stuck(q);
      let x = cx - own(q) / 2;
      if (done || dead) out.push(rect(x - 2, y - 18, own(q) + 4, 26, wash(done ? 'green' : 'pink')), text(cx, y - 24, done ? '✓ closed' : 'false case found', MID, 13));
      for (const p of pieces(q)) {
        const label = text(x + p.w / 2, y, p.t, MID, 16);
        if (!q.kids && !done && p.side && typeof q[p.side][p.i ?? 0] !== 'string') cell(k++, rect(x + 1, y - 18, p.w - 2, 26, wash('yellow'), 'var(--yellow)') + label, [x + 1, y - 18, p.w - 2, 26]);
        else out.push(label);
        x += p.w;
      }
    };
    put(s.tree, W / 2, H - 14);
  } else if (mode === 'copies') {
    const U = 27, X = 24, top = 24, R = 32, lemma = new Set(cuts(s.apart).map((i) => 2 * i));
    for (let i = 1; i < 16; i++) {
      const d = Math.floor(Math.log2(i)), w = U * LENGTH(i), x = X + w * (i - (1 << d)), y = top + R * (4 - d);
      if (written(s.apart, i)) {
        const shapes = rect(x + 1, y, w - 2, R - 5, lemma.has(i) ? wash('yellow') : wash('blue'), lemma.has(i) ? 'var(--yellow)' : 'var(--blue)') + text(x + w / 2, y + 18, `+${LENGTH(i)}`, MID);
        if (lemma.has(i)) cell(i, shapes, [x + 1, y, w - 2, R - 5]); else out.push(shapes);
        if (i > 7) for (const j of [0, 1]) out.push(rect(x + U * j + 1, y - R, U - 2, R - 5, 'var(--panel)', 'var(--mute)'), text(x + U * (j + 0.5), y - R + 18, '+1', MID, 13));
      } else if (written(s.apart, i >> 1)) out.push(rect(x + 1, y, w - 2, R - 5, 'none', 'var(--yellow)', ' stroke-dasharray="4 4"'), text(x + w / 2, y + 18, w > 150 ? 'the same lemma' : 'same', MID + SOFT, w > 60 ? 14 : 13));
    }
    for (const x of [0, 4, 8, 12, 16]) out.push(text(X + U * x, H - 4, String(x), MID + SOFT, 13));
  } else {
    const n = heads(s.necks).length, U = Math.min(64, 440 / Math.max(n, 1)), body = 176, mid = W / 2;
    let x = mid - (U * n) / 2, h = 0;
    const dot = (/** @type {number} */ cx, /** @type {number} */ y) => { const k = h++; cell(k, `<circle cx="${r1(cx)}" cy="${y}" r="13" fill="${wash('green')}" stroke="var(--green)" stroke-width="2"/><circle cx="${r1(cx - 4)}" cy="${y - 2}" r="1.8" fill="var(--ink)"/><circle cx="${r1(cx + 4)}" cy="${y - 2}" r="1.8" fill="var(--ink)"/>`, [cx - 20, y - 20, 40, 40]); };
    const neck = (/** @type {number[]} */ [a, b, c, d]) => `<line x1="${r1(a)}" y1="${b}" x2="${r1(c)}" y2="${d}" stroke="var(--green)" stroke-width="3"/>`;
    for (const k of s.necks) {
      const w = U * Math.max(k, 1), cx = x + w / 2;
      out.push(neck([mid, body, cx, 110]));
      if (k === 0) dot(cx, 110);
      else {
        for (let j = 0; j < k; j++) { out.push(neck([cx, 110, x + U * (j + 0.5), 48])); dot(x + U * (j + 0.5), 48); }
        out.push(`<circle cx="${r1(cx)}" cy="110" r="5" fill="var(--green)"/>`);
      }
      x += w;
    }
    out.push(`<ellipse cx="${mid}" cy="${body + 6}" rx="46" ry="16" fill="${wash('blue')}" stroke="var(--blue)" stroke-width="2"/>`, text(mid, body + 11, s.necks.length ? 'body' : 'dead', MID, 14));
    const line = [...s.past, ordinal(s.necks)], shown = line.slice(-6);
    out.push(text(mid, H - 12, `${line.length > 6 ? '… &gt; ' : ''}${shown.join(' &gt; ')}`, MID));
  }
  return out.join('');
}
