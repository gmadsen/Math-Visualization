#!/usr/bin/env node
// ABOUTME: Unit tests for the page shell's two consumers: renderDocPage() (the head and body parts the Astro build
// ABOUTME: puts in its own <head> and <body>) must reassemble to exactly the page renderDoc() writes, for every topic.

import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderDoc, renderDocPage } from './lib/render-doc.mjs';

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

if (failures.length) {
  console.log(`test-topic-shell: FAIL — ${failures.length} failure(s)`);
  process.exit(1);
}
console.log(`test-topic-shell: ok — ${checked} topics: head and body parts reassemble to the rendered page; KaTeX from ./vendor/katex/`);
