// ABOUTME: Which commits are "about" a page, read from git: a commit updates a page iff it changes the words
// ABOUTME: a reader of that page can read. Per-page histories, changelog rows and the dating commit.
//
// Used by build-changelogs.mjs (the rows of each page's changelog footer);
// build-recent-updates.mjs dates each topic by the newest of those rows, so
// the changelog and "Recently updated" share one definition of an update.
//
// THE RULE. A commit is an update to a page iff it changes what a reader of
// the page can read: the page's readable text at the commit and at its parent,
// compared as multisets of word tokens, differ by at least MIN_CHANGED_WORDS
// added plus removed tokens. How many pages the commit touched and what its
// subject says play no part. A page's oldest commit (the first to add any of
// its files) is always listed as its creation.
//
// READABLE TEXT. A topic's is the text of its rendered page, <slug>.html, plus
// the strings of its quiz bank, quizzes/<slug>.json (quiz.js draws the quizzes
// from it at runtime). The rendered page and not content/<slug>.json, because
// the page is what the reader sees: the content JSON changed shape several
// times, and in most shapes a widget's words live in renderer params whose
// visibility depends on the renderer (bespoke slugs carried title and hint
// both as params and inside bodyMarkup; svg titles, data tables and script
// literals are params too), so moving byte-identical widget markup into a
// registry block reads as a change of tens of words per widget. The rendered
// page is also the only source for a topic's first days (the HTML predates
// content/ by up to two days) and stays one shape: a hand-written page, an
// early render of content JSON and today's template all reduce alike. A meta
// page's readable text is its own HTML.
//
// AFTER THE CUT-OVER. Topic pages stopped being tracked (they are build
// outputs now), so later commits change content/<slug>.json and never
// <slug>.html. While <slug>.html is tracked it is the page's text, as above;
// once a commit removes it from the tree, the text at each later commit is
// that commit's content/<slug>.json rendered by today's renderers
// (scripts/lib/render-doc.mjs). Both sides of a change are rendered by the
// same code, so template and widget-renderer changes, and content re-plumbing
// that renders the same page, measure 0 — and a template commit does not
// touch content/ at all, so it is not in any page's history. Removing the
// tracked page is not itself a change (the reader's page did not change;
// comparing the old tracked HTML with today's render would measure every
// template change since). A past blob that no longer renders (a widget slug
// since removed, a shape the renderer dropped) is not skipped: both sides of
// that change are compared by the readable text of their JSON strings, which
// may overcount but never drops a real change, and a warning names the blob.
// Only blobs a commit touched are rendered, at ~2 ms each.
//
// Stories follow the same rule: <page>.html while it was tracked, then
// stories/<slug>.json rendered by scripts/lib/story-shell.mjs. Their JSON was
// added by the commit that removed their pages, so that addition is part of
// the cut-over and is not a change either.
//
// Reducing HTML to text drops, in one left-to-right pass: every fenced
// `<!-- <name>-auto-begin -->…<!-- <name>-auto-end -->` region; comments; the
// contents of <script>, <style>, <head>, <title> (also SVG titles), <nav> (TOC
// and nav row: derived from headings and site-nav) and <footer>; the blocks
// scripts generate — `aside.callback` "See also" and `aside.related` "Used
// in" (fenced or not: they predate their fences), `aside.sidetoc`,
// `aside.tours-featured`, `details.changelog*`, `span.nav-links` — and the
// contents of `.readout` elements (widget output: scripts overwrite it on
// load); then all remaining tags and attributes. Widget titles, hints, labels
// and SVG <text> stay readable. Words are runs of letters and digits; TeX
// commands that only restyle or space math (\operatorname, \mathrm, \left, …)
// are not words, so \Gal and \operatorname{Gal} read alike.
//
// SPEED. Full history is ~12k (commit, file) pairs over ~1 GB of HTML. Paths
// are split over worker threads, each streaming its blobs once through its
// own `git cat-file --batch`; pages are compared section by section (split at
// "\n<section" and "\n</main"): byte-identical sections cancel unread, and
// only text that differs is decoded and split into words. If a changed piece
// is not self-contained (a script or comment crossing a section boundary),
// the pair falls back to comparing whole pages, so the shortcut never changes
// the answer.

import { execSync, spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';

// About one short sentence. Chosen from this repo's history: commits that
// change nothing a reader sees (widget re-plumbing, injected asides, aria and
// script passes, template moves) measure 0; below 10 sit one-word fixes,
// notation swaps and macro repairs; from 10 up, added or rewritten sentences
// and quiz questions.
export const MIN_CHANGED_WORDS = 10;

// --- readable text ---------------------------------------------------------

// One pass, leftmost match first (as a browser would read it): a fenced
// generated region, a comment, a dropped element with its contents, a
// generated block, a readout with its contents, or any other tag.
const DROP_RE = new RegExp([
  /<!--\s*([\w-]+)-auto-begin\s*-->[\s\S]*?<!--\s*\1-auto-end\s*-->/.source,
  /<!--[\s\S]*?-->/.source,
  /<(script|style|head|title|nav|footer)\b[^>]*>[\s\S]*?<\/\2\s*>/.source,
  /<(aside|details|span)\b[^>]*\bclass\s*=\s*["'](?:callback|related|sidetoc|tours-featured|changelog|nav-links)\b[^"']*["'][^>]*>[\s\S]*?<\/\3\s*>/.source,
  /<(div|span|p|pre|output)\b[^>]*\bclass\s*=\s*["'][^"']*\breadout\b[^"']*["'][^>]*>[\s\S]*?<\/\4\s*>/.source,
  /<[!/]?[A-Za-z][^>]*>/.source,
].join('|'), 'gi');
const ENTITY_RE = /&(#[xX][0-9a-fA-F]+|#\d+|[A-Za-z]+);/g;
const ENTITIES = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const WORD_RE = /[\p{L}\p{N}]+/gu;
// TeX commands that restyle, size or space math without adding words:
// \operatorname{Gal} and \Gal, \mathrm{d} and {\rm d} read the same.
const TEX_STYLE_RE = /\\(?:operatorname\*?|math(?:rm|bf|bb|cal|frak|scr|sf|it|tt|op)|text(?:rm|bf|it|sf|tt|up|normal)?|boldsymbol|bm|rm|bf|it|sf|tt|cal|frak|displaystyle|textstyle|scriptstyle|left|right|[bB]igg?[lr]?|quad|qquad)(?![A-Za-z])/g;

/** The word tokens of a readable text. */
export function words(text) {
  return text.replace(TEX_STYLE_RE, ' ').match(WORD_RE) || [];
}

function decodeEntity(match, e) {
  if (e[0] !== '#') return ENTITIES[e] ?? ' ';
  const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ' ';
}

/** The text a reader can read in an HTML page or fragment (see the header for what is dropped). */
export function readableHtml(html) {
  return html.replace(DROP_RE, ' ').replace(ENTITY_RE, decodeEntity).replace(/\s+/g, ' ').trim();
}

// Quiz-bank keys whose values are structure, not text a reader sees.
const QUIZ_STRUCTURE_KEYS = new Set(['type', 'topic', 'id', 'concept']);

/** The text a reader can read in a quiz bank (its JSON source): every string except structural keys. */
export function readableQuiz(json) {
  let bank;
  try { bank = JSON.parse(json); } catch { return readableHtml(json); } // a broken bank shows its bytes' words
  const out = [];
  const walk = (v, key) => {
    if (typeof v === 'string') { if (!QUIZ_STRUCTURE_KEYS.has(key)) out.push(readableHtml(v)); }
    else if (Array.isArray(v)) for (const x of v) walk(x, key);
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, k);
  };
  walk(bank, '');
  return out.join(' ');
}

function countWords(text, sign, delta) {
  for (const w of words(text)) delta.set(w, (delta.get(w) || 0) + sign);
}
function deltaSize(delta) {
  let n = 0;
  for (const v of delta.values()) n += Math.abs(v);
  return n;
}

/** Added plus removed word tokens between two readable texts (multiset difference). */
export function changedWords(before, after) {
  if (before === after) return 0;
  const delta = new Map();
  countWords(before, -1, delta);
  countWords(after, 1, delta);
  return deltaSize(delta);
}

// Pieces of an HTML page that reduce independently: split before every
// top-level section and before </main>. Works on Buffers so identical pieces
// are compared without decoding.
const PIECE_MARKS = [Buffer.from('\n<section'), Buffer.from('\n</main')];
function pieces(buf) {
  const cuts = [];
  for (const mark of PIECE_MARKS) {
    for (let i = buf.indexOf(mark); i >= 0; i = buf.indexOf(mark, i + 1)) cuts.push(i);
  }
  cuts.sort((a, b) => a - b);
  const out = [];
  let start = 0;
  for (const c of cuts) { out.push(buf.subarray(start, c)); start = c; }
  out.push(buf.subarray(start));
  return out;
}

// A piece reduces on its own only if no dropped region can cross its edges:
// every opener of a dropped element or comment in it is closed in it.
const BALANCE_RE = /<(\/?)(script|style|head|title|nav|footer|aside|details)\b|(<!--)|(-->)/gi;
function selfContained(text) {
  const open = new Map();
  for (const m of text.matchAll(BALANCE_RE)) {
    const name = m[2] ? m[2].toLowerCase() : '!--';
    const step = m[1] || m[4] ? -1 : 1;
    open.set(name, (open.get(name) || 0) + step);
  }
  for (const n of open.values()) if (n !== 0) return false;
  return true;
}

// A blob being compared: its bytes and, computed lazily and kept while the
// blob is held (so its second use is free), its pieces with each piece's
// markup dropped (null where the piece is not self-contained), or for a quiz
// bank its readable text. Pieces are decoded as latin1, one char per byte:
// every markup pattern is ASCII, so this drops the same bytes as UTF-8 would,
// faster; only text that differs is decoded as UTF-8 and split into words.
const blobEntry = (buf) => ({ buf, pieces: null, text: new Map(), quiz: undefined });
function pieceText(e, i) {
  let t = e.text.get(i);
  if (t === undefined) {
    const raw = e.pieces[i].toString('latin1');
    t = selfContained(raw) ? raw.replace(DROP_RE, ' ') : null;
    e.text.set(i, t);
  }
  return t;
}

// Add the word delta between two markup-free latin1 texts, decoding and
// counting only the span between their longest common prefix and suffix (cut
// back to ASCII whitespace: a word boundary, never inside a UTF-8 sequence or
// an entity).
const isSpace = (c) => c === 32 || c === 10 || c === 9 || c === 13 || c === 12;
const utf8Text = (latin1) => Buffer.from(latin1, 'latin1').toString('utf8').replace(ENTITY_RE, decodeEntity);
function addTextDelta(a, b, delta) {
  if (a === b) return;
  const n = Math.min(a.length, b.length);
  let p = 0;
  while (p < n && a.charCodeAt(p) === b.charCodeAt(p)) p++;
  let s = 0;
  while (s < n - p && a.charCodeAt(a.length - 1 - s) === b.charCodeAt(b.length - 1 - s)) s++;
  while (p > 0 && !isSpace(a.charCodeAt(p - 1))) p--;
  while (s > 0 && !isSpace(a.charCodeAt(a.length - s))) s--;
  countWords(utf8Text(a.slice(p, a.length - s)), -1, delta);
  countWords(utf8Text(b.slice(p, b.length - s)), 1, delta);
}

// Add an HTML blob pair's word delta into `delta`. Byte-identical pieces
// cancel; the rest are compared as stripped text, pairwise when the counts
// match. Any piece that is not self-contained sends the pair to whole-page
// comparison.
function addHtmlDelta(ea, eb, delta) {
  if (ea.buf.equals(eb.buf)) return;
  const pa = (ea.pieces ||= pieces(ea.buf)), pb = (eb.pieces ||= pieces(eb.buf));
  let i = 0;
  while (i < pa.length && i < pb.length && pa[i].equals(pb[i])) i++;
  let j = 0;
  while (j < pa.length - i && j < pb.length - i && pa[pa.length - 1 - j].equals(pb[pb.length - 1 - j])) j++;
  const sa = [], sb = [];
  for (let k = i; k < pa.length - j; k++) sa.push(pieceText(ea, k));
  for (let k = i; k < pb.length - j; k++) sb.push(pieceText(eb, k));
  if (sa.includes(null) || sb.includes(null)) {
    addTextDelta(ea.buf.toString('latin1').replace(DROP_RE, ' '), eb.buf.toString('latin1').replace(DROP_RE, ' '), delta);
  } else if (sa.length === sb.length) {
    for (let k = 0; k < sa.length; k++) addTextDelta(sa[k], sb[k], delta);
  } else {
    addTextDelta(sa.join(' '), sb.join(' '), delta);
  }
}

/** Reader-visible word change between two versions of an HTML page (strings). */
export function htmlChangedWords(before, after) {
  const delta = new Map();
  addHtmlDelta(blobEntry(Buffer.from(before)), blobEntry(Buffer.from(after)), delta);
  return deltaSize(delta);
}

// --- pages and their files -------------------------------------------------

// What a file contributes to its page's readable text, by path. A topic's
// content/<slug>.json is 'render' (see AFTER THE CUT-OVER): counted only once
// its rendered page is no longer tracked, and until then through the page.
function readerKind(path) {
  if (path.endsWith('.html')) return 'html';
  if (path.startsWith('quizzes/') && path.endsWith('.json')) return 'quiz';
  if (/^(?:content|stories)\/.*\.json$/.test(path)) return 'render';
  return null;
}

// Content-JSON keys whose values are structure, not text a reader sees.
const CONTENT_STRUCTURE_KEYS = new Set(['type', 'topic', 'id', 'slug', 'widgetId', 'ref', 'concept']);

/** The text of a content JSON's strings: the fallback reading of a blob that no longer renders. */
export function readableContent(json) {
  let doc;
  try { doc = JSON.parse(json); } catch { return readableHtml(json); }
  const out = [];
  const walk = (v, key) => {
    if (typeof v === 'string') { if (!CONTENT_STRUCTURE_KEYS.has(key)) out.push(readableHtml(v)); }
    else if (Array.isArray(v)) for (const x of v) walk(x, key);
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, k);
  };
  walk(doc, '');
  return out.join(' ');
}

/** A topic's files: its rendered page (read while tracked), quiz bank (read) and content JSON (read once the page is not tracked). */
export function topicFiles(slug) {
  return [`${slug}.html`, `quizzes/${slug}.json`, `content/${slug}.json`];
}

/** A story's files, given its storyPages() entry: the page it was written as before its JSON, if any (read while tracked), and its JSON. */
export function storyFiles({ slug, legacyFile }) {
  return [...(legacyFile ? [legacyFile] : []), `stories/${slug}.json`];
}

// --- changelog rows and the dating commit ----------------------------------

// The commits a page's changelog lists, given its history newest first: every
// update (words >= MIN_CHANGED_WORDS), plus the page's oldest commit, its
// creation (words null), so every page with history has at least one row. In
// a shallow clone each page's only visible commit is the grafted tip, which is
// therefore its creation.
export function changelogCommits(commits) {
  const rows = commits.filter((c) => c.words !== null && c.words >= MIN_CHANGED_WORDS);
  const creation = commits[commits.length - 1];
  if (creation && rows[rows.length - 1] !== creation) rows.push(creation);
  return rows;
}

// The commit that dates a topic in "Recently updated": its changelog's newest
// row — the newest update, else the creation.
export function datingCommit(commits) {
  return changelogCommits(commits)[0] || null;
}

// --- reading git -------------------------------------------------------------

const ZERO_SHA = /^0+$/;

/** Parse `git log --format=%x00%H%x09%ad%x09%s --raw --no-abbrev --no-renames` into commits newest first. */
export function parseGitLog(log) {
  const commits = [];
  for (const record of log.split('\0').slice(1)) {
    const [header, ...lines] = record.split('\n');
    const [sha, date, ...subject] = header.split('\t');
    const files = [];
    for (const line of lines) {
      const m = line.match(/^:\d+ \d+ ([0-9a-f]+) ([0-9a-f]+) \S+\t(.+)$/);
      if (m) files.push({ path: m[3], old: ZERO_SHA.test(m[1]) ? null : m[1], new: ZERO_SHA.test(m[2]) ? null : m[2] });
    }
    commits.push({ sha, date, message: subject.join('\t'), files });
  }
  return commits;
}

// Exit unless repoRoot is a git checkout: without one every history is empty
// and the outputs would silently say nothing (tarball / archive consumers).
export function requireGitCheckout(repoRoot, who) {
  try {
    execSync('git rev-parse --is-inside-work-tree', { cwd: repoRoot, stdio: ['ignore', 'ignore', 'pipe'] });
  } catch (err) {
    console.error(`${who}: not in a git checkout — cannot read page histories. Aborting. (${err.message.split('\n')[0]})`);
    process.exit(1);
  }
}

// Stream `git cat-file --batch` for `shas` (in order), calling onBlob(sha, Buffer).
function catFile(repoRoot, shas, onBlob) {
  return new Promise((resolve, reject) => {
    const git = spawn('git', ['cat-file', '--batch'], { cwd: repoRoot, stdio: ['pipe', 'pipe', 'pipe'] });
    let next = 0, parts = [], have = 0, need = -1, stderr = '';
    const take = (n) => {
      const all = parts.length === 1 ? parts[0] : Buffer.concat(parts, have);
      const rest = all.subarray(n);
      parts = rest.length ? [rest] : [];
      have = rest.length;
      return all.subarray(0, n);
    };
    git.stdout.on('data', (data) => {
      parts.push(data);
      have += data.length;
      for (;;) {
        if (need < 0) {
          const head = parts.length === 1 ? parts[0] : Buffer.concat(parts, have);
          const nl = head.indexOf(10);
          if (nl < 0) break;
          parts = [head]; have = head.length;
          const header = take(nl + 1).toString('latin1').trim();
          const size = Number(header.split(' ')[2]);
          if (header.endsWith(' missing') || !Number.isFinite(size)) { reject(new Error(`git cat-file: ${header}`)); git.kill(); return; }
          need = size;
        }
        if (have < need + 1) break;
        const body = take(need + 1).subarray(0, need);
        need = -1;
        onBlob(shas[next++], body);
      }
    });
    git.stderr.on('data', (d) => { stderr += d; });
    git.on('error', reject);
    git.on('close', (code) => (code === 0 && next === shas.length ? resolve() : reject(new Error(`git cat-file exited ${code}: ${stderr.trim()}`))));
    git.stdin.end(shas.length ? shas.join('\n') + '\n' : '');
  });
}

const EMPTY_ENTRY = blobEntry(Buffer.alloc(0));

// Measure one shard: `items` ([{ kind, old, new }], grouped by path in history
// order, so each blob is held only between its two uses) through one
// cat-file process. Returns each item's word delta as [word, count] pairs.
async function measureShard(repoRoot, items) {
  const deltas = items.map(() => new Map());
  const warnings = [];
  const rendered = items.flatMap((w, k) => (w.kind === 'render' ? [k] : []));
  if (rendered.length) await measureRenders(repoRoot, items, rendered, deltas, warnings);
  items = items.map((w) => (w.kind === 'render' ? { kind: 'none' } : w));
  const uses = new Map();
  const order = [];
  for (const w of items) {
    for (const sha of [w.old, w.new]) {
      if (!sha) continue;
      if (!uses.has(sha)) { uses.set(sha, 0); order.push(sha); }
      uses.set(sha, uses.get(sha) + 1);
    }
  }
  const blobs = new Map();
  let k = 0;
  const blob = (sha) => (sha ? blobs.get(sha) : EMPTY_ENTRY);
  const release = (sha) => {
    if (!sha) return;
    const left = uses.get(sha) - 1;
    uses.set(sha, left);
    if (left === 0) blobs.delete(sha);
  };
  const drain = () => {
    for (; k < items.length; k++) {
      const w = items[k];
      if (w.kind === 'none') continue;
      const a = blob(w.old), b = blob(w.new);
      if (!a || !b) return;
      if (w.kind === 'html') addHtmlDelta(a, b, deltas[k]);
      else if (!a.buf.equals(b.buf)) {
        countWords((a.quiz ??= readableQuiz(a.buf.toString('utf8'))), -1, deltas[k]);
        countWords((b.quiz ??= readableQuiz(b.buf.toString('utf8'))), 1, deltas[k]);
      }
      release(w.old);
      release(w.new);
    }
  };
  drain();
  await catFile(repoRoot, order, (sha, buf) => { blobs.set(sha, blobEntry(buf)); drain(); });
  return { deltas: deltas.map((d) => [...d].filter(([, n]) => n !== 0)), warnings };
}

// Measure the content-JSON changes items[k] for k in `idx` (grouped by path,
// oldest first) on their rendered pages. Blobs are read and rendered a chunk
// at a time, and each rendering is kept only until its last use, so memory
// stays flat however long the history grows.
const RENDER_CHUNK = 64;
const EMPTY_RENDER = { html: EMPTY_ENTRY, json: '', text: '' };
async function measureRenders(repoRoot, items, idx, deltas, warnings) {
  const { renderDoc } = await import('./render-doc.mjs');
  const { renderStory } = await import('./story-shell.mjs');
  const uses = new Map();
  for (const k of idx) for (const sha of [items[k].old, items[k].new]) if (sha) uses.set(sha, (uses.get(sha) || 0) + 1);
  const renders = new Map();
  const render = async (path, sha, buf) => {
    const json = buf.toString('utf8');
    try {
      return { html: blobEntry(Buffer.from(await (path.startsWith('stories/') ? renderStory : renderDoc)(JSON.parse(json)))), json };
    } catch (err) {
      warnings.push(`${path} at blob ${sha.slice(0, 12)} does not render with today's renderers ` +
        `(${err.message.split('\n')[0]}); its changes are measured on its JSON text instead`);
      return { html: null, json };
    }
  };
  const get = (sha) => (sha ? renders.get(sha) : EMPTY_RENDER);
  const release = (sha) => {
    if (!sha) return;
    uses.set(sha, uses.get(sha) - 1);
    if (uses.get(sha) === 0) renders.delete(sha);
  };
  for (let c = 0; c < idx.length; c += RENDER_CHUNK) {
    const chunk = idx.slice(c, c + RENDER_CHUNK);
    const need = [...new Set(chunk.flatMap((k) => [items[k].old, items[k].new]).filter((sha) => sha && !renders.has(sha)))];
    const raw = new Map();
    await catFile(repoRoot, need, (sha, buf) => raw.set(sha, buf));
    for (const sha of need) {
      const path = items[chunk.find((k) => items[k].old === sha || items[k].new === sha)].path;
      renders.set(sha, await render(path, sha, raw.get(sha)));
    }
    for (const k of chunk) {
      const a = get(items[k].old), b = get(items[k].new);
      if (a.html && b.html) addHtmlDelta(a.html, b.html, deltas[k]);
      else {
        countWords((a.text ??= readableContent(a.json)), -1, deltas[k]);
        countWords((b.text ??= readableContent(b.json)), 1, deltas[k]);
      }
      release(items[k].old);
      release(items[k].new);
    }
  }
}

// In a worker thread started by measure(): measure the shard it was given.
if (!isMainThread && workerData?.pageHistoryShard) {
  const { repoRoot, items } = workerData.pageHistoryShard;
  measureShard(repoRoot, items).then((r) => parentPort.postMessage(r), (err) => { throw err; });
}

// Measure every (commit, page) change in `work` ([{ path, kind, old, new,
// delta }], each path's changes oldest first), adding each word delta into
// its `delta` Map. Full history is ~1 GB of HTML, so paths are split into
// shards measured in parallel worker threads, each with its own cat-file;
// small jobs (a shallow clone, tests) run in this thread.
const ITEMS_PER_SHARD = 500;
async function measure(repoRoot, work) {
  const byPath = new Map();
  for (const w of work) {
    if (!byPath.has(w.path)) byPath.set(w.path, []);
    byPath.get(w.path).push(w);
  }
  const paths = [...byPath.keys()];
  const shardCount = Math.max(1, Math.min(cpus().length, 8, Math.ceil(work.length / ITEMS_PER_SHARD)));
  const shards = Array.from({ length: shardCount }, (_, s) => paths.filter((_, i) => i % shardCount === s).flatMap((p) => byPath.get(p)));
  const run = (items) => {
    const plain = items.map(({ path, kind, old, new: nu }) => ({ path, kind, old, new: nu }));
    if (shardCount === 1) return measureShard(repoRoot, plain);
    return new Promise((resolve, reject) => {
      const worker = new Worker(new URL(import.meta.url), { workerData: { pageHistoryShard: { repoRoot, items: plain } } });
      worker.once('message', resolve);
      worker.once('error', reject);
      worker.once('exit', (code) => { if (code !== 0) reject(new Error(`page-history worker exited ${code}`)); });
    });
  };
  const results = await Promise.all(shards.map(run));
  shards.forEach((items, s) => items.forEach((w, k) => {
    for (const [word, n] of results[s].deltas[k]) w.delta.set(word, (w.delta.get(word) || 0) + n);
  }));
  return results.flatMap((r) => r.warnings);
}

/**
 * Per-page histories from git. `pages` maps a page key to its files (repo-
 * relative paths; see topicFiles). Returns Map key → commits newest first,
 * each { date, message, words }: `words` is the commit's reader-visible change
 * to the page (MIN_CHANGED_WORDS and up is an update), null for the page's
 * oldest commit, its creation. Merge commits are skipped (their changes are in
 * the merged commits). Pages without history are absent.
 */
export async function readPageHistories(repoRoot, pages, who = 'page-history', { warn = (m) => console.warn(`${who}: ${m}`) } = {}) {
  const pageOf = new Map();
  for (const [key, files] of pages) for (const f of files) pageOf.set(f, key);
  let log = '';
  try {
    log = execSync('git log --format=%x00%H%x09%ad%x09%s --date=short --raw --no-abbrev --no-renames -- content quizzes stories "*.html"',
      { cwd: repoRoot, encoding: 'utf8', maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (err) {
    console.warn(`${who}: git log failed: ${err.message}`);
  }
  const histories = new Map();
  const changes = new Map(); // history entry → its file changes
  for (const c of parseGitLog(log)) {
    const touched = new Map();
    for (const f of c.files) {
      const key = pageOf.get(f.path);
      if (!key) continue;
      if (!touched.has(key)) touched.set(key, []);
      touched.get(key).push(f);
    }
    for (const [key, files] of touched) {
      const entry = { date: c.date, message: c.message, words: 0 };
      if (!histories.has(key)) histories.set(key, []);
      histories.get(key).push(entry);
      changes.set(entry, files);
    }
  }
  const work = [];
  const deltas = new Map();
  for (const [key, history] of histories) {
    const hasJson = pages.get(key).some((f) => readerKind(f) === 'render');
    const creation = history[history.length - 1];
    creation.words = null;
    // Walk oldest first, tracking whether the page's HTML is in the tree after
    // each commit: it is read while it is, its content JSON once it is not.
    let htmlTracked = false;
    for (let i = history.length - 1; i >= 0; i--) {
      const entry = history[i];
      const files = changes.get(entry);
      const untracked = files.some((f) => readerKind(f.path) === 'html' && f.new === null);
      for (const f of files) if (readerKind(f.path) === 'html') htmlTracked = f.new !== null;
      if (entry === creation) continue;
      const delta = new Map();
      deltas.set(entry, delta);
      for (const f of files) {
        const kind = readerKind(f.path);
        if (!kind) continue;
        if (kind === 'html' && f.new === null && hasJson) continue;
        if (kind === 'render' && (htmlTracked || (untracked && f.old === null))) continue;
        work.push({ path: f.path, kind, old: f.old, new: f.new, delta });
      }
    }
  }
  // Each path's changes are queued oldest first, so a blob's two uses (new
  // side, then old side of the next change) are adjacent.
  for (const w of await measure(repoRoot, work)) warn(w);
  for (const [entry, delta] of deltas) entry.words = deltaSize(delta);
  return histories;
}
