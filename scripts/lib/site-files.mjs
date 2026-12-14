// ABOUTME: Defines which files make up the deployed site: tracked files minus repo-only tooling, plus the untracked
// ABOUTME: build outputs: .gitignore's generated-outputs block and one rendered page per content/<slug>.json.

import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// Tracked paths that are repo tooling, not site content. Any path with a
// dot-segment (.github, .claude, .githooks, .gitignore, .nojekyll, …) is
// dropped too: actions/upload-pages-artifact excludes those anyway (tar
// --exclude=.[^/]*), and doing it here keeps a local build identical to what
// is deployed. scripts/ is build-time only and no served page links into it
// (validate-built-site would catch one that did). CLAUDE.md is a symlink to
// AGENTS.md; upload-pages-artifact archives with --dereference, so serving it
// would just publish a second copy.
// app/, service/ and compose.yaml are the web-app prototype (app/README.md):
// its own build and runtime, not part of the static site that is deployed.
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
 * The rendered topic pages, `<slug>.html` at the root for every
 * content/<slug>.json (scripts/build-pages.mjs writes them). They are build
 * outputs but not in the generated-outputs block: a pattern there would be
 * `/*.html`, which also matches the hand-written pages beside them and any
 * stale page left on disk, so the list is derived from content/ instead.
 */
export function topicPages(repoRoot) {
  return readdirSync(join(repoRoot, 'content')).filter((f) => f.endsWith('.json')).sort().map((f) => `${f.slice(0, -5)}.html`);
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
