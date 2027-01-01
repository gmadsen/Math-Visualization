#!/usr/bin/env node
// ABOUTME: Unit tests for scripts/validate-built-site.mjs: drives the reference checker and the whole-site check
// ABOUTME: against synthetic pages and a temporary fixture site, so the failure paths the gate exists for are exercised.
//
// CI only ever runs the validator on a healthy built site, so without this
// test a checker that silently passed everything would look identical.

import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildOutputPatterns } from './lib/site-files.mjs';
import { checkPageReferences, extractReferences, moduleImports, validateSite } from './validate-built-site.mjs';

const failures = [];
function check(name, cond, detail) {
  if (!cond) failures.push(`${name}${detail ? ': ' + detail : ''}`);
}

const FILES = new Set(['index.html', 'a.html', 'js/x.js', 'css/y.css', 'sections/s.html', 'widgets/README.md',
  'vendor/katex/katex.min.css', 'vendor/katex/katex.min.js']);
const exists = (rel) => FILES.has(rel);

// 1. Healthy references of every kind resolve, KaTeX from the site's own
//    vendor/katex/; external <a> links, anchors and mailto are allowed.
{
  const src = `<script src="./js/x.js"></script><link rel="stylesheet" href="css/y.css">
    <link rel="stylesheet" href="./vendor/katex/katex.min.css"><script defer src="./vendor/katex/katex.min.js"></script>
    <a href="./a.html#intro">a</a> <a href="#top">t</a> <a href="./widgets/README.md">r</a>
    <a href="https://www.lmfdb.org/">ext</a> <a href="mailto:x@y.z">m</a> <a href="./a.html?q=1">q</a>`;
  const p = checkPageReferences('index.html', src, exists);
  check('healthy page', p.length === 0, JSON.stringify(p));
}

// 2. Paths resolve relative to the page's own directory.
{
  check('sections relative ok', checkPageReferences('sections/s.html', '<a href="../index.html">i</a><script src="../js/x.js"></script>', exists).length === 0);
  const p = checkPageReferences('sections/s.html', '<script src="./js/x.js"></script>', exists);
  check('sections relative missing', p.length === 1 && /sections\/js\/x\.js does not exist/.test(p[0]), JSON.stringify(p));
}

// 3. Missing script / stylesheet / page targets are each reported.
{
  const p = checkPageReferences('index.html',
    '<script src="./quizzes/gone.js"></script><link href="./css/gone.css" rel="stylesheet"><a href="./gone.html">g</a>', exists);
  check('missing targets', p.length === 3, JSON.stringify(p));
}

// 4. Every external script and stylesheet — the KaTeX CDN included — and
//    root-absolute or escaping URLs are rejected.
{
  const cdn = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/';
  const p = checkPageReferences('index.html',
    `<script src="${cdn}katex.min.js"></script><link rel="stylesheet" href="${cdn}katex.min.css">
     <link rel="stylesheet" href="https://fonts.example.com/x.css"><script src="//cdn.example.com/x.js"></script>
     <script src="/js/x.js"></script><a href="../outside.html">o</a>`, exists);
  check('rejected urls', p.length === 6, JSON.stringify(p));
}

// 4b. KaTeX is a build output the site must carry: its files are in the
//     generated-outputs list validateSite() checks by default.
{
  const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const patterns = buildOutputPatterns(repoRoot);
  for (const want of ['vendor/katex/katex.min.css', 'vendor/katex/katex.min.js', 'vendor/katex/contrib/auto-render.min.js', 'vendor/katex/fonts/*']) {
    check(`output pattern ${want}`, patterns.includes(want), JSON.stringify(patterns));
  }
}

// 5. Template strings in inline scripts and commented-out tags are not
//    references; attributes in single quotes and unquoted are.
{
  const src = `<script>el.innerHTML = '<a href="./' + slug + '.html">x</a>';</script>
    <!-- <script src="./old.js"></script> --><script src='./js/x.js'></script><a href=a.html>u</a>`;
  const refs = extractReferences(src);
  check('extract skips inline/comment', refs.length === 2 && refs.every((r) => !r.url.includes('slug') && r.url !== './old.js'), JSON.stringify(refs));
}

// 6. Whole-site check: missing and empty build outputs, a missing topic page,
//    missing index.html, missing status.json.
{
  const dir = mkdtempSync(join(tmpdir(), 'validate-built-site-'));
  try {
    mkdirSync(join(dir, 'quizzes'));
    writeFileSync(join(dir, 'bundle.js'), '');
    writeFileSync(join(dir, 'quizzes', 'a.js'), 'x');
    writeFileSync(join(dir, 'page.html'), '<script src="./bundle.js"></script>');
    const { problems, pages } = validateSite(dir, {
      outputPatterns: ['bundle.js', 'quizzes/*.js', 'search-index.json', 'none/*.js'],
      topicPages: ['page.html', 'topic.html'],
      storyPages: ['capstone-missing-story.html'],
    });
    check('site pages', pages === 1, String(pages));
    const want = [/output is empty: bundle\.js/, /output missing: search-index\.json/, /output missing: none\/\*\.js/,
      /topic page missing: topic\.html/, /story page missing: capstone-missing-story\.html/, /no index\.html/, /status\.json missing/];
    for (const re of want) check(`site ${re}`, problems.some((p) => re.test(p)), JSON.stringify(problems));
    check('site problem count', problems.length === want.length, JSON.stringify(problems));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// 7. An Astro island's component and renderer URLs are references like a
//    script's src.
{
  const src = `<astro-island uid="u" component-url="./_astro/C.js" renderer-url="./_astro/gone.js" props="{}"></astro-island>`;
  const refs = extractReferences(src);
  check('island refs', refs.length === 2 && refs.every((r) => r.tag === 'astro-island'), JSON.stringify(refs));
  const p = checkPageReferences('index.html', src, (rel) => rel === '_astro/C.js');
  check('island missing renderer', p.length === 1 && /_astro\/gone\.js does not exist/.test(p[0]), JSON.stringify(p));
}

// 8. Module scripts' imports, static and dynamic, minified or not, resolve
//    relative to the importing file; classic scripts are not read for imports.
{
  const js = 'import{a as b}from"./chunk.js";import"./side.js";export{c}from \'../x/y.js\';const m=import("./lazy.js");import React from "react";';
  check('module imports', JSON.stringify(moduleImports(js)) === JSON.stringify(['./chunk.js', './side.js', '../x/y.js', './lazy.js', 'react']),
    JSON.stringify(moduleImports(js)));
  // An import statement quoted in a string (JSXGraph's error message telling
  // the reader how to install a Node package) is not one: a static import
  // starts a statement.
  const quoted = 'throw new Error(\'Install it and call:\\n    import { createCanvas } from "canvas.js"\\n\');import{q}from"./q.js";';
  check('quoted import', JSON.stringify(moduleImports(quoted)) === JSON.stringify(['./q.js']), JSON.stringify(moduleImports(quoted)));
  const dir = mkdtempSync(join(tmpdir(), 'validate-built-site-'));
  try {
    mkdirSync(join(dir, '_astro'));
    mkdirSync(join(dir, 'js'));
    writeFileSync(join(dir, 'index.html'), `<script type="module" src="./_astro/entry.js"></script><script src="./js/classic.js"></script>
      <astro-island component-url="./_astro/Island.js" renderer-url="./_astro/client.js"></astro-island>`);
    writeFileSync(join(dir, '_astro', 'entry.js'), 'import{h}from"./shared.js";import("./lazy.js");');
    writeFileSync(join(dir, '_astro', 'shared.js'), 'import"./entry.js";export const h=1;');
    writeFileSync(join(dir, '_astro', 'Island.js'), 'import{r}from"./react.js";');
    writeFileSync(join(dir, '_astro', 'client.js'), 'import{r}from"./react.js";');
    writeFileSync(join(dir, '_astro', 'react.js'), 'export const r=1;');
    writeFileSync(join(dir, 'js', 'classic.js'), 'x = "import{a}from\\"./not-a-module.js\\""');
    writeFileSync(join(dir, 'status.json'), '{"service":"absent"}');
    const { problems } = validateSite(dir, { outputPatterns: [], topicPages: [], storyPages: [] });
    check('module graph', problems.length === 1 && /_astro\/entry\.js: import \.\/lazy\.js — target _astro\/lazy\.js does not exist/.test(problems[0]),
      JSON.stringify(problems));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// 9. The site must carry a status.json that says the service is absent.
{
  const dir = mkdtempSync(join(tmpdir(), 'validate-built-site-'));
  const opts = { outputPatterns: [], topicPages: [], storyPages: [] };
  try {
    writeFileSync(join(dir, 'index.html'), '');
    let p = validateSite(dir, opts).problems;
    check('no status.json', p.length === 1 && /status\.json missing/.test(p[0]), JSON.stringify(p));
    writeFileSync(join(dir, 'status.json'), '{"service":"present"}');
    p = validateSite(dir, opts).problems;
    check('status.json present', p.length === 1 && /status\.json must say/.test(p[0]), JSON.stringify(p));
    writeFileSync(join(dir, 'status.json'), '{"service":"absent"}\n');
    p = validateSite(dir, opts).problems;
    check('status.json absent', p.length === 0, JSON.stringify(p));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

if (failures.length) {
  console.error(`test-validate-built-site: ${failures.length} failure(s):`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log('test-validate-built-site: all checks passed');
