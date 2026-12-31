#!/usr/bin/env node
// ABOUTME: Unit tests for the page-location helpers in scripts/lib/site-files.mjs (topicSlugs, topicPagePath,
// ABOUTME: readTopicPage, storyPages, handWrittenPages, allPages) against a temporary fixture repo with topics, stories and hand-written pages.
//
// Every validator and audit finds topic pages through these helpers, so a
// helper that silently returned nothing would turn those checks off without
// failing them.

import { mkdtempSync, mkdirSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import {
  allPages, handWrittenPages, readTopicPage, storyPagePath, storyPages, storyPagesDir, storySlugs,
  topicPagePath, topicPages, topicPagesDir, topicSlugs,
} from './lib/site-files.mjs';

const failures = [];
function check(name, cond, detail) {
  if (!cond) failures.push(`${name}${detail ? ': ' + detail : ''}`);
}

const root = mkdtempSync(join(tmpdir(), 'mvnb-site-pages-'));
try {
  mkdirSync(join(root, 'content'));
  mkdirSync(join(root, 'sections'));
  for (const slug of ['zeta', 'algebra', 'b-topic']) writeFileSync(join(root, 'content', `${slug}.json`), '{}');
  writeFileSync(join(root, 'content', 'notes.txt'), 'not a topic');
  mkdirSync(topicPagesDir(root), { recursive: true });
  for (const slug of ['zeta', 'algebra', 'b-topic']) writeFileSync(topicPagePath(root, slug), `<p>${slug}</p>`);
  for (const page of ['index.html', 'an-essay.html', 'tours.html']) writeFileSync(join(root, page), page);
  check('no stories directory', JSON.stringify(storySlugs(root)) === '[]');
  mkdirSync(join(root, 'stories'));
  writeFileSync(join(root, 'stories', 'x.json'), '{"legacyFile":"x-story.html"}');
  writeFileSync(join(root, 'stories', 'schema.json'), '{}');
  mkdirSync(storyPagesDir(root), { recursive: true });
  writeFileSync(storyPagePath(root, 'x'), 'story x');
  writeFileSync(join(root, 'README.md'), 'not a page');
  writeFileSync(join(root, 'sections', 'algebra.html'), 'a section index, not a root page');

  // 1. Topics come from content/*.json, sorted, whatever is on disk.
  check('topicSlugs', JSON.stringify(topicSlugs(root)) === '["algebra","b-topic","zeta"]', JSON.stringify(topicSlugs(root)));
  check('topicPages is the served name of each topic',
    JSON.stringify(topicPages(root)) === '["algebra.html","b-topic.html","zeta.html"]', JSON.stringify(topicPages(root)));

  // 2. A topic's page is <slug>.html in the topic-pages directory, a build
  //    directory, not the root: the root holds only hand-written pages.
  check('topicPagesDir is build/pages', topicPagesDir(root) === join(root, 'build', 'pages'), topicPagesDir(root));
  check('topicPagePath', topicPagePath(root, 'zeta') === join(topicPagesDir(root), 'zeta.html'), topicPagePath(root, 'zeta'));
  check('readTopicPage', readTopicPage(root, 'algebra') === '<p>algebra</p>');

  // 3. Hand-written pages are the root *.html that are not a topic's page:
  //    no topic page, no non-HTML file, nothing from a subdirectory.
  check('handWrittenPages', JSON.stringify(handWrittenPages(root)) === '["an-essay.html","index.html","tours.html"]',
    JSON.stringify(handWrittenPages(root)));

  // 4. allPages is all three kinds, in name order, each with its path and,
  //    for a topic page or a story, its slug.
  const all = allPages(root);
  check('allPages names', JSON.stringify(all.map((p) => p.name)) ===
    '["algebra.html","an-essay.html","b-topic.html","index.html","stories/x.html","tours.html","zeta.html"]',
    JSON.stringify(all.map((p) => p.name)));
  const zeta = all.find((p) => p.name === 'zeta.html');
  check('allPages topic entry', zeta.topic === 'zeta' && zeta.path === topicPagePath(root, 'zeta'), JSON.stringify(zeta));
  const index = all.find((p) => p.name === 'index.html');
  check('allPages hand-written entry', index.topic === null && index.path === join(root, 'index.html'), JSON.stringify(index));

  const story = all.find((p) => p.name === 'stories/x.html');
  check('allPages story entry', story.story === 'x' && story.topic === null && story.path === storyPagePath(root, 'x'), JSON.stringify(story));
  check('storyPages: served name and rendered path, without the schema', JSON.stringify(storyPages(root)) ===
    JSON.stringify([{ slug: 'x', name: 'stories/x.html', path: join(root, 'build', 'stories', 'x.html'), legacyFile: 'x-story.html' }]), JSON.stringify(storyPages(root)));

  // 5. A missing rendered page is an error that names the page and the
  //    command that builds it, from both readTopicPage and allPages.
  unlinkSync(topicPagePath(root, 'b-topic'));
  const rel = relative(root, topicPagePath(root, 'b-topic'));
  for (const [name, fn] of [['readTopicPage', () => readTopicPage(root, 'b-topic')], ['allPages', () => allPages(root)]]) {
    let err = null;
    try { fn(); } catch (e) { err = e; }
    check(`${name} missing page throws`, err && err.message.includes(rel) && err.message.includes('node scripts/rebuild.mjs --build-outputs'),
      err ? err.message : 'no error');
  }
  // A missing topic page does not make it hand-written, and is still a topic.
  check('missing page is not hand-written', !handWrittenPages(root).includes('b-topic.html'));
  check('missing page is still a topic', topicSlugs(root).includes('b-topic'));
} finally {
  rmSync(root, { recursive: true, force: true });
}

if (failures.length) {
  for (const f of failures) console.error(`FAIL  ${f}`);
  console.error(`test-site-pages: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log('test-site-pages: all checks passed');
