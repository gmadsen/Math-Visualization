#!/usr/bin/env node
// ABOUTME: Unit and fixture tests for scripts/lib/startup-budget.mjs and scripts/measure-startup-budget.mjs (#637 item 9).

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  classifyAsset,
  evaluateBudgets,
  extractStartupAssets,
  formatStartupMarkdown,
  measurePageStartup,
  measureSiteStartup,
} from './lib/startup-budget.mjs';
import { storyPagePath, storyPagesDir, topicPagePath, topicPagesDir } from './lib/site-files.mjs';

const cliPath = resolve(dirname(fileURLToPath(import.meta.url)), 'measure-startup-budget.mjs');

function makeFixtureCheckout() {
  const base = mkdtempSync(join(tmpdir(), 'mvnb-startup-budget-'));
  mkdirSync(join(base, 'content'), { recursive: true });
  mkdirSync(join(base, 'stories'), { recursive: true });
  mkdirSync(join(base, 'css'), { recursive: true });
  mkdirSync(join(base, 'js', 'figures'), { recursive: true });
  mkdirSync(join(base, 'concepts', 'pages'), { recursive: true });
  mkdirSync(join(base, 'quizzes'), { recursive: true });
  mkdirSync(join(base, 'vendor', 'katex'), { recursive: true });
  mkdirSync(join(base, 'vendor', 'jsxgraph'), { recursive: true });
  mkdirSync(join(base, 'changelogs'), { recursive: true });
  mkdirSync(topicPagesDir(base), { recursive: true });
  mkdirSync(storyPagesDir(base), { recursive: true });

  writeFileSync(join(base, 'css', 'notebook.css'), 'body { margin: 0; }\n'.repeat(20));
  writeFileSync(join(base, 'vendor', 'katex', 'katex.min.css'), '.katex { font-size: 1em; }\n');
  writeFileSync(join(base, 'vendor', 'katex', 'katex.min.js'), 'window.katex = {};\n'.repeat(40));
  writeFileSync(join(base, 'vendor', 'jsxgraph', 'jsxgraphcore.mjs'), 'export const JXG = {};\n'.repeat(100));
  writeFileSync(join(base, 'js', 'figures', 'mvt.mjs'), 'import { JXG } from "../../vendor/jsxgraph/jsxgraphcore.mjs";\nexport const init = () => JXG;\n');
  writeFileSync(join(base, 'js', 'search.js'), 'async function boot() { return fetch("./search-index.json"); }\n');
  writeFileSync(join(base, 'home-index.js'), 'window.HOME = [];\n');
  writeFileSync(join(base, 'concepts', 'bundle.js'), 'window.CONCEPTS = ' + JSON.stringify(Array(200).fill('c')) + ';\n');
  writeFileSync(join(base, 'concepts', 'pages', 'galois.js'), 'window.CONCEPTS = ["galois"];\n');
  writeFileSync(join(base, 'quizzes', 'galois.js'), 'window.QUIZZES = {};\n');
  writeFileSync(join(base, 'changelogs', 'galois.js'), 'window.CHANGELOG = [];\n');
  writeFileSync(join(base, 'search-index.json'), JSON.stringify({ items: Array(300).fill('topic') }));

  writeFileSync(join(base, 'index.html'), `<!doctype html>
<link rel="icon" href="./favicon.ico">
<link rel="stylesheet" href="./css/notebook.css">
<script src="./home-index.js"></script>
<h1>Home</h1>`);

  writeFileSync(join(base, 'search.html'), `<!doctype html>
<link rel="stylesheet" href="./css/notebook.css">
<script src="./js/search.js"></script>
<h1>Search</h1>`);

  writeFileSync(join(base, 'mindmap.html'), `<!doctype html>
<link rel="stylesheet" href="./css/notebook.css">
<script src="./concepts/bundle.js"></script>
<h1>Mindmap</h1>`);

  writeFileSync(join(base, 'widgets.html'), `<!doctype html>
<body data-section="meta">
<link rel="stylesheet" href="./css/notebook.css">
<script type="module">import { init } from "./js/figures/mvt.mjs"; init();</script>
</body>`);

  writeFileSync(join(base, 'content', 'galois.json'), '{}');
  writeFileSync(topicPagePath(base, 'galois'), `<!doctype html>
<link rel="stylesheet" href="./css/notebook.css">
<link rel="stylesheet" href="./vendor/katex/katex.min.css">
<script defer src="./vendor/katex/katex.min.js"></script>
<script src="./concepts/pages/galois.js"></script>
<script src="./quizzes/galois.js"></script>
<script src="./changelogs/galois.js"></script>
<script type="module" src="./js/figures/mvt.mjs"></script>
<a href="./index.html">Home</a>`);

  writeFileSync(join(base, 'stories', 'waves.json'), '{}');
  writeFileSync(storyPagePath(base, 'waves'), `<!doctype html>
<link rel="stylesheet" href="../css/notebook.css">
<link rel="stylesheet" href="../vendor/katex/katex.min.css">
<h1>Waves</h1>`);

  return base;
}

test('classifyAsset maps site paths into canonical startup buckets', () => {
  assert.equal(classifyAsset('category-theory.html'), 'html');
  assert.equal(classifyAsset('concepts/bundle.js'), 'graph');
  assert.equal(classifyAsset('home-index.js'), 'graph');
  assert.equal(classifyAsset('search-index.json'), 'search');
  assert.equal(classifyAsset('quizzes/galois.js'), 'quizzes');
  assert.equal(classifyAsset('js/figures/mvt.mjs'), 'widgets');
  assert.equal(classifyAsset('vendor/katex/katex.min.js'), 'math');
  assert.equal(classifyAsset('vendor/jsxgraph/jsxgraphcore.mjs'), 'vendor');
  assert.equal(classifyAsset('fonts/charis-sil/charis-sil-latin-400-normal.woff2'), 'fonts');
  assert.equal(classifyAsset('css/notebook.css'), 'styles');
  assert.equal(classifyAsset('changelogs/galois.js'), 'changelogs');
  assert.equal(classifyAsset('js/progress.js'), 'scripts');
});

test('extractStartupAssets skips navigation links and icons while keeping stylesheets, scripts, and base href', () => {
  const html = `
    <link rel="icon" href="./favicon.ico">
    <link rel="stylesheet" href="./css/notebook.css">
    <link rel="modulepreload" href="./js/figures/mvt.mjs">
    <script type="module" src="./js/figures/mvt.mjs"></script>
    <a href="./other.html">Other</a>
    <!-- <script src="./commented.js"></script> -->
  `;
  const assets = extractStartupAssets('galois.html', html);
  assert.deepEqual(assets, [
    { path: 'js/figures/mvt.mjs', module: true },
    { path: 'css/notebook.css', module: false },
  ]);

  const storyWithBase = `<base href="../"><link rel="stylesheet" href="./css/story.css">`;
  assert.deepEqual(extractStartupAssets('stories/waves.html', storyWithBase), [
    { path: 'css/story.css', module: false },
  ]);
});

test('measureSiteStartup resolves transitive ES modules, static data fetches, and graph isolation', () => {
  const base = makeFixtureCheckout();
  try {
    const galois = measurePageStartup(base, 'galois.html');
    assert.equal(galois.kind, 'topic');
    assert.equal(galois.loadsWholeGraph, false);
    assert.ok(galois.buckets.vendor.raw > 0, 'transitive JSXGraph ES module import must be counted in vendor bucket');
    assert.ok(galois.buckets.math.raw > 0, 'KaTeX CSS/JS counted in math bucket');
    assert.ok(galois.buckets.graph.raw > 0, 'per-topic concepts slice counted in graph bucket');
    assert.ok(galois.buckets.quizzes.raw > 0, 'quiz bundle counted in quizzes bucket');
    assert.ok(galois.buckets.changelogs.raw > 0, 'changelog counted in changelogs bucket');
    assert.deepEqual(galois.missing, []);

    const widgetsPage = measurePageStartup(base, 'widgets.html');
    assert.equal(widgetsPage.kind, 'meta', 'hand-written page without content/<slug>.json stays meta');
    assert.ok(widgetsPage.buckets.vendor.raw > 0, 'inline <script type="module"> import follows transitive vendor modules');

    const report = measureSiteStartup(base);
    assert.equal(report.pageCount, 6);
    assert.equal(report.byKind.topic.count, 1);
    assert.deepEqual(report.wholeGraphPages, ['mindmap.html']);
    assert.deepEqual(report.wholeGraphTopics, []);
    assert.deepEqual(report.searchIndexPages, ['search.html']);
    assert.ok(report.byKind.story && report.byKind.story.count === 1);

    // Budget evaluation passes on generous thresholds and fails on tight ones.
    assert.deepEqual(evaluateBudgets(report, { maxHomeGzKb: 100, forbidTopicBundle: true }), []);
    const tight = evaluateBudgets(report, { maxHomeGzKb: 0.01, maxTopicGzKb: 0.01 });
    assert.equal(tight.length, 2);

    const md = formatStartupMarkdown(report);
    assert.match(md, /Cold Offline Startup Payload Report/);
    assert.match(md, /concepts\/bundle\.js/);

    // CLI JSON output works end-to-end on the fixture tree.
    const rawJson = execFileSync(process.execPath, [cliPath, '--root', base, '--json', '--forbid-topic-bundle'], {
      encoding: 'utf8',
    });
    const parsed = JSON.parse(rawJson);
    assert.equal(parsed.pageCount, 6);
    assert.deepEqual(parsed.failures, []);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});
