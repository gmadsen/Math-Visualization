#!/usr/bin/env node
// ABOUTME: Unit tests for scripts/lib/figure-fixture-gallery.mjs and scripts/build-figure-fixtures.mjs (#637 item 6):
// ABOUTME: verifies near-empty, ordinary, crowded, and degenerate fixtures across all adopted figure families at desktop and phone widths.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  auditFixtureSvg,
  evaluateAllFixtures,
  FAMILIES,
  formatFixtureMarkdown,
  renderFixtureGalleryHtml,
  STRESS_CASES,
} from './lib/figure-fixture-gallery.mjs';

test('all adopted figure families render near-empty, ordinary, crowded, and degenerate fixtures cleanly at 640px and 360px', () => {
  const report = evaluateAllFixtures({ widths: [640, 360] });
  assert.equal(report.totalFixtures, FAMILIES.length * STRESS_CASES.length * 2);
  assert.equal(report.totalIssues, 0, report.results.filter((r) => r.issues.length).map((r) => `${r.family}/${r.stressCase}@${r.width}: ${r.issues.join(', ')}`).join('\n'));
  assert.equal(report.cleanFixtures, report.totalFixtures);

  const md = formatFixtureMarkdown(report);
  assert.match(md, /# Adopted Figure Family Fixture Gallery/);
  for (const fam of FAMILIES) assert.match(md, new RegExp(`\`${fam.id}\``));
  for (const sc of STRESS_CASES) assert.match(md, new RegExp(`\`${sc}\``));

  const plotOrdinary = report.results.find((r) => r.family === 'plot-frame' && r.stressCase === 'ordinary' && r.width === 640);
  assert.match(plotOrdinary.svg, /<clipPath id="fix-plot-ordinary-640"><rect x="42" y="18" width="582" height="250"\/><\/clipPath>/);
  assert.match(plotOrdinary.svg, /<g clip-path="url\(#fix-plot-ordinary-640\)">.*<polyline/);
});

test('renderFixtureGalleryHtml produces a self-contained offline gallery with theme and grayscale controls', () => {
  const report = evaluateAllFixtures({ families: ['plane-scene', 'cells-board'], widths: [640] });
  const html = renderFixtureGalleryHtml(report);
  assert.match(html, /<!doctype html>/i);
  assert.match(html, /data-theme="light"/);
  assert.match(html, /data-theme="contrast"/);
  assert.match(html, /data-gray/);
  assert.match(html, /data-family="plane-scene"/);
  assert.match(html, /data-case="degenerate"/);
  assert.match(html, /width:640px;min-width:640px/);
  assert.ok(!/https?:\/\//i.test(html), 'offline gallery must contain zero external URLs');
});

test('auditFixtureSvg rejects NaN coordinates, invalid viewBox, non-positive rects, hardcoded hex literals, and overlapping ordinary labels', () => {
  const badSvg = '<svg viewBox="0 0 0 100"><clipPath id="c"><rect x="0" y="200" width="100" height="-48"/></clipPath><circle cx="NaN" cy="20" r="5" fill="#ff0000"/></svg>';
  const issues = auditFixtureSvg(badSvg, {
    requireCleanLabels: true,
    frame: { x: 0, y: 0, w: 200, h: 100 },
    labelPlacements: {
      a: { cx: 50, cy: 50, ok: false, box: { x: 40, y: 40, w: 20, h: 20 } },
      b: { cx: 55, cy: 50, ok: true, box: { x: 45, y: 40, w: 20, h: 20 } },
    },
  });
  const joined = issues.join('\n');
  assert.match(joined, /non-finite coordinate/);
  assert.match(joined, /invalid viewBox/);
  assert.match(joined, /non-positive <rect> dimensions/);
  assert.match(joined, /hardcoded hex color/);
  assert.match(joined, /conflict-free/);
  assert.match(joined, /overlap/);
});
