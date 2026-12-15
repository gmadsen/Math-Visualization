// ABOUTME: Pure rules behind audit-widget-design.mjs: classifies widget text (untypeset maths, shouted capitals, hint cues),
// ABOUTME: summarises readout states, and turns one widget's measurements into failures of the docs/design-principles.md rules.
//
// Everything here is DOM-free so it can be unit-tested (test-widget-design-rules.mjs)
// and re-run over a saved JSON without a browser. The browser driver collects
// raw facts (text, font sizes, which controls changed anything); this module
// decides what counts as a failure. Every threshold is in THRESHOLDS so the
// report can print exactly what was used.

export const THRESHOLDS = {
  // W4: "at most two short sentences (about 40 words)".
  readoutMaxWords: 40,
  // W4: a readout that never changed while controls were exercised, and has at
  // least this many words, is a caption, not state. Below it ("—", "n = 3")
  // an unchanging label is not worth flagging.
  readoutStaticMinWords: 5,
  // W4: a readout that does change but carries at least this many words that
  // never change across states is mostly fixed exposition.
  readoutStaticWords: 25,
  // W6: "no label smaller than about 11 px as rendered".
  minFontPx: 11,
  tinyFontPx: 9,
  // W6 frame: how far (rendered px) a box may poke past the figure's frame
  // before it counts as cut off. A <text> box is the font's em box, a little
  // taller than the glyphs, so a label sitting flush on the edge measures 1–2 px out.
  cutLabelPx: 3,
  cutMarkPx: 3,
  // A mark counts as cut off only when at least this share of its box is outside.
  cutMarkShare: 0.2,
  // A curve, line or shape spanning more than this share of the frame (in either
  // direction) is a plot that may run off the plot area on purpose; never judged.
  longMarkShare: 0.4,
  // A rect covering this share of the frame is a background or panel.
  backgroundShare: 0.85,
  // This many cut-off marks of one tag in one widget are a cropped pattern.
  patternMarks: 6,
  // W7: a figure whose only mark is a shape spanning at least this share of
  // the figure's width or height is a picture (one circle is the unknot);
  // smaller, it is a stray dot in an empty figure.
  loneMarkSpan: 0.2,
};

/** Tokens containing a letter or digit. A typeset formula arrives as one ⟦…⟧ token. */
export function countWords(text) {
  if (!text) return 0;
  return text.split(/\s+/).filter((t) => /[\p{L}\p{N}]/u.test(t)).length;
}

// W5 patterns, each tuned against prose: no hyphen, apostrophe, dash, URL,
// interval "[0, 1]", set "{1, 2}", currency "$5" or Unicode maths matches.
// TeX command names that are not English words, seen when a script strips the
// backslash and braces from TeX ("\mathbb{Q}" → "mathbbQ").
const TEX_WORDS = 'mathbb|mathbf|mathrm|mathcal|mathfrak|mathscr|mathsf|mathit|operatorname|dfrac|tfrac|frac|cdots|ldots|infty|otimes|oplus|langle|rangle|leq|geq|neq|mapsto|varphi|varepsilon|overline|widehat|widetilde|textbf|textrm|hookrightarrow|twoheadrightarrow|rightarrow|leftarrow|Rightarrow';
const RAW_MATH = [
  // "$x$", "$\alpha", "$G_": a TeX delimiter. "$5" is currency; "BANANA$" and
  // "$AAABNN" are a string's end-of-text sentinel next to capital-letter data.
  ['dollar', /(?<![A-Z])\$(?=[a-z\\{(]|[A-Z](?![A-Z]))/],
  ['backslash', /\\[A-Za-z]{2,}|\\[,;!{}]/],
  ['texword', new RegExp(`(?<![\\\\A-Za-z])(?:${TEX_WORDS})(?![a-z])`)],
  // a_p, x^2, G_\mathbb, (a+b)^n, snake_case identifiers.
  ['subsup', /[A-Za-z0-9)\]}][_^][A-Za-z0-9({\\]/],
  // TeX argument braces glued to a command or a sub/superscript: "mathbb{", "^{".
  ['brace', /[A-Za-z_^]\{/],
  ['arrow', /<-|-{1,2}>|=>|\|->/],
  ['ascii-op', /<=|>=|!=|==|\*\*/],
  // Bracket matrices: "[[1, 2], [3, 4]]" or "[1 2; 3 4]" (at least two entries
  // before the ";", so a continued fraction "[2; 1, 1, 4]" is not one).
  ['matrix', /\[\s*\[|\[\s*-?[\d.]+[\s,]+-?[\d.]+[^\];\n]*;[^\]\n]*\]/],
  ['sqrt', /\bsqrt\b/],
];

/** Kinds of untypeset maths found in one visible text run, in a fixed order, each once. */
export function rawMathHits(text) {
  const out = [];
  for (const [kind, re] of RAW_MATH) {
    const m = text.match(re);
    if (m) out.push({ kind, match: m[0] });
  }
  return out;
}

/**
 * Words of five or more capital letters (whole tokens, letters only) not on
 * the allowlist, deduplicated in order of appearance. "SL2Z", "McDONALD",
 * four-letter acronyms, two-letter step sequences ("UUDUDD", a Dyck path)
 * and DNA/RNA strings ("GATTACA") are not shouting.
 */
export function shoutedWords(text, allowlist) {
  const out = [];
  for (const tok of text.split(/[^\p{L}\p{N}]+/u)) {
    if (!/^\p{Lu}{5,}$/u.test(tok) || new Set(tok).size <= 2 || /^[ACGTU]+$/.test(tok)) continue;
    if (!allowlist.has(tok) && !out.includes(tok)) out.push(tok);
  }
  return out;
}

// Acronyms and names conventionally written in capitals, from listing every
// 5+-capital word in the corpus's widget text (audit-widget-design.mjs run at
// d2c2a669) and keeping only those; everything else on that list was emphasis.
// BANANA / AAABNN are the string-algorithm example and its Burrows–Wheeler transform.
export const ACRONYM_ALLOWLIST = new Set(['AAABNN', 'BANANA', 'DTIME', 'HOMFLY', 'LMFDB', 'NPSPACE', 'POMDP', 'PSPACE', 'REINFORCE', 'SARSA']);

// W1 cue words. A hint "says what to do" when a clause opens with an
// imperative verb; it "says what to look for" when it names an act of looking.
const IMPERATIVE = new Set(('drag slide click tap pick choose select toggle step move watch see notice observe look '
  + 'compare try press hover scrub adjust change increase decrease vary raise lower type enter play use turn set '
  + 'push pull rotate spin zoom pan flip draw sketch add remove delete reset run follow count guess predict find '
  + 'check switch cycle shift apply place put hit edit sweep tweak grab build start shrink grow walk iterate split '
  + 'merge swap mark trace plot compute solve fix let take make cross crank dial tick untick hold release click/drag '
  + 'drop slide/drag drag/slide nudge flick scroll animate animate/step sample generate roll draw/drag explore '
  + 'perturb randomise randomize re-roll reroll shuffle choose/drag press/drag test fill pick/drag open toggle/drag '
  + 'march advance replay rerun read spot deform morph multiply tensor').split(/\s+/));
// "guess" only counts as a clause-opening verb: as a noun ("the best guess") it is no cue.
const LOOK_FOR = /\b(watch|watching|notice|see|observe|look|compare|note|predict|spot|find)\b/;

/** { imperative, lookFor } for a hint line. A heuristic: the report labels it as one. */
export function hintCue(text) {
  const t = (text || '').toLowerCase();
  const clauses = t.split(/[;:,.!?()—–·•|]|\bthen\b|\band\b/);
  const imperative = clauses.some((c) => {
    const first = c.replace(/^[^\p{L}]+/u, '').split(/\s+/)[0];
    return IMPERATIVE.has(first);
  });
  return { imperative, lookFor: LOOK_FOR.test(t) };
}

function bag(text) {
  const m = new Map();
  for (const tok of text.split(/\s+/)) if (/[\p{L}\p{N}]/u.test(tok)) m.set(tok, (m.get(tok) || 0) + 1);
  return m;
}

/**
 * Summary of one readout's text across every state the driver recorded
 * (load first). staticWords counts words present, with multiplicity, in every
 * distinct state; staticShare divides that by the longest state's length.
 */
export function readoutStats(states) {
  if (!states.length) return { loadWords: 0, maxWords: 0, changed: false, states: 0, staticShare: 0, staticWords: 0 };
  const distinct = [...new Set(states)];
  const words = distinct.map(countWords);
  const maxWords = Math.max(...words);
  let common = bag(distinct[0]);
  for (const s of distinct.slice(1)) {
    const b = bag(s);
    const next = new Map();
    for (const [k, n] of common) if (b.has(k)) next.set(k, Math.min(n, b.get(k)));
    common = next;
  }
  const staticWords = [...common.values()].reduce((a, b) => a + b, 0);
  return {
    loadWords: countWords(states[0]),
    maxWords,
    changed: distinct.length > 1,
    states: distinct.length,
    staticShare: maxWords ? staticWords / maxWords : 0,
    staticWords,
  };
}

/**
 * W6 frame: is one SVG element cut off by its figure's frame? Returns null, or
 * { kind: 'label' | 'mark', out, whole } with out the rendered px past the frame.
 *
 * rec = { tag, text, box: {l, t, r, b}, frame: {w, h}, visible, painted, clipped, inDefs, spills? }
 * tag is the SVG element's tag, 'html-text' for an HTML label positioned over
 * the figure, or 'canvas-text' for text drawn on a 2D canvas (see
 * lib/figure-frames.mjs). box is the element's screen box in px relative to the
 * frame's top-left corner (the SVG's or canvas's content box, which is what the
 * browser clips to). spills: an HTML label no container clips, so it is drawn
 * outside the frame rather than cut there; reported all the same. visible: not
 * display:none, visibility:hidden or opacity 0 (itself or an ancestor). painted:
 * a fill or stroke that is not none or fully transparent. clipped: a clip-path,
 * mask or nested <svg> between it and the figure. inDefs: inside defs, clipPath,
 * mask, marker, pattern or symbol (never drawn where it is).
 *
 * A label poking out at all is a defect. Marks are judged leniently: lines,
 * paths and shapes spanning a large part of the frame (curves and axes that run
 * off the plot area), background rects, and marks mostly inside are not.
 */
const LABEL_TAGS = new Set(['text', 'html-text', 'canvas-text']);

export function frameOverflow(rec, t = THRESHOLDS) {
  if (!rec.visible || !rec.painted || rec.clipped || rec.inDefs) return null;
  const { l, t: top, r, b } = rec.box;
  const { w, h } = rec.frame;
  const out = Math.max(-l, r - w, -top, b - h);
  const whole = r <= 0 || l >= w || b <= 0 || top >= h;
  if (LABEL_TAGS.has(rec.tag)) {
    if (!rec.text || !rec.text.trim()) return null;
    if (out <= t.cutLabelPx) return null;
    return rec.spills ? { kind: 'label', out: Math.round(out), whole, spills: true } : { kind: 'label', out: Math.round(out), whole };
  }
  if (out <= t.cutMarkPx) return null;
  const bw = r - l, bh = b - top;
  if (rec.tag === 'rect') {
    if (bw * bh >= t.backgroundShare * w * h) return null;
  } else if (bw > t.longMarkShare * w || bh > t.longMarkShare * h) return null;
  // Share of the box outside the frame (a segment's zero-width box counts as 1 px wide).
  const W = Math.max(bw, 1), H = Math.max(bh, 1);
  const iw = Math.max(0, Math.min(l + W, w) - Math.max(l, 0));
  const ih = Math.max(0, Math.min(top + H, h) - Math.max(top, 0));
  return 1 - (iw * ih) / (W * H) >= t.cutMarkShare ? { kind: 'mark', out: Math.round(out), whole } : null;
}

/**
 * Every element frameOverflow judges cut off, over all recorded states, one
 * entry per distinct element: { labels: [...], marks: [...], patternMarks }, each entry
 * { tag, text, out, whole, state } with the largest overflow seen. An element is
 * identified by tag and text (a mark, which has none, by tag and its box rounded
 * to 8 px), so a label that slides as a control moves counts once. state is
 * 'load' when it was already cut off at load, else the action that produced it.
 * cands = [{ state, rec }].
 */
export function frameCuts(cands, t = THRESHOLDS) {
  const by = new Map();
  for (const { state, rec } of cands) {
    const v = frameOverflow(rec, t);
    if (!v) continue;
    const id = LABEL_TAGS.has(rec.tag) ? `${rec.tag}|${rec.text}` : `${rec.tag}|${(rec.text || '')}|${[rec.box.l, rec.box.t].map((x) => Math.round(x / 8)).join(',')}`;
    const prev = by.get(id);
    const e = { kind: v.kind, tag: rec.tag, text: (rec.text || '').slice(0, 40), out: v.out, whole: v.whole, state };
    if (v.spills) e.spills = true;
    if (!prev) by.set(id, e);
    else {
      if (state === 'load') prev.state = 'load';
      if (v.out > prev.out) { prev.out = v.out; prev.whole = v.whole; if (prev.state !== 'load') prev.state = state; }
    }
  }
  const all = [...by.values()];
  const marks = all.filter((e) => e.kind === 'mark');
  // Many cut-off marks of one kind are a pattern the frame crops on purpose (a
  // lattice, a tiling, a point cloud, a heat-map running past the plot), like a
  // curve running off it; they are counted apart and not judged.
  const perTag = new Map();
  for (const e of marks) perTag.set(e.tag, (perTag.get(e.tag) || 0) + 1);
  const pattern = (e) => perTag.get(e.tag) >= t.patternMarks;
  return { labels: all.filter((e) => e.kind === 'label'), marks: marks.filter((e) => !pattern(e)), patternMarks: marks.filter(pattern).length };
}

/**
 * W7 dead start, a heuristic. `marks` describes the widget's largest figure at
 * load: { kind: 'svg', marks, lone? } with `lone` = { text, span } for the
 * first mark (span: the larger of its width and height as shares of the
 * figure's), or { kind: 'canvas', marks } with the number of distinct colours
 * (0 for a canvas of one colour). Empty: nothing drawn, or a single thing that
 * is not a picture, i.e. a lone label ("press start") or a lone dot.
 */
export function emptyAtLoad(marks, t = THRESHOLDS) {
  if (!marks) return false;
  if (marks.kind === 'canvas') return marks.marks <= 1;
  if (marks.marks === 0) return true;
  return marks.marks === 1 && (marks.lone.text || marks.lone.span < t.loneMarkSpan);
}

export const RULES = ['W1', 'W4', 'W5', 'W6', 'W7', 'W11', 'W12'];

/**
 * Rule failures for one widget's measurements, one entry per failed rule:
 * [{ rule, why }]. A widget's score is the length of this list.
 *
 * m = { hint: {present, words, cue}, readouts: [readoutStats…], rawMath: [hits],
 *       minFontPx, controls: [{kind, status}], deadStart, unnamedControls,
 *       figuresWithoutAlt, shouted: [words], exercised, frameCut: frameCuts(…) }
 * Control status: 'live' | 'dead' | 'disabled' | 'unknown' (animated widget,
 * hidden control, or an action the driver could not perform) — only 'dead' fails.
 */
export function widgetFailures(m, t = THRESHOLDS) {
  const out = [];
  if (!m.hint.present) out.push({ rule: 'W1', why: 'no hint line' });
  else if (!m.hint.cue.imperative && !m.hint.cue.lookFor) out.push({ rule: 'W1', why: 'hint has no action or look-for cue (heuristic)' });

  const w4 = [];
  for (const r of m.readouts) {
    if (r.maxWords > t.readoutMaxWords) w4.push(`readout up to ${r.maxWords} words`);
    else if (m.exercised && !r.changed && r.maxWords >= t.readoutStaticMinWords) w4.push(`readout of ${r.maxWords} words never changed`);
    else if (r.changed && r.staticWords >= t.readoutStaticWords) w4.push(`readout has ${r.staticWords} never-changing words`);
  }
  if (w4.length) out.push({ rule: 'W4', why: w4.join('; ') });

  if (m.rawMath.length) out.push({ rule: 'W5', why: `${m.rawMath.length} untypeset text run(s)` });
  const w6 = [];
  if (m.minFontPx != null && m.minFontPx < t.minFontPx) w6.push(`smallest text ${m.minFontPx.toFixed(1)} px`);
  const cut = m.frameCut || { labels: [], marks: [] };
  const where = (xs) => (xs.some((x) => x.state === 'load') ? 'at load' : 'after controls');
  const cutLabels = cut.labels.filter((x) => !x.spills), spilt = cut.labels.filter((x) => x.spills);
  if (cutLabels.length) w6.push(`${cutLabels.length} label(s) cut off by the figure's frame ${where(cutLabels)}`);
  if (spilt.length) w6.push(`${spilt.length} label(s) spilling out of the figure's frame ${where(spilt)}`);
  if (cut.marks.length) w6.push(`${cut.marks.length} mark(s) cut off by the figure's frame ${where(cut.marks)}`);
  if (w6.length) out.push({ rule: 'W6', why: w6.join('; ') });

  const dead = m.controls.filter((c) => c.status === 'dead');
  const w7 = [];
  if (dead.length) w7.push(`${dead.length} dead control(s)`);
  if (m.deadStart) w7.push('figure empty at load (heuristic)');
  if (w7.length) out.push({ rule: 'W7', why: w7.join('; ') });

  const w11 = [];
  if (m.unnamedControls) w11.push(`${m.unnamedControls} unnamed control(s)`);
  if (m.figuresWithoutAlt) w11.push(`${m.figuresWithoutAlt} figure(s) without text alternative`);
  if (w11.length) out.push({ rule: 'W11', why: w11.join('; ') });

  if (m.shouted.length) out.push({ rule: 'W12', why: m.shouted.slice(0, 5).join(', ') });
  return out;
}
