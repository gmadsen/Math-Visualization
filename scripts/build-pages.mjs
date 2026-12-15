#!/usr/bin/env node
// ABOUTME: Renders every topic page, build/pages/<slug>.html, from content/<slug>.json (gitignored build outputs), and
// ABOUTME: removes rendered pages whose content file is gone. --check renders again and fails on any difference.
//
// The pages are rendered through scripts/lib/render-doc.mjs (the template in
// scripts/lib/topic-shell.mjs around the topic's sections), the same code
// render-topic.mjs prints with. A page whose bytes are unchanged is not
// rewritten, so its mtime says when it last changed. A topic that fails to
// render fails the run, naming the topic; the others are still written.
// Where they are written is site-files.mjs's topicPagesDir; they are written
// to be served at the site root (scripts/lib/static-server.mjs does that for
// the checkout).
//
// rebuild.mjs runs this first, so every later step finds the pages, and again
// after the fixers (which may edit content JSON). In --no-fix mode that second
// run is `--check`: a second process renders every page and compares it with
// the first's bytes, so a render that is not deterministic fails CI.
//
// Stale pages. A page in the pages directory whose topic was removed or
// renamed would linger and be tested, so it is removed (--check fails on it).
// A checkout that rendered its topic pages at the repository root before they
// moved still has them there, untracked; the git hooks run this after a pull,
// so the first render removes them. Only a root <slug>.html for a current
// content/<slug>.json that git does not track and that is a rendered page (it
// calls MVQuiz.init with its own name, which no hand-written page does) is
// ever deleted; any other root file is left alone.
//
// Usage: node scripts/build-pages.mjs [--check]

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderDoc } from './lib/render-doc.mjs';
import { topicPagePath, topicPages, topicPagesDir } from './lib/site-files.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = process.argv.includes('--check');
const WHO = 'build-pages';

const read = (path) => { try { return readFileSync(path); } catch { return null; } };
const tracked = new Set(execFileSync('git', ['ls-files', '-z', '--', '*.html'], { cwd: repoRoot, encoding: 'utf8' })
  .split('\0').filter((f) => f && !f.includes('/')));

const pages = topicPages(repoRoot);
const pagesDir = topicPagesDir(repoRoot);
mkdirSync(pagesDir, { recursive: true });
const errors = [];
let written = 0;
for (const page of pages) {
  const slug = page.slice(0, -5);
  if (tracked.has(page)) {
    errors.push(`${slug}: ${page} is a tracked hand-written page; content/${slug}.json's page would be served at the same address`);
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
for (const f of readdirSync(pagesDir).filter((f) => f.endsWith('.html')).sort()) {
  if (topics.has(f)) continue;
  if (CHECK) {
    errors.push(`${relative(repoRoot, join(pagesDir, f))}: a rendered page whose content/${f.slice(0, -5)}.json is gone`);
  } else {
    unlinkSync(join(pagesDir, f));
    removed.push(f);
  }
}

const leftovers = [];
if (!CHECK) {
  for (const f of pages) {
    const path = join(repoRoot, f);
    if (tracked.has(f) || !existsSync(path)) continue;
    if (read(path).toString('utf8').includes(`MVQuiz.init('${f.slice(0, -5)}')`)) {
      unlinkSync(path);
      leftovers.push(f);
    } else {
      console.warn(`${WHO}: ${f} at the root is untracked and named for a topic but is not a rendered page; left as it is`);
    }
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
    (removed.length ? `; removed ${removed.length} stale: ${removed.join(', ')}` : '') +
    (leftovers.length ? `; removed ${leftovers.length} topic page(s) rendered at the repository root` : ''));
