#!/usr/bin/env node
// ABOUTME: Copies KaTeX (stylesheet, script, auto-render, fonts) from the pinned scripts/node_modules/katex package
// ABOUTME: into vendor/katex/, where every page loads it from. Untracked build output; the site makes no CDN request.
//
// The exact pin in scripts/package.json is the one place the version lives:
// the installed package must match it, so a stale node_modules fails here
// instead of shipping another version. The whole fonts directory is copied
// so every url() in katex.min.css resolves. The directory is emptied first,
// so files a previous version had and this one lacks do not linger.
//
// Usage: node scripts/build-katex-vendor.mjs   (rebuild.mjs runs it as `katex-vendor`)

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptsDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(scriptsDir, '..');
const katexDir = join(scriptsDir, 'node_modules', 'katex');
const dist = join(katexDir, 'dist');
const vendor = join(repoRoot, 'vendor', 'katex');

const pinned = JSON.parse(readFileSync(join(scriptsDir, 'package.json'), 'utf8')).devDependencies?.katex;
if (!/^\d+\.\d+\.\d+$/.test(pinned || '')) {
  console.error(`build-katex-vendor: scripts/package.json must pin katex to an exact version (got ${JSON.stringify(pinned)})`);
  process.exit(1);
}
if (!existsSync(join(katexDir, 'package.json'))) {
  console.error('build-katex-vendor: KaTeX is not installed in scripts/node_modules — run: npm ci --prefix scripts');
  process.exit(1);
}
const installed = JSON.parse(readFileSync(join(katexDir, 'package.json'), 'utf8')).version;
if (installed !== pinned) {
  console.error(`build-katex-vendor: installed katex ${installed} != pinned ${pinned} — run: npm ci --prefix scripts`);
  process.exit(1);
}

rmSync(vendor, { recursive: true, force: true });
mkdirSync(join(vendor, 'contrib'), { recursive: true });
for (const rel of ['katex.min.css', 'katex.min.js', 'contrib/auto-render.min.js']) cpSync(join(dist, rel), join(vendor, rel));
cpSync(join(dist, 'fonts'), join(vendor, 'fonts'), { recursive: true });
console.log(`build-katex-vendor: wrote vendor/katex/ (KaTeX ${installed}, ${readdirSync(join(vendor, 'fonts')).length} font files)`);
