// ABOUTME: Astro integration that rewrites root-absolute asset URLs (/_astro/…) in built pages to relative ones,
// ABOUTME: so the static build works unchanged under any sub-path (GitHub Pages) and from plain files.
//
// Astro has no relative-base option: it writes every asset URL from `base`.
// A page at the root (build.format 'file') needs "./_astro/", one in a
// directory (stories/) "../_astro/".
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

function htmlFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return htmlFiles(p);
    return name.endsWith('.html') ? [p] : [];
  });
}

export default function relativeAssets() {
  return {
    name: 'mv-relative-assets',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        let n = 0;
        for (const file of htmlFiles(root)) {
          const up = '../'.repeat(relative(root, file).split(sep).length - 1) || './';
          const html = readFileSync(file, 'utf8');
          const out = html.replace(/(["'(])\/_astro\//g, `$1${up}_astro/`);
          if (out !== html) { writeFileSync(file, out); n++; }
        }
        logger.info(`rewrote /_astro/ to a relative path in ${n} page(s)`);
      },
    },
  };
}
