#!/usr/bin/env node
// ABOUTME: Unit tests for the page shell's two consumers: renderDocPage() (the head and body parts the Astro build
// ABOUTME: puts in its own <head> and <body>) must reassemble to exactly the page renderDoc() writes, for every topic.

import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderDoc, renderDocPage } from './lib/render-doc.mjs';
import { readMathsChecked, topicMaturity } from './lib/topic-shell.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];
function check(name, ok, detail = '') {
  if (ok) return;
  failures.push(name);
  console.log(`  FAIL ${name}${detail ? `\n       ${detail}` : ''}`);
}

// The document around the parts, written the way the template writes it.
function assemble(page, sections) {
  const body = page.body.map((p) => (p.kind === 'sections' ? sections : p.content)).join('');
  return `<!doctype html>\n<html lang="en">\n<head>\n${page.head}</head>\n<body data-section="${page.section}">\n${body}</body>\n</html>\n`;
}

const slugs = readdirSync(join(repoRoot, 'content')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort();
let checked = 0;
for (const slug of slugs) {
  const doc = JSON.parse(readFileSync(join(repoRoot, 'content', `${slug}.json`), 'utf8'));
  const page = await renderDocPage(doc);
  const sections = page.blocks.map((b) => b.render).join('');
  const html = await renderDoc(doc);
  check(`${slug}: head + body parts reassemble to renderDoc()`, assemble(page, sections) === html);
  check(`${slug}: exactly one sections part`, page.body.filter((p) => p.kind === 'sections').length === 1);
  check(`${slug}: the head holds no <head>/<body> tags`, !/<\/?(?:head|body|html)\b/i.test(page.head));
  // KaTeX ships with the site (scripts/build-vendor.mjs): no page loads it from anywhere else.
  check(`${slug}: KaTeX is loaded from ./vendor/katex/`,
    ['katex.min.css', 'katex.min.js', 'contrib/auto-render.min.js'].every((f) => page.head.includes(`"./vendor/katex/${f}"`))
      && !/(?:src|href)="(?:https?:)?\/\//.test(page.head));
  check(`${slug}: declares S6 maturity status`, /class="ctx-row page-maturity" data-maturity="(?:reviewed|reworked|draft)"/.test(html));
  checked++;
}

// Throwaway git repo verifying Maths-checked invalidation on authored edits
// while preserving Reviewed status across generated callback/auto-link writes.
const tmp = mkdtempSync(join(tmpdir(), 'mv-topic-shell-'));
try {
  const git = (...args) => execFileSync('git', args, { cwd: tmp, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  git('init', '-q');
  git('config', 'user.email', 'test@example.test');
  git('config', 'user.name', 'Test');
  for (const d of ['content', 'quizzes', 'concepts']) mkdirSync(join(tmp, d));
  const writePage = (slug, body) => {
    writeFileSync(join(tmp, 'content', `${slug}.json`), JSON.stringify({ topic: slug, body }));
    writeFileSync(join(tmp, 'quizzes', `${slug}.json`), '{}');
    writeFileSync(join(tmp, 'concepts', `${slug}.json`), '{}');
  };
  writePage('alpha', 'Original theorem statement.');
  writePage('beta', 'Another theorem statement.');
  git('add', '.');
  git('commit', '-q', '-m', 'Check alpha and beta\n\nMaths-checked: alpha, beta');

  let map = readMathsChecked(tmp);
  check('maturity: fresh checked page is Reviewed', topicMaturity('alpha', '', map).state === 'reviewed');

  // Generated-only update on alpha: callback fence + auto inline link must NOT invalidate Reviewed.
  writePage('alpha', '<!-- callback-auto-begin -->aside<!-- callback-auto-end -->Original <a href="x.html" data-auto-inline-link="1">theorem</a> statement.');
  git('add', '.');
  git('commit', '-q', '-m', 'Inject generated links');
  map = readMathsChecked(tmp);
  check('maturity: generated-only edit keeps Reviewed', topicMaturity('alpha', '', map).state === 'reviewed');

  // Nor does a story's move to stories/, which only changes the address of a link.
  writePage('alpha', 'Original theorem statement. <a href="./capstone-bsd-story.html#s">story</a>');
  git('add', '.');
  git('commit', '-q', '-m', 'Check alpha again\n\nMaths-checked: alpha');
  writePage('alpha', 'Original theorem statement. <a href="./stories/bsd.html#s">story</a>');
  git('add', '.');
  git('commit', '-q', '-m', 'Move the stories');
  check('maturity: a moved story link keeps Reviewed', topicMaturity('alpha', '', readMathsChecked(tmp)).state === 'reviewed');

  // Authored update on beta must invalidate Reviewed.
  writePage('beta', 'Edited theorem statement.');
  git('add', '.');
  git('commit', '-q', '-m', 'Edit beta prose');
  map = readMathsChecked(tmp);
  const betaMat = topicMaturity('beta', 'data-figure="x"', map);
  check('maturity: authored edit invalidates Reviewed', betaMat.state === 'reworked' && betaMat.label === 'Draft (revised)');
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

// A widget that typesets a readout with options of its own gets the page's macros.
{
  const html = await renderDoc(JSON.parse(readFileSync(join(repoRoot, 'content', 'category-theory.json'), 'utf8')));
  const loader = html.match(/<script>\nwindow\.MVKatexMacros=[\s\S]*?<\/script>/)[0].replace(/<\/?script>/g, '');
  const seen = [];
  const window = { renderMathInElement: (el, o) => seen.push(o) };
  new Function('window', 'document', 'renderMathInElement', loader)(window, { readyState: 'complete', body: {} }, window.renderMathInElement);
  window.renderMathInElement({}, { delimiters: [] });
  window.renderMathInElement({}, { macros: { '\\own': 'x' } });
  check('loader: page macros are the default for widgets', seen[1]?.macros?.['\\Spec'] === '\\operatorname{Spec}' && seen[1].throwOnError === false);
  check('loader: own macros win', seen[2]?.macros?.['\\own'] === 'x');
}

if (failures.length) {
  console.log(`test-topic-shell: FAIL — ${failures.length} failure(s)`);
  process.exit(1);
}
console.log(`test-topic-shell: ok — ${checked} topics: head and body parts reassemble to the rendered page; KaTeX from ./vendor/katex/`);
