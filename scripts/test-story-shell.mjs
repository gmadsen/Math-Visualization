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
import { renderStory, renderStoryPage, renderStoryRedirect, renderStoryWithRanges, STORY_ACCENTS, storyConcepts } from './lib/story-shell.mjs';
import { storyIndex, storyNeighbours } from './lib/story-index.mjs';
import { parseTours } from './build-tours-data.mjs';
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
  for (const { slug, doc } of stories) {
    const html = renderStory(doc);
    assert.doesNotMatch(html, /(?:href|src|action)="\.\//);
    assert.match(html, /<html [^>]*data-root="\.\.\/"/);
    assert.match(html, /href="\.\.\/css\/story\.css"/);
    assert.match(html, /action="\.\.\/search\.html"/);
    assert.ok(html.includes(`src="../concepts/pages/${storyConcepts(slug)}.js"`), `${slug}: missing per-story concept slice`);
    assert.doesNotMatch(html, /concepts\/bundle\.js/);
  }
});

test('the parts for the site\'s build are the page without the script that typesets it', () => {
  for (const { doc } of stories) {
    const { head, body } = renderStoryPage(doc, { barExtra: '<i id="mark"></i>' });
    // A figure writes maths while the reader works with it, so a story with a widget keeps the script.
    const live = doc.sections.some((s) => s.blocks.some((b) => b.type === 'widget'));
    assert.equal(/renderMathInElement|auto-render|katex\.min\.js/.test(head + body), live);
    assert.match(head, /window\.MVKatexMacros=/);
    assert.match(body, /<i id="mark"><\/i><\/div>/);
    assert.ok(renderStory(doc).includes(body.replace('<i id="mark"></i>', '')), 'the body differs from the rendered page');
  }
});

test('a story with a widget loads what the widget needs, and no other story does', () => {
  const block = { type: 'widget', slug: 'padic-planes', params: { widgetId: 'w-t', title: 'T', hint: 'h', figure: 'places' } };
  const plain = structuredClone(stories.find(({ doc }) => doc.sections.every((s) => s.blocks.every((b) => b.type !== 'widget'))).doc);
  const needs = /js\/figures\/|css\/figure\.css|figure-fit\.js|page-helpers\.js|widget-teach\.js/;
  assert.doesNotMatch(renderStory(plain), needs);
  plain.sections[0].blocks.push(block);
  const html = renderStory(plain);
  const page = parse(html);
  assert.equal(page.querySelector('#w-t').getAttribute('data-figure-state'), 'static', 'served with its still picture');
  assert.ok(page.querySelector('#w-t svg.mv-static'));
  for (const src of ['js/figures/padic-planes.mjs', 'js/widget-teach.js', 'js/figure-fit.js', 'js/page-helpers.js']) assert.ok(page.querySelector(`script[src="../${src}"]`), src);
  assert.ok(html.indexOf('page-helpers.js') < html.indexOf('id="w-t"'));
  block.slug = 'no-such-widget';
  assert.match(storyProblems(plain.slug, plain, siteContext(repoRoot)).join(), /does not render: .*no-such-widget/);
});

test('the stories follow the order of the tours, and each links to those beside it', () => {
  const index = storyIndex(repoRoot);
  assert.equal(index.length, stories.length);
  const tours = parseTours(readFileSync(join(repoRoot, 'tours.html'), 'utf8')).map((t) => t.id);
  assert.deepEqual(index.map((s) => s.tourId), tours.filter((id) => index.some((s) => s.tourId === id)));
  assert.deepEqual(storyNeighbours(index, index[0].slug), { prev: null, next: index[1] });
  assert.deepEqual(storyNeighbours(index, index.at(-1).slug), { prev: index.at(-2), next: null });
  assert.deepEqual(storyNeighbours(index, 'no-such-story'), { prev: null, next: null });
  const page = parse(renderStory(load(index[1].slug), { neighbours: storyNeighbours(index, index[1].slug) }));
  assert.deepEqual(page.querySelectorAll('.page-steps a').map((a) => [a.getAttribute('class'), a.getAttribute('href'), text(a.querySelector('.step-title'))]),
    [['prev', index[0]], ['next', index[2]]].map(([side, s]) => [side, `../stories/${s.slug}.html`, text(parse(s.heading))]));
  assert.equal(parse(renderStory(load(index[1].slug))).querySelector('.page-steps'), null, 'only where asked for');
});

test('js/story-readiness.js can write the title of every topic a story names', () => {
  // It typesets nothing, and turns only $\infty$ into a character.
  for (const topic of new Set(stories.flatMap((s) => s.doc.relatedTopics))) {
    const { title } = JSON.parse(readFileSync(join(repoRoot, 'concepts', `${topic}.json`), 'utf8'));
    assert.doesNotMatch(title.replaceAll('$\\infty$', '∞'), /[$\\]/, topic);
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
  for (const f of ['tours.html', 'tours-data.js']) cpSync(join(repoRoot, f), join(fixture, f));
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

  // The list on tours.html, and the line under its tour (the first story's, so it comes right after it).
  const tours = () => readFileSync(join(fixture, 'tours.html'), 'utf8');
  const listed = run('build-story-index.mjs');
  assert.equal(listed.status, 1, 'the audit fails until tours.html lists the story');
  assert.match(listed.stderr, /--fix/);
  assert.equal(run('build-story-index.mjs', '--fix').status, 0);
  assert.equal(run('build-story-index.mjs').status, 0);
  const links = parse(tours()).querySelectorAll('.story-list a').map((a) => a.getAttribute('href'));
  assert.equal(links.length, stories.length + 1);
  const at = links.indexOf('./stories/one-more.html');
  assert.equal(links[at - 1], `./stories/${stories[0].slug}.html`);
  assert.match(parse(tours()).querySelector(`section#${stories[0].doc.tourId} .tour-essay`).toString(), /one-more\.html">One more story<\/a>/);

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
  // In the chain: the story before it leads on to it, and it to the one after.
  const steps = (slug) => parse(readFileSync(storyPagePath(fixture, slug), 'utf8')).querySelectorAll('.page-steps a').map((a) => a.getAttribute('href').slice(3));
  assert.equal(steps(stories[0].slug).at(-1), 'stories/one-more.html');
  assert.deepEqual(steps('one-more').map((h) => `./${h}`), [links[at - 1], links[at + 1]]);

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
  assert.equal(run('build-story-index.mjs', '--fix').status, 0);
  assert.equal(tours(), readFileSync(join(repoRoot, 'tours.html'), 'utf8'));
});

test('the validator fails the run on a bad story', () => {
  writeFileSync(join(storiesDir(fixture), 'broken.json'), '{"slug":"broken"}');
  const r = run('validate-stories.mjs');
  assert.equal(run('build-story-index.mjs').status, 0, 'a file that is not yet a story is not listed');
  rmSync(join(storiesDir(fixture), 'broken.json'));
  assert.equal(r.status, 1);
  assert.match(r.stderr, /stories\/broken\.json: \/ must have required property 'title'/);
});
