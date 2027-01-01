// ABOUTME: Cold offline startup payload analyzer (#637 item 9, PLAN Scaling S7): resolves each served page's
// ABOUTME: static scripts, stylesheets, islands, and transitive ES module graph, measuring raw and gzipped bytes by bucket.

import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, normalize, resolve, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { storyPagePath, topicPagePath, topicPagesDir } from './site-files.mjs';
import { servedPages } from './static-server.mjs';
import { extractReferences, moduleImports } from '../validate-built-site.mjs';

export const BUCKETS = Object.freeze([
  'html',
  'graph',
  'search',
  'quizzes',
  'widgets',
  'math',
  'vendor',
  'fonts',
  'scripts',
  'styles',
  'changelogs',
]);

// Meta/index pages that are not topic, story, or section-redirect pages.
const HOME_PAGES = new Set(['index.html']);

function toPosix(p) {
  return p.split(sep).join('/');
}

function decodeEntities(s) {
  return s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}

function attrValue(attrs, name) {
  const m = attrs.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, 'i'));
  return m ? m[1] ?? m[2] ?? m[3] : null;
}

function stripNonReferenceBlocks(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/(<script\b[^>]*>)[\s\S]*?<\/script\s*>/gi, '$1')
    .replace(/(<style\b[^>]*>)[\s\S]*?<\/style\s*>/gi, '$1');
}

/** Classify a site-relative asset path into one of BUCKETS. */
export function classifyAsset(siteRel) {
  const p = toPosix(siteRel).replace(/^\.\//, '');
  if (p.endsWith('.html')) return 'html';
  if (p.startsWith('vendor/katex/')) return 'math';
  if (p.startsWith('vendor/')) return 'vendor';
  if (p.startsWith('fonts/') || /\.(?:woff2?|ttf|otf)$/i.test(p)) return 'fonts';
  if (
    p.startsWith('concepts/')
    || p === 'home-index.js'
    || p === 'js/section-map.js'
    || p === 'tours-data.js'
  ) return 'graph';
  if (p.startsWith('search-') && (p.endsWith('.json') || p.endsWith('.js'))) return 'search';
  if (p.startsWith('quizzes/')) return 'quizzes';
  if (
    p.startsWith('js/figures/')
    || p.startsWith('js/widget-')
    || p.startsWith('widgets/')
    || p.startsWith('gallery/')
  ) return 'widgets';
  if (p.startsWith('changelogs/') || p === 'recent-updates.js' || p === 'recent-updates.json') return 'changelogs';
  if (p.endsWith('.css')) return 'styles';
  return 'scripts';
}

/** Resolve a site-relative page path to its actual file on disk (handling checkout build/ vs built site). */
export function resolvePageFile(rootDir, pageRel) {
  const root = resolve(rootDir);
  const rel = toPosix(pageRel).replace(/^\/+/, '');
  const pagesDir = topicPagesDir(root);
  if (existsSync(pagesDir) && !rel.includes('/') && rel.endsWith('.html')) {
    const builtTopic = topicPagePath(root, rel.slice(0, -5));
    if (existsSync(builtTopic)) return builtTopic;
  }
  if (rel.startsWith('stories/') && rel.endsWith('.html')) {
    const builtStory = storyPagePath(root, rel.slice('stories/'.length, -5));
    if (existsSync(builtStory)) return builtStory;
  }
  const direct = join(root, rel);
  return existsSync(direct) ? direct : null;
}

/** Classify a served HTML page into home / topic / story / section / meta. */
export function classifyPageKind(rootDir, pageRel) {
  const root = resolve(rootDir);
  const rel = toPosix(pageRel).replace(/^\/+/, '');
  if (HOME_PAGES.has(rel)) return 'home';
  if (rel.startsWith('stories/')) return 'story';
  if (rel.startsWith('sections/')) return 'section';
  if (!rel.includes('/') && rel.endsWith('.html')) {
    const slug = rel.slice(0, -5);
    const contentDir = join(root, 'content');
    if (existsSync(contentDir)) {
      return existsSync(join(contentDir, `${slug}.json`)) ? 'topic' : 'meta';
    }
    // Built site fallback (no content/ directory): topic pages load concepts/pages/<slug>.js or call MVQuiz.init.
    const file = resolvePageFile(root, rel);
    if (file) {
      try {
        const html = readFileSync(file, 'utf8');
        if (html.includes(`concepts/pages/${slug}.js`) || /MVQuiz\.init\s*\(/.test(html)) return 'topic';
      } catch { /* ignore */ }
    }
  }
  return 'meta';
}

function resolveSiteTarget(fromRel, rawUrl) {
  const url = decodeEntities(String(rawUrl || '').trim());
  if (!url || url.startsWith('#')) return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('//') || url.startsWith('/')) return null;
  const clean = url.replace(/[?#].*$/, '');
  if (!clean) return null;
  let decoded = clean;
  try { decoded = decodeURIComponent(clean); } catch { /* keep raw */ }
  const target = normalize(join(dirname(fromRel), decoded));
  if (target.startsWith('..') || target.startsWith(sep)) return null;
  return toPosix(target);
}

function resolveDocumentBase(pageRel, strippedHtml) {
  const m = strippedHtml.match(/<base\b([^>]*)>/i);
  if (!m) return pageRel;
  const href = attrValue(m[1], 'href');
  if (!href) return pageRel;
  const clean = decodeEntities(href.trim()).replace(/[?#].*$/, '');
  if (!clean || /^[a-z][a-z0-9+.-]*:/i.test(clean) || clean.startsWith('//') || clean.startsWith('/')) return pageRel;
  const baseDir = normalize(join(dirname(pageRel), clean));
  if (baseDir.startsWith('..') || baseDir.startsWith(sep)) return pageRel;
  return baseDir === '.' ? 'index.html' : toPosix(join(baseDir, 'index.html'));
}

/**
 * Extract cold-load asset references from HTML:
 * - <script src> (distinguishing ES modules)
 * - <link rel="stylesheet|preload|modulepreload" href> (skipping icons, canonicals, manifests)
 * - <astro-island component-url / renderer-url>
 */
export function extractStartupAssets(pageRel, html) {
  const stripped = stripNonReferenceBlocks(html);
  const baseRel = resolveDocumentBase(pageRel, stripped);
  const assets = [];
  const seen = new Set();
  const add = (siteRel, module = false) => {
    if (!siteRel || seen.has(siteRel)) return;
    seen.add(siteRel);
    assets.push({ path: siteRel, module });
  };

  // Use extractReferences for <script> and <astro-island>; inspect <link rel=...> explicitly.
  for (const ref of extractReferences(html)) {
    if (ref.tag === 'a' || ref.tag === 'link') continue;
    const target = resolveSiteTarget(baseRel, ref.url);
    if (target) add(target, Boolean(ref.module));
  }

  // Inspect <link> tags so only stylesheets and preloads count toward startup assets.
  for (const m of stripped.matchAll(/<link\b([^>]*)>/gi)) {
    const rel = (attrValue(m[1], 'rel') || '').toLowerCase().split(/\s+/);
    const href = attrValue(m[1], 'href');
    if (!href) continue;
    if (rel.includes('stylesheet') || rel.includes('modulepreload') || rel.includes('preload')) {
      const target = resolveSiteTarget(baseRel, href);
      if (target) add(target, rel.includes('modulepreload'));
    }
  }

  return assets;
}

/** Extract static local JS/JSON data fetches referenced by a script (e.g. fetch/loadJSON of search-index.json). */
function extractStaticDataFetches(fromRel, jsText) {
  const out = [];
  for (const m of jsText.matchAll(/\b(?:fetch|loadJSON)\s*\(\s*(['"])([^'"\n]+\.(?:json|js))\1/g)) {
    const target = resolveSiteTarget(fromRel, m[2]);
    if (target) out.push(target);
  }
  return out;
}

function emptyBuckets() {
  return Object.fromEntries(BUCKETS.map((b) => [b, { raw: 0, gzip: 0, files: 0 }]));
}

/** Create a memoized file-size reader (raw + gzip) for one site root. */
export function createSizeCache(rootDir) {
  const root = resolve(rootDir);
  const cache = new Map();
  return function measureFile(siteRel, explicitAbsPath = null) {
    const key = explicitAbsPath ? `abs:${explicitAbsPath}` : `rel:${siteRel}`;
    if (cache.has(key)) return cache.get(key);
    const abs = explicitAbsPath || join(root, siteRel);
    let entry = null;
    try {
      const st = statSync(abs);
      if (st.isFile()) {
        const buf = readFileSync(abs);
        entry = {
          path: siteRel,
          raw: buf.length,
          gzip: gzipSync(buf, { level: 6 }).length,
          text: /\.(?:mjs|js|css|html)$/i.test(abs) ? buf.toString('utf8') : null,
        };
      }
    } catch {
      entry = null;
    }
    cache.set(key, entry);
    return entry;
  };
}

/** Measure cold offline startup payload for a single served HTML page. */
export function measurePageStartup(rootDir, pageRel, measureFile = createSizeCache(rootDir)) {
  const root = resolve(rootDir);
  const rel = toPosix(pageRel).replace(/^\/+/, '');
  const htmlAbs = resolvePageFile(root, rel);
  if (!htmlAbs) throw new Error(`Page not found in ${root}: ${rel}`);

  const htmlEntry = measureFile(rel, htmlAbs);
  if (!htmlEntry) throw new Error(`Unable to read page: ${htmlAbs}`);

  const buckets = emptyBuckets();
  const included = new Map();
  const missing = [];

  const record = (siteRel, entry) => {
    if (included.has(siteRel)) return;
    const bucket = classifyAsset(siteRel);
    included.set(siteRel, { path: siteRel, bucket, raw: entry.raw, gzip: entry.gzip });
    buckets[bucket].raw += entry.raw;
    buckets[bucket].gzip += entry.gzip;
    buckets[bucket].files += 1;
  };

  record(rel, htmlEntry);

  const initial = extractStartupAssets(rel, htmlEntry.text || '');
  const baseRel = resolveDocumentBase(rel, stripNonReferenceBlocks(htmlEntry.text || ''));
  const moduleQueue = [];
  const scriptQueue = [];
  const seenAssets = new Set([rel]);

  for (const asset of initial) {
    if (seenAssets.has(asset.path)) continue;
    seenAssets.add(asset.path);
    const entry = measureFile(asset.path);
    if (!entry) {
      missing.push(asset.path);
      continue;
    }
    record(asset.path, entry);
    if (asset.module) moduleQueue.push(asset.path);
    else if (/\.(?:js|mjs)$/i.test(asset.path)) scriptQueue.push(asset.path);
  }

  // Follow imports declared inside inline <script type="module"> blocks (e.g. Astro built pages).
  if (htmlEntry.text) {
    for (const m of htmlEntry.text.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
      if (attrValue(m[1], 'type')?.toLowerCase() !== 'module' || !m[2].trim()) continue;
      for (const spec of moduleImports(m[2])) {
        const target = resolveSiteTarget(baseRel, spec);
        if (!target || seenAssets.has(target)) continue;
        seenAssets.add(target);
        const entry = measureFile(target);
        if (!entry) {
          missing.push(target);
          continue;
        }
        record(target, entry);
        if (/\.(?:mjs|js)$/i.test(target)) moduleQueue.push(target);
      }
    }
  }

  // Follow transitive ES module imports (e.g. js/figures/*.mjs -> vendor/jsxgraph/jsxgraphcore.mjs).
  const seenModules = new Set();
  while (moduleQueue.length) {
    const modRel = moduleQueue.shift();
    if (seenModules.has(modRel)) continue;
    seenModules.add(modRel);
    const modEntry = measureFile(modRel);
    if (!modEntry?.text) continue;
    for (const spec of moduleImports(modEntry.text)) {
      const target = resolveSiteTarget(modRel, spec);
      if (!target || seenAssets.has(target)) continue;
      seenAssets.add(target);
      const entry = measureFile(target);
      if (!entry) {
        missing.push(target);
        continue;
      }
      record(target, entry);
      if (/\.(?:mjs|js)$/i.test(target)) moduleQueue.push(target);
    }
  }

  // Follow explicit static local JSON/JS fetches inside inline or external scripts.
  // In browsers, fetch() resolves relative to the document base URL, not the script file URL.
  const fetchTexts = [];
  if (htmlEntry.text) {
    for (const m of htmlEntry.text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)) {
      if (m[1].trim()) fetchTexts.push(m[1]);
    }
  }
  for (const scriptRel of scriptQueue) {
    const entry = measureFile(scriptRel);
    if (entry?.text) fetchTexts.push(entry.text);
  }
  for (const jsText of fetchTexts) {
    for (const target of extractStaticDataFetches(baseRel, jsText)) {
      if (seenAssets.has(target)) continue;
      seenAssets.add(target);
      const fetched = measureFile(target);
      if (fetched) record(target, fetched);
    }
  }

  let totalRaw = 0;
  let totalGzip = 0;
  for (const b of BUCKETS) {
    totalRaw += buckets[b].raw;
    totalGzip += buckets[b].gzip;
  }

  const assets = [...included.values()].sort((a, b) => b.gzip - a.gzip);
  return {
    page: rel,
    kind: classifyPageKind(root, rel),
    totalRaw,
    totalGzip,
    fileCount: assets.length,
    buckets,
    assets,
    missing,
    loadsWholeGraph: included.has('concepts/bundle.js'),
    loadsSearchIndex: included.has('search-index.json'),
    loadsWidgetsBundle: included.has('widgets/bundle.js'),
  };
}

function percentile(sortedNums, p) {
  if (!sortedNums.length) return 0;
  const idx = Math.min(sortedNums.length - 1, Math.max(0, Math.ceil((p / 100) * sortedNums.length) - 1));
  return sortedNums[idx];
}

function summarizeGroup(pages) {
  if (!pages.length) return null;
  const gzs = pages.map((p) => p.totalGzip).sort((a, b) => a - b);
  const raws = pages.map((p) => p.totalRaw).sort((a, b) => a - b);
  const avgBuckets = Object.fromEntries(BUCKETS.map((b) => [
    b,
    {
      raw: Math.round(pages.reduce((s, p) => s + p.buckets[b].raw, 0) / pages.length),
      gzip: Math.round(pages.reduce((s, p) => s + p.buckets[b].gzip, 0) / pages.length),
    },
  ]));
  const heaviest = [...pages].sort((a, b) => b.totalGzip - a.totalGzip).slice(0, 5).map((p) => ({
    page: p.page,
    totalRaw: p.totalRaw,
    totalGzip: p.totalGzip,
    topAssets: p.assets.slice(0, 3).map((a) => ({ path: a.path, bucket: a.bucket, gzip: a.gzip })),
  }));
  return {
    count: pages.length,
    rawMin: raws[0],
    rawMedian: percentile(raws, 50),
    rawP95: percentile(raws, 95),
    rawMax: raws[raws.length - 1],
    gzipMin: gzs[0],
    gzipMedian: percentile(gzs, 50),
    gzipP95: percentile(gzs, 95),
    gzipMax: gzs[gzs.length - 1],
    avgBuckets,
    heaviest,
  };
}

/** Measure startup budgets across all (or selected) served pages in `rootDir`. */
export function measureSiteStartup(rootDir, { only = null } = {}) {
  const root = resolve(rootDir);
  const all = servedPages(root);
  const selected = only?.length
    ? all.filter((p) => only.includes(p) || only.includes(p.replace(/\.html$/, '')))
    : all;
  const measureFile = createSizeCache(root);
  const pages = selected.map((page) => measurePageStartup(root, page, measureFile));

  const byKind = {};
  for (const kind of ['home', 'meta', 'topic', 'story', 'section']) {
    const group = pages.filter((p) => p.kind === kind);
    if (group.length) byKind[kind] = summarizeGroup(group);
  }

  const wholeGraphPages = pages.filter((p) => p.loadsWholeGraph).map((p) => p.page);
  const wholeGraphTopics = pages.filter((p) => p.kind === 'topic' && p.loadsWholeGraph).map((p) => p.page);
  const searchIndexPages = pages.filter((p) => p.loadsSearchIndex).map((p) => p.page);
  const missingAssets = pages.filter((p) => p.missing.length).map((p) => ({ page: p.page, missing: p.missing }));

  return {
    root,
    pageCount: pages.length,
    byKind,
    pages,
    wholeGraphPages,
    wholeGraphTopics,
    searchIndexPages,
    missingAssets,
  };
}

/** Evaluate optional budget thresholds; returns array of failure messages. */
export function evaluateBudgets(report, budgets = {}) {
  const failures = [];
  const kb = (bytes) => (bytes / 1024).toFixed(1);
  if (budgets.maxHomeGzKb != null && report.byKind.home) {
    const limit = budgets.maxHomeGzKb * 1024;
    if (report.byKind.home.gzipMax > limit) {
      failures.push(`home cold startup ${kb(report.byKind.home.gzipMax)} KB gz exceeds --max-home-gz ${budgets.maxHomeGzKb} KB`);
    }
  }
  if (budgets.maxTopicGzKb != null && report.byKind.topic) {
    const limit = budgets.maxTopicGzKb * 1024;
    for (const p of report.pages) {
      if (p.kind === 'topic' && p.totalGzip > limit) {
        failures.push(`${p.page} cold startup ${kb(p.totalGzip)} KB gz exceeds --max-topic-gz ${budgets.maxTopicGzKb} KB`);
      }
    }
  }
  if (budgets.maxTopicMedianGzKb != null && report.byKind.topic) {
    const limit = budgets.maxTopicMedianGzKb * 1024;
    if (report.byKind.topic.gzipMedian > limit) {
      failures.push(`topic median cold startup ${kb(report.byKind.topic.gzipMedian)} KB gz exceeds --max-topic-median-gz ${budgets.maxTopicMedianGzKb} KB`);
    }
  }
  if (budgets.forbidTopicBundle && report.wholeGraphTopics.length) {
    failures.push(`topic page(s) load whole concept graph concepts/bundle.js: ${report.wholeGraphTopics.join(', ')}`);
  }
  return failures;
}

const fmtKb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

/** Format a concise Markdown report for terminal or issue/PR posting. */
export function formatStartupMarkdown(report) {
  const lines = [];
  lines.push(`# Cold Offline Startup Payload Report`);
  lines.push('');
  lines.push(`Measured **${report.pageCount}** served page(s) in \`${report.root}\`.`);
  lines.push('');
  lines.push('## Summary by page class (gzip / raw)');
  lines.push('');
  lines.push('| Class | Pages | Median gz | p95 gz | Max gz | Median raw |');
  lines.push('| --- | ---: | ---: | ---: | ---: | ---: |');
  for (const [kind, stats] of Object.entries(report.byKind)) {
    lines.push(`| ${kind} | ${stats.count} | ${fmtKb(stats.gzipMedian)} | ${fmtKb(stats.gzipP95)} | ${fmtKb(stats.gzipMax)} | ${fmtKb(stats.rawMedian)} |`);
  }

  lines.push('');
  lines.push('## Mean gzipped breakdown by asset bucket');
  lines.push('');
  lines.push(`| Class | ${BUCKETS.join(' | ')} |`);
  lines.push(`| --- | ${BUCKETS.map(() => '---:').join(' | ')} |`);
  for (const [kind, stats] of Object.entries(report.byKind)) {
    const cells = BUCKETS.map((b) => (stats.avgBuckets[b].gzip ? fmtKb(stats.avgBuckets[b].gzip) : '—'));
    lines.push(`| ${kind} | ${cells.join(' | ')} |`);
  }

  for (const kind of ['home', 'meta', 'topic', 'story']) {
    const stats = report.byKind[kind];
    if (!stats?.heaviest?.length) continue;
    lines.push('');
    lines.push(`## Heaviest ${kind} page(s)`);
    lines.push('');
    lines.push('| Page | Total gz | Total raw | Top 3 assets (gz) |');
    lines.push('| --- | ---: | ---: | --- |');
    for (const h of stats.heaviest) {
      const top = h.topAssets.map((a) => `\`${a.path}\` (${fmtKb(a.gzip)})`).join(', ');
      lines.push(`| \`${h.page}\` | ${fmtKb(h.totalGzip)} | ${fmtKb(h.totalRaw)} | ${top} |`);
    }
  }

  lines.push('');
  lines.push('## Graph & search bundle isolation');
  lines.push('');
  lines.push(`- Pages loading whole graph (\`concepts/bundle.js\`): **${report.wholeGraphPages.length}**${report.wholeGraphPages.length ? ` (${report.wholeGraphPages.map((p) => `\`${p}\``).join(', ')})` : ''}`);
  lines.push(`- Topic pages loading whole graph: **${report.wholeGraphTopics.length}**`);
  lines.push(`- Pages statically fetching \`search-index.json\`: **${report.searchIndexPages.length}**${report.searchIndexPages.length ? ` (${report.searchIndexPages.map((p) => `\`${p}\``).join(', ')})` : ''}`);
  if (report.missingAssets.length) {
    lines.push(`- Missing referenced assets: **${report.missingAssets.length}** page(s)`);
  }
  lines.push('');
  return lines.join('\n');
}
