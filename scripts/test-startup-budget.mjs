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
  extractCssDependencies,
  extractScriptFetches,
  extractStartupAssets,
  formatStartupMarkdown,
  measurePageStartup,
  measureSiteStartup,
  splitModuleImports,
} from './lib/startup-budget.mjs';
import { storyPagePath, storyPagesDir, topicPagePath, topicPagesDir } from './lib/site-files.mjs';

const cliPath = resolve(dirname(fileURLToPath(import.meta.url)), 'measure-startup-budget.mjs');

function makeFixtureCheckout() {
  const base = mkdtempSync(join(tmpdir(), 'mvnb-startup-budget-'));
  mkdirSync(join(base, 'content'), { recursive: true });
  mkdirSync(join(base, 'stories'), { recursive: true });
  mkdirSync(join(base, 'css'), { recursive: true });
  mkdirSync(join(base, 'fonts'), { recursive: true });
  mkdirSync(join(base, 'js', 'figures'), { recursive: true });
  mkdirSync(join(base, 'concepts', 'pages'), { recursive: true });
  mkdirSync(join(base, 'quizzes'), { recursive: true });
  mkdirSync(join(base, 'vendor', 'katex'), { recursive: true });
  mkdirSync(join(base, 'vendor', 'jsxgraph'), { recursive: true });
  mkdirSync(join(base, 'vendor', 'three'), { recursive: true });
  mkdirSync(join(base, 'changelogs'), { recursive: true });
  mkdirSync(topicPagesDir(base), { recursive: true });
  mkdirSync(storyPagesDir(base), { recursive: true });

  writeFileSync(join(base, 'fonts', 'body.woff2'), 'woff2-binary-bytes'.repeat(20));
  writeFileSync(join(base, 'fonts', 'body.ttf'), 'ttf-fallback-bytes'.repeat(40));
  writeFileSync(join(base, 'fonts', 'accents.woff2'), 'woff2-accents-bytes'.repeat(10));
  writeFileSync(join(base, 'css', 'notebook.css'), `@font-face {
  font-family: 'Body';
  src: url('../fonts/body.woff2') format('woff2'), url('../fonts/body.ttf') format('truetype');
}
@font-face {
  font-family: 'Accents';
  src: url('../fonts/accents.woff2') format('woff2');
  unicode-range: U+00C0-024F;
}
body { margin: 0; }
`);
  writeFileSync(join(base, 'css', 'colour-schemes.css'), ':root { --a: #fff; }\n'.repeat(10));
  writeFileSync(join(base, 'css', 'theme-light.css'), `@import url('./notebook.css');
@import './colour-schemes.css';
html[data-theme="light"] { --bg: #fff; }
`);
  writeFileSync(join(base, 'vendor', 'katex', 'katex.min.css'), '.katex { font-size: 1em; }\n');
  writeFileSync(join(base, 'vendor', 'katex', 'katex.min.js'), 'window.katex = {};\n'.repeat(40));
  writeFileSync(join(base, 'vendor', 'jsxgraph', 'jsxgraphcore.mjs'), 'export const JXG = {};\n'.repeat(100));
  writeFileSync(join(base, 'vendor', 'three', 'three.mjs'), 'export const WebGLRenderer = class {};\n'.repeat(200));
  writeFileSync(join(base, 'js', 'figures', 'stage.mjs'), `/** @typedef {import('./unused.mjs').Solid} Solid */
export function startStage(host) {
  const seen = new IntersectionObserver(() => {
    import('../../vendor/three/three.mjs').then((T) => T);
  });
  seen.observe(host);
}
`);
  writeFileSync(join(base, 'js', 'figures', 'mvt.mjs'), 'import { JXG } from "../../vendor/jsxgraph/jsxgraphcore.mjs";\nimport { startStage } from "./stage.mjs";\nexport const init = () => [JXG, startStage];\n');
  writeFileSync(join(base, 'js', 'search.js'), `(function(){
    async function load() {
      try { await loadJSON('./search-index.json'); } catch (e) { return; }
      onReady();
    }
    async function loadQuestions() {
      return loadJSON('./search-questions.json');
    }
    function onReady() {
      if (location.search) { loadQuestions(); }
    }
    const p = load();
  })();`);
  writeFileSync(join(base, 'home-index.js'), 'window.HOME = [];\n');
  writeFileSync(join(base, 'concepts', 'bundle.js'), 'window.CONCEPTS = ' + JSON.stringify(Array(200).fill('c')) + ';\n');
  writeFileSync(join(base, 'concepts', 'pages', 'galois.js'), 'window.CONCEPTS = ["galois"];\n');
  writeFileSync(join(base, 'quizzes', 'galois.js'), 'window.QUIZZES = {};\n');
  writeFileSync(join(base, 'changelogs', 'galois.js'), 'window.CHANGELOG = [];\n');
  writeFileSync(join(base, 'search-index.json'), JSON.stringify({ items: Array(100).fill('topic') }));
  writeFileSync(join(base, 'search-questions.json'), JSON.stringify({ questions: Array(500).fill('q') }));

  writeFileSync(join(base, 'index.html'), `<!doctype html>
<link rel="icon" href="./favicon.ico">
<link rel="preload" href="./fonts/body.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="./css/theme-light.css">
<script>(function(){
  function showContinue() {
    if (!window.hasProgress) return;
    loadScript('./concepts/bundle.js');
  }
  showContinue();
})();</script>
<h1>Home</h1>`);

  writeFileSync(join(base, 'search.html'), `<!doctype html>
<link rel="stylesheet" href="./css/theme-light.css">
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
<link rel="preload" href="./fonts/body.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="./css/theme-light.css">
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

test('extractStartupAssets, extractCssDependencies, splitModuleImports, and extractScriptFetches separate startup from deferred assets', () => {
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

  const cssDeps = extractCssDependencies('css/theme-light.css', `
    /* @import './commented.css'; */
    @import url('./notebook.css');
    @import './colour-schemes.css';
    @font-face { src: url('../fonts/a.woff2') format('woff2'), url('../fonts/a.ttf') format('truetype'); }
  `);
  assert.deepEqual(cssDeps.imports, ['css/notebook.css', 'css/colour-schemes.css']);
  assert.deepEqual(cssDeps.fonts, ['fonts/a.woff2']);

  const modDeps = splitModuleImports(`
    /** @typedef {import('./jsdoc-only.mjs').Pt} Pt */
    import { a } from './static.mjs';
    const eager = await import('./eager.mjs');
    button.addEventListener('click', () => import('./click-lazy.mjs'));
    export function lazy() { return import('../../vendor/three/three.mjs'); }
  `);
  assert.deepEqual(modDeps.startup, ['./static.mjs', './eager.mjs']);
  assert.deepEqual(modDeps.deferred, ['./click-lazy.mjs', '../../vendor/three/three.mjs']);

  const fetches = extractScriptFetches('search.html', `(function(){
    async function load() { try { await loadJSON('./search-index.json'); } catch (e) { return; } }
    async function loadQuestions() { await loadJSON('./search-questions.json'); }
    const onHover = () => fetch('./hover-data.json');
    function guarded() { if (!ok) return; loadScript('./concepts/bundle.js'); }
    load();
    guarded();
  })();`);
  assert.deepEqual(fetches.startup, ['search-index.json']);
  assert.deepEqual(fetches.deferred, ['search-questions.json', 'hover-data.json', 'concepts/bundle.js']);
});

test('measureSiteStartup follows CSS imports, separates declared fonts, lazy dynamic imports, and deferred fetches from cold start', () => {
  const base = makeFixtureCheckout();
  try {
    const home = measurePageStartup(base, 'index.html');
    assert.equal(home.loadsWholeGraph, false, 'guarded concepts/bundle.js must stay deferred');
    assert.deepEqual(home.deferredAssets.map((a) => a.path), ['concepts/bundle.js']);
    assert.ok(home.assets.some((a) => a.path === 'css/notebook.css'), '@import css/notebook.css counted');
    assert.ok(home.assets.some((a) => a.path === 'css/colour-schemes.css'), '@import css/colour-schemes.css counted');
    assert.ok(home.assets.some((a) => a.path === 'fonts/body.woff2'), 'preloaded font counted in cold start');
    assert.ok(!home.assets.some((a) => a.path === 'fonts/accents.woff2'), 'unpreloaded @font-face must not inflate cold start');
    assert.deepEqual(home.declaredFonts.map((a) => a.path), ['fonts/accents.woff2'], 'unpreloaded @font-face tracked separately');
    assert.ok(!home.declaredFonts.some((a) => a.path === 'fonts/body.ttf'), 'ttf fallback omitted when woff2 exists');

    const search = measurePageStartup(base, 'search.html');
    assert.equal(search.loadsSearchIndex, true, 'search-index.json is fetched at startup');
    assert.ok(!search.assets.some((a) => a.path === 'search-questions.json'), 'deferred search-questions.json excluded from cold start');
    assert.deepEqual(search.deferredAssets.map((a) => a.path), ['search-questions.json']);

    const galois = measurePageStartup(base, 'galois.html');
    assert.equal(galois.kind, 'topic');
    assert.equal(galois.loadsWholeGraph, false);
    assert.ok(galois.buckets.vendor.raw > 0, 'transitive JSXGraph ES module import must be counted in vendor bucket');
    assert.ok(!galois.assets.some((a) => a.path === 'vendor/three/three.mjs'), 'IntersectionObserver-gated Three.js must not inflate cold start');
    assert.deepEqual(galois.deferredAssets.map((a) => a.path), ['vendor/three/three.mjs'], 'lazy Three.js tracked in deferredAssets');
    assert.ok(galois.buckets.math.raw > 0, 'KaTeX CSS/JS counted in math bucket');
    assert.ok(galois.buckets.graph.raw > 0, 'per-topic concepts slice counted in graph bucket');
    assert.ok(galois.buckets.quizzes.raw > 0, 'quiz bundle counted in quizzes bucket');
    assert.ok(galois.buckets.changelogs.raw > 0, 'changelog counted in changelogs bucket');
    assert.ok(galois.buckets.fonts.raw > 0, 'preloaded font counted in fonts bucket');
    assert.deepEqual(galois.declaredFonts.map((a) => a.path), ['fonts/accents.woff2']);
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
    assert.match(md, /Deferred \/ interaction-triggered payloads/);
    assert.match(md, /search-questions\.json/);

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
