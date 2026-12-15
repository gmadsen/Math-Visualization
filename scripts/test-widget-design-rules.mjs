#!/usr/bin/env node
// ABOUTME: Unit tests for scripts/lib/widget-design-rules.mjs, the pure logic behind audit-widget-design.mjs:
// ABOUTME: raw-maths and shouted-capitals text classification, hint cues, readout change stats, figure-frame overflow and per-widget scoring.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  countWords, rawMathHits, shoutedWords, hintCue, readoutStats, widgetFailures, frameOverflow, frameCuts, emptyAtLoad, THRESHOLDS,
} from './lib/widget-design-rules.mjs';

test('countWords counts tokens with a letter or digit, ignoring punctuation-only tokens', () => {
  assert.equal(countWords(''), 0);
  assert.equal(countWords('  drag b — watch the trace  '), 5);
  assert.equal(countWords('p = 5 · a_p = 2'), 4);
  assert.equal(countWords('⟦\\frac{1}{2}⟧ is half'), 3);
});

test('rawMathHits: TeX and ASCII maths are hits', () => {
  const kinds = (s) => rawMathHits(s).map((h) => h.kind);
  assert.deepEqual(kinds('G_\\mathbb{Q} acts'), ['backslash', 'subsup', 'brace']);
  assert.ok(kinds('surjects onto mathbbQ').includes('texword'));
  assert.ok(kinds('Gal(K/mathbbQ)').includes('texword'));
  assert.ok(kinds('trace a_p = 2').includes('subsup'));
  assert.ok(kinds('x^2 + 1').includes('subsup'));
  assert.ok(kinds('f: A -> B').includes('arrow'));
  assert.ok(kinds('n <= 5').includes('ascii-op'));
  assert.ok(kinds('a != b').includes('ascii-op'));
  assert.ok(kinds('matrix [[1, 2], [3, 4]]').includes('matrix'));
  assert.ok(kinds('M = [1 2; 3 4]').includes('matrix'));
  assert.ok(kinds('value $x$ here').includes('dollar'));
  assert.ok(kinds('cost $\\alpha').includes('dollar'));
  assert.ok(kinds('sqrt(2) ≈ 1.41').includes('sqrt'));
  assert.ok(kinds('x**2').includes('ascii-op'));
});

test('rawMathHits: ordinary prose and typeset Unicode are not hits', () => {
  for (const s of [
    'drag the point — watch the trace',
    "the reader's guess",
    'well-defined, non-zero, left-exact',
    'see https://example.org/a-b for details',
    'the interval [0, 1] and the set {1, 2, 3}',
    'x² + y₁ = 3 → 4 ≤ 5 ≠ 6',
    'price $5 and $10',
    'step 3 of 10: G ⊗ H',
    'f′(x) = 2x',
    'snake—case and e.g. i.e.',
    'Fig. 2(a)',
    '<3 is a heart? no',
    // Continued-fraction notation is maths, not a bracket matrix.
    'continued fraction of √6: [2; 2] (period 1)',
    '√7 = [2; 1, 1, 1, 4]',
    // A string's end-of-text sentinel (Burrows–Wheeler) is data, not a TeX delimiter.
    'T = BANANA$ BWT = ANNB$AA F = $AAABNN',
  ]) assert.deepEqual(rawMathHits(s), [], s);
});

test('shoutedWords finds runs of five or more capitals not on the allowlist', () => {
  assert.deepEqual(shoutedWords('this is NOT allowed, but THIS IS WRONG', new Set()), ['WRONG']);
  assert.deepEqual(shoutedWords('NEVER mind the LASSO', new Set(['LASSO'])), ['NEVER']);
  assert.deepEqual(shoutedWords('SL2Z and GL(2) and ÉTALE', new Set()), ['ÉTALE']);
  assert.deepEqual(shoutedWords('ordinary text', new Set()), []);
  // A capitalised word inside a camel-case or mixed token is not shouting.
  assert.deepEqual(shoutedWords('McDONALD', new Set()), []);
  // Step sequences (a Dyck path "UUDUDD", coin flips "HHTHT") are data, not words.
  assert.deepEqual(shoutedWords('path UUUUDDDD and flips HHTHT', new Set()), []);
  // Nucleotide strings are sequences too.
  assert.deepEqual(shoutedWords('align GATTACA with UGGUAUUAGU', new Set()), []);
});

test('hintCue spots imperative verbs and what-to-look-for phrasing', () => {
  assert.deepEqual(hintCue('drag b: watch which numbers move'), { imperative: true, lookFor: true });
  assert.deepEqual(hintCue('Slide the extension b; trace is unchanged'), { imperative: true, lookFor: false });
  assert.deepEqual(hintCue('finite quotients fan out; G sits at the top'), { imperative: false, lookFor: false });
  assert.deepEqual(hintCue('notice how the orbit closes'), { imperative: true, lookFor: true });
  assert.deepEqual(hintCue('the kernel is shown in yellow'), { imperative: false, lookFor: false });
  assert.deepEqual(hintCue('as p grows, see the gap shrink'), { imperative: true, lookFor: true });
  assert.deepEqual(hintCue('high ε explores; low ε exploits the current best guess'), { imperative: false, lookFor: false });
  assert.deepEqual(hintCue('multiply two sums of two squares'), { imperative: true, lookFor: false });
});

test('readoutStats: word counts, change and the never-changing share', () => {
  const one = readoutStats(['a b c d']);
  assert.deepEqual(one, { loadWords: 4, maxWords: 4, changed: false, states: 1, staticShare: 1, staticWords: 4 });
  const s = readoutStats(['p = 5 so the trace is 2', 'p = 7 so the trace is -1', 'p = 5 so the trace is 2']);
  assert.equal(s.changed, true);
  assert.equal(s.states, 2);
  assert.equal(s.maxWords, 7);
  // "p", "so", "the", "trace", "is" survive every state; "5"/"7" and "2"/"-1" do not.
  assert.equal(s.staticWords, 5);
  assert.ok(Math.abs(s.staticShare - 5 / 7) < 1e-9);
  assert.deepEqual(readoutStats([]), { loadWords: 0, maxWords: 0, changed: false, states: 0, staticShare: 0, staticWords: 0 });
});

const clean = {
  hint: { present: true, words: 8, cue: { imperative: true, lookFor: true } },
  readouts: [{ loadWords: 10, maxWords: 12, changed: true, staticShare: 0.4, staticWords: 4 }],
  rawMath: [],
  minFontPx: 12,
  controls: [{ kind: 'range', status: 'live' }],
  deadStart: false,
  unnamedControls: 0,
  figuresWithoutAlt: 0,
  shouted: [],
  exercised: true,
};

test('widgetFailures: a clean widget fails nothing', () => {
  assert.deepEqual(widgetFailures(clean), []);
});

test('widgetFailures: each rule trips on its own threshold', () => {
  const ids = (patch) => widgetFailures({ ...clean, ...patch }).map((f) => f.rule);
  assert.deepEqual(ids({ hint: { present: false, words: 0, cue: { imperative: false, lookFor: false } } }), ['W1']);
  assert.deepEqual(ids({ hint: { present: true, words: 6, cue: { imperative: false, lookFor: false } } }), ['W1']);
  assert.deepEqual(ids({ readouts: [{ loadWords: 50, maxWords: THRESHOLDS.readoutMaxWords + 1, changed: true, staticShare: 0.1, staticWords: 3 }] }), ['W4']);
  assert.deepEqual(ids({ readouts: [{ loadWords: 12, maxWords: 12, changed: false, staticShare: 1, staticWords: 12 }] }), ['W4']);
  assert.deepEqual(ids({ readouts: [{ loadWords: 39, maxWords: 39, changed: true, staticShare: 0.9, staticWords: THRESHOLDS.readoutStaticWords }] }), ['W4']);
  assert.deepEqual(ids({ rawMath: [{ kind: 'subsup', where: 'svg', text: 'a_p' }] }), ['W5']);
  assert.deepEqual(ids({ minFontPx: 10.5 }), ['W6']);
  assert.deepEqual(ids({ controls: [{ kind: 'button', status: 'dead' }] }), ['W7']);
  assert.deepEqual(ids({ deadStart: true }), ['W7']);
  assert.deepEqual(ids({ unnamedControls: 1 }), ['W11']);
  assert.deepEqual(ids({ figuresWithoutAlt: 1 }), ['W11']);
  assert.deepEqual(ids({ shouted: ['WRONG'] }), ['W12']);
});

test('widgetFailures: an unchanging short readout is fine when no control was exercised', () => {
  // A widget with no controls (or none that could be exercised) cannot be
  // blamed for a readout that never changed.
  const r = { loadWords: 12, maxWords: 12, changed: false, staticShare: 1, staticWords: 12 };
  assert.deepEqual(widgetFailures({ ...clean, readouts: [r], exercised: false, controls: [] }), []);
  // Tiny static labels ("—") are not readouts worth flagging.
  const tiny = { loadWords: 1, maxWords: 1, changed: false, staticShare: 1, staticWords: 1 };
  assert.deepEqual(widgetFailures({ ...clean, readouts: [tiny] }), []);
});

test('widgetFailures: controls the driver could not judge are not dead', () => {
  assert.deepEqual(widgetFailures({ ...clean, controls: [{ kind: 'button', status: 'unknown' }, { kind: 'button', status: 'disabled' }] }), []);
});

test('emptyAtLoad: nothing drawn, a lone label or a lone dot is empty; one real shape is a figure', () => {
  assert.equal(emptyAtLoad(null), false, 'a widget with no figure has no dead start');
  assert.equal(emptyAtLoad({ kind: 'svg', marks: 0 }), true);
  assert.equal(emptyAtLoad({ kind: 'svg', marks: 1, lone: { text: true, span: 0.5 } }), true, '"press start to begin"');
  assert.equal(emptyAtLoad({ kind: 'svg', marks: 1, lone: { text: false, span: 0.03 } }), true, 'a single dot');
  assert.equal(emptyAtLoad({ kind: 'svg', marks: 1, lone: { text: false, span: 0.6 } }), false, 'one circle: the unknot');
  assert.equal(emptyAtLoad({ kind: 'svg', marks: 4 }), false);
  assert.equal(emptyAtLoad({ kind: 'canvas', marks: 0 }), true, 'a canvas of one colour');
  assert.equal(emptyAtLoad({ kind: 'canvas', marks: 7 }), false);
});

// A 600×300 px frame; rec() builds an element record that is visible and painted.
const frame = { w: 600, h: 300 };
const rec = (tag, box, extra = {}) => ({ tag, text: tag === 'text' ? 'label' : '', box, frame, visible: true, painted: true, clipped: false, inDefs: false, ...extra });

test('frameOverflow: labels inside, flush or barely over the edge are fine', () => {
  assert.equal(frameOverflow(rec('text', { l: 10, t: 10, r: 60, b: 24 })), null);
  // The em box of a label sitting on the bottom edge pokes out a pixel or two.
  assert.equal(frameOverflow(rec('text', { l: 10, t: 288, r: 60, b: 302 })), null);
  assert.equal(frameOverflow(rec('text', { l: -2, t: 100, r: 40, b: 114 })), null);
});

test('frameOverflow: a label past the edge is cut off; one wholly outside is gone', () => {
  assert.deepEqual(frameOverflow(rec('text', { l: 500, t: 100, r: 640, b: 114 })), { kind: 'label', out: 40, whole: false });
  assert.deepEqual(frameOverflow(rec('text', { l: 200, t: 320, r: 260, b: 334 })), { kind: 'label', out: 34, whole: true });
  assert.deepEqual(frameOverflow(rec('text', { l: 10, t: -12, r: 60, b: 2 })), { kind: 'label', out: 12, whole: false });
});

test('frameOverflow: invisible, unpainted, clipped, defs and empty elements are never cut off', () => {
  const far = { l: 700, t: 100, r: 760, b: 114 };
  assert.equal(frameOverflow(rec('text', far, { visible: false })), null);
  assert.equal(frameOverflow(rec('text', far, { painted: false })), null);
  assert.equal(frameOverflow(rec('text', far, { clipped: true })), null);
  assert.equal(frameOverflow(rec('text', far, { inDefs: true })), null);
  assert.equal(frameOverflow(rec('text', far, { text: '  ' })), null);
  assert.equal(frameOverflow(rec('circle', { l: 700, t: 100, r: 710, b: 110 }, { visible: false })), null);
});

test('frameOverflow: marks are judged leniently', () => {
  // A plotted curve or axis running off the plot area is not a defect.
  assert.equal(frameOverflow(rec('path', { l: -40, t: 20, r: 640, b: 280 })), null);
  assert.equal(frameOverflow(rec('line', { l: 0, t: -50, r: 0, b: 350 })), null);
  assert.equal(frameOverflow(rec('polyline', { l: 100, t: -200, r: 140, b: 200 })), null);
  // A background or panel rect, even a little larger than the frame.
  assert.equal(frameOverflow(rec('rect', { l: -5, t: -5, r: 605, b: 305 })), null);
  // A mark only a sliver outside (here 10% of its box) is not.
  assert.equal(frameOverflow(rec('rect', { l: 100, t: 200, r: 140, b: 310 })), null);
  // A mark within the pixel tolerance of the edge.
  assert.equal(frameOverflow(rec('circle', { l: 592, t: 100, r: 602, b: 110 })), null);
});

test('frameOverflow: a dot half outside, a bar taller than the plot, a marker wholly outside are cut off', () => {
  assert.deepEqual(frameOverflow(rec('circle', { l: 594, t: 100, r: 610, b: 116 })), { kind: 'mark', out: 10, whole: false });
  assert.deepEqual(frameOverflow(rec('rect', { l: 300, t: -60, r: 320, b: 100 })), { kind: 'mark', out: 60, whole: false });
  assert.deepEqual(frameOverflow(rec('circle', { l: 640, t: 100, r: 650, b: 110 })), { kind: 'mark', out: 50, whole: true });
  // A short tick or arrow segment that pokes out.
  assert.deepEqual(frameOverflow(rec('line', { l: 300, t: 290, r: 300, b: 330 })), { kind: 'mark', out: 30, whole: false });
});

test('frameCuts: one entry per element across states, load state wins, largest overflow kept', () => {
  const a = rec('text', { l: 580, t: 10, r: 620, b: 24 }, { text: 'x = 3' });
  const b = rec('text', { l: 580, t: 10, r: 660, b: 24 }, { text: 'x = 3' });
  const c = rec('text', { l: 10, t: 10, r: 60, b: 24 }, { text: 'inside' });
  const d = rec('circle', { l: 640, t: 100, r: 650, b: 110 });
  const cuts = frameCuts([{ state: 'load', rec: a }, { state: 'range s=max', rec: b }, { state: 'load', rec: c }, { state: 'button next', rec: d }]);
  assert.equal(cuts.patternMarks, 0);
  assert.deepEqual(cuts.labels, [{ kind: 'label', tag: 'text', text: 'x = 3', out: 60, whole: false, state: 'load' }]);
  assert.equal(cuts.marks.length, 1);
  assert.equal(cuts.marks[0].state, 'button next');
});

test('frameCuts: many cut-off marks of one tag are a cropped pattern, not judged', () => {
  const dot = (x) => ({ state: 'load', rec: rec('circle', { l: x, t: 295, r: x + 10, b: 305 }) });
  const lattice = frameCuts([0, 40, 80, 120, 160, 200].map(dot));
  assert.deepEqual([lattice.marks.length, lattice.patternMarks], [0, 6]);
  const few = frameCuts([0, 40, 80, 120, 160].map(dot));
  assert.deepEqual([few.marks.length, few.patternMarks], [5, 0]);
});

test('widgetFailures: a cut-off label or mark fails W6, with where it was seen', () => {
  const lab = { kind: 'label', tag: 'text', text: 'q', out: 9, whole: false, state: 'range q' };
  const f = widgetFailures({ ...clean, frameCut: { labels: [lab], marks: [] } });
  assert.deepEqual(f, [{ rule: 'W6', why: "1 label(s) cut off by the figure's frame after controls" }]);
  const g = widgetFailures({ ...clean, minFontPx: 9.5, frameCut: { labels: [], marks: [{ ...lab, kind: 'mark', state: 'load' }] } });
  assert.deepEqual(g, [{ rule: 'W6', why: "smallest text 9.5 px; 1 mark(s) cut off by the figure's frame at load" }]);
});

test('frameOverflow: an HTML label over a figure is judged like an SVG label; one its container lets spill says so', () => {
  const html = (box, extra) => rec('html-text', box, { text: 'tangent at a', ...extra });
  assert.equal(frameOverflow(html({ l: 500, t: 100, r: 602, b: 114 })), null);
  assert.deepEqual(frameOverflow(html({ l: 520, t: 100, r: 617, b: 114 })), { kind: 'label', out: 17, whole: false });
  assert.deepEqual(frameOverflow(html({ l: 520, t: 100, r: 617, b: 114 }, { spills: true })), { kind: 'label', out: 17, whole: false, spills: true });
  assert.equal(frameOverflow(html({ l: 520, t: 100, r: 617, b: 114 }, { clipped: true })), null);
  assert.equal(frameOverflow(html({ l: 520, t: 100, r: 617, b: 114 }, { text: ' ' })), null);
});

test('frameOverflow: text drawn on a canvas past its bitmap is a cut-off label', () => {
  const cv = (box) => rec('canvas-text', box, { text: '10³' });
  assert.equal(frameOverflow(cv({ l: 570, t: 280, r: 600, b: 298 })), null);
  assert.deepEqual(frameOverflow(cv({ l: 585, t: 280, r: 615, b: 298 })), { kind: 'label', out: 15, whole: false });
  assert.deepEqual(frameOverflow(cv({ l: 610, t: 280, r: 640, b: 298 })), { kind: 'label', out: 40, whole: true });
});

test('frameCuts: HTML and canvas labels are kept apart from SVG labels of the same text, and carry spills', () => {
  const box = { l: 590, t: 10, r: 640, b: 24 };
  const cuts = frameCuts([
    { state: 'load', rec: rec('text', box, { text: 'a' }) },
    { state: 'load', rec: rec('html-text', box, { text: 'a', spills: true }) },
    { state: 'load', rec: rec('canvas-text', box, { text: 'a' }) },
  ]);
  assert.deepEqual(cuts.labels.map((e) => [e.tag, e.spills]), [['text', undefined], ['html-text', true], ['canvas-text', undefined]]);
});

test('widgetFailures: a label spilling out of an unclipped figure is named apart from cut-off ones', () => {
  const lab = { kind: 'label', tag: 'html-text', text: 'q', out: 9, whole: false, state: 'load' };
  const f = widgetFailures({ ...clean, frameCut: { labels: [lab, { ...lab, text: 'r', spills: true }], marks: [] } });
  assert.deepEqual(f, [{ rule: 'W6', why: "1 label(s) cut off by the figure's frame at load; 1 label(s) spilling out of the figure's frame at load" }]);
});

// The audit is advisory and no rebuild step runs it, so nothing else notices if it stops parsing.
test('audit-widget-design.mjs parses', () => {
  const script = fileURLToPath(new URL('./audit-widget-design.mjs', import.meta.url));
  const r = spawnSync(process.execPath, ['--check', script], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
});
