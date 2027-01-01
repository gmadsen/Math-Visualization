#!/usr/bin/env node
// ABOUTME: Unit and repository tests for js/figures/tokens.mjs and scripts/lib/theme-tokens.mjs (#637 item 12):
// ABOUTME: verifies single-source theme tokens across dark/light/contrast palettes and grayscale correct-vs-incorrect separation.

import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { ACCENTS, ANNOTATIONS, FEEDBACK, GEOMETRY, THEME_TOKEN_NAMES, accentText, paint, wash } from '../js/figures/tokens.mjs';
import { accentText as mountAccentText } from '../js/figures/mount.mjs';
import { paint as kitPaint, wash as kitWash } from '../js/figures/plane-kit.mjs';
import { accentText as staticAccentText } from '../widgets/_shared/static-figure.mjs';
import {
  auditThemeTokens,
  compareAttemptFeedbackGrayscale,
  contrastRatio,
  formatThemeTokenMarkdown,
  loadAllThemePalettes,
  parseHexRgb,
  renderGrayscaleComparisonHtml,
  toGrayscaleRgb,
} from './lib/theme-tokens.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

test('js/figures/tokens.mjs is the single source shared by mount.mjs, plane-kit.mjs, and static-figure.mjs', () => {
  assert.equal(mountAccentText, accentText);
  assert.equal(staticAccentText, accentText);
  assert.equal(kitPaint, paint);
  assert.equal(kitWash, wash);
  assert.equal(paint('blue'), 'var(--blue)');
  assert.equal(paint('--blue'), 'var(--blue)');
  assert.equal(accentText('yellow'), 'color-mix(in srgb, var(--yellow) var(--accent-text-mix), var(--ink))');
  assert.equal(wash('green', 22), 'color-mix(in srgb, var(--green) 22%, transparent)');
  assert.equal(ACCENTS.length, 7);
  assert.equal(GEOMETRY.axis, 'var(--mute)');
  assert.equal(ANNOTATIONS.halo, 'var(--panel)');
  assert.equal(FEEDBACK.correct.symbol, '✓');
  assert.equal(FEEDBACK.incorrect.symbol, '✗');
  assert.notEqual(FEEDBACK.correct.borderStyle, FEEDBACK.incorrect.borderStyle);
  assert.ok(THEME_TOKEN_NAMES.includes('--ok-ink'));
  assert.ok(THEME_TOKEN_NAMES.includes('--bad-ink'));
});

test('all dark, light, high-contrast, and colour-scheme palettes define every token cleanly with zero findings', () => {
  const { palettes } = loadAllThemePalettes(repoRoot);
  assert.ok('default dark' in palettes);
  assert.ok('default light' in palettes);
  assert.ok('default contrast' in palettes);
  assert.ok('distinct dark' in palettes);

  const audit = auditThemeTokens(repoRoot);
  assert.deepEqual(audit.findings, [], audit.findings.map((f) => f.detail).join('\n'));
  assert.ok(audit.palettesCount >= 9, `expected >= 9 palettes, saw ${audit.palettesCount}`);
});

test('grayscale attempt comparison verifies luminance math and live MVTeach non-colour discriminators', () => {
  // Pure white vs pure black has 21:1 grayscale contrast; identical luminance grays have 1:1
  assert.equal(Number(contrastRatio(toGrayscaleRgb([255, 255, 255]), toGrayscaleRgb([0, 0, 0])).toFixed(1)), 21.0);
  const gGreen = toGrayscaleRgb(parseHexRgb('#3b7623'));
  assert.equal(gGreen[0], gGreen[1]);
  assert.equal(gGreen[1], gGreen[2]);

  const audit = auditThemeTokens(repoRoot);
  const gray = compareAttemptFeedbackGrayscale(repoRoot);
  assert.deepEqual(gray.findings, [], gray.findings.map((f) => f.detail).join('\n'));
  assert.equal(gray.patterns.length, 3);
  for (const p of gray.patterns) {
    assert.equal(p.hasDistinctSymbols, true, p.pattern);
    assert.equal(p.hasDistinctCopy, true, p.pattern);
    assert.equal(p.hasDistinctState, true, p.pattern);
  }

  const md = formatThemeTokenMarkdown(audit, gray);
  assert.match(md, /# Theme Token & Grayscale Attempt Comparison/);
  assert.match(md, /`default contrast`/);
  assert.match(md, /`MVTeach\.commit \+ choices`/);

  const html = renderGrayscaleComparisonHtml(repoRoot, audit, gray);
  assert.match(html, /<!doctype html>/i);
  assert.match(html, /filter: grayscale\(100%\)/);
  assert.match(html, /✓ your pick/);
  assert.match(html, /✗ your pick/);
  assert.ok(!/https?:\/\//i.test(html), 'offline grayscale comparison HTML must not depend on external URLs');
});
