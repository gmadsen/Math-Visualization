#!/usr/bin/env node
// ABOUTME: Unit tests for scripts/lib/widget-design-rules.mjs, the pure logic behind audit-widget-design.mjs:
// ABOUTME: raw-maths and shouted-capitals text classification, hint cues, readout change stats and per-widget scoring.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  countWords, rawMathHits, shoutedWords, hintCue, readoutStats, widgetFailures, THRESHOLDS,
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

// The audit is advisory and no rebuild step runs it, so nothing else notices if it stops parsing.
test('audit-widget-design.mjs parses', () => {
  const script = fileURLToPath(new URL('./audit-widget-design.mjs', import.meta.url));
  const r = spawnSync(process.execPath, ['--check', script], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
});
