#!/usr/bin/env node
// Generates `recent-updates.js` (and a sibling `.json` mirror) by inspecting
// git log on a topic's `content/<slug>.json` AND `quizzes/<slug>.json` — the
// most recent commit touching either that is not a corpus sweep is the "last
// update" date (see SWEEP_MIN_TOPICS / datingCommit). Both files count because
// widget and prose work lands only in content/, quiz work only in quizzes/;
// injector churn, which rewrites content/ for many topics at once, is what the
// sweep rule filters out.
//
// The browser consumes `recent-updates.js`, which exposes
//   window.MV_RECENT_UPDATES = { generated, entries: [...] };
// so the home page works under file:// (where fetch() of a local JSON file is
// blocked by browsers). The JSON sibling is for non-browser consumers.
//
// Per-entry metadata (title, color, tag) is scraped from each topic's index
// card so the home page can render compact `.ru-card` chips with the right
// section accent without a second round-trip.

import { execSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const repoRoot = resolve(dirname(__filename), '..');

// Decode the handful of HTML entities that show up in card titles/tags
// (`&amp;`, `&nbsp;`, `&lt;`, `&gt;`, `&quot;`, numeric refs). The manifest
// is consumed via `textContent`, which does NOT decode entities — without
// this pass titles like "Conformal & CR geometry" render literally as
// "Conformal &amp; CR geometry".
function decodeHtmlEntities(s) {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(parseInt(n, 10)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

function loadCardMeta() {
  const html = readFileSync(join(repoRoot, 'index.html'), 'utf8');
  // Topic cards: <a class="card <color>" href="./<slug>.html"> ... <div class="tt">Title</div> ... <div class="tag">tag1 · tag2</div>
  // [A-Za-z0-9-]+ instead of [a-z0-9-]+ so capitalised slugs like
  // "L-functions" don't silently fall out of the manifest.
  const re = /<a\s+class="card\s+([ybgpvco])"[^>]*href="\.\/([A-Za-z0-9-]+)\.html[^"]*"[^>]*>([\s\S]*?)<\/a>/g;
  const map = new Map();
  let m;
  while ((m = re.exec(html))) {
    const color = m[1];
    const slug = m[2];
    const inner = m[3];
    const ttMatch = inner.match(/<div class="tt"[^>]*>([\s\S]*?)<\/div>/);
    const tagMatch = inner.match(/<div class="tag"[^>]*>([\s\S]*?)<\/div>/);
    const title = ttMatch
      ? decodeHtmlEntities(ttMatch[1].replace(/<span class="level[^"]*"[^>]*>[^<]*<\/span>/g, '').replace(/<[^>]*>/g, '').trim())
      : '';
    const tag = tagMatch ? decodeHtmlEntities(tagMatch[1].replace(/<[^>]*>/g, '').trim()) : '';
    if (!map.has(slug)) {
      map.set(slug, { color, tag, title });
    }
  }
  return map;
}

// A commit that touches the content/quiz files of this many topics or more is
// a corpus sweep (an injector run, a batch normalization, a page-shell refactor
// squash-merged as one PR), not an update to any one of them, so it never
// dates a topic. The footprint decides, not the subject line: sweeps routinely
// land under feature titles, and nobody should have to word a merge title to
// keep the strip honest. In this repo's history, edits to existing topics (a
// new topic plus its neighbours' callback asides, a quiz pass over a few banks)
// touch at most 9 topics, and every commit touching 10 or more is a batch pass
// or sweep. Wide PRs that add many topics at once exceed this; datingCommit
// still credits them to the topics they create. The subject line is ignored
// entirely: a small commit titled `chore`/`a11y` still dates its topics, which
// costs little next to making titles matter again.
export const SWEEP_MIN_TOPICS = 10;

// The commit that dates a topic, given its commits newest first, each carrying
// `topicCount` (its footprint). That is the newest non-sweep commit, or else
// the topic's oldest commit: its creation, which counts even when it was a
// wide PR (several new topics plus cross-links), because a topic that only
// sweeps have touched since was last really updated when it was created.
// In a shallow clone each topic's only visible commit is the grafted tip,
// which this treats as the creation, so every topic gets the tip's date.
export function datingCommit(commits) {
  if (!commits.length) return null;
  return commits.find((c) => c.topicCount < SWEEP_MIN_TOPICS) || commits[commits.length - 1];
}

const TOPIC_FILE_RE = /^(?:content|quizzes)\/([A-Za-z0-9-]+)\.json$/;

// Split `git log --format=%x00%ad%x09%s --name-only` output into per-topic
// histories (newest first), each commit annotated with its footprint.
export function parseTopicHistories(log) {
  const histories = new Map();
  for (const record of log.split('\0').slice(1)) {
    const [header, ...paths] = record.split('\n');
    const tab = header.indexOf('\t');
    const date = tab < 0 ? header : header.slice(0, tab);
    const message = tab < 0 ? '' : header.slice(tab + 1);
    const topics = new Set();
    for (const p of paths) {
      const m = p.match(TOPIC_FILE_RE);
      if (m) topics.add(m[1]);
    }
    const commit = { date, message, topicCount: topics.size };
    for (const slug of topics) {
      if (!histories.has(slug)) histories.set(slug, []);
      histories.get(slug).push(commit);
    }
  }
  return histories;
}

// One `git log` pass over every topic's files: per-commit footprints need the
// whole file list anyway, and one subprocess replaces one per topic.
function loadTopicHistories() {
  try {
    const log = execSync(
      'git log --format=%x00%ad%x09%s --date=short --name-only -- content quizzes',
      { cwd: repoRoot, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] }
    );
    return parseTopicHistories(log);
  } catch (err) {
    console.warn(`build-recent-updates: git log failed: ${err.message}`);
    return new Map();
  }
}

function main() {
  // Up-front sanity: confirm we're inside a real git checkout. Without this,
  // tarball / release-archive consumers would silently emit an empty manifest
  // and the home page would render an empty "Recently updated" strip with
  // no clue what went wrong.
  try {
    execSync('git rev-parse --is-inside-work-tree', {
      cwd: repoRoot, stdio: ['ignore', 'ignore', 'pipe'],
    });
  } catch (err) {
    console.error(
      'build-recent-updates: not in a git checkout — cannot derive timestamps. ' +
        'Aborting. (' + err.message.split('\n')[0] + ')'
    );
    process.exit(1);
  }
  const cardMeta = loadCardMeta();
  const quizDir = join(repoRoot, 'quizzes');
  const files = readdirSync(quizDir).filter((f) => f.endsWith('.json') && f !== 'bundle.js');
  const histories = loadTopicHistories();
  const entries = [];
  for (const f of files) {
    const slug = f.replace(/\.json$/, '');
    const meta = cardMeta.get(slug);
    if (!meta) continue; // topics without an index card are not surfaced
    const log = datingCommit(histories.get(slug) || []);
    if (!log) continue;
    entries.push({
      slug,
      title: meta.title,
      color: meta.color,
      tag: meta.tag,
      date: log.date,
      message: log.message,
    });
  }
  entries.sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return a.title.localeCompare(b.title);
  });
  const payload = {
    generated: new Date().toISOString(),
    entries,
  };
  const json = JSON.stringify(payload, null, 2) + '\n';
  writeFileSync(join(repoRoot, 'recent-updates.json'), json);
  // Browser bundle: a top-level assignment so file:// pages can load it via
  // <script> without needing fetch().
  const js =
    '// Auto-generated by scripts/build-recent-updates.mjs. Do not edit.\n' +
    'window.MV_RECENT_UPDATES = ' +
    JSON.stringify(payload) +
    ';\n';
  writeFileSync(join(repoRoot, 'recent-updates.js'), js);
  console.log(
    `build-recent-updates: wrote recent-updates.{json,js} with ${entries.length} entries`
  );
}

if (process.argv[1] === __filename) main();
