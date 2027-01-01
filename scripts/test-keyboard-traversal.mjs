#!/usr/bin/env node
// ABOUTME: Unit and dense-page corpus tests for scripts/lib/keyboard-traversal.mjs (#637 item 11):
// ABOUTME: verifies unreachable-control, SVG focus flood, keyboard trap, unnamed stop, focus cue, and static markup rules.

import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { readTopicPage } from './lib/site-files.mjs';
import {
  analyzeKeyboardTraversal,
  classifyTabStep,
  formatKeyboardMarkdown,
  inspectDensePageFocusMarkup,
  summarizeKeyboardReport,
} from './lib/keyboard-traversal.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

test('analyzeKeyboardTraversal passes on a dense 600-SVG-element page where all controls are reachable and named', () => {
  const rec = {
    slug: 'mobius-transformations',
    svgElementCount: 602,
    totalTabSteps: 4,
    truncated: false,
    trapped: false,
    tabOrder: [
      { step: 1, nodeId: 10, widgetId: 'w-three', tag: 'circle', role: 'slider', label: 'Point z1', inSvg: true, hasFocusCue: true },
      { step: 2, nodeId: 11, widgetId: 'w-three', tag: 'circle', role: 'slider', label: 'Point z2', inSvg: true, hasFocusCue: true },
      { step: 3, nodeId: 12, widgetId: 'w-three', tag: 'button', role: '', label: 'Reset', inSvg: false, hasFocusCue: true },
      { step: 4, nodeId: 13, widgetId: 'w-sphere', tag: 'input', role: '', label: 'Radius', inSvg: false, hasFocusCue: true },
    ],
    widgets: [
      {
        widgetId: 'w-three',
        svgElementCount: 320,
        controls: [
          { nodeId: 10, tag: 'circle', role: 'slider', label: 'Point z1', inSvg: true },
          { nodeId: 11, tag: 'circle', role: 'slider', label: 'Point z2', inSvg: true },
          { nodeId: 12, tag: 'button', role: '', label: 'Reset', inSvg: false },
        ],
      },
      {
        widgetId: 'w-sphere',
        svgElementCount: 282,
        controls: [
          { nodeId: 13, tag: 'input', role: '', label: 'Radius', inSvg: false },
        ],
      },
    ],
  };

  const a = analyzeKeyboardTraversal(rec);
  assert.deepEqual(a.findings, []);
  assert.equal(a.reachedControls, 4);
  assert.equal(a.totalControls, 4);
  assert.equal(a.svgFocusStops, 2);
});

test('analyzeKeyboardTraversal detects unreachable controls, SVG focus floods, traps, unnamed stops, and missing focus cues', () => {
  const floodSteps = Array.from({ length: 18 }, (_, i) => ({
    step: i + 1,
    nodeId: 100 + i,
    widgetId: 'w-dense',
    tag: 'path',
    role: '',
    label: i === 0 ? '' : `Segment ${i}`,
    inSvg: true,
    hasFocusCue: i !== 1,
  }));

  const a = analyzeKeyboardTraversal({
    slug: 'dense-page',
    svgElementCount: 540,
    totalTabSteps: 18,
    truncated: false,
    trapped: true,
    trapWidgetId: 'w-dense',
    trapDetail: 'focus stuck on <path>',
    tabOrder: floodSteps,
    widgets: [
      {
        widgetId: 'w-dense',
        svgElementCount: 540,
        controls: [
          { nodeId: 100, tag: 'path', role: '', label: '', inSvg: true },
          { nodeId: 999, tag: 'button', role: '', label: 'Reset', inSvg: false },
        ],
      },
    ],
  });

  const kinds = a.findings.map((f) => f.kind);
  assert.ok(kinds.includes('keyboard-trap'));
  assert.ok(kinds.includes('svg-focus-flood'));
  assert.ok(kinds.includes('unreachable-control'));
  assert.ok(kinds.includes('unnamed-focus-stop'));
  assert.ok(kinds.includes('missing-focus-cue'));

  const report = summarizeKeyboardReport([a]);
  const md = formatKeyboardMarkdown(report);
  assert.match(md, /\| `dense-page` \| 540 \| 18 \| 1\/2 \| 18 \|/);
  assert.match(md, /`svg-focus-flood`/);
  assert.match(md, /`unreachable-control`/);
});

test('analyzeKeyboardTraversal flags unreachable controls before truncation while skipping widgets at or beyond cutoff', () => {
  const a = analyzeKeyboardTraversal({
    slug: 'huge-page',
    svgElementCount: 700,
    totalTabSteps: 10,
    truncated: true,
    trapped: false,
    tabOrder: [
      { step: 1, nodeId: 1, widgetId: 'w-0', tag: 'button', role: '', label: 'First', inSvg: false, hasFocusCue: true },
      { step: 2, nodeId: 3, widgetId: 'w-1', tag: 'button', role: '', label: 'Cutoff start', inSvg: false, hasFocusCue: true },
    ],
    widgets: [
      {
        widgetId: 'w-0',
        svgElementCount: 200,
        controls: [
          { nodeId: 1, tag: 'button', role: '', label: 'First', inSvg: false },
          { nodeId: 2, tag: 'button', role: '', label: 'Skipped inside w-0', inSvg: false },
        ],
      },
      {
        widgetId: 'w-1',
        svgElementCount: 200,
        controls: [
          { nodeId: 3, tag: 'button', role: '', label: 'Cutoff start', inSvg: false },
          { nodeId: 4, tag: 'button', role: '', label: 'Mid-widget after cutoff', inSvg: false },
        ],
      },
      {
        widgetId: 'w-2',
        svgElementCount: 300,
        controls: [
          { nodeId: 5, tag: 'button', role: '', label: 'Beyond cutoff', inSvg: false },
        ],
      },
    ],
  });

  const kinds = a.findings.map((f) => f.kind);
  assert.ok(kinds.includes('traversal-truncated'));
  const unreachable = a.findings.filter((f) => f.kind === 'unreachable-control');
  assert.equal(unreachable.length, 1);
  assert.equal(unreachable[0].widgetId, 'w-0');
});

test('inspectDensePageFocusMarkup flags positive tabindex and decorative focusable SVG elements', () => {
  const bad = `
    <div class="widget" id="w-x">
      <button tabindex="3">Jump</button>
      <svg viewBox="0 0 100 100">
        <path d="M0 0 L10 10" tabindex="0"></path>
        <circle cx="50" cy="50" r="6" class="mv-handle" tabindex="0"></circle>
      </svg>
    </div>
  `;
  const res = inspectDensePageFocusMarkup(bad, 'demo');
  const kinds = res.findings.map((f) => f.kind);
  assert.deepEqual(kinds, ['positive-tabindex', 'decorative-svg-focusable']);
});

test('dense corpus pages have hundreds of SVG elements with zero positive tabindex or decorative SVG focus stops', () => {
  for (const slug of ['mobius-transformations', 'linear-algebra', 'real-analysis', 'probabilistic-method']) {
    const res = inspectDensePageFocusMarkup(readTopicPage(repoRoot, slug), slug);
    assert.ok(res.svgElementCount >= 200, `${slug}: expected dense SVG page (>=200 primitives), saw ${res.svgElementCount}`);
    assert.deepEqual(res.findings, [], `${slug}: ${res.findings.map((f) => f.detail).join('; ')}`);
  }
});

test('classifyTabStep distinguishes early A->B->A->B focus trap from genuine document wrap', () => {
  const A = { nodeId: 1, widgetId: 'w-1', tag: 'button', label: 'A' };
  const B = { nodeId: 2, widgetId: 'w-1', tag: 'button', label: 'B' };
  const C = { nodeId: 3, widgetId: 'w-2', tag: 'button', label: 'C' };

  // On a page with 10 controls, A -> B -> A must NOT be called wrapped; next B triggers trapped!
  const trapWalk = [A, B];
  assert.equal(classifyTabStep(trapWalk, A, 10).action, 'record');
  trapWalk.push(A);
  const trapped = classifyTabStep(trapWalk, B, 10);
  assert.equal(trapped.action, 'trapped');
  assert.match(trapped.trapDetail, /oscillating/);

  // On a genuinely 2-control page, A -> B -> A wraps cleanly
  assert.equal(classifyTabStep([A, B], A, 2).action, 'wrapped');

  // On a normal multi-control page, A -> B -> C -> A wraps cleanly
  assert.equal(classifyTabStep([A, B, C], A, 10).action, 'wrapped');
});
