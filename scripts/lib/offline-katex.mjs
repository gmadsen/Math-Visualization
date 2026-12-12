// ABOUTME: Playwright request routing for browser tests: serves the pages' jsdelivr KaTeX URLs from the pinned
// ABOUTME: scripts/node_modules/katex package and blocks (and reports) every other non-local request.
//
// Why: every page loads KaTeX from cdn.jsdelivr.net, so browser tests that
// hit the real CDN fail whenever it is slow or unreachable. The katex
// devDependency in scripts/package.json is pinned to the exact version the
// pages reference and is byte-identical to what the CDN serves for it, so
// fulfilling those URLs locally changes nothing a page can observe.
//
// The pinned package is the single source of the version. A page asking for
// a different jsdelivr KaTeX version (template bumped, package not) is
// reported as a violation instead of being served the wrong bytes or falling
// back to the network.

import { existsSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptsDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const katexDir = join(scriptsDir, 'node_modules', 'katex');
const distDir = join(katexDir, 'dist');

// The exact pin in scripts/package.json is the one place the version lives;
// validate-built-site.mjs reads it from here too (without needing node_modules).
export const KATEX_VERSION = JSON.parse(readFileSync(join(scriptsDir, 'package.json'), 'utf8')).devDependencies?.katex;
if (!/^\d+\.\d+\.\d+$/.test(KATEX_VERSION || '')) {
  throw new Error(`scripts/package.json must pin katex to an exact version (got ${JSON.stringify(KATEX_VERSION)})`);
}
export const KATEX_CDN_PREFIX = `https://cdn.jsdelivr.net/npm/katex@${KATEX_VERSION}/dist/`;
const ANY_JSDELIVR_KATEX = /^https:\/\/cdn\.jsdelivr\.net\/npm\/katex@([^/]+)\//;

function checkInstalled() {
  const pkg = join(katexDir, 'package.json');
  if (!existsSync(pkg)) throw new Error(`KaTeX package not installed at ${katexDir} — run: npm ci --prefix scripts`);
  const installed = JSON.parse(readFileSync(pkg, 'utf8')).version;
  if (installed !== KATEX_VERSION) {
    throw new Error(`installed katex ${installed} != pinned ${KATEX_VERSION} — run: npm ci --prefix scripts`);
  }
}

const TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

/**
 * Route every request of `context` that does not go to `origin` (the local
 * static server). Pinned-version jsdelivr KaTeX files are fulfilled from
 * disk; everything else is aborted and its URL pushed onto the returned
 * array, which callers must treat as a failure.
 */
export async function routeOffline(context, origin) {
  checkInstalled();
  const violations = [];
  await context.route((url) => !url.href.startsWith(origin + '/'), async (route) => {
    const url = route.request().url();
    if (url.startsWith(KATEX_CDN_PREFIX)) {
      const rel = new URL(url).pathname.slice(new URL(KATEX_CDN_PREFIX).pathname.length);
      const file = normalize(join(distDir, decodeURIComponent(rel)));
      if (file.startsWith(distDir + sep) && existsSync(file)) {
        // The CORS headers matter: KaTeX's fonts are cross-origin @font-face
        // loads, which the browser drops without access-control-allow-origin.
        await route.fulfill({
          status: 200,
          headers: {
            'content-type': TYPES[extname(file)] || 'application/octet-stream',
            'access-control-allow-origin': '*',
            'cross-origin-resource-policy': 'cross-origin',
          },
          body: readFileSync(file),
        });
        return;
      }
      violations.push(`KaTeX file not in the pinned package: ${url}`);
    } else {
      const m = url.match(ANY_JSDELIVR_KATEX);
      violations.push(m
        ? `page requests KaTeX ${m[1]} but scripts/package.json pins katex ${KATEX_VERSION}: ${url}`
        : `external request (tests run without network): ${url}`);
    }
    await route.abort('blockedbyclient');
  });
  return violations;
}
