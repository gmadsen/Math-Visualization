// ABOUTME: Defines the site's pages (topics from content/, hand-written root pages, where a rendered topic page is) and
// ABOUTME: which repository files are deployed: tracked files minus repo-only tooling, plus the untracked build outputs.

import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

// Tracked paths that are repo tooling, not site content. Any path with a
// dot-segment (.github, .claude, .githooks, .gitignore, .nojekyll, …) is
// dropped too: actions/upload-pages-artifact excludes those anyway (tar
// --exclude=.[^/]*), and doing it here keeps a local build identical to what
// is deployed. scripts/ is build-time only and no served page links into it
// (validate-built-site would catch one that did). CLAUDE.md is a symlink to
// AGENTS.md; upload-pages-artifact archives with --dereference, so serving it
// would just publish a second copy.
// app/, service/ and compose.yaml are the web app's sources (app/README.md):
// build-site.mjs takes what the site serves from app/dist, never from app/.
const EXCLUDED_PREFIXES = ['scripts/', 'app/', 'service/'];
const EXCLUDED_FILES = new Set(['CLAUDE.md', 'compose.yaml']);

export function isExcluded(rel) {
  return EXCLUDED_FILES.has(rel)
    || EXCLUDED_PREFIXES.some((p) => rel.startsWith(p))
    || rel.split('/').some((seg) => seg.startsWith('.'));
}

/**
 * The generated-outputs patterns from .gitignore (the block that starts with
 * "# Generated build outputs"), repo-relative without the leading '/'. That
 * block is already the list rebuild.mjs's `output: true` steps must keep in
 * sync, so it is the one place that says what the build produces.
 */
export function buildOutputPatterns(repoRoot) {
  const lines = readFileSync(join(repoRoot, '.gitignore'), 'utf8').split('\n');
  const start = lines.findIndex((l) => l.startsWith('# Generated build outputs'));
  if (start === -1) throw new Error('.gitignore has no "# Generated build outputs" block');
  const patterns = [];
  for (const line of lines.slice(start + 1)) {
    if (!line.trim()) break;
    if (line.startsWith('#')) continue;
    if (!line.startsWith('/') || line.slice(1).split('/').slice(0, -1).some((s) => s.includes('*'))) {
      throw new Error(`.gitignore generated-outputs entry must be root-anchored with '*' only in the file name: ${line}`);
    }
    patterns.push(line.slice(1).trim());
  }
  return patterns;
}

/** Files under `root` matching one generated-outputs pattern (repo-relative). */
export function matchOutputPattern(root, pattern) {
  if (!pattern.includes('*')) return existsSync(join(root, pattern)) ? [pattern] : [];
  const slash = pattern.lastIndexOf('/');
  const dir = slash === -1 ? '' : pattern.slice(0, slash);
  const re = new RegExp(`^${pattern.slice(slash + 1).split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('[^/]*')}$`);
  const abs = join(root, dir);
  if (!existsSync(abs)) return [];
  return readdirSync(abs).filter((f) => re.test(f)).sort().map((f) => (dir ? `${dir}/${f}` : f));
}

/**
 * The directory rendered topic pages are written to and read from. Today it
 * is the repo root, beside the hand-written pages and where the site serves
 * them; every script finds a topic page through topicPagePath, so this is the
 * one line to change when the rendered pages move.
 */
export function topicPagesDir(repoRoot) {
  return repoRoot;
}

/** Every topic's slug, one per content/<slug>.json, sorted. */
export function topicSlugs(repoRoot) {
  return readdirSync(join(repoRoot, 'content')).filter((f) => f.endsWith('.json')).sort().map((f) => f.slice(0, -5));
}

/** Absolute path of one topic's rendered page. */
export function topicPagePath(repoRoot, slug) {
  return join(topicPagesDir(repoRoot), `${slug}.html`);
}

function missingPage(repoRoot, slug) {
  return new Error(`${relative(repoRoot, topicPagePath(repoRoot, slug))} is missing: ` +
    'run node scripts/rebuild.mjs --build-outputs to render the topic pages');
}

/** One topic's rendered page; throws, naming the page, if it has not been rendered. */
export function readTopicPage(repoRoot, slug) {
  try {
    return readFileSync(topicPagePath(repoRoot, slug), 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') throw missingPage(repoRoot, slug);
    throw err;
  }
}

/**
 * The hand-written pages: every *.html at the repo root that is not a
 * topic's page, sorted. That is the tracked root pages without asking git
 * (slow, and absent where a built site is checked): build-pages, the
 * rebuild chain's first step, removes a stale rendered page and fails on any
 * other untracked root page, so nothing else is left at the root.
 */
export function handWrittenPages(repoRoot) {
  const topics = new Set(topicSlugs(repoRoot).map((s) => `${s}.html`));
  return readdirSync(repoRoot).filter((f) => f.endsWith('.html') && !topics.has(f)).sort();
}

/**
 * Every page at the site root, hand-written and rendered topic pages, sorted
 * by name: `{ name, path, topic }`, with `topic` the slug of a topic page and
 * null for a hand-written one. Throws, naming the page, if a topic page has
 * not been rendered.
 */
export function allPages(repoRoot) {
  const pages = handWrittenPages(repoRoot).map((name) => ({ name, path: join(repoRoot, name), topic: null }));
  for (const slug of topicSlugs(repoRoot)) {
    const path = topicPagePath(repoRoot, slug);
    if (!existsSync(path)) throw missingPage(repoRoot, slug);
    pages.push({ name: `${slug}.html`, path, topic: slug });
  }
  return pages.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

/**
 * The rendered topic pages as the site serves them, `<slug>.html` at its
 * root for every content/<slug>.json (scripts/build-pages.mjs writes them).
 * They are build outputs but not in the generated-outputs block: a pattern
 * there would be `/*.html`, which also matches the hand-written pages beside
 * them and any stale page left on disk, so the list is derived from content/
 * instead.
 */
export function topicPages(repoRoot) {
  return topicSlugs(repoRoot).map((s) => `${s}.html`);
}

/**
 * Repo-relative paths of every file to deploy: tracked files present in the
 * working tree (CI checks out a clean tree, so that is HEAD) minus the
 * exclusions above, plus every existing build output and topic page (a
 * missing one is validate-built-site's to report).
 */
export function siteFiles(repoRoot) {
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: repoRoot, encoding: 'utf8', maxBuffer: 1 << 30 })
    .split('\0').filter(Boolean);
  const files = new Set();
  for (const rel of tracked) {
    if (isExcluded(rel)) continue;
    // A tracked file deleted in the working tree isn't part of what's built.
    let st;
    try { st = lstatSync(join(repoRoot, rel)); } catch { continue; }
    if (st.isFile()) files.add(rel);
    else throw new Error(`tracked path is not a regular file (symlink?) and not excluded: ${rel}`);
  }
  for (const p of buildOutputPatterns(repoRoot)) for (const rel of matchOutputPattern(repoRoot, p)) files.add(rel);
  for (const rel of topicPages(repoRoot)) if (existsSync(join(repoRoot, rel))) files.add(rel);
  return [...files].sort();
}
