#!/usr/bin/env node
// ABOUTME: Validates an assembled site directory (from build-site.mjs): every build output, topic page and story exists and is non-empty, and
// ABOUTME: every served page's local <script src>, <link href>, <a href>, island URL and module import resolves in the tree.
//
// This is the check that catches "the deploy forgot to build X" or "pruning
// removed something a page loads". It reads only the site directory plus the
// source repo's .gitignore (the generated-outputs list, KaTeX's files in
// vendor/katex/ among them), content/ and stories/ (one page per file, and the page left at a
// story's old address); it
// needs no node_modules.
//
// No external <script> or <link> is allowed: the site makes no third-party
// request (KaTeX ships with it), so a page works offline and the browser
// tests, which block every non-local request, keep passing. External <a>
// links are navigation and are not checked.
//
// The topic pages are Astro's: their module scripts and islands load bundles
// from _astro/, which import one another, so module imports are followed from
// every page. The site must carry a status.json saying the service is absent.
//
// Usage:
//   node scripts/validate-built-site.mjs <siteDir>

import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, normalize, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildOutputPatterns, matchOutputPattern, storyPages as repoStoryPages, topicPages as repoTopicPages } from './lib/site-files.mjs';
import { servedPages } from './lib/static-server.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// Comments and inline <script>/<style> bodies hold markup-like text (template
// strings building <a href="./${slug}.html">, commented-out tags) that the
// browser never treats as references.
function referenceableMarkup(src) {
  return src
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/(<script\b[^>]*>)[\s\S]*?<\/script\s*>/gi, '$1')
    .replace(/(<style\b[^>]*>)[\s\S]*?<\/style\s*>/gi, '$1');
}

function attrValue(attrs, name) {
  const m = attrs.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, 'i'));
  return m ? m[1] ?? m[2] ?? m[3] : null;
}

// Which attributes of a tag are references. An Astro island loads its
// component and its framework's renderer as modules.
const REF_ATTRS = { script: ['src'], link: ['href'], a: ['href'], 'astro-island': ['component-url', 'renderer-url'] };

/**
 * [{ tag, url, module }] for every <script src>, <link href>, <a href> and
 * island URL in `src`; `module` marks what the browser loads as an ES module.
 */
export function extractReferences(src) {
  const refs = [];
  const tagRe = /<(script|link|a|astro-island)\b([^>]*)>/gi;
  for (const m of referenceableMarkup(src).matchAll(tagRe)) {
    const tag = m[1].toLowerCase();
    const module = tag === 'astro-island' || (tag === 'script' && attrValue(m[2], 'type') === 'module');
    for (const name of REF_ATTRS[tag]) {
      const url = attrValue(m[2], name);
      if (url !== null) refs.push(module ? { tag, url, module } : { tag, url });
    }
  }
  return refs;
}

/**
 * The specifiers of every static import / re-export and dynamic import() in a
 * module's source, in order. Written for bundler output (minified or not),
 * not for arbitrary JavaScript. A static import or re-export counts only
 * where a statement can start (the beginning, or after `;`, a brace, a line
 * break or a comment's end), so one quoted in a message is skipped, as in
 * JSXGraph's; other text in strings or comments that looks like an import is
 * reported too.
 */
export function moduleImports(js) {
  const re = /(?:^|(?<=[;{}\n]|\*\/))\s*(?:import|export)\s*(?:[\w$*{}\s,]+?\s*from\s*)?(["'])([^"'\n]+)\1|\bimport\s*\(\s*(["'])([^"'\n]+)\3\s*\)/g;
  return [...js.matchAll(re)].map((m) => m[2] ?? m[4]);
}

function decodeEntities(s) {
  return s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}

/**
 * Problems with one page's references. `exists(siteRel)` answers whether a
 * site-relative file exists (directory URLs resolve to their index.html).
 */
export function checkPageReferences(pageRel, src, exists) {
  const problems = [];
  for (const { tag, url: rawUrl } of extractReferences(src)) {
    const url = decodeEntities(rawUrl.trim());
    const where = `${pageRel}: <${tag}> ${url}`;
    if (!url || url.startsWith('#')) continue;
    if (/^(mailto|tel|javascript|data|blob):/i.test(url)) continue;
    if (/^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('//')) {
      if (tag !== 'a') {
        problems.push(`${where} — external ${tag === 'link' ? 'stylesheet/link' : 'script'}; the site loads nothing from a third party`);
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
      problems.push(`${where} — target ${target.split(sep).join('/')} does not exist in the site`);
    }
  }
  return problems;
}

// Site-relative path of `url` taken relative to the file `fromRel`, or null
// if it leaves the site.
function siteTarget(fromRel, url) {
  const target = normalize(join(dirname(fromRel), url.replace(/[?#].*$/, '')));
  return target.startsWith('..') || target.startsWith(sep) ? null : target.split(sep).join('/');
}

/**
 * Problems with the modules reachable from `entries` (site-relative module
 * files that exist): every import must be a relative path to a file in the
 * site. A browser cannot resolve a bare specifier ("react") without an
 * import map, which the site does not have.
 */
function checkModuleGraph(siteDir, entries, exists) {
  const problems = [];
  const seen = new Set();
  const queue = [...entries];
  while (queue.length) {
    const rel = queue.shift();
    if (seen.has(rel)) continue;
    seen.add(rel);
    for (const spec of moduleImports(readFileSync(join(siteDir, rel), 'utf8'))) {
      const where = `${rel}: import ${spec}`;
      if (!spec.startsWith('./') && !spec.startsWith('../')) {
        problems.push(`${where} — not a relative path; the browser cannot load it from the site`);
        continue;
      }
      const target = siteTarget(rel, spec);
      if (!target) problems.push(`${where} — points outside the site`);
      else if (!exists(target)) problems.push(`${where} — target ${target} does not exist in the site`);
      else queue.push(target);
    }
  }
  return problems;
}

/** Every problem with the site at `siteDir`, as human-readable strings. */
export function validateSite(siteDir, { outputPatterns = buildOutputPatterns(repoRoot), topicPages = repoTopicPages(repoRoot), storyPages = repoStoryPages(repoRoot).flatMap((p) => (p.legacyFile ? [p.name, p.legacyFile] : [p.name])) } = {}) {
  const problems = [];
  for (const pattern of outputPatterns) {
    const hits = matchOutputPattern(siteDir, pattern);
    if (!hits.length) problems.push(`build output missing: ${pattern}`);
    for (const rel of hits) if (statSync(join(siteDir, rel)).size === 0) problems.push(`build output is empty: ${rel}`);
  }
  for (const rel of topicPages) {
    if (!existsSync(join(siteDir, rel))) problems.push(`topic page missing: ${rel} (content/${rel.slice(0, -5)}.json was not rendered)`);
    else if (statSync(join(siteDir, rel)).size === 0) problems.push(`topic page is empty: ${rel}`);
  }
  for (const rel of storyPages) {
    if (!existsSync(join(siteDir, rel))) problems.push(`story page missing: ${rel}`);
    else if (statSync(join(siteDir, rel)).size === 0) problems.push(`story page is empty: ${rel}`);
  }
  const exists = (rel) => {
    try { return statSync(join(siteDir, rel)).isFile(); } catch { return false; }
  };
  const pages = servedPages(siteDir);
  if (!pages.includes('index.html')) problems.push('no index.html at the site root');
  const modules = new Set();
  for (const page of pages) {
    const src = readFileSync(join(siteDir, page), 'utf8');
    problems.push(...checkPageReferences(page, src, exists));
    for (const ref of extractReferences(src)) {
      const target = ref.module && !/^[a-z][a-z0-9+.-]*:|^\/\//i.test(ref.url) ? siteTarget(page, decodeEntities(ref.url.trim())) : null;
      if (target && exists(target)) modules.add(target);
    }
  }
  problems.push(...checkModuleGraph(siteDir, modules, exists));
  // The history client reads it to know there is no service to send to.
  let status = null;
  try { status = JSON.parse(readFileSync(join(siteDir, 'status.json'), 'utf8')); } catch (err) {
    problems.push(err.code === 'ENOENT' ? 'status.json missing' : `status.json is not JSON: ${err.message}`);
  }
  if (status && status.service !== 'absent') problems.push(`status.json must say {"service":"absent"}, not ${JSON.stringify(status)}`);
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
  console.log(`validate-built-site: ${pages} pages, all references resolve, all build outputs present`);
}
