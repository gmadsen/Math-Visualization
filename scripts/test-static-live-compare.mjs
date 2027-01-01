#!/usr/bin/env node
// ABOUTME: Unit and corpus static-markup tests for scripts/lib/static-live-compare.mjs (#637 item 5):
// ABOUTME: verifies missing-label detection, premature answer reveals, mount failures, layout shifts, and live corpus fallbacks.

import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { readTopicPage, storySlugs } from './lib/site-files.mjs';
import {
  compareWidgetFrames,
  formatStaticLiveMarkdown,
  inspectStaticMarkup,
  isSubstantiveLabel,
  normalizeLabel,
  resolveTargetPath,
  summarizeStaticLiveReport,
} from './lib/static-live-compare.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function snap(overrides = {}) {
  return {
    slug: 'real-analysis',
    widgetId: 'w-mvt',
    figure: 'mean-value-theorem',
    figureState: 'static',
    widgetWidth: 720,
    widgetHeight: 420,
    figureWidth: 680,
    figureHeight: 320,
    overflowPx: 0,
    labels: ['f(x)', 'secant', 'a', 'b', '0', '1', '2'],
    hasMetTarget: false,
    visibleReveals: [],
    hiddenRevealTexts: [],
    visibleText: 'Drag x to match the secant slope.',
    ...overrides,
  };
}

test('normalizeLabel, isSubstantiveLabel, and resolveTargetPath handle topics and stories', () => {
  assert.equal(normalizeLabel('  f(x) \u2212 1  '), 'f(x) - 1');
  assert.equal(isSubstantiveLabel('f(x)'), true);
  assert.equal(isSubstantiveLabel('π/2'), true);
  assert.equal(isSubstantiveLabel('-2.5'), false);
  assert.equal(isSubstantiveLabel('0'), false);
  assert.equal(isSubstantiveLabel('   '), false);

  const stories = new Set(storySlugs(repoRoot));
  assert.ok(stories.has('sound-to-wavelets'), 'expected sound-to-wavelets story in repo');
  assert.equal(resolveTargetPath('sound-to-wavelets', stories), 'stories/sound-to-wavelets.html');
  assert.equal(resolveTargetPath('stories/sound-to-wavelets', stories), 'stories/sound-to-wavelets.html');
  assert.equal(resolveTargetPath('real-analysis', stories), 'real-analysis.html');
  assert.equal(resolveTargetPath('index.html', stories), 'index.html');
});

test('compareWidgetFrames reports zero findings when static fallback and first live frame agree', () => {
  const s = snap({ figureState: 'static' });
  const l = snap({
    figureState: 'live',
    widgetHeight: 432,
    labels: ['y = f(x)', 'secant', 'a', 'b', '-1', '0', '1'],
    hiddenRevealTexts: ['The guaranteed mean-value point is c = 1.15.'],
  });
  const res = compareWidgetFrames(s, l);
  assert.deepEqual(res.findings, []);
  assert.equal(res.metrics.heightDeltaPx, 12);
});

test('compareWidgetFrames detects missing labels, premature reveals, reveal leaks, mount failures, and major layout shifts', () => {
  // 1. Missing live label + major height shift + horizontal overflow
  const r1 = compareWidgetFrames(
    snap({ figureState: 'static', widgetHeight: 300, labels: ['f(x)', 'secant', 'tangent'] }),
    snap({ figureState: 'live', widgetHeight: 520, overflowPx: 24, labels: ['f(x)'] }),
  );
  const kinds1 = r1.findings.map((f) => f.kind);
  assert.ok(kinds1.includes('missing-live-label'));
  assert.ok(kinds1.includes('layout-shift'));
  assert.ok(kinds1.includes('horizontal-overflow'));

  // 2. Unlabeled static fallback + premature reveal + static leak of hidden live reveal
  const r2 = compareWidgetFrames(
    snap({
      figureState: 'static',
      labels: ['0', '1'],
      visibleText: 'Answer: the guaranteed mean-value point is c = 1.15.',
    }),
    snap({
      figureState: 'live',
      labels: ['f(x)', 'secant', 'tangent'],
      hasMetTarget: true,
      hiddenRevealTexts: ['the guaranteed mean-value point is c = 1.15.'],
    }),
  );
  const kinds2 = r2.findings.map((f) => f.kind);
  assert.ok(kinds2.includes('missing-static-labels'));
  assert.ok(kinds2.includes('premature-reveal'));
  assert.ok(kinds2.includes('static-reveal-leak'));

  // 3. Failed mount + zero-height static fallback
  const r3 = compareWidgetFrames(
    snap({ figureState: 'static', figureHeight: 0 }),
    snap({ figureState: 'static' }),
  );
  const kinds3 = r3.findings.map((f) => f.kind);
  assert.ok(kinds3.includes('empty-static-fallback'));
  assert.ok(kinds3.includes('mount-failed'));

  // 4. Widget present in static fallback but removed/id-dropped during live init
  const r4 = compareWidgetFrames(snap({ figureState: 'static' }), null);
  assert.deepEqual(r4.findings.map((f) => f.kind), ['widget-missing-live']);

  const summary = summarizeStaticLiveReport([r1, r2, r3, r4]);
  assert.equal(summary.widgetsChecked, 4);
  assert.equal(summary.cleanWidgets, 0);
  assert.ok(summary.totalFindings >= 8);
  const md = formatStaticLiveMarkdown(summary);
  assert.match(md, /# Static Fallback vs\. First Live Frame Audit/);
  assert.match(md, /`missing-live-label`/);
  assert.match(md, /`premature-reveal`/);
  assert.match(md, /`widget-missing-live`/);
});

test('inspectStaticMarkup catches invalid viewBox and premature static reveals including MVTeach panels', () => {
  const badHtml = `
    <div class="widget" id="w-bad" data-figure="demo" data-figure-state="static">
      <svg class="mv-static" viewBox="0 0 0 100"></svg>
      <div class="mv-targets" data-state="met"></div>
      <div class="mv-commit" data-state="revealed">
        <div class="mv-commit-out"><strong>Your prediction holds.</strong> The limit is 1.</div>
      </div>
      <div class="mv-predict-reveal">The answer is 42.</div>
    </div>
    <div class="widget" id="w-marked" data-figure="demo" data-figure-state="static">
      <svg class="mv-static" viewBox="0 0 200 100"></svg>
      <div class="mv-choices is-marked"></div>
    </div>
    <div class="widget" id="w-committed" data-figure="demo" data-figure-state="static">
      <svg class="mv-static" viewBox="0 0 200 100"></svg>
      <div class="mv-commit" data-state="committed">
        <div class="mv-commit-out">Your chosen point: (1, 2)</div>
      </div>
    </div>
    <div class="widget" id="w-asking" data-figure="demo" data-figure-state="static">
      <svg class="mv-static" viewBox="0 0 200 100"></svg>
      <div class="mv-commit" data-state="asking">
        <div class="mv-commit-out"></div>
      </div>
    </div>
  `;
  const res = inspectStaticMarkup(badHtml, 'demo');
  assert.equal(res.staticWidgets.length, 4);
  const badFindings = res.findings.filter((f) => f.widgetId === 'w-bad').map((f) => f.kind);
  assert.ok(badFindings.includes('invalid-static-viewbox'));
  assert.equal(badFindings.filter((k) => k === 'premature-reveal').length, 3);
  assert.deepEqual(
    res.findings.filter((f) => f.widgetId === 'w-marked').map((f) => f.kind),
    ['premature-reveal'],
  );
  // Non-revealed commitment readouts (asking/committed) must not be flagged as premature reveals.
  assert.deepEqual(res.findings.filter((f) => f.widgetId === 'w-committed'), []);
  assert.deepEqual(res.findings.filter((f) => f.widgetId === 'w-asking'), []);
});

test('corpus static fallbacks on foundational figure pages have valid svg.mv-static and no premature reveals', () => {
  for (const slug of ['real-analysis', 'linear-algebra', 'mobius-transformations', 'probabilistic-method']) {
    const res = inspectStaticMarkup(readTopicPage(repoRoot, slug), slug);
    assert.ok(res.staticWidgets.length > 0, `${slug}: expected at least one static fallback widget`);
    assert.deepEqual(res.findings, [], `${slug}: ${res.findings.map((f) => `${f.widgetId}: ${f.detail}`).join('; ')}`);
  }
});
