#!/usr/bin/env node
// ABOUTME: Tests the story template (scripts/lib/story-shell.mjs) on every story, and that a story added as one JSON
// ABOUTME: file in a fixture tree is found, validated, rendered and served with no script edited.

import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'node-html-parser';
import { allPages, storiesDir, storyPagePath, storyPages, storySlugs } from './lib/site-files.mjs';
import { servedPages, startStaticServer } from './lib/static-server.mjs';
import { renderStory, renderStoryPage, renderStoryRedirect, renderStoryWithRanges, STORY_ACCENTS } from './lib/story-shell.mjs';
import { siteContext, storyProblems } from './validate-stories.mjs';

const scripts = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(scripts, '..');
const load = (slug) => JSON.parse(readFileSync(join(storiesDir(repoRoot), `${slug}.json`), 'utf8'));
const stories = storySlugs(repoRoot).map((slug) => ({ slug, doc: load(slug) }));
const text = (el) => el.textContent.replace(/\s+/g, ' ').trim();

// Reads each linked page once: its ids, for links that name a section.
const pageAt = new Map(allPages(repoRoot).map((p) => [p.name, p.path]));
const idsOf = new Map();
function hasId(page, id) {
  if (!idsOf.has(page)) idsOf.set(page, new Set([...readFileSync(pageAt.get(page) ?? join(repoRoot, page), 'utf8').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
  return idsOf.get(page).has(id);
}

for (const { slug, doc } of stories) {
  test(`${slug}: landmarks, contents, anchors and links`, () => {
    // With links as the data writes them, from the site root.
    const html = renderStory(doc, { basePath: './' });
    assert.equal(renderStory(load(slug), { basePath: './' }), html, 'a second render differs');
    const page = parse(html);
    const one = (selector) => {
      const found = page.querySelectorAll(selector);
      assert.equal(found.length, 1, `${selector}: ${found.length} on the page`);
      return found[0];
    };

    const body = one('body');
    assert.equal(body.getAttribute('data-level'), 'capstone');
    assert.equal(body.getAttribute('data-c'), doc.accent);
    assert.ok(STORY_ACCENTS.includes(doc.accent));
    one('main');
    one('nav.toc');
    assert.equal(text(one('h1')), text(parse(doc.heading)));
    assert.ok(one('aside#sidetoc-aside').getAttribute('aria-label'));
    assert.equal(page.querySelectorAll('style').length, 0, 'a story has no style sheet of its own');

    const anchors = page.querySelectorAll('nav.toc a[href^="#"]').map((a) => a.getAttribute('href').slice(1));
    assert.deepEqual(anchors, doc.sections.map((s) => s.id), 'the contents list the sections in order');
    page.querySelectorAll('main > section[id]').forEach((section, i) => {
      assert.equal(section.getAttribute('id'), doc.sections[i].id);
      assert.ok(text(section.querySelector('h2')).startsWith(`§${i + 1}. `), `section ${i + 1} is numbered`);
    });
    for (const figure of page.querySelectorAll('figure')) {
      assert.ok(figure.querySelector('svg') && text(figure.querySelector('figcaption')), 'a figure has a drawing and a caption');
    }

    for (const label of page.querySelectorAll('svg text')) assert.doesNotMatch(text(label), /\$|\\[a-z]/i, 'KaTeX cannot typeset inside a drawing');

    // Every link in the data is on the page, and leads somewhere.
    const written = JSON.stringify(doc).match(/href=\\"[^"\\]*/g).map((h) => h.slice(7));
    const rendered = page.querySelectorAll('main a[href]').map((a) => a.getAttribute('href'));
    assert.deepEqual([...rendered].sort(), written.sort(), 'the links of the page are those of its data');
    for (const href of rendered) {
      const m = href.match(/^(?:\.\/)?([^:#?]*)(?:\?[^#]*)?(?:#(.+))?$/);
      if (!m) continue;
      const [, target, id] = m;
      if (!target) assert.ok(page.getElementById(id), `${href} is not on the page`);
      else {
        assert.ok(pageAt.has(target) || existsSync(join(repoRoot, target)), `${href}: no such page`);
        if (id && target.endsWith('.html')) assert.ok(hasId(target, id), `${href}: no such section`);
      }
    }
  });
}

test('the ranges cover the page and lead back to the data', () => {
  const { doc } = stories[0];
  const { html, ranges } = renderStoryWithRanges(doc, { basePath: './' });
  let at = 0;
  for (const r of ranges) {
    assert.equal(r.start, at);
    at = r.end;
    if (r.kind === 'field') assert.equal(html.slice(r.start, r.end), doc[r.field]);
    if (r.kind === 'block' && r.block.type === 'raw') assert.equal(html.slice(r.start, r.end), r.block.html);
  }
  assert.equal(at, html.length);
});

test('a story, one directory below the site root, finds every file of the site from there', () => {
  for (const { doc } of stories) {
    const html = renderStory(doc);
    assert.doesNotMatch(html, /(?:href|src|action)="\.\//);
    assert.match(html, /<html [^>]*data-root="\.\.\/"/);
    assert.match(html, /href="\.\.\/css\/story\.css"/);
    assert.match(html, /action="\.\.\/search\.html"/);
  }
});

test('the parts for the site\'s build are the page without the script that typesets it', () => {
  for (const { doc } of stories) {
    const { head, body } = renderStoryPage(doc, { barExtra: '<i id="mark"></i>' });
    assert.doesNotMatch(head + body, /renderMathInElement|auto-render|katex\.min\.js/);
    assert.match(head, /window\.MVKatexMacros=/);
    assert.match(body, /<i id="mark"><\/i><\/div>/);
    assert.ok(renderStory(doc).includes(body.replace('<i id="mark"></i>', '')), 'the body differs from the rendered page');
  }
});

test('a story\'s old address leads to it, with and without scripts', () => {
  assert.ok(stories.some(({ doc }) => doc.legacyFile));
  for (const { slug, doc } of stories) {
    const page = parse(renderStoryRedirect(doc));
    const to = `./stories/${slug}.html`;
    assert.equal(page.querySelector('meta[http-equiv="refresh"]').getAttribute('content'), `0; url=${to}`);
    assert.equal(page.querySelector('link[rel="canonical"]').getAttribute('href'), to);
    assert.equal(page.querySelector('body a').getAttribute('href'), to);
    assert.equal(text(page.querySelector('body a')), text(parse(doc.heading)));
    let went = null;
    new Function('location', page.querySelector('script').textContent)({ search: '?a=1', hash: '#status', replace: (url) => { went = url; } });
    assert.equal(went, `${to}?a=1#status`);
  }
});

test('the validator names what is wrong', () => {
  const base = stories[0].doc;
  const site = () => ({ ...siteContext(repoRoot) });
  const problems = (change) => {
    const doc = structuredClone(base);
    change(doc);
    return storyProblems(base.slug, doc, site()).join('\n');
  };
  assert.equal(problems(() => {}), '');
  for (const field of ['title', 'byline', 'accent', 'tourId', 'relatedTopics', 'sections']) {
    assert.match(problems((d) => { delete d[field]; }), new RegExp(`required property '${field}'`));
  }
  assert.match(problems((d) => { d.sections[1].id = d.sections[0].id; }), /duplicate section id/);
  assert.match(problems((d) => { d.accent = 'red'; }), /\/accent must be equal to one of the allowed values/);
  assert.match(problems((d) => { d.tourId = 'no-such-tour'; }), /tourId "no-such-tour" is no tour/);
  assert.match(problems((d) => { d.relatedTopics.push('no-such-topic'); }), /"no-such-topic" is no topic/);
  assert.match(problems((d) => { d.slug = 'other'; }), /the file is/);
  assert.match(problems((d) => { d.legacyFile = 'index.html'; }), /already another page/);
  assert.equal(problems((d) => { delete d.legacyFile; }), '', 'only a story that has moved has one');
  assert.match(problems((d) => { d.closing = '<p><a href="#nowhere">x</a></p>'; }), /link to #nowhere/);
  assert.match(problems((d) => { d.closing = '<p id="x"></p><p id="x"></p>'; }), /duplicate id "x"/);
});

// A tree with every story of the repository and one more, for which nothing
// but its JSON file was written.
let fixture;
before(() => {
  fixture = mkdtempSync(join(tmpdir(), 'mvnb-stories-'));
  cpSync(storiesDir(repoRoot), storiesDir(fixture), { recursive: true });
  cpSync(join(repoRoot, 'tours.html'), join(fixture, 'tours.html'));
  mkdirSync(join(fixture, 'content'));
  for (const topic of new Set(stories.flatMap((s) => s.doc.relatedTopics))) cpSync(join(repoRoot, 'content', `${topic}.json`), join(fixture, 'content', `${topic}.json`));
  const added = { ...structuredClone(stories[0].doc), slug: 'one-more', title: 'One more', heading: 'One more story' };
  delete added.legacyFile;
  writeFileSync(join(storiesDir(fixture), 'one-more.json'), JSON.stringify(added));
  execFileSync('git', ['init', '-q'], { cwd: fixture });
});
after(() => rmSync(fixture, { recursive: true, force: true }));

const run = (script, ...args) => spawnSync(process.execPath, [join(scripts, script), ...args], {
  env: { ...process.env, MV_REPO_ROOT: fixture }, encoding: 'utf8',
});

test('a new story is one JSON file', async () => {
  const valid = run('validate-stories.mjs');
  assert.equal(valid.status, 0, valid.stderr);
  assert.match(valid.stdout, new RegExp(`${stories.length + 1} stories OK`));

  // Topics are rendered by build-pages too, and tested elsewhere.
  rmSync(join(fixture, 'content'), { recursive: true });
  mkdirSync(join(fixture, 'content'));
  const missing = run('build-pages.mjs', '--check');
  assert.match(missing.stderr, /one-more\.html is missing/, '--check fails on a page not rendered');
  const built = run('build-pages.mjs');
  assert.equal(built.status, 0, built.stderr);
  const again = run('build-pages.mjs', '--check');
  assert.equal(again.status, 0, again.stderr);
  assert.match(readFileSync(storyPagePath(fixture, 'one-more'), 'utf8'), /<h1>One more story<\/h1>/);

  assert.ok(storyPages(fixture).some((s) => s.name === 'stories/one-more.html'));
  assert.ok(servedPages(fixture).includes('stories/one-more.html'));
  const server = await startStaticServer(fixture);
  try {
    const res = await fetch(`${server.origin}/stories/one-more.html`);
    assert.equal(res.status, 200);
    assert.match(await res.text(), /One more story/);
  } finally {
    await server.close();
  }

  // Removed again, its page goes with it.
  rmSync(join(storiesDir(fixture), 'one-more.json'));
  assert.match(run('build-pages.mjs', '--check').stderr, /one-more\.json is gone/);
  assert.equal(run('build-pages.mjs').status, 0);
  assert.ok(!existsSync(storyPagePath(fixture, 'one-more')));
});

test('the validator fails the run on a bad story', () => {
  writeFileSync(join(storiesDir(fixture), 'broken.json'), '{"slug":"broken"}');
  const r = run('validate-stories.mjs');
  rmSync(join(storiesDir(fixture), 'broken.json'));
  assert.equal(r.status, 1);
  assert.match(r.stderr, /stories\/broken\.json: \/ must have required property 'title'/);
});
