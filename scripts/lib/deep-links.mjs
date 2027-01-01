// ABOUTME: Whole-site deep-link, fragment, legacy-redirect, and migration-table validator (#637 item 13).
// ABOUTME: Checks every internal <a href> and #fragment across all served pages plus concepts/migrations.json.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, normalize, resolve, sep } from 'node:path';
import { allPages, storiesDir, storyPages } from './site-files.mjs';
import { servedPages } from './static-server.mjs';
import { renderStoryRedirect } from './story-shell.mjs';

function decodeEntities(s) {
  return s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}

function stripNonReferenceMarkup(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, '');
}

/** Extract all standalone id="..." attribute values from HTML opening tags. */
export function extractElementIds(html) {
  const ids = new Set();
  for (const tag of stripNonReferenceMarkup(html).matchAll(/<[a-z][a-z0-9:-]*\b([^>]*)>/gi)) {
    const attrs = tag[1];
    for (const m of attrs.matchAll(/(?:^|\s)id\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
      const raw = decodeEntities((m[1] ?? m[2] ?? '').trim());
      if (raw) ids.add(raw);
    }
  }
  return ids;
}

/** Extract all <a href="..."> values from referenceable HTML markup. */
export function extractAnchorHrefs(html) {
  const hrefs = [];
  for (const tag of stripNonReferenceMarkup(html).matchAll(/<a\b([^>]*)>/gi)) {
    const m = tag[1].match(/(?:^|\s)href\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    if (m) hrefs.push(decodeEntities((m[1] ?? m[2] ?? '').trim()));
  }
  return hrefs;
}

/**
 * Follow an alias map `key -> next` until reaching a terminal value or cycle.
 * Returns `{ target, chain, cycle, selfLoop }`.
 */
export function resolveAlias(map, startKey) {
  const chain = [startKey];
  if (!Object.prototype.hasOwnProperty.call(map, startKey)) {
    return { target: startKey, chain, cycle: false, selfLoop: false };
  }
  const seen = new Set([startKey]);
  let cur = startKey;
  while (Object.prototype.hasOwnProperty.call(map, cur)) {
    const next = map[cur];
    if (next === cur) {
      return { target: cur, chain: [...chain, next], cycle: true, selfLoop: true };
    }
    if (seen.has(next)) {
      return { target: next, chain: [...chain, next], cycle: true, selfLoop: false };
    }
    seen.add(next);
    chain.push(next);
    cur = next;
  }
  return { target: cur, chain, cycle: false, selfLoop: false };
}

/** Load and validate the shape of concepts/migrations.json (optional if absent in minimal fixtures). */
export function loadMigrations(repoRoot) {
  const filePath = join(repoRoot, 'concepts', 'migrations.json');
  if (!existsSync(filePath)) {
    return { exists: false, data: { version: 1, pages: {}, fragments: {}, concepts: {} }, errors: [] };
  }
  let raw;
  try {
    raw = JSON.parse(readFileSync(filePath, 'utf8'));
  } catch (err) {
    return { exists: true, data: { version: 1, pages: {}, fragments: {}, concepts: {} }, errors: [`concepts/migrations.json: invalid JSON (${err.message})`] };
  }
  const errors = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    errors.push('concepts/migrations.json: root must be a JSON object');
    return { exists: true, data: { version: 1, pages: {}, fragments: {}, concepts: {} }, errors };
  }
  const out = { version: raw.version ?? 1, pages: {}, fragments: {}, concepts: {} };
  for (const field of ['pages', 'fragments', 'concepts']) {
    const val = raw[field];
    if (val === undefined) continue;
    if (!val || typeof val !== 'object' || Array.isArray(val)) {
      errors.push(`concepts/migrations.json: "${field}" must be a string-to-string object`);
      continue;
    }
    for (const [k, v] of Object.entries(val)) {
      if (typeof k !== 'string' || !k.trim() || typeof v !== 'string' || !v.trim()) {
        errors.push(`concepts/migrations.json: "${field}" entry ${JSON.stringify(k)} -> ${JSON.stringify(v)} must map non-empty strings`);
      } else {
        out[field][k.trim()] = v.trim();
      }
    }
  }
  return { exists: true, data: out, errors };
}

function normalizeSiteRel(fromPage, rawPath) {
  if (rawPath === '') return fromPage;
  if (rawPath.startsWith('/')) return null;
  const withIndex = rawPath.endsWith('/') ? `${rawPath}index.html` : rawPath;
  const resolved = normalize(join(dirname(fromPage), withIndex));
  if (resolved.startsWith('..') || resolved.startsWith(sep)) return null;
  return resolved.split(sep).join('/');
}

function loadCanonicalConceptIds(repoRoot) {
  const conceptsDir = join(repoRoot, 'concepts');
  const indexPath = join(conceptsDir, 'index.json');
  if (!existsSync(indexPath)) return new Set();
  const idx = JSON.parse(readFileSync(indexPath, 'utf8'));
  const ids = new Set();
  for (const topic of idx.topics || []) {
    const p = join(conceptsDir, `${topic}.json`);
    if (!existsSync(p)) continue;
    const doc = JSON.parse(readFileSync(p, 'utf8'));
    for (const c of doc.concepts || []) {
      if (c && typeof c.id === 'string') ids.add(c.id);
    }
  }
  return ids;
}

function loadSectionIds(repoRoot) {
  const p = join(repoRoot, 'concepts', 'sections.json');
  if (!existsSync(p)) return new Set();
  const doc = JSON.parse(readFileSync(p, 'utf8'));
  return new Set((doc.sections || []).map((s) => s.id).filter(Boolean));
}

function collectPages(repoRoot, rootDir) {
  const isCheckout = !rootDir || resolve(rootDir) === resolve(repoRoot);
  if (!isCheckout) {
    return servedPages(rootDir).map((name) => ({ name, path: join(rootDir, name), redirectOnly: false }));
  }
  const pages = allPages(repoRoot).map((p) => ({ name: p.name, path: p.path, redirectOnly: false }));
  const sectionsDir = join(repoRoot, 'sections');
  if (existsSync(sectionsDir)) {
    for (const f of readdirSync(sectionsDir).filter((x) => x.endsWith('.html')).sort()) {
      pages.push({ name: `sections/${f}`, path: join(sectionsDir, f), redirectOnly: true });
    }
  }
  return pages.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

function splitFragmentSpec(spec, fallbackPage = null) {
  const hashIdx = spec.indexOf('#');
  if (hashIdx === -1) return null;
  const pagePart = spec.slice(0, hashIdx).replace(/^\.\//, '');
  const hash = spec.slice(hashIdx + 1);
  const page = pagePart || fallbackPage;
  if (!page || !hash) return null;
  return { page, hash, key: `${page}#${hash}` };
}

function checkRedirectHtml(html, expectedTarget) {
  const cleanTarget = expectedTarget.replace(/^\.\//, '');
  const escaped = cleanTarget.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const hasTarget = new RegExp(`(?:href\\s*=\\s*['"]|url=|location\\.replace\\(\\s*['"])(?:\\.\\/)?${escaped}(?=['"?#\\s>])`, 'i').test(html);
  const preservesHash = /location\.search\s*\+\s*location\.hash|location\.hash/.test(html);
  return { hasTarget, preservesHash };
}

function pageSupportsFragmentAlias(pageHtml, servedPageDir, fragKey) {
  if (!/<script\b[^>]*\bsrc\s*=\s*["'][^"']*js\/progress\.js["']/i.test(pageHtml)) return false;
  for (const m of pageHtml.matchAll(/<script\b[^>]*\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
    const src = (m[1] ?? m[2] ?? '').trim();
    if (!src || /^(?:[a-z][a-z0-9+.-]*:|\/\/|\/)/i.test(src)) continue;
    const abs = resolve(servedPageDir, src.replace(/[?#].*$/, ''));
    if (!existsSync(abs)) continue;
    const body = readFileSync(abs, 'utf8');
    if (body.includes(JSON.stringify(fragKey))) return true;
  }
  return false;
}

/**
 * Validate all deep links, fragments, legacy story/section redirects, and
 * `concepts/migrations.json` entries across a checkout or built site.
 */
export function validateDeepLinks(repoRoot, { rootDir = null, failOnLegacyLinks = false } = {}) {
  const errors = [];
  const legacyLinks = [];

  const mig = loadMigrations(repoRoot);
  errors.push(...mig.errors);
  const migrations = mig.data;

  const isBuiltSite = Boolean(rootDir && resolve(rootDir) !== resolve(repoRoot));
  const pages = collectPages(repoRoot, rootDir);
  const pageMap = new Map(pages.map((p) => [p.name, p]));
  const sectionIds = loadSectionIds(repoRoot);
  const canonicalConceptIds = loadCanonicalConceptIds(repoRoot);

  // Build id inventory and cache HTML for every served page
  const idsByPage = new Map();
  const htmlByPage = new Map();
  for (const p of pages) {
    const html = readFileSync(p.path, 'utf8');
    htmlByPage.set(p.name, html);
    const ids = extractElementIds(html);
    if (p.name === 'topics.html') {
      for (const sid of sectionIds) ids.add(sid);
    }
    idsByPage.set(p.name, ids);
  }

  // Story legacyFile redirects (authoritative source: stories/*.json)
  // In built-site mode (--root), inspect the actual deployed redirect file on disk.
  const storyLegacyMap = new Map();
  let storyRedirectCount = 0;
  for (const s of storyPages(repoRoot)) {
    if (!s.legacyFile) continue;
    storyRedirectCount++;
    let validRedirect = true;
    if (!pageMap.has(s.name)) {
      errors.push(`story legacyFile ${s.legacyFile} -> ${s.name}: target story page does not exist`);
      validRedirect = false;
    }
    if (isBuiltSite) {
      const deployedPath = join(rootDir, s.legacyFile);
      if (!existsSync(deployedPath)) {
        errors.push(`story legacyFile ${s.legacyFile}: deployed redirect file is missing from ${rootDir}`);
        validRedirect = false;
      } else {
        const deployedHtml = readFileSync(deployedPath, 'utf8');
        const { hasTarget, preservesHash } = checkRedirectHtml(deployedHtml, s.name);
        if (!hasTarget) {
          errors.push(`story legacyFile ${s.legacyFile}: deployed redirect does not target ${s.name}`);
          validRedirect = false;
        }
        if (!preservesHash) {
          errors.push(`story legacyFile ${s.legacyFile}: deployed redirect does not preserve query/fragment`);
          validRedirect = false;
        }
      }
    } else {
      if (pageMap.has(s.legacyFile)) {
        errors.push(`story legacyFile ${s.legacyFile}: collides with an active page`);
        validRedirect = false;
      }
      const doc = JSON.parse(readFileSync(join(storiesDir(repoRoot), `${s.slug}.json`), 'utf8'));
      const redirectHtml = renderStoryRedirect(doc);
      if (!redirectHtml.includes('location.search + location.hash')) {
        errors.push(`story legacyFile ${s.legacyFile}: redirect template does not preserve query/fragment`);
        validRedirect = false;
      }
    }
    if (validRedirect) storyLegacyMap.set(s.legacyFile, s.name);
  }

  // Validate sections/*.html redirects against concepts/sections.json (and in --root
  // built-site mode verify every source sections/*.html redirect was actually deployed).
  let sectionRedirectCount = 0;
  const sectionLegacyMap = new Map();
  if (isBuiltSite) {
    const srcSectionsDir = join(repoRoot, 'sections');
    if (existsSync(srcSectionsDir)) {
      for (const f of readdirSync(srcSectionsDir).sort()) {
        if (!f.endsWith('.html')) continue;
        const rel = `sections/${f}`;
        if (!pageMap.has(rel)) {
          errors.push(`section redirect ${rel}: deployed redirect file is missing from ${rootDir}`);
        }
      }
    }
  }
  for (const p of pages) {
    if (!p.name.startsWith('sections/')) continue;
    sectionRedirectCount++;
    const html = htmlByPage.get(p.name);
    const m = html.match(/topics\.html#([a-z0-9-]+)/i);
    if (!m) {
      errors.push(`${p.name}: section redirect does not target topics.html#<section-id>`);
    } else if (sectionIds.size > 0 && !sectionIds.has(m[1])) {
      errors.push(`${p.name}: redirects to unknown section topics.html#${m[1]}`);
    } else {
      sectionLegacyMap.set(p.name, `topics.html#${m[1]}`);
    }
  }

  // Normalize migrations.pages and validate: every legacy page entry must have a
  // real redirect HTML file on disk targeting the destination and preserving hashes.
  const pageAliases = {};
  for (const [fromRaw, toRaw] of Object.entries(migrations.pages)) {
    const from = fromRaw.replace(/^\.\//, '');
    const to = toRaw.replace(/^\.\//, '');
    pageAliases[from] = to;
  }
  const validHop = new Set();
  const resolvedPageTarget = new Map();
  const siteBase = isBuiltSite ? rootDir : repoRoot;
  for (const from of Object.keys(pageAliases)) {
    const res = resolveAlias(pageAliases, from);
    if (res.cycle) {
      errors.push(`migrations.pages: cycle detected (${res.chain.join(' -> ')})`);
      continue;
    }
    resolvedPageTarget.set(from, res);
    let bad = false;
    if (!pageMap.has(res.target)) {
      errors.push(`migrations.pages: "${from}" resolves to missing target page "${res.target}"`);
      bad = true;
    }
    const immediateTarget = pageAliases[from];
    const redirectPath = join(siteBase, from);
    if (!existsSync(redirectPath)) {
      errors.push(`migrations.pages: legacy page "${from}" has no redirect file on disk`);
      bad = true;
    } else {
      const redirectHtml = readFileSync(redirectPath, 'utf8');
      const nextHop = checkRedirectHtml(redirectHtml, immediateTarget);
      const finalHop = immediateTarget === res.target ? nextHop : checkRedirectHtml(redirectHtml, res.target);
      const matched = nextHop.hasTarget ? nextHop : finalHop;
      if (!matched.hasTarget) {
        const expected = immediateTarget === res.target ? `"${res.target}"` : `"${immediateTarget}" (or "${res.target}")`;
        errors.push(`migrations.pages: "${from}" exists on disk but does not redirect to ${expected}`);
        bad = true;
      } else if (!matched.preservesHash) {
        errors.push(`migrations.pages: redirect file "${from}" does not preserve query/fragment`);
        bad = true;
      }
    }
    if (!bad) validHop.add(from);
  }
  const validPageAliases = {};
  for (const [from, res] of resolvedPageTarget) {
    const hops = res.chain.slice(0, -1);
    if (hops.every((h) => validHop.has(h))) validPageAliases[from] = res.target;
  }

  // Combined verified legacy page map (only entries backed by a working redirect)
  const allLegacyPages = { ...Object.fromEntries(storyLegacyMap), ...validPageAliases };

  // Normalize migrations.fragments and expand canonical source keys before
  // resolving alias chains, matching expandFragmentMigrations() / js/progress.js.
  const fragmentAliases = {};
  const canonicalSourceByKey = new Map();
  const canonicalImmediateOwners = new Map();
  for (const [fromRaw, toRaw] of Object.entries(migrations.fragments)) {
    const from = splitFragmentSpec(fromRaw);
    if (!from) {
      errors.push(`migrations.fragments: invalid source key "${fromRaw}" (expected "<page>.html#<fragment>")`);
      continue;
    }
    const canonicalFromPage = Object.prototype.hasOwnProperty.call(allLegacyPages, from.page)
      ? resolveAlias(allLegacyPages, from.page).target
      : from.page;
    const to = splitFragmentSpec(toRaw, canonicalFromPage);
    if (!to) {
      errors.push(`migrations.fragments: invalid target "${toRaw}" for "${fromRaw}" (expected "#<fragment>" or "<page>.html#<fragment>")`);
      continue;
    }
    fragmentAliases[from.key] = to.key;
    const canonicalSourceKey = `${canonicalFromPage}#${from.hash}`;
    canonicalSourceByKey.set(from.key, { from, canonicalFromPage, canonicalSourceKey });
    const owners = canonicalImmediateOwners.get(canonicalSourceKey) || [];
    owners.push({ fromKey: from.key, target: to.key });
    canonicalImmediateOwners.set(canonicalSourceKey, owners);
  }
  const lookupFragmentAliases = { ...fragmentAliases };
  for (const [canonicalSourceKey, owners] of canonicalImmediateOwners) {
    if (Object.prototype.hasOwnProperty.call(lookupFragmentAliases, canonicalSourceKey)) continue;
    const { canonicalFromPage, from } = canonicalSourceByKey.get(owners[0].fromKey);
    if (pageMap.has(canonicalFromPage) && idsByPage.get(canonicalFromPage).has(from.hash)) continue;
    const distinctTargets = new Set(owners.map((o) => o.target));
    if (distinctTargets.size === 1) {
      lookupFragmentAliases[canonicalSourceKey] = owners[0].target;
    }
  }
  const validFragmentAliases = {};
  const canonicalFragmentOwner = new Map();
  for (const fromKey of Object.keys(fragmentAliases)) {
    const { from, canonicalFromPage, canonicalSourceKey } = canonicalSourceByKey.get(fromKey);
    const immediateTarget = fragmentAliases[fromKey];
    const res = resolveAlias(lookupFragmentAliases, fromKey);
    if (res.cycle) {
      errors.push(`migrations.fragments: cycle detected (${res.chain.join(' -> ')})`);
      continue;
    }
    const target = splitFragmentSpec(res.target);
    if (!target || !pageMap.has(target.page)) {
      errors.push(`migrations.fragments: "${fromKey}" resolves to missing page "${target ? target.page : res.target}"`);
      continue;
    }
    let bad = false;
    if (!idsByPage.get(target.page).has(target.hash)) {
      errors.push(`migrations.fragments: "${fromKey}" resolves to missing fragment #${target.hash} on ${target.page}`);
      bad = true;
    }
    if (!pageMap.has(canonicalFromPage)) {
      errors.push(`migrations.fragments: "${fromKey}" references missing source page "${canonicalFromPage}"`);
      bad = true;
    } else {
      if (idsByPage.get(canonicalFromPage).has(from.hash)) {
        errors.push(`migrations.fragments: "${fromKey}" shadows an active id="${from.hash}" on ${canonicalFromPage}`);
        bad = true;
      }
      const servedPageDir = join(siteBase, dirname(canonicalFromPage));
      if (!pageSupportsFragmentAlias(htmlByPage.get(canonicalFromPage), servedPageDir, canonicalSourceKey)) {
        errors.push(
          `migrations.fragments: "${fromKey}" -> ${res.target} is not loaded at runtime by ${canonicalFromPage} (expected ${canonicalSourceKey} with js/progress.js)`,
        );
        bad = true;
      }
    }
    const prev = canonicalFragmentOwner.get(canonicalSourceKey);
    if (prev && (prev.target !== res.target || prev.immediateTarget !== immediateTarget)) {
      const destA = prev.target !== res.target ? res.target : immediateTarget;
      const destB = prev.target !== res.target ? prev.target : prev.immediateTarget;
      errors.push(
        `migrations.fragments: "${fromKey}" and "${prev.fromKey}" collide on "${canonicalSourceKey}" with conflicting destinations ("${destA}" vs "${destB}")`,
      );
      prev.conflicted = true;
      delete validFragmentAliases[prev.fromKey];
      delete validFragmentAliases[canonicalSourceKey];
      bad = true;
    } else if (prev && prev.conflicted) {
      bad = true;
    } else if (!prev) {
      canonicalFragmentOwner.set(canonicalSourceKey, {
        fromKey,
        immediateTarget,
        target: res.target,
        conflicted: false,
      });
    }
    if (!bad) {
      validFragmentAliases[fromKey] = res.target;
      validFragmentAliases[canonicalSourceKey] = res.target;
    }
  }

  // Validate migrations.concepts
  for (const oldId of Object.keys(migrations.concepts)) {
    const res = resolveAlias(migrations.concepts, oldId);
    if (res.cycle) {
      errors.push(`migrations.concepts: cycle detected (${res.chain.join(' -> ')})`);
      continue;
    }
    if (canonicalConceptIds.size > 0) {
      if (canonicalConceptIds.has(oldId)) {
        errors.push(`migrations.concepts: legacy key "${oldId}" is still an active canonical concept id`);
      }
      if (!canonicalConceptIds.has(res.target)) {
        errors.push(`migrations.concepts: "${oldId}" resolves to unknown canonical concept id "${res.target}"`);
      }
    }
  }

  // Validate every internal <a href> across all served pages
  let totalLinks = 0;
  let fragmentLinks = 0;
  for (const p of pages) {
    const hrefs = extractAnchorHrefs(htmlByPage.get(p.name));
    for (const href of hrefs) {
      if (!href || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(href)) continue;
      totalLinks++;
      const hashIdx = href.indexOf('#');
      const rawPath = (hashIdx === -1 ? href : href.slice(0, hashIdx)).split('?')[0];
      const rawHash = hashIdx === -1 ? '' : href.slice(hashIdx + 1);

      let targetPage = normalizeSiteRel(p.name, rawPath);
      if (!targetPage) {
        errors.push(`${p.name}: link "${href}" points outside the site or uses a root-absolute path`);
        continue;
      }

      const originalPage = targetPage;
      if (Object.prototype.hasOwnProperty.call(allLegacyPages, targetPage)) {
        const resolved = resolveAlias(allLegacyPages, targetPage);
        legacyLinks.push({ from: p.name, href, kind: 'page', resolvedTo: resolved.target });
        targetPage = resolved.target;
      } else if (sectionLegacyMap.has(targetPage)) {
        legacyLinks.push({ from: p.name, href, kind: 'section', resolvedTo: sectionLegacyMap.get(targetPage) });
        targetPage = 'topics.html';
      }

      // Non-HTML internal links (e.g. README.md, assets) are checked by validate-built-site.mjs
      if (!targetPage.endsWith('.html')) continue;

      if (!pageMap.has(targetPage)) {
        errors.push(`${p.name}: link "${href}" targets missing page "${targetPage}"`);
        continue;
      }

      if (!rawHash) continue;
      fragmentLinks++;
      let hash = rawHash;
      try { hash = decodeURIComponent(rawHash); } catch { /* keep raw */ }

      if (idsByPage.get(targetPage).has(hash)) continue;

      // Only accept a fragment alias if the served target page actually loads
      // the fragment migration mapping at runtime (so browsers can follow it).
      const fragKey = Object.prototype.hasOwnProperty.call(validFragmentAliases, `${originalPage}#${hash}`)
        ? `${originalPage}#${hash}`
        : `${targetPage}#${hash}`;
      if (Object.prototype.hasOwnProperty.call(validFragmentAliases, fragKey)) {
        const resolvedTarget = validFragmentAliases[fragKey];
        const mapped = splitFragmentSpec(resolvedTarget);
        const servedPageDir = join(siteBase, dirname(targetPage));
        const runtimeKey = `${targetPage}#${hash}`;
        const hasRuntimeMapping = pageSupportsFragmentAlias(htmlByPage.get(targetPage), servedPageDir, runtimeKey);
        if (hasRuntimeMapping && mapped && pageMap.has(mapped.page) && idsByPage.get(mapped.page).has(mapped.hash)) {
          legacyLinks.push({ from: p.name, href, kind: 'fragment', resolvedTo: resolvedTarget });
          continue;
        }
        errors.push(`${p.name}: link "${href}" relies on migrations.fragments["${fragKey}"] -> ${resolvedTarget}, but ${targetPage} does not load that fragment migration at runtime`);
        continue;
      }

      errors.push(`${p.name}: link "${href}" has unresolved fragment #${hash} on ${targetPage}`);
    }
  }

  if (failOnLegacyLinks) {
    for (const l of legacyLinks) {
      errors.push(`${l.from}: internal link "${l.href}" still uses legacy ${l.kind} address (canonical: ${l.resolvedTo})`);
    }
  }

  return {
    pagesScanned: pages.length,
    totalLinks,
    fragmentLinks,
    storyRedirects: storyRedirectCount,
    sectionRedirects: sectionRedirectCount,
    migrationCounts: {
      pages: Object.keys(migrations.pages).length,
      fragments: Object.keys(migrations.fragments).length,
      concepts: Object.keys(migrations.concepts).length,
    },
    legacyLinks,
    errors,
  };
}

/** Format a concise human-readable summary of a validateDeepLinks() result. */
export function formatDeepLinkSummary(report) {
  const lines = [
    `validate-deep-links: ${report.pagesScanned} pages, ${report.totalLinks} internal links (${report.fragmentLinks} with #fragment), ` +
    `${report.storyRedirects} story redirects, ${report.sectionRedirects} section redirects, ` +
    `migrations (${report.migrationCounts.pages} pages, ${report.migrationCounts.fragments} fragments, ${report.migrationCounts.concepts} concepts)`,
  ];
  if (report.legacyLinks.length) {
    lines.push(`  legacy links still referenced internally: ${report.legacyLinks.length}`);
    for (const l of report.legacyLinks.slice(0, 20)) {
      lines.push(`    - ${l.from}: ${l.href} -> ${l.resolvedTo}`);
    }
  }
  if (report.errors.length) {
    lines.push(`  ERRORS (${report.errors.length}):`);
    for (const e of report.errors.slice(0, 50)) lines.push(`    - ${e}`);
    if (report.errors.length > 50) lines.push(`    ... ${report.errors.length - 50} more`);
  }
  return `${lines.join('\n')}\n`;
}
