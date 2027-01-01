#!/usr/bin/env node
// ABOUTME: Renders every capstone story page, build/stories/<slug>.html, from stories/<slug>.json (gitignored build outputs),
// ABOUTME: and removes stale rendered stories whose JSON source is gone. --check verifies deterministic idempotency.
//
// Parallel to scripts/build-pages.mjs. Every story goes through
// scripts/lib/story-shell.mjs so all stories share one <head>, top bar,
// contents rail, data-level="capstone", theme tokens, and changelog footer.
//
// Usage: node scripts/build-stories.mjs [--check]

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderStoryDoc } from './lib/story-shell.mjs';
import { readStoryDoc, storyPagePath, storyPagesDir, storySlugs } from './lib/site-files.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = process.argv.includes('--check');
const WHO = 'build-stories';

const read = (path) => { try { return readFileSync(path); } catch { return null; } };
const tracked = new Set(execFileSync('git', ['ls-files', '-z', '--', '*.html'], { cwd: repoRoot, encoding: 'utf8' })
  .split('\0').filter((f) => f && !f.includes('/')));

const slugs = storySlugs(repoRoot);
const outDir = storyPagesDir(repoRoot);
mkdirSync(outDir, { recursive: true });

const errors = [];
let written = 0;

for (const slug of slugs) {
  let doc;
  try {
    doc = readStoryDoc(repoRoot, slug);
  } catch (err) {
    errors.push(`${slug}: failed to parse stories/${slug}.json: ${err.message.split('\n')[0]}`);
    continue;
  }
  if (doc.legacyFile && tracked.has(doc.legacyFile)) {
    errors.push(`${slug}: ${doc.legacyFile} is still a tracked root HTML file; remove it so stories/${slug}.json is the single source`);
    continue;
  }
  let html;
  try {
    html = Buffer.from(await renderStoryDoc(doc, { repoRoot }));
  } catch (err) {
    errors.push(`${slug}: stories/${slug}.json does not render: ${err.message.split('\n')[0]}`);
    continue;
  }
  const out = storyPagePath(repoRoot, slug);
  const old = read(out);
  if (old && old.equals(html)) continue;
  if (CHECK) {
    errors.push(`${slug}: ${old ? 'renders differently from the first render of this run (is the render deterministic?)' : `${relative(repoRoot, out)} is missing`}`);
    continue;
  }
  writeFileSync(out, html);
  written++;
}

const expectedFiles = new Set(slugs.map((s) => `${s}.html`));
const removed = [];
for (const f of readdirSync(outDir).filter((f) => f.endsWith('.html')).sort()) {
  if (expectedFiles.has(f)) continue;
  if (CHECK) {
    errors.push(`${relative(repoRoot, join(outDir, f))}: a rendered story whose stories/${f.slice(0, -5)}.json is gone`);
  } else {
    unlinkSync(join(outDir, f));
    removed.push(f);
  }
}

if (errors.length) {
  for (const e of errors) console.error(`${WHO}: ${e}`);
  console.error(`${WHO}: FAIL — ${errors.length} problem(s)`);
  process.exit(1);
}

console.log(CHECK
  ? `${WHO}: ${slugs.length} story page(s) render identically a second time`
  : `${WHO}: ${slugs.length} story page(s), ${written} written, ${slugs.length - written} unchanged` +
    (removed.length ? `; removed ${removed.length} stale: ${removed.join(', ')}` : ''));
