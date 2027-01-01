#!/usr/bin/env node
// ABOUTME: Unit tests for scripts/lib/static-server.mjs on temporary fixture trees: a checkout's rendered topic pages
// ABOUTME: (in the topic-pages build directory) are served and listed at the root; a built site is served as it is.
//
// The browser tests serve the checkout through this server and load a topic
// page at /<slug>.html, whose ./css/, ./js/ and ./vendor/ references resolve
// against the root; if the pages were served only from their build directory
// those references would 404 and every topic page would fail.

import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { servedPages, startStaticServer } from './lib/static-server.mjs';
import { storyPagePath, storyPagesDir, topicPagesDir } from './lib/site-files.mjs';

const failures = [];
function check(name, cond, detail) {
  if (!cond) failures.push(`${name}${detail ? ': ' + detail : ''}`);
}

async function get(origin, path) {
  const res = await fetch(origin + path);
  return { status: res.status, body: await res.text() };
}

const base = mkdtempSync(join(tmpdir(), 'mvnb-static-server-'));
try {
  // A checkout: hand-written pages and shared files at the root, topic pages
  // in the topic-pages directory.
  const checkout = join(base, 'checkout');
  mkdirSync(join(checkout, 'css'), { recursive: true });
  mkdirSync(join(checkout, 'sections'));
  mkdirSync(topicPagesDir(checkout), { recursive: true });
  writeFileSync(join(checkout, 'index.html'), 'home');
  writeFileSync(join(checkout, 'css', 'topic.css'), 'css');
  writeFileSync(join(checkout, 'sections', 'algebra.html'), 'section');
  writeFileSync(join(topicPagesDir(checkout), 'galois.html'), 'galois page');
  writeFileSync(join(topicPagesDir(checkout), 'notes.txt'), 'not a page');

  // A story is served at stories/<slug>.html, beside its source.
  mkdirSync(join(checkout, 'stories'));
  writeFileSync(join(checkout, 'stories', 'waves.json'), '{"legacyFile":"waves-story.html"}');
  mkdirSync(storyPagesDir(checkout), { recursive: true });
  writeFileSync(storyPagePath(checkout, 'waves'), 'waves story');

  // A built site: every page at its root, no topic-pages directory.
  const site = join(base, 'site');
  mkdirSync(join(site, 'css'), { recursive: true });
  writeFileSync(join(site, 'index.html'), 'site home');
  writeFileSync(join(site, 'galois.html'), 'built galois');
  writeFileSync(join(site, 'css', 'topic.css'), 'site css');
  mkdirSync(join(site, 'stories'));
  writeFileSync(join(site, 'stories', 'waves.html'), 'built waves');

  // 1. Listing: a checkout's topic pages are listed at the root beside the
  //    hand-written ones, the stories in stories/; only HTML; a built site lists what is at its root.
  check('servedPages checkout', JSON.stringify(servedPages(checkout)) === '["galois.html","index.html","sections/algebra.html","stories/waves.html"]',
    JSON.stringify(servedPages(checkout)));
  check('servedPages site', JSON.stringify(servedPages(site)) === '["galois.html","index.html","stories/waves.html"]', JSON.stringify(servedPages(site)));

  // 2. Serving a checkout: the topic page at /<slug>.html, the root's files
  //    as they are, and nothing else from the topic-pages directory at the root.
  let server = await startStaticServer(checkout);
  try {
    const topic = await get(server.origin, '/galois.html');
    check('checkout topic page at the root', topic.status === 200 && topic.body === 'galois page', JSON.stringify(topic));
    const story = await get(server.origin, '/stories/waves.html');
    check('checkout story', story.status === 200 && story.body === 'waves story', JSON.stringify(story));
    const home = await get(server.origin, '/');
    check('checkout index', home.status === 200 && home.body === 'home', JSON.stringify(home));
    const css = await get(server.origin, '/css/topic.css');
    check('checkout shared file', css.status === 200 && css.body === 'css', JSON.stringify(css));
    const section = await get(server.origin, '/sections/algebra.html');
    check('checkout section page', section.status === 200 && section.body === 'section', JSON.stringify(section));
    check('only pages are presented at the root', (await get(server.origin, '/notes.txt')).status === 404);
    check('missing page is a 404', (await get(server.origin, '/nope.html')).status === 404);
    check('no topic page under a subdirectory', (await get(server.origin, '/sections/galois.html')).status === 404);
  } finally {
    await server.close();
  }

  // 3. Serving a built site: unchanged.
  server = await startStaticServer(site);
  try {
    const topic = await get(server.origin, '/galois.html');
    check('site topic page', topic.status === 200 && topic.body === 'built galois', JSON.stringify(topic));
    const css = await get(server.origin, '/css/topic.css');
    check('site story', (await get(server.origin, '/stories/waves.html')).body === 'built waves');
    check('site shared file', css.status === 200 && css.body === 'site css', JSON.stringify(css));
    check('server exposes numeric port', Number.isInteger(server.port) && server.port > 0, String(server.port));
  } finally {
    await server.close();
  }

  // 4. Optional beforeStatic hook intercepts matching routes and falls through otherwise.
  server = await startStaticServer(site, {
    beforeStatic(req, res, url) {
      if (url.pathname !== '/__hook__') return false;
      res.writeHead(200, { 'content-type': 'text/plain' }).end('from-hook');
      return true;
    },
  });
  try {
    const hook = await get(server.origin, '/__hook__');
    check('beforeStatic handles route', hook.status === 200 && hook.body === 'from-hook', JSON.stringify(hook));
    const fallthrough = await get(server.origin, '/galois.html');
    check('beforeStatic falls through to static', fallthrough.status === 200 && fallthrough.body === 'built galois', JSON.stringify(fallthrough));
  } finally {
    await server.close();
  }
} finally {
  rmSync(base, { recursive: true, force: true });
}

if (failures.length) {
  for (const f of failures) console.error(`FAIL  ${f}`);
  console.error(`test-static-server: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log('test-static-server: all checks passed');
