#!/usr/bin/env node
// ABOUTME: Seeds / rebuilds the <details class="changelog"> footer of every root-level page
// ABOUTME: from `git log --follow`, newest commit first (content JSON for topics, HTML otherwise).
//
// For every HTML page in repo root (excluding index.html / pathway.html):
//   1. Run  git log --follow --pretty=format:"%ad\t%s" --date=short -- <page>.
//      Empty history (fresh page) → a single placeholder row with today's date.
//   2. Topic pages (those with a content/<slug>.json): store the rows in the
//      JSON's `changelog` field; scripts/lib/topic-shell.mjs renders the block
//      on the next rebuild.
//   3. Other pages: render the same block with topic-shell.mjs's
//      renderChangelog, make sure the page's <style> has the changelog rules
//      (copied from css/topic.css, since meta pages don't load it), and
//      replace the existing <details class="changelog"> or insert the block
//      right before </body>.
//
// Re-runnable, safe to invoke after new commits land. Zero dependencies beyond git.
//
// Flags:
//   (none) | --fix   Rewrite changelog footers in place.
//   --audit          Read-only; exit 1 if any page's changelog block is stale
//                    (rebuilt block differs from the one currently on disk).

import { readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import { ensureCss, writeIfChanged } from './lib/html-injector.mjs';
import { loadTopicContent, saveTopicContent } from './lib/json-block-writer.mjs';
import { renderChangelog } from './lib/topic-shell.mjs';

const AUDIT = process.argv.slice(2).includes('--audit');

const __filename = fileURLToPath(import.meta.url);
const repoRoot = resolve(dirname(__filename), '..');

const SKIP = new Set(['index.html', 'pathway.html']);

// The changelog rules from css/topic.css: the one definition of how a
// changelog looks, inlined into meta pages that lack it.
const CHANGELOG_CSS = readFileSync(join(repoRoot, 'css', 'topic.css'), 'utf8')
  .match(/^details\.changelog[^{]*\{[^}]*\}/gm)
  .join('\n');

function gitLogRows(file) {
  let out = '';
  try {
    out = execSync(
      `git log --follow --pretty=format:"%ad%x09%s" --date=short -- ${JSON.stringify(file)}`,
      { cwd: repoRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
    );
  } catch {
    return [];
  }
  if (!out) return [];
  const rows = [];
  for (const line of out.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const [date, ...rest] = line.split('\t');
    rows.push({ date: date.trim(), message: rest.join('\t').trim() });
  }
  return rows;
}

function todayIso() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function ensureChangelogCss(html) {
  return ensureCss(html, /details\.changelog\s*\{/, CHANGELOG_CSS);
}

// Find the FIRST <details class="changelog"> block, returning [start, end)
// indices into `s`. Counts nested <details> correctly — the block
// embeds a `<details class="changelog-rest">` inside the outer block, and a
// non-greedy regex match would stop at the inner closing tag.
//
// Both the open and close scans use word-boundary regexes (rather than bare
// substring search) so a stray `<details>` literal sitting inside an attribute
// value or JS template string can't desync the depth counter — the close
// regex requires `</details>` followed by `>` or whitespace, and the open
// regex requires `<details` to be followed by `>` or whitespace too.
function findChangelogBlock(s) {
  const startRe = /<details\s+class=["']changelog["'][^>]*>/i;
  const m = startRe.exec(s);
  if (!m) return null;
  const start = m.index;
  const openRe = /<details(?=[\s/>])/gi;
  const closeRe = /<\/details(?=[\s/>])/gi;
  let i = start + m[0].length;
  let depth = 1;
  while (i < s.length && depth > 0) {
    openRe.lastIndex = i;
    closeRe.lastIndex = i;
    const nextOpen = openRe.exec(s);
    const nextClose = closeRe.exec(s);
    if (!nextClose) return null;
    if (nextOpen && nextOpen.index < nextClose.index) {
      depth++;
      i = nextOpen.index + nextOpen[0].length;
    } else {
      depth--;
      // Advance past the literal `</details>` (closeRe matches up through
      // the `s` of `</details`, so push past the closing `>` plus any
      // trailing whitespace).
      const tagEnd = s.indexOf('>', nextClose.index);
      i = tagEnd === -1 ? s.length : tagEnd + 1;
    }
  }
  if (depth !== 0) return null;
  return { start, end: i };
}

function insertOrReplaceBlock(html, block) {
  const found = findChangelogBlock(html);
  if (found) {
    return html.slice(0, found.start) + block + html.slice(found.end);
  }
  // Insert right before </body>
  const bodyCloseRe = /<\/body>/i;
  if (!bodyCloseRe.test(html)) {
    // Append as a last resort
    return html + '\n' + block + '\n';
  }
  return html.replace(bodyCloseRe, block + '\n\n</body>');
}

// Topic pages render from content/<slug>.json, whose `changelog` field holds
// the rows ([date, message] pairs, newest first); scripts/lib/topic-shell.mjs
// builds the <details> block from them. Returns true if the field changed
// (written unless auditing).
function syncTopicChangelog(slug, rows, write) {
  const doc = loadTopicContent(slug, repoRoot);
  const next = rows.map((r) => [r.date, r.message]);
  if (JSON.stringify(doc.changelog) === JSON.stringify(next)) return false;
  if (write) {
    doc.changelog = next;
    saveTopicContent(slug, doc, repoRoot);
  }
  return true;
}

// ----- Main -----
const files = readdirSync(repoRoot)
  .filter((f) => f.endsWith('.html') && !SKIP.has(f))
  .sort();

let pagesTouched = 0;
let jsonsTouched = 0;
let seededRows = 0;
let placeholderPages = 0;
const stalePages = [];
const staleJsons = [];

for (const f of files) {
  let rows = gitLogRows(f);
  if (rows.length === 0) {
    rows = [{ date: todayIso(), message: 'initial version' }];
    placeholderPages++;
  }
  seededRows += rows.length;

  const slug = f.replace(/\.html$/, '');
  if (existsSync(join(repoRoot, 'content', `${slug}.json`))) {
    // The HTML follows on the next rebuild (test-roundtrip --fix).
    if (syncTopicChangelog(slug, rows, !AUDIT)) {
      if (AUDIT) staleJsons.push(`content/${slug}.json`);
      else jsonsTouched++;
    }
    continue;
  }

  const p = join(repoRoot, f);
  const before = readFileSync(p, 'utf8');
  let html = ensureChangelogCss(before);
  html = insertOrReplaceBlock(html, renderChangelog(rows.map((r) => [r.date, r.message])).trimEnd());
  if (html !== before) {
    if (AUDIT) stalePages.push(f);
    else if (writeIfChanged(p, before, html)) pagesTouched++;
  }
}

if (AUDIT) {
  if (stalePages.length || staleJsons.length) {
    for (const f of stalePages) console.error(`  ${f}: changelog stale vs git log`);
    for (const j of staleJsons) console.error(`  ${j}: changelog stale vs git log (content JSON)`);
    console.error(
      `insert-changelog-footer: ${stalePages.length} HTML + ${staleJsons.length} JSON page(s) have stale changelog footers — re-run without --audit to refresh`
    );
    process.exit(1);
  }
  console.log(`insert-changelog-footer: ${files.length} page(s) (HTML + JSON) — all changelog footers in sync`);
  process.exit(0);
}

console.log(`insert-changelog-footer: ${files.length} page(s)`);
console.log(`  pages touched: ${pagesTouched}`);
console.log(`  content/<topic>.json changelog fields updated: ${jsonsTouched} (run node scripts/rebuild.mjs to regenerate the HTML)`);
console.log(`  rows seeded: ${seededRows}`);
console.log(`  placeholder rows (no git history): ${placeholderPages}`);
