#!/usr/bin/env node
// ABOUTME: Unit tests for scripts/validate-built-site.mjs: drives the reference checker and the whole-site check
// ABOUTME: against synthetic pages and a temporary fixture site, so the failure paths the gate exists for are exercised.
//
// CI only ever runs the validator on a healthy built site, so without this
// test a checker that silently passed everything would look identical.

import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { KATEX_CDN_PREFIX } from './lib/offline-katex.mjs';
import { checkPageReferences, extractReferences, validateSite } from './validate-built-site.mjs';

const failures = [];
function check(name, cond, detail) {
  if (!cond) failures.push(`${name}${detail ? ': ' + detail : ''}`);
}

const FILES = new Set(['index.html', 'a.html', 'js/x.js', 'css/y.css', 'sections/s.html', 'widgets/README.md']);
const exists = (rel) => FILES.has(rel);

// 1. Healthy references of every kind resolve; external <a> links, anchors,
//    mailto and the pinned KaTeX CDN are allowed.
{
  const src = `<script src="./js/x.js"></script><link rel="stylesheet" href="css/y.css">
    <link rel="stylesheet" href="${KATEX_CDN_PREFIX}katex.min.css"><script defer src="${KATEX_CDN_PREFIX}katex.min.js"></script>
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

// 4. External scripts other than the pinned KaTeX — including another KaTeX
//    version — and root-absolute or escaping URLs are rejected.
{
  const other = KATEX_CDN_PREFIX.replace(/katex@[^/]+/, 'katex@0.0.1');
  const p = checkPageReferences('index.html',
    `<script src="${other}katex.min.js"></script><link rel="stylesheet" href="https://fonts.example.com/x.css">
     <script src="/js/x.js"></script><a href="../outside.html">o</a>`, exists);
  check('rejected urls', p.length === 4, JSON.stringify(p));
}

// 5. Template strings in inline scripts and commented-out tags are not
//    references; attributes in single quotes and unquoted are.
{
  const src = `<script>el.innerHTML = '<a href="./' + slug + '.html">x</a>';</script>
    <!-- <script src="./old.js"></script> --><script src='./js/x.js'></script><a href=a.html>u</a>`;
  const refs = extractReferences(src);
  check('extract skips inline/comment', refs.length === 2 && refs.every((r) => !r.url.includes('slug') && r.url !== './old.js'), JSON.stringify(refs));
}

// 6. A known dead link is exempt, but a stale exemption is reported.
{
  check('known dead exempt', checkPageReferences('index.html', '<a href="./gone.html">g</a>', exists, ['gone.html']).length === 0);
  const p = checkPageReferences('index.html', '<a href="./a.html">a</a>', exists, ['gone.html']);
  check('stale exemption', p.length === 1 && /no dead link to it remains/.test(p[0]), JSON.stringify(p));
  const s = checkPageReferences('index.html', '<script src="./gone.html"></script>', exists, ['gone.html']);
  check('exemption is <a>-only', s.length === 2, JSON.stringify(s));
}

// 7. Whole-site check: missing and empty build outputs, missing index.html.
{
  const dir = mkdtempSync(join(tmpdir(), 'validate-built-site-'));
  try {
    mkdirSync(join(dir, 'quizzes'));
    writeFileSync(join(dir, 'bundle.js'), '');
    writeFileSync(join(dir, 'quizzes', 'a.js'), 'x');
    writeFileSync(join(dir, 'page.html'), '<script src="./bundle.js"></script>');
    const { problems, pages } = validateSite(dir, { outputPatterns: ['bundle.js', 'quizzes/*.js', 'search-index.json', 'none/*.js'], knownDeadLinks: {} });
    check('site pages', pages === 1, String(pages));
    const want = [/output is empty: bundle\.js/, /output missing: search-index\.json/, /output missing: none\/\*\.js/, /no index\.html/];
    for (const re of want) check(`site ${re}`, problems.some((p) => re.test(p)), JSON.stringify(problems));
    check('site problem count', problems.length === want.length, JSON.stringify(problems));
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
