#!/usr/bin/env node
// Keep the counts in the home page's opening sentence honest — topic and
// concept totals should reflect the actual corpus, not hand-edited numbers
// that drift.
//
// The sentence under the notebook's name in `index.html` looks like:
//
//   <p class="lede">A notebook of graduate mathematics: <span class="tg-num">211</span> topics
//     and <span class="tg-num">1446</span> concepts, …</p>
//
// This script finds the `p.lede` element, the two `.tg-num` spans in it, and
// rewrites their inner text to the live counts derived from
// `concepts/index.json` (topics) and every `concepts/<topic>.json`
// (concepts). Idempotent — re-run produces no diff once synchronized.
//
// CLI:
//   node scripts/inject-index-stats.mjs        — audit (exit 1 if stale)
//   node scripts/inject-index-stats.mjs --fix  — rewrite in place
//
// Zero external deps.

import { readFileSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeIfChanged } from './lib/html-injector.mjs';

const __filename = fileURLToPath(import.meta.url);
const repoRoot = resolve(dirname(__filename), '..');

const FIX = process.argv.slice(2).includes('--fix');
const indexPath = join(repoRoot, 'index.html');
const conceptsDir = join(repoRoot, 'concepts');

if (!existsSync(indexPath)) {
  console.error('inject-index-stats: index.html not found');
  process.exit(2);
}

// ----- Compute live counts -----

const registry = JSON.parse(readFileSync(join(conceptsDir, 'index.json'), 'utf8'));
const topicIds = Array.isArray(registry.topics) ? registry.topics : [];
const topicCount = topicIds.length;

let conceptCount = 0;
for (const t of topicIds) {
  const p = join(conceptsDir, `${t}.json`);
  if (!existsSync(p)) continue;
  try {
    const j = JSON.parse(readFileSync(p, 'utf8'));
    if (Array.isArray(j.concepts)) conceptCount += j.concepts.length;
  } catch {
    /* parse errors are validate-concepts.mjs's job */
  }
}

// ----- Patch the lede -----

const html = readFileSync(indexPath, 'utf8');

const taglineRe =
  /(<p class="lede"[^>]*>)([\s\S]*?)(<\/p>)/;
const taglineMatch = html.match(taglineRe);
if (!taglineMatch) {
  console.error('inject-index-stats: <p class="lede"> not found in index.html');
  process.exit(2);
}

const open = taglineMatch[1];
const inner = taglineMatch[2];
const close = taglineMatch[3];

// The lede has two `<span class="tg-num">N</span> topics` and
// `<span class="tg-num">N</span> concepts` fragments. Rewrite both.
const topicRe = /(<span class="tg-num">)(\d+)(<\/span>\s*topics)/;
const conceptRe = /(<span class="tg-num">)(\d+)(<\/span>\s*concepts)/;

let newInner = inner;
let oldTopicN = null;
let oldConceptN = null;

newInner = newInner.replace(topicRe, (_, a, n, b) => {
  oldTopicN = parseInt(n, 10);
  return `${a}${topicCount}${b}`;
});
newInner = newInner.replace(conceptRe, (_, a, n, b) => {
  oldConceptN = parseInt(n, 10);
  return `${a}${conceptCount}${b}`;
});

if (oldTopicN === null || oldConceptN === null) {
  console.error(
    'inject-index-stats: could not locate both `.tg-num` spans for topics and concepts'
  );
  process.exit(2);
}

const topicDrift = oldTopicN !== topicCount;
const conceptDrift = oldConceptN !== conceptCount;
const changed = topicDrift || conceptDrift;

if (!changed) {
  console.log(
    `inject-index-stats: in sync (${topicCount} topics, ${conceptCount} concepts)`
  );
  process.exit(0);
}

if (!FIX) {
  if (topicDrift)
    console.error(
      `  index.html lede: topics ${oldTopicN} → ${topicCount} (drift)`
    );
  if (conceptDrift)
    console.error(
      `  index.html lede: concepts ${oldConceptN} → ${conceptCount} (drift)`
    );
  console.error(`inject-index-stats: drift detected — run with --fix`);
  process.exit(1);
}

const newHtml = html.replace(taglineRe, `${open}${newInner}${close}`);
writeIfChanged(indexPath, html, newHtml);

const bits = [];
if (topicDrift) bits.push(`topics ${oldTopicN} → ${topicCount}`);
if (conceptDrift) bits.push(`concepts ${oldConceptN} → ${conceptCount}`);
console.log(`inject-index-stats: updated index.html lede (${bits.join(', ')})`);
process.exit(0);
