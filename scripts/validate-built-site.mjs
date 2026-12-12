#!/usr/bin/env node
// ABOUTME: Validates an assembled site directory (from build-site.mjs): every build output exists and is non-empty, and
// ABOUTME: every served page's local <script src>, <link href> and relative <a href> resolve to files in the tree.
//
// This is the check that catches "the deploy forgot to build X" or "pruning
// removed something a page loads". It reads only the site directory plus the
// source repo's .gitignore (the generated-outputs list) and scripts/package.json
// (the pinned KaTeX version); it needs no node_modules.
//
// External <script>/<link> URLs must be the pinned jsdelivr KaTeX prefix: that
// is the only third-party fetch the pages make, and the browser tests serve it
// from the pinned package, so a different one would both break offline tests
// and add a new runtime dependency. External <a> links are navigation and are
// not checked.
//
// Usage:
//   node scripts/validate-built-site.mjs <siteDir>

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, normalize, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { KATEX_CDN_PREFIX } from './lib/offline-katex.mjs';
import { buildOutputPatterns, matchOutputPattern } from './lib/site-files.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// Dead same-site <a> links that predate this check, keyed by page → missing
// targets. Each is a real 404 on the live site (the target pages were never
// written or were merged away) and needs an editorial decision about where it
// should point. This list may only shrink: an entry that no longer fails is
// reported, so a fixed link can't leave a stale exemption behind.
export const KNOWN_DEAD_LINKS = {
  'capstone-hodge-arc-story.html': ['complex-geometry.html', 'algebraic-cycles.html'],
  'capstone-millennium-prizes-story.html': ['computability.html', 'proof-theory.html', 'harmonic-analysis.html'],
  'capstone-sets-to-topoi-story.html': ['grothendieck-topologies.html', 'derived-algebraic-geometry.html'],
  'modular-forms.html': ['sums-of-squares.html'],
  'p-adic-numbers.html': ['sums-of-squares.html'],
  'partitions-generating-functions.html': ['sums-of-squares.html'],
  'theta-functions.html': ['sums-of-squares.html'],
};

/** Served HTML pages, site-relative: root-level and sections/. */
export function servedPages(siteDir) {
  const html = (dir) => (existsSync(join(siteDir, dir))
    ? readdirSync(join(siteDir, dir)).filter((f) => f.endsWith('.html')).sort().map((f) => (dir ? `${dir}/${f}` : f))
    : []);
  return [...html(''), ...html('sections')];
}

// Comments and inline <script>/<style> bodies hold markup-like text (template
// strings building <a href="./${slug}.html">, commented-out tags) that the
// browser never treats as references.
function referenceableMarkup(src) {
  return src
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/(<script\b[^>]*>)[\s\S]*?<\/script\s*>/gi, '$1')
    .replace(/(<style\b[^>]*>)[\s\S]*?<\/style\s*>/gi, '$1');
}

/** [{ tag, url }] for every <script src>, <link href> and <a href> in `src`. */
export function extractReferences(src) {
  const refs = [];
  const tagRe = /<(script|link|a)\b([^>]*)>/gi;
  for (const m of referenceableMarkup(src).matchAll(tagRe)) {
    const tag = m[1].toLowerCase();
    const want = tag === 'script' ? 'src' : 'href';
    const attr = m[2].match(new RegExp(`(?:^|\\s)${want}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, 'i'));
    if (attr) refs.push({ tag, url: attr[1] ?? attr[2] ?? attr[3] });
  }
  return refs;
}

function decodeEntities(s) {
  return s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}

/**
 * Problems with one page's references. `exists(siteRel)` answers whether a
 * site-relative file exists (directory URLs resolve to their index.html).
 */
export function checkPageReferences(pageRel, src, exists, knownDead = []) {
  const problems = [];
  const deadSeen = new Set();
  for (const { tag, url: rawUrl } of extractReferences(src)) {
    const url = decodeEntities(rawUrl.trim());
    const where = `${pageRel}: <${tag}> ${url}`;
    if (!url || url.startsWith('#')) continue;
    if (/^(mailto|tel|javascript|data|blob):/i.test(url)) continue;
    if (/^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('//')) {
      if (tag !== 'a' && !url.startsWith(KATEX_CDN_PREFIX)) {
        problems.push(`${where} — external ${tag === 'script' ? 'script' : 'stylesheet/link'}; only ${KATEX_CDN_PREFIX}* is allowed`);
      }
      continue;
    }
    if (url.startsWith('/')) {
      problems.push(`${where} — root-absolute URL; GitHub Pages serves the site under /<repo>/, use a relative path`);
      continue;
    }
    let path = url.replace(/[?#].*$/, '');
    try { path = decodeURIComponent(path); } catch { /* keep raw */ }
    const target = normalize(join(dirname(pageRel), path.endsWith('/') || path === '' ? `${path}index.html` : path));
    if (target.startsWith('..') || target.startsWith(sep)) {
      problems.push(`${where} — points outside the site`);
    } else if (!exists(target.split(sep).join('/'))) {
      const t = target.split(sep).join('/');
      if (tag === 'a' && knownDead.includes(t)) deadSeen.add(t);
      else problems.push(`${where} — target ${t} does not exist in the site`);
    }
  }
  for (const t of knownDead) {
    if (!deadSeen.has(t)) problems.push(`${pageRel}: KNOWN_DEAD_LINKS lists ${t}, but no dead link to it remains — delete the entry`);
  }
  return problems;
}

/** Every problem with the site at `siteDir`, as human-readable strings. */
export function validateSite(siteDir, { outputPatterns = buildOutputPatterns(repoRoot), knownDeadLinks = KNOWN_DEAD_LINKS } = {}) {
  const problems = [];
  for (const pattern of outputPatterns) {
    const hits = matchOutputPattern(siteDir, pattern);
    if (!hits.length) problems.push(`build output missing: ${pattern}`);
    for (const rel of hits) if (statSync(join(siteDir, rel)).size === 0) problems.push(`build output is empty: ${rel}`);
  }
  const exists = (rel) => {
    try { return statSync(join(siteDir, rel)).isFile(); } catch { return false; }
  };
  const pages = servedPages(siteDir);
  if (!pages.includes('index.html')) problems.push('no index.html at the site root');
  for (const page of pages) {
    problems.push(...checkPageReferences(page, readFileSync(join(siteDir, page), 'utf8'), exists, knownDeadLinks[page]));
  }
  return { problems, pages: pages.length };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]);
if (isMain) {
  const args = process.argv.slice(2);
  if (args.length !== 1 || args[0].startsWith('-')) {
    console.error('usage: node scripts/validate-built-site.mjs <siteDir>');
    process.exit(2);
  }
  const siteDir = resolve(args[0]);
  if (!existsSync(join(siteDir))) {
    console.error(`validate-built-site: ${siteDir} does not exist`);
    process.exit(2);
  }
  const { problems, pages } = validateSite(siteDir);
  if (problems.length) {
    console.error(`validate-built-site: ${problems.length} problem(s) in ${relative(process.cwd(), siteDir) || '.'}:`);
    for (const p of problems.slice(0, 50)) console.error(`  - ${p}`);
    if (problems.length > 50) console.error(`  … ${problems.length - 50} more`);
    process.exit(1);
  }
  const dead = Object.values(KNOWN_DEAD_LINKS).flat().length;
  console.log(`validate-built-site: ${pages} pages, all references resolve (${dead} known dead link target(s) exempted — see KNOWN_DEAD_LINKS), all build outputs present`);
}
