#!/usr/bin/env node
// ABOUTME: Builds the deployable site into a fresh directory: runs rebuild.mjs --build-outputs, copies the served files
// ABOUTME: (tracked files minus repo tooling, plus build outputs) and validates the result. CI's PR check and deploy use it.
//
// The single definition of "build the site", used by .github/workflows/site.yml
// on every PR and push and locally the same way. The full CI sequence is:
//
//   npm ci --prefix scripts
//   (cd scripts && npx playwright install chromium)
//   node scripts/build-site.mjs <outDir>
//   node scripts/test-browser-smoke.mjs --root <outDir> --all-pages
//
// after which CI uploads <outDir> as the Pages artifact (and deploys it on main).
// Assembling a copy, rather than deleting non-served files in place, means a
// local run can't destroy .git or node_modules and the tests run against
// exactly the bytes that get uploaded.
//
// <outDir> must not exist yet (or be empty) and must be outside the repo, so
// nothing is overwritten and repo-walking scripts never see a second copy.

import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { siteFiles } from './lib/site-files.mjs';
import { validateSite } from './validate-built-site.mjs';

const scriptsDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(scriptsDir, '..');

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

const build = spawnSync(process.execPath, [join(scriptsDir, 'rebuild.mjs'), '--build-outputs'], { cwd: repoRoot, stdio: 'inherit' });
if (build.status !== 0) {
  console.error('build-site: rebuild.mjs --build-outputs failed');
  process.exit(build.status || 1);
}

const files = siteFiles(repoRoot);
for (const rel of files) {
  const dest = join(outDir, rel);
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(join(repoRoot, rel), dest);
}
console.log(`\nbuild-site: copied ${files.length} files to ${outDir}`);

const { problems, pages } = validateSite(outDir);
if (problems.length) {
  console.error(`build-site: the assembled site has ${problems.length} problem(s):`);
  for (const p of problems.slice(0, 50)) console.error(`  - ${p}`);
  if (problems.length > 50) console.error(`  … ${problems.length - 50} more`);
  process.exit(1);
}
console.log(`build-site: validated ${pages} pages — references resolve and build outputs are present`);
