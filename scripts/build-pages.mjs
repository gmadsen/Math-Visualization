#!/usr/bin/env node
// ABOUTME: Renders every topic page, <slug>.html at the repo root, from content/<slug>.json (untracked build outputs),
// ABOUTME: and removes rendered pages whose content file is gone. --check renders again and fails on any difference.
//
// The pages are rendered through scripts/lib/render-doc.mjs (the template in
// scripts/lib/topic-shell.mjs around the topic's sections), the same code
// render-topic.mjs prints with. A page whose bytes are unchanged is not
// rewritten, so its mtime says when it last changed. A topic that fails to
// render fails the run, naming the topic; the others are still written.
//
// rebuild.mjs runs this first, so every later step finds the pages, and again
// after the fixers (which may edit content JSON). In --no-fix mode that second
// run is `--check`: a second process renders every page and compares it with
// the first's bytes, so a render that is not deterministic fails CI.
//
// Stale pages. Git ignores every root *.html (.gitignore: the hand-written
// pages are tracked, which an ignore rule does not affect), so a page whose
// topic was removed or renamed would linger unseen and be tested and served.
// A root page that is neither a topic's nor tracked is removed only if it is
// a rendered topic page (it calls MVQuiz.init with its own name, which no
// hand-written page does); anything else fails the run, because it is a
// hand-written page git cannot see until it is `git add -f`-ed.
//
// Usage: node scripts/build-pages.mjs [--check]

import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderDoc } from './lib/render-doc.mjs';
import { topicPagePath, topicPages } from './lib/site-files.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = process.argv.includes('--check');
const WHO = 'build-pages';

const read = (path) => { try { return readFileSync(path); } catch { return null; } };
const tracked = new Set(execFileSync('git', ['ls-files', '-z', '--', '*.html'], { cwd: repoRoot, encoding: 'utf8' })
  .split('\0').filter((f) => f && !f.includes('/')));

const pages = topicPages(repoRoot);
const errors = [];
let written = 0;
for (const page of pages) {
  const slug = page.slice(0, -5);
  if (tracked.has(page)) {
    errors.push(`${slug}: ${page} is a tracked hand-written page; content/${slug}.json would overwrite it`);
    continue;
  }
  let html;
  try {
    html = Buffer.from(await renderDoc(JSON.parse(readFileSync(join(repoRoot, 'content', `${slug}.json`), 'utf8'))));
  } catch (err) {
    errors.push(`${slug}: content/${slug}.json does not render: ${err.message.split('\n')[0]}`);
    continue;
  }
  const out = topicPagePath(repoRoot, slug);
  const old = read(out);
  if (old && old.equals(html)) continue;
  if (CHECK) {
    errors.push(`${slug}: ${old ? 'renders differently from the first render of this run (is the render deterministic?)' : `${page} is missing`}`);
    continue;
  }
  writeFileSync(out, html);
  written++;
}

const topics = new Set(pages);
const removed = [];
for (const f of readdirSync(repoRoot).filter((f) => f.endsWith('.html')).sort()) {
  if (topics.has(f) || tracked.has(f)) continue;
  const rendered = read(join(repoRoot, f)).toString('utf8').includes(`MVQuiz.init('${f.slice(0, -5)}')`);
  if (!rendered) {
    errors.push(`${f}: an untracked page at the root that is not a topic's. .gitignore ignores every root *.html, ` +
      `so git does not show it: if it is a new hand-written page, \`git add -f ${f}\`; otherwise delete it`);
  } else if (CHECK) {
    errors.push(`${f}: a rendered page whose content/${f.slice(0, -5)}.json is gone`);
  } else {
    unlinkSync(join(repoRoot, f));
    removed.push(f);
  }
}

if (errors.length) {
  for (const e of errors) console.error(`${WHO}: ${e}`);
  console.error(`${WHO}: FAIL — ${errors.length} problem(s)`);
  process.exit(1);
}
console.log(CHECK
  ? `${WHO}: ${pages.length} topic page(s) render identically a second time`
  : `${WHO}: ${pages.length} topic page(s), ${written} written, ${pages.length - written} unchanged` +
    (removed.length ? `; removed ${removed.length} stale: ${removed.join(', ')}` : ''));
