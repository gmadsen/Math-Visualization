#!/usr/bin/env node
/**
 * render-topic.mjs — content/<topic>.json -> <topic>.html.
 *
 * Reads content/<topic>.json and prints the page HTML to stdout: the shared
 * shell from scripts/lib/topic-shell.mjs around the topic's sections.
 * build-pages.mjs writes the same bytes to <topic>.html for every topic;
 * this prints one, for a look or a diff.
 *
 * Usage: node scripts/render-topic.mjs <topic-slug>  > path/to/out.html
 *
 * All rendering logic lives in scripts/lib/render-doc.mjs so non-CLI
 * consumers (audit-inline-links --fix and other future JSON-aware
 * injectors) can call it directly.
 */

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderDoc } from './lib/render-doc.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const repoRoot = resolve(__dirname, '..');

async function main() {
  const slug = process.argv[2];
  if (!slug) {
    console.error('Usage: node scripts/render-topic.mjs <topic-slug>');
    process.exit(2);
  }
  const inPath = resolve(repoRoot, 'content', `${slug}.json`);
  const doc = JSON.parse(readFileSync(inPath, 'utf8'));
  const out = await renderDoc(doc);
  process.stdout.write(out);
}

main();
