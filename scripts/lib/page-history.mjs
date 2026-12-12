// ABOUTME: Which commits are "about" a page, from one `git log --name-only` pass: per-page histories with
// ABOUTME: commit footprints, the sweep rule, and the changelog rows / dating commit derived from them.
//
// Shared by build-recent-updates.mjs (the commit that dates a topic) and
// build-changelogs.mjs (the rows of each page's changelog footer), so both
// agree on what counts as an update to a page.
//
// A page is either a topic (its content/<slug>.json and quizzes/<slug>.json:
// widget and prose work lands only in content/, quiz work only in quizzes/)
// or a meta page (a root or sections/ HTML file that is not a topic page;
// its own file is its source). A commit's footprint is how many distinct
// pages of the same kind it touched.

import { execSync } from 'node:child_process';

// A commit that touches this many pages of a kind or more is a sweep (an
// injector run, a batch normalization, a page-shell refactor squash-merged as
// one PR), not an update to any one of them: it never dates a topic and is
// not listed in a changelog. The footprint decides, not the subject line:
// sweeps routinely land under feature titles, and nobody should have to word
// a merge title to keep changelogs honest. Calibrated on topics: in this
// repo's history, edits to existing topics (a new topic plus its neighbours'
// callback asides, a quiz pass over a few banks) touch at most 9 topics, and
// every commit touching 10 or more is a batch pass or sweep. Wide PRs that
// add many topics at once exceed this; changelogCommits still credits them to
// the pages they create. Meta pages use the same bar: the commits touching 10
// or more of them are nav-row, theme and changelog-injector passes.
export const SWEEP_MIN_PAGES = 10;

// The commits a page's changelog lists, given its commits newest first: every
// non-sweep commit, plus the page's oldest commit (its creation) even when
// that was a wide PR, so every page with history has at least one row and a
// page only sweeps have touched since shows when it was created. In a shallow
// clone each page's only visible commit is the grafted tip, which this treats
// as the creation.
export function changelogCommits(commits) {
  const rows = commits.filter((c) => c.footprint < SWEEP_MIN_PAGES);
  const creation = commits[commits.length - 1];
  if (creation && rows[rows.length - 1] !== creation) rows.push(creation);
  return rows;
}

// The commit that dates a topic in "Recently updated": its changelog's newest
// row — the newest non-sweep commit, else the creation.
export function datingCommit(commits) {
  return changelogCommits(commits)[0] || null;
}

const TOPIC_FILE_RE = /^(?:content|quizzes)\/([A-Za-z0-9-]+)\.json$/;
const META_FILE_RE = /^((?:sections\/)?[A-Za-z0-9-]+)\.html$/;

/** Page key of a topic file (content/ or quizzes/ JSON), else null. */
export function topicOf(path) {
  return path.match(TOPIC_FILE_RE)?.[1] || null;
}

/** Page classifier for meta pages: root or sections/ HTML not in `topics`. */
export function metaPageOf(topics) {
  return (path) => {
    const key = path.match(META_FILE_RE)?.[1];
    return key && !topics.has(key) ? key : null;
  };
}

// Split `git log --format=%x00%ad%x09%s --name-only` output into per-page
// histories (newest first) for the pages `pageOf` recognises, each commit
// annotated with its footprint.
export function parsePageHistories(log, pageOf) {
  const histories = new Map();
  for (const record of log.split('\0').slice(1)) {
    const [header, ...paths] = record.split('\n');
    const tab = header.indexOf('\t');
    const date = tab < 0 ? header : header.slice(0, tab);
    const message = tab < 0 ? '' : header.slice(tab + 1);
    const pages = new Set();
    for (const p of paths) {
      const key = pageOf(p);
      if (key) pages.add(key);
    }
    const commit = { date, message, footprint: pages.size };
    for (const key of pages) {
      if (!histories.has(key)) histories.set(key, []);
      histories.get(key).push(commit);
    }
  }
  return histories;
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

// One `git log` pass over `paths`: per-commit footprints need the whole file
// list anyway, and one subprocess replaces one per page. Returns '' (every
// history empty) with a warning if git fails.
export function readGitLog(repoRoot, paths, who) {
  try {
    return execSync(
      `git log --format=%x00%ad%x09%s --date=short --name-only -- ${paths.map((p) => `'${p}'`).join(' ')}`,
      { cwd: repoRoot, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] }
    );
  } catch (err) {
    console.warn(`${who}: git log failed: ${err.message}`);
    return '';
  }
}
