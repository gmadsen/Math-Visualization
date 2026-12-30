#!/usr/bin/env node
// ABOUTME: Writes gallery/*.js, the figures gallery.html shows: the hand-picked list in widgets/gallery.json with a
// ABOUTME: picture of each, drawn by running its topic page in jsdom (scripts/lib/figure-snapshot.mjs). Untracked output.
//
// Reads the rendered topic pages (build/pages/), so it runs after build-pages.
// Drawing a page takes about 0.2 s, so pages are shared out over worker
// threads and a page's pictures are kept in build/gallery-cache.json until the
// page or a script it draws with changes.
//
// Fails on an entry whose topic, widget or picture does not exist.
//
// Usage: node scripts/build-gallery.mjs   (rebuild.mjs runs it as `gallery`)

import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMainThread, parentPort, Worker } from 'node:worker_threads';
import { galleryFiles, galleryIssues } from './lib/gallery.mjs';
import { readTopicPage } from './lib/site-files.mjs';

const self = fileURLToPath(import.meta.url);
const repoRoot = resolve(dirname(self), '..');

if (!isMainThread) {
  const { pictureWidgets } = await import('./lib/figure-snapshot.mjs');
  parentPort.on('message', async ({ topic, widgets }) => {
    try {
      const drawn = await pictureWidgets(readTopicPage(repoRoot, topic), widgets, { repoRoot, prefix: topic });
      parentPort.postMessage({ topic, svgs: Object.fromEntries(drawn.map((d) => [d.id, d.svg])) });
    } catch (e) {
      parentPort.postMessage({ topic, svgs: {}, error: e.message });
    }
  });
} else {
  await main();
}

async function main() {
  const readJson = (rel) => JSON.parse(readFileSync(join(repoRoot, rel), 'utf8'));
  const gallery = readJson('widgets/gallery.json');
  const { sections } = readJson('concepts/sections.json');
  const issues = galleryIssues(gallery, sections);
  if (issues.length) fail(issues);

  const widgetsOf = new Map();
  for (const { topic, widget } of gallery.fields.flatMap((f) => f.figures)) {
    if (!widgetsOf.has(topic)) widgetsOf.set(topic, []);
    widgetsOf.get(topic).push(widget);
  }

  // What a picture depends on besides the page: the shared scripts it is drawn
  // with, how it is drawn, and jsdom.
  const shared = createHash('sha256');
  for (const f of readdirSync(join(repoRoot, 'js')).filter((n) => /^(page-helpers|widget-)/.test(n)).sort()) shared.update(readFileSync(join(repoRoot, 'js', f)));
  shared.update(readFileSync(join(repoRoot, 'scripts/lib/figure-snapshot.mjs')));
  shared.update(readFileSync(join(repoRoot, 'scripts/package-lock.json')));
  const sharedKey = shared.digest('hex');
  const keyOf = (topic) => createHash('sha256').update(sharedKey).update(readTopicPage(repoRoot, topic)).update(widgetsOf.get(topic).join(' ')).digest('hex');

  const cachePath = join(repoRoot, 'build/gallery-cache.json');
  let cache = {};
  try { cache = JSON.parse(readFileSync(cachePath, 'utf8')); } catch { /* none yet, or cut short: draw everything */ }
  const next = {};
  const todo = [];
  for (const topic of widgetsOf.keys()) {
    const key = keyOf(topic);
    if (cache[topic]?.key === key) next[topic] = cache[topic];
    else todo.push({ topic, key });
  }

  await drawAll(todo, widgetsOf, next, issues);
  const pictures = new Map();
  for (const [topic, widgets] of widgetsOf) {
    for (const w of widgets) {
      const svg = next[topic]?.svgs[w];
      if (svg) pictures.set(`${topic}#${w}`, svg);
      else issues.push(`${topic}#${w}: ${svg === null ? 'draws no <svg> with a viewBox to picture' : 'no widget with that id on the page'}`);
    }
  }
  if (issues.length) fail(issues);
  mkdirSync(dirname(cachePath), { recursive: true });
  writeFileSync(cachePath, JSON.stringify(next));

  // js/mindmap-core.js is browser code that puts itself on window.
  const { texToText } = new Function('window', readFileSync(join(repoRoot, 'js/mindmap-core.js'), 'utf8') + '\nreturn window.MVMindmapCore;')({});
  const titles = new Map([...widgetsOf.keys()].map((t) => [t, texToText(readJson(`concepts/${t}.json`).title || t)]));
  const files = galleryFiles({ gallery, sections, titleOf: (t) => titles.get(t), pictures });
  const outDir = join(repoRoot, 'gallery');
  mkdirSync(outDir, { recursive: true });
  for (const f of readdirSync(outDir)) if (f.endsWith('.js') && !files.has(f)) unlinkSync(join(outDir, f));
  let bytes = 0;
  for (const [name, text] of files) { writeFileSync(join(outDir, name), text); bytes += Buffer.byteLength(text); }
  console.log(`build-gallery: wrote ${files.size} files to gallery/ (${pictures.size} figures from ${widgetsOf.size} topics, ${todo.length} topic(s) redrawn, ${(bytes / 1024).toFixed(0)} KB)`);
}

async function drawAll(todo, widgetsOf, next, issues) {
  const queue = [...todo];
  const keys = new Map(todo.map((t) => [t.topic, t.key]));
  const workers = Math.min(queue.length, Math.max(1, availableParallelism()));
  await Promise.all(Array.from({ length: workers }, () => new Promise((done, broke) => {
    const worker = new Worker(self);
    const give = () => {
      const job = queue.shift();
      if (job) worker.postMessage({ topic: job.topic, widgets: widgetsOf.get(job.topic) });
      else worker.terminate().then(done);
    };
    worker.on('error', broke);
    worker.on('message', ({ topic, svgs, error }) => {
      if (error) issues.push(`${topic}: ${error}`);
      else next[topic] = { key: keys.get(topic), svgs };
      give();
    });
    give();
  })));
}

function fail(issues) {
  console.error(`build-gallery: ${issues.length} problem(s) with widgets/gallery.json`);
  for (const i of issues) console.error(`  [!] ${i}`);
  process.exit(1);
}
