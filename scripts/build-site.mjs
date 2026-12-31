#!/usr/bin/env node
// ABOUTME: Builds the deployable site into a fresh directory: runs rebuild.mjs --build-outputs and the Astro build in app/,
// ABOUTME: copies the served files (tracked files and build outputs, topic pages and stories from Astro) and validates the result.
//
// The single definition of "build the site", used by .github/workflows/site.yml
// on every PR and push, by the front's image (app/Dockerfile) and locally the
// same way; site.yml's header lists the full sequence CI runs. Needs Node 22+
// and `npm ci` in app/ (app/README.md § Requirements); without them it fails
// before building anything.
//
// Assembling a copy, rather than deleting non-served files in place, means a
// local run can't destroy .git or node_modules and the tests run against
// exactly the bytes that get uploaded.
//
// <outDir> must not exist yet (or be empty) and must be outside the repo, so
// nothing is overwritten and repo-walking scripts never see a second copy.
//
// Every topic page and story comes from the Astro build (maths typeset at
// build time), plus what only the app produces (APP_ONLY below). A story that
// had another address before stories/<slug>.html gets a page there that sends
// the reader on, written here. Everything else comes from the repository and
// its build outputs: one producer per file. The pages rebuild.mjs renders
// into build/ are the validators' input and a quick local preview, not served. The app keeps its own copies of
// the shared files (css/, js/, quiz banks, KaTeX, …) in app/public/ so it
// runs on its own; any of those whose bytes differ from the repository's
// fails the build, so the two copies cannot drift apart unnoticed.

import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { delimiter, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { siteFiles, storiesDir, storyPages, topicPages } from './lib/site-files.mjs';
import { renderStoryRedirect } from './lib/story-shell.mjs';
import { validateSite } from './validate-built-site.mjs';

const scriptsDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(scriptsDir, '..');
const appDir = join(repoRoot, 'app');
const appDist = join(appDir, 'dist');

// What the site takes from app/dist besides the topic pages: what only
// the app produces. status.json tells the history client that this site has
// no service. lab-island-pullback.html is a lab page (linked from nowhere,
// like lab/): category-theory with one widget rebuilt as a React island.
const APP_ONLY_FILES = new Set(['record.html', 'status.json', 'lab-island-pullback.html']);
const isAppOnly = (rel) => rel.startsWith('_astro/') || APP_ONLY_FILES.has(rel);

const args = process.argv.slice(2);
if (args.length !== 1 || args[0].startsWith('-')) {
  console.error('usage: node scripts/build-site.mjs <outDir>');
  process.exit(2);
}
const outDir = resolve(args[0]);
if (!relative(repoRoot, outDir).startsWith('..')) {
  console.error(`build-site: ${outDir} is inside the repo; pick a directory outside it`);
  process.exit(2);
}
if (existsSync(outDir) && readdirSync(outDir).length) {
  console.error(`build-site: ${outDir} already exists and is not empty; remove it or pick another`);
  process.exit(2);
}

checkAppPrerequisites();

const build = spawnSync(process.execPath, [join(scriptsDir, 'rebuild.mjs'), '--build-outputs'], { cwd: repoRoot, stdio: 'inherit' });
if (build.status !== 0) {
  console.error('build-site: rebuild.mjs --build-outputs failed');
  process.exit(build.status || 1);
}

// [source directory, site-relative path] for every file of the site but the stories' old addresses.
const copies = siteCopies(siteFiles(repoRoot));
for (const [from, rel] of copies) {
  const dest = join(outDir, rel);
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(join(from, rel), dest);
}
for (const { slug, legacyFile } of storyPages(repoRoot)) {
  if (!legacyFile) continue;
  const doc = JSON.parse(readFileSync(join(storiesDir(repoRoot), `${slug}.json`), 'utf8'));
  // 'wx': never over a page the site already has.
  writeFileSync(join(outDir, legacyFile), renderStoryRedirect(doc), { flag: 'wx' });
}
console.log(`\nbuild-site: copied ${copies.length} files to ${outDir}` +
  ` (${copies.filter(([from]) => from === appDist).length} of them from the Astro build)`);

const { problems, pages } = validateSite(outDir);
if (problems.length) {
  console.error(`build-site: the assembled site has ${problems.length} problem(s):`);
  for (const p of problems.slice(0, 50)) console.error(`  - ${p}`);
  if (problems.length > 50) console.error(`  … ${problems.length - 50} more`);
  process.exit(1);
}
console.log(`build-site: validated ${pages} pages — references resolve and build outputs are present`);

function fail(lines) {
  console.error(`build-site: ${lines[0]}`);
  for (const l of lines.slice(1, 51)) console.error(`  - ${l}`);
  if (lines.length > 51) console.error(`  … ${lines.length - 51} more`);
  process.exit(1);
}

// Checked before the rebuild, so a missing prerequisite fails in a second,
// not after it. The Node floor is the app's own (app/package.json engines).
function checkAppPrerequisites() {
  const engines = JSON.parse(readFileSync(join(appDir, 'package.json'), 'utf8')).engines.node;
  const want = engines.match(/^>=(\d+)\.(\d+)\.(\d+)$/);
  if (!want) fail([`cannot read app/package.json engines.node "${engines}"; expected ">=X.Y.Z"`]);
  const have = process.versions.node.split('.').map(Number);
  const floor = want.slice(1).map(Number);
  const older = have[0] - floor[0] || have[1] - floor[1] || have[2] - floor[2];
  if (older < 0) {
    fail([`the Astro build needs Node ${engines} (app/package.json engines); this is Node ${process.versions.node}. ` +
      'Run build-site.mjs with a newer Node first on PATH (app/README.md § Requirements).']);
  }
  if (!existsSync(join(appDir, 'node_modules'))) {
    fail(['app/node_modules is missing: run `npm ci` in app/ first (with the same Node).']);
  }
}

function walk(dir, base = dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory()
    ? walk(join(dir, e.name), base)
    : [relative(base, join(dir, e.name)).split('\\').join('/')]));
}

/**
 * Runs the Astro build and returns the site's copies: the repository's
 * files (`repoFiles`, as siteFiles lists them), every topic page and story
 * from app/dist, plus APP_ONLY. Fails, naming the files, on a topic or story
 * with no Astro page, a shared file whose app copy differs from the
 * repository's, or anything else app/dist holds that the site would drop.
 */
function siteCopies(repoFiles) {
  // The app's own npm script, so `npm run build` in app/ and this are one
  // build. This Node's directory goes first on PATH: npm and astro then run
  // on the Node that passed checkAppPrerequisites, whatever else is on PATH.
  const env = { ...process.env, PATH: `${dirname(process.execPath)}${delimiter}${process.env.PATH}` };
  const res = spawnSync('npm', ['run', 'build'], { cwd: appDir, env, stdio: 'inherit' });
  if (res.status !== 0) fail([`the Astro build (npm run build in app/) failed${res.error ? `: ${res.error.message}` : ''}`]);

  const pages = new Set([...topicPages(repoRoot), ...storyPages(repoRoot).map((s) => s.name)]);
  const repo = new Set(repoFiles);
  const dist = new Set(walk(appDist));
  const problems = [];
  const copies = repoFiles.map((rel) => [repoRoot, rel]);
  for (const rel of pages) {
    if (dist.has(rel)) copies.push([appDist, rel]);
    else problems.push(`page missing from the Astro build: app/dist/${rel}`);
  }
  for (const rel of [...dist].sort()) {
    if (pages.has(rel)) continue;
    if (isAppOnly(rel)) {
      if (repo.has(rel)) problems.push(`${rel} is produced by both the repository and the Astro build`);
      else copies.push([appDist, rel]);
    } else if (!repo.has(rel)) {
      problems.push(`app/dist/${rel} is not in the site: serve it (APP_ONLY in build-site.mjs) or stop building it`);
    } else if (!readFileSync(join(appDist, rel)).equals(readFileSync(join(repoRoot, rel)))) {
      problems.push(`app/dist/${rel} differs from the repository's ${rel}: the app's copy has drifted (app/scripts/sync-legacy-assets.mjs)`);
    }
  }
  for (const rel of APP_ONLY_FILES) if (!dist.has(rel)) problems.push(`app/dist/${rel} is missing`);
  if (problems.length) fail([`the Astro build does not fit the site (${problems.length} problem(s)):`, ...problems]);
  return copies.sort((a, b) => (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0));
}
