// ABOUTME: Defines the site's pages (topics from content/, stories from stories/, hand-written root pages, where a rendered page is) and
// ABOUTME: which repository files are deployed: tracked files minus repo-only tooling, plus the generated data files.

import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

// Tracked paths that are repo tooling, not site content. Any path with a
// dot-segment (.github, .claude, .githooks, .gitignore, .nojekyll, …) is
// dropped too: actions/upload-pages-artifact excludes those anyway (tar
// --exclude=.[^/]*), and doing it here keeps a local build identical to what
// is deployed. scripts/ is build-time only and no served page links into it
// (validate-built-site would catch one that did). Keep the legacy symlink exclusion for older checkouts.
// app/, service/ and compose.yaml are the web app's sources (app/README.md):
// build-site.mjs takes what the site serves from app/dist, never from app/.
// stories/ holds the stories' sources; the site serves their rendered pages.
const EXCLUDED_PREFIXES = ['scripts/', 'app/', 'service/', 'stories/'];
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
 * The directory rendered topic pages are written to and read from: a
 * gitignored build directory, so the root holds only tracked hand-written
 * pages and git shows a new one. The site serves a topic page at its root
 * (Astro's, in the built site); scripts/lib/static-server.mjs presents these
 * at the root when it serves the checkout, so their ./css/, ./js/ and
 * ./vendor/ references resolve. Every script finds a topic page through
 * topicPagePath, so this is the one line that says where they are.
 */
export function topicPagesDir(repoRoot) {
  return join(repoRoot, 'build', 'pages');
}

/** Every topic's slug, one per content/<slug>.json, sorted. */
export function topicSlugs(repoRoot) {
  return readdirSync(join(repoRoot, 'content')).filter((f) => f.endsWith('.json')).sort().map((f) => f.slice(0, -5));
}

/** Absolute path of one topic's rendered page. */
export function topicPagePath(repoRoot, slug) {
  return join(topicPagesDir(repoRoot), `${slug}.html`);
}

function missingPage(repoRoot, path) {
  return new Error(`${relative(repoRoot, path)} is missing: ` +
    'run node scripts/rebuild.mjs --build-outputs to render the pages');
}

/** One topic's rendered page; throws, naming the page, if it has not been rendered. */
export function readTopicPage(repoRoot, slug) {
  try {
    return readFileSync(topicPagePath(repoRoot, slug), 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') throw missingPage(repoRoot, topicPagePath(repoRoot, slug));
    throw err;
  }
}

/** The directory of the stories' sources, one <slug>.json per story beside their schema.json. */
export function storiesDir(repoRoot) {
  return join(repoRoot, 'stories');
}

/** Every story's slug, one per stories/<slug>.json, sorted. */
export function storySlugs(repoRoot) {
  const dir = storiesDir(repoRoot);
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'schema.json').sort().map((f) => f.slice(0, -5));
}

/** The gitignored directory rendered story pages are written to, as topicPagesDir is for topics. */
export function storyPagesDir(repoRoot) {
  return join(repoRoot, 'build', 'stories');
}

/** Absolute path of one story's rendered page. */
export function storyPagePath(repoRoot, slug) {
  return join(storyPagesDir(repoRoot), `${slug}.html`);
}

/**
 * Every story as the site serves it: `{ slug, name, path, legacyFile }`, with
 * `name` its address (`stories/<slug>.html`), `path` its rendered page and
 * `legacyFile` the root file name it had before, or null. The page need not
 * have been rendered.
 */
export function storyPages(repoRoot) {
  return storySlugs(repoRoot).map((slug) => ({
    slug,
    name: `stories/${slug}.html`,
    path: storyPagePath(repoRoot, slug),
    legacyFile: JSON.parse(readFileSync(join(storiesDir(repoRoot), `${slug}.json`), 'utf8')).legacyFile ?? null,
  }));
}

/**
 * The hand-written pages: every *.html at the repo root that is not named
 * for a topic, sorted. Rendered topic pages live in topicPagesDir; the name
 * check keeps a topic page left at the root by an older checkout (which
 * build-pages removes) from being taken for a hand-written one.
 */
export function handWrittenPages(repoRoot) {
  const topics = new Set(topicSlugs(repoRoot).map((s) => `${s}.html`));
  return readdirSync(repoRoot).filter((f) => f.endsWith('.html') && !topics.has(f)).sort();
}

/**
 * Every page of the notebook, hand-written pages and rendered topic and
 * story pages, sorted by the name the site serves it under:
 * `{ name, path, topic, story }`, with `topic` the slug of a topic page and
 * `story` that of a story, null otherwise. Throws, naming the page, if a topic
 * or story page has not been rendered.
 */
export function allPages(repoRoot) {
  const pages = handWrittenPages(repoRoot).map((name) => ({ name, path: join(repoRoot, name), topic: null, story: null }));
  for (const slug of topicSlugs(repoRoot)) {
    const path = topicPagePath(repoRoot, slug);
    if (!existsSync(path)) throw missingPage(repoRoot, path);
    pages.push({ name: `${slug}.html`, path, topic: slug, story: null });
  }
  for (const { slug, name, path } of storyPages(repoRoot)) {
    if (!existsSync(path)) throw missingPage(repoRoot, path);
    pages.push({ name, path, topic: null, story: slug });
  }
  return pages.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

/**
 * The topic pages as the site serves them, `<slug>.html` at its root for
 * every content/<slug>.json. In the built site they are Astro's
 * (build-site.mjs); in the checkout scripts/build-pages.mjs renders them into
 * topicPagesDir. They are not in the generated-outputs block, which lists
 * files deployed from the repository at the same path.
 */
export function topicPages(repoRoot) {
  return topicSlugs(repoRoot).map((s) => `${s}.html`);
}

/**
 * Repo-relative paths of every file the site takes from the repository:
 * tracked files present in the working tree (CI checks out a clean tree, so
 * that is HEAD) minus the exclusions above, plus every existing build output
 * (a missing one is validate-built-site's to report). The topic and story
 * pages are not among them: build-site.mjs takes those from the Astro build.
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
  return [...files].sort();
}
