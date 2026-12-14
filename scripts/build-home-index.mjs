#!/usr/bin/env node
// ABOUTME: Writes home-index.js, the titles-only index the home page's typeahead and "something to
// ABOUTME: play with" button load (see scripts/lib/home-index.mjs for the shape). Untracked build output.
//
// Reads the raw concept documents, sections.json and lucky-widgets.json
// directly, like the other bundle builders: it needs four fields per concept,
// not the parsed pages the content model also loads.
//
// Usage: node scripts/build-home-index.mjs   (rebuild.mjs runs it as `home-index`)

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildHomeIndex, homeIndexScript } from './lib/home-index.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const conceptsDir = join(repoRoot, 'concepts');
const readJson = (name) => JSON.parse(readFileSync(join(conceptsDir, name), 'utf8'));

const topicDocs = {};
for (const id of readJson('index.json').topics || []) topicDocs[id] = readJson(`${id}.json`);

const index = buildHomeIndex({
  sections: readJson('sections.json').sections || [],
  topicDocs,
  lucky: readJson('lucky-widgets.json').widgets || [],
});
const js = homeIndexScript(index);
writeFileSync(join(repoRoot, 'home-index.js'), js);
console.log(`build-home-index: wrote home-index.js (${index.topics.length} topics, ${index.concepts.length} concepts, ` +
  `${index.lucky.length} lucky widgets, ${(Buffer.byteLength(js) / 1024).toFixed(1)} KB)`);
