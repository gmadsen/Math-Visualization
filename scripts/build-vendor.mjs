#!/usr/bin/env node
// ABOUTME: Copies the libraries pages load from the pinned packages in scripts/node_modules into vendor/: KaTeX (every
// ABOUTME: page), JSXGraph, D3 and Observable Plot (pages with a figure module). Untracked build output; the site makes no CDN request.
//
// The exact pin in scripts/package.json is the one place each version lives:
// the installed package must match it, so a stale node_modules fails here
// instead of shipping another version. Each library's directory is emptied
// first, so files a previous version had and this one lacks do not linger.
//
//   vendor/katex/     stylesheet, script, auto-render and the whole fonts
//                     directory, so every url() in katex.min.css resolves
//   vendor/jsxgraph/  the ES-module build (figure modules import it,
//                     js/figures/board.mjs) and its licence; its source-map
//                     comment is dropped, since the map is not shipped
//   vendor/d3/, vendor/plot/
//                     D3 and Observable Plot, which reads it: the plain
//                     (UMD) builds, imported by js/figures/chart.mjs
//
// Usage: node scripts/build-vendor.mjs   (rebuild.mjs runs it as `vendor`)

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptsDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(scriptsDir, '..');
const devDeps = JSON.parse(readFileSync(join(scriptsDir, 'package.json'), 'utf8')).devDependencies || {};

/** The installed package directory of `name`, after checking it is the pinned version. */
function pinnedPackage(name) {
  const pinned = devDeps[name];
  if (!/^\d+\.\d+\.\d+$/.test(pinned || '')) {
    console.error(`build-vendor: scripts/package.json must pin ${name} to an exact version (got ${JSON.stringify(pinned)})`);
    process.exit(1);
  }
  const dir = join(scriptsDir, 'node_modules', name);
  if (!existsSync(join(dir, 'package.json'))) {
    console.error(`build-vendor: ${name} is not installed in scripts/node_modules — run: npm ci --prefix scripts`);
    process.exit(1);
  }
  const installed = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).version;
  if (installed !== pinned) {
    console.error(`build-vendor: installed ${name} ${installed} != pinned ${pinned} — run: npm ci --prefix scripts`);
    process.exit(1);
  }
  return { dir, version: installed };
}

function freshDir(rel) {
  const dir = join(repoRoot, 'vendor', rel);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  return dir;
}

const katex = pinnedPackage('katex');
const katexOut = freshDir('katex');
mkdirSync(join(katexOut, 'contrib'));
for (const rel of ['katex.min.css', 'katex.min.js', 'contrib/auto-render.min.js']) cpSync(join(katex.dir, 'dist', rel), join(katexOut, rel));
cpSync(join(katex.dir, 'dist', 'fonts'), join(katexOut, 'fonts'), { recursive: true });

const jsxgraph = pinnedPackage('jsxgraph');
const jsxgraphOut = freshDir('jsxgraph');
const core = readFileSync(join(jsxgraph.dir, 'distrib', 'jsxgraphcore.mjs'), 'utf8').replace(/\n\/\/# sourceMappingURL=\S+\s*$/, '\n');
writeFileSync(join(jsxgraphOut, 'jsxgraphcore.mjs'), core);
cpSync(join(jsxgraph.dir, 'LICENSE.MIT'), join(jsxgraphOut, 'LICENSE.MIT'));

const d3 = pinnedPackage('d3'), plot = pinnedPackage('@observablehq/plot');
for (const [{ dir }, rel, file] of [[d3, 'd3', 'd3.min.js'], [plot, 'plot', 'plot.umd.min.js']]) {
  const out = freshDir(rel);
  cpSync(join(dir, 'dist', file), join(out, file));
  cpSync(join(dir, 'LICENSE'), join(out, 'LICENSE'));
}

console.log(`build-vendor: wrote vendor/katex/ (KaTeX ${katex.version}, ${readdirSync(join(katexOut, 'fonts')).length} font files)` +
  `, vendor/jsxgraph/ (JSXGraph ${jsxgraph.version}), vendor/d3/ (D3 ${d3.version}) and vendor/plot/ (Observable Plot ${plot.version})`);
