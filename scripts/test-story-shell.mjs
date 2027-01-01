#!/usr/bin/env node
// ABOUTME: Unit tests for stories/schema.json, scripts/lib/story-shell.mjs, and scripts/validate-stories.mjs:
// ABOUTME: verifies all 11 stories render deterministically with valid landmarks/sidetoc/links, and auto-discovery of a synthetic 12th story.

import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { allPages, readStoryDoc, storiesDir, storyPagePath, storyPagesDir, storySlugs } from './lib/site-files.mjs';
import { rebaseRelativeUrls, renderStoryDoc } from './lib/story-shell.mjs';
import { validateStories } from './validate-stories.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

test('all repo stories pass schema and cross-reference validation', () => {
  const errors = validateStories(repoRoot);
  assert.deepEqual(errors, [], `validateStories errors:\n${errors.join('\n')}`);
  assert.ok(storySlugs(repoRoot).length >= 11, 'expected at least 11 stories');
});

test('every repo story renders deterministically with required landmarks, sidetoc, anchors, and zero inline <style>', async () => {
  for (const slug of storySlugs(repoRoot)) {
    const doc = readStoryDoc(repoRoot, slug);
    const html1 = await renderStoryDoc(doc, { repoRoot });
    const html2 = await renderStoryDoc(doc, { repoRoot });
    assert.equal(html1, html2, `${slug}: non-deterministic render`);

    assert.match(html1, /<html lang="en" data-display="theme">/, `${slug}: data-display="theme"`);
    assert.match(html1, new RegExp(`<body data-level="capstone" data-c="${doc.accent}">`), `${slug}: data-level & data-c`);
    assert.match(html1, /<nav class="toc" aria-label="Notebook">/, `${slug}: top nav landmark`);
    assert.match(html1, /<aside class="sidetoc" id="sidetoc-aside" aria-label="Contents" data-title="/, `${slug}: sidetoc`);
    assert.match(html1, /<main>[\s\S]*<section class="hero">[\s\S]*<h1>/, `${slug}: main + hero + h1`);
    assert.doesNotMatch(html1, /<style\b/i, `${slug}: must not emit inline <style>`);
    assert.match(html1, new RegExp(`<script src="\\./changelogs/story-${slug}\\.js"><\\/script>`), `${slug}: changelog`);

    for (const sec of doc.sections) {
      assert.ok(html1.includes(`<a href="#${sec.id}">`), `${slug}: nav anchor for #${sec.id}`);
      assert.ok(html1.includes(`<section id="${sec.id}">`), `${slug}: section #${sec.id}`);
    }
    for (const comp of doc.companionTopics || []) {
      assert.ok(html1.includes(`href="./${comp.slug}.html"`), `${slug}: companion topic link ${comp.slug}`);
    }
    if (doc.tourId) {
      assert.ok(html1.includes(`href="./tours.html#${doc.tourId}"`), `${slug}: guided tour link #${doc.tourId}`);
    }
  }
});

test('basePath="../" rebases relative assets and internal links for /stories/<slug>.html', async () => {
  const doc = readStoryDoc(repoRoot, 'bsd');
  const html = await renderStoryDoc(doc, { repoRoot, basePath: '../', katexRuntime: false });
  assert.match(html, /href="\.\.\/css\/story\.css"/);
  assert.match(html, /href="\.\.\/index\.html"/);
  assert.match(html, /href="\.\.\/bsd\.html"/);
  assert.match(html, /href="\.\.\/tours\.html#bsd-road"/);
  assert.doesNotMatch(html, /auto-render\.min\.js/);
  assert.doesNotMatch(html, /setTimeout\(renderAll/);
  assert.equal(rebaseRelativeUrls('<a href="./foo.html">x</a><img src="./a.svg">', '../'),
    '<a href="../foo.html">x</a><img src="../a.svg">');
});

test('adding a synthetic 12th story in a fixture repo is auto-discovered, validated, and rendered without editing scripts', async () => {
  const root = mkdtempSync(join(tmpdir(), 'mvnb-story-fixture-'));
  try {
    mkdirSync(join(root, 'content'), { recursive: true });
    mkdirSync(storiesDir(root), { recursive: true });
    mkdirSync(storyPagesDir(root), { recursive: true });
    mkdirSync(join(root, 'build', 'pages'), { recursive: true });

    // Minimal topic + tours + schema
    writeFileSync(join(root, 'content', 'sample-topic.json'), '{}');
    writeFileSync(join(root, 'build', 'pages', 'sample-topic.html'), '<html></html>');
    writeFileSync(join(root, 'index.html'), '<html></html>');
    writeFileSync(
      join(root, 'tours.html'),
      '<section class="tour" id="sample-tour"><h2>Sample Tour</h2><span class="stop-title"><a href="./sample-topic.html">Sample</a></span></section>',
    );
    copyFileSync(join(repoRoot, 'stories', 'schema.json'), join(storiesDir(root), 'schema.json'));

    // Copy all 11 real stories + add a synthetic 12th story
    for (const slug of storySlugs(repoRoot)) {
      const doc = readStoryDoc(repoRoot, slug);
      // Point related/companion topics & tour to fixture's sample-topic/sample-tour so fixture validates cleanly
      const adapted = {
        ...doc,
        tourId: 'sample-tour',
        relatedTopics: ['sample-topic'],
        ...(doc.companionTopics ? { companionTopics: [{ slug: 'sample-topic', label: 'Sample' }] } : {}),
      };
      writeFileSync(join(storiesDir(root), `${slug}.json`), JSON.stringify(adapted));
      writeFileSync(storyPagePath(root, slug), await renderStoryDoc(adapted, { repoRoot: root }));
    }

    const synthetic = {
      slug: 'synthetic-twelfth',
      legacyFile: 'capstone-synthetic-twelfth-story.html',
      title: 'Synthetic twelfth story',
      heading: 'A synthetic twelfth story',
      byline: 'Test fixture',
      subtitle: 'Auto-discovery test for stories/*.json.',
      accent: 'cyan',
      sidetocTitle: 'Synthetic twelfth',
      tourId: 'sample-tour',
      companionTopics: [{ slug: 'sample-topic', label: 'Sample topic' }],
      relatedTopics: ['sample-topic'],
      sections: [
        {
          id: 'opening',
          navLabel: 'Opening',
          heading: '<span class="num">§1.</span> Opening',
          blocks: [{ type: 'raw', html: '<p>See <a href="./sample-topic.html">sample topic</a>.</p>' }],
        },
      ],
    };
    writeFileSync(join(storiesDir(root), 'synthetic-twelfth.json'), JSON.stringify(synthetic));
    const rendered = await renderStoryDoc(synthetic, { repoRoot: root });
    writeFileSync(storyPagePath(root, 'synthetic-twelfth'), rendered);

    assert.equal(storySlugs(root).length, storySlugs(repoRoot).length + 1);
    assert.ok(storySlugs(root).includes('synthetic-twelfth'));
    assert.deepEqual(validateStories(root), []);

    const pages = allPages(root);
    const entry = pages.find((p) => p.story === 'synthetic-twelfth');
    assert.ok(entry, 'synthetic-twelfth discovered by allPages');
    assert.equal(entry.name, 'capstone-synthetic-twelfth-story.html');
    assert.ok(readFileSync(entry.path, 'utf8').includes('A synthetic twelfth story'));

    // Validation catches bad tourId, unknown relatedTopics, duplicate section IDs, and inline <style>
    const broken = {
      ...synthetic,
      slug: 'broken-story',
      legacyFile: 'capstone-broken-story.html',
      tourId: 'nonexistent-tour',
      relatedTopics: ['no-such-topic'],
      sections: [
        { id: 'dup', navLabel: 'One', heading: 'One', blocks: [{ type: 'raw', html: '<style>body{}</style><p>hi</p>' }] },
        { id: 'dup', navLabel: 'Two', heading: 'Two', blocks: [{ type: 'raw', html: '<p>hi</p>' }] },
      ],
    };
    writeFileSync(join(storiesDir(root), 'broken-story.json'), JSON.stringify(broken));
    const errs = validateStories(root);
    assert.ok(errs.some((e) => e.includes('nonexistent-tour')), 'catches bad tourId');
    assert.ok(errs.some((e) => e.includes('no-such-topic')), 'catches bad relatedTopics');
    assert.ok(errs.some((e) => e.includes('duplicate section id')), 'catches duplicate section id');
    assert.ok(errs.some((e) => e.includes('inline <style>')), 'catches inline <style>');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
