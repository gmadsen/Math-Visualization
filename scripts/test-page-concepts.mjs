#!/usr/bin/env node
// ABOUTME: Unit tests for scripts/lib/page-concepts.mjs, plus full-corpus checks that every topic's lineage
// ABOUTME: and every story's readiness row and inline concept links match between its slice and concepts/bundle.js.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { graphWithoutBlurbs, linkedConceptIds, pageConcepts, pageMigrations, storyPageConcepts } from './lib/page-concepts.mjs';
import { storiesDir, storySlugs } from './lib/site-files.mjs';
import { storyConcepts } from './lib/story-shell.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (...p) => readFileSync(join(repoRoot, ...p), 'utf8');

const c = (id, ...prereqs) => ({ id, title: id.toUpperCase(), anchor: `s-${id}`, prereqs, blurb: 'left out' });
const topics = {
  far: { topic: 'far', title: 'Far', page: 'far.html', concepts: [c('f1'), c('f2', 'f1')] },
  base: { topic: 'base', title: 'Base', page: 'base.html', concepts: [c('b1', 'f2'), c('b2')] },
  mine: { topic: 'mine', title: 'Mine', page: 'mine.html', concepts: [c('m1', 'b1'), c('m2', 'm1')] },
  next: { topic: 'next', title: 'Next', page: 'next.html', concepts: [c('n1', 'm2', 'b2'), c('n2', 'n1')] },
};
const order = ['far', 'base', 'mine', 'next'];

test('a page gets its concepts, what they need and what needs them, and nothing further', () => {
  const got = pageConcepts(topics, order, 'mine');
  assert.deepEqual(got.index.topics, ['base', 'mine', 'next']);
  const ids = Object.values(got.topics).flatMap((t) => t.concepts.map((x) => x.id));
  assert.deepEqual(ids, ['b1', 'm1', 'm2', 'n1']);
  // Prerequisites stay whole: "ready" and "just unlocked" are judged on all of them.
  assert.deepEqual(got.topics.next.concepts[0], { id: 'n1', title: 'N1', anchor: 's-n1', prereqs: ['m2', 'b2'] });
});

test('concepts the prose links to come too', () => {
  const linked = linkedConceptIds(JSON.stringify({ html: '<a class="x" data-concept-id="f2" href="#">f</a>' }));
  assert.deepEqual([...linked], ['f2']);
  assert.deepEqual(pageConcepts(topics, order, 'mine', linked).topics.far.concepts.map((x) => x.id), ['f2']);
});

test('every topic page draws the same lineage from its own file as from the whole graph', async () => {
  const lineage = read('js', 'topic-lineage.js');
  const whole = read('concepts', 'bundle.js');
  const slugs = JSON.parse(read('concepts', 'index.json')).topics;
  const graph = {};
  new Function('window', whole)(graph);
  const dom = new JSDOM('<div id="mv-lineage-mount"></div>', { runScripts: 'outside-only', url: 'https://mv.test/x.html' });
  const { window } = dom;
  // Until the document is ready the script only waits, and draws nothing.
  if (window.document.readyState !== 'complete') await new Promise((done) => window.addEventListener('load', done));
  const draw = (slug, concepts) => {
    dom.reconfigure({ url: `https://mv.test/${slug}.html` });
    const mount = window.document.getElementById('mv-lineage-mount');
    mount.innerHTML = '';
    window.__MVConcepts = concepts;
    window.eval(lineage);
    return mount.innerHTML;
  };
  let drawn = 0;
  for (const slug of slugs) {
    const own = {};
    new Function('window', read('concepts', 'pages', `${slug}.js`))(own);
    const want = draw(slug, graph.__MVConcepts);
    if (want) drawn++;
    assert.equal(draw(slug, own.__MVConcepts), want, `${slug}: lineage differs`);
    const known = new Set(Object.values(own.__MVConcepts.topics).flatMap((t) => t.concepts.map((x) => x.id)));
    for (const id of linkedConceptIds(read('content', `${slug}.json`))) assert.ok(known.has(id), `${slug}: linked concept ${id} missing`);
  }
  assert.ok(drawn > slugs.length / 2, `only ${drawn} pages drew a lineage; the comparison compared nothing`);
});

test('the graph is written without blurbs, and its two files together give back every concept', () => {
  const { graph, blurbs } = graphWithoutBlurbs(topics);
  assert.deepEqual(graph.far.concepts[1], { id: 'f2', title: 'F2', anchor: 's-f2', prereqs: ['f1'] });
  assert.equal(topics.far.concepts[1].blurb, 'left out', 'the source is not changed');
  assert.equal(blurbs.f2, 'left out');
  const window = {};
  new Function('window', read('concepts', 'bundle.js'))(window);
  const built = window.__MVConcepts;
  for (const t of Object.values(built.topics)) for (const x of t.concepts) assert.ok(!('blurb' in x), `${x.id}: blurb in bundle.js`);
  new Function('window', read('concepts', 'blurbs.js'))(window);
  for (const slug of built.index.topics) {
    assert.deepEqual(built.topics[slug].concepts, JSON.parse(read('concepts', `${slug}.json`)).concepts.map((x) => ({ ...x, blurb: x.blurb || '' })), slug);
  }
});

test('the pages that show a concept\'s blurb load the blurbs after the graph', () => {
  for (const page of ['pathway.html', 'mindmap.html']) {
    const html = read(page);
    const at = ['bundle', 'blurbs'].map((f) => html.search(new RegExp(`<script[^>]*concepts/${f}\\.js`)));
    assert.ok(at[0] > 0 && at[1] > at[0], page);
  }
});

test('a story slice keeps all concepts of relatedTopics and inline-linked concepts, and nothing further', () => {
  const got = storyPageConcepts(topics, order, ['mine'], new Set(['f2', 'n1']));
  assert.deepEqual(got.index.topics, ['far', 'mine', 'next']);
  assert.deepEqual(got.topics.far.concepts, [{ id: 'f2', title: 'F2', anchor: 's-f2', prereqs: ['f1'] }]);
  assert.deepEqual(got.topics.mine.concepts.map((x) => x.id), ['m1', 'm2']);
  assert.deepEqual(got.topics.next.concepts, [{ id: 'n1', title: 'N1', anchor: 's-n1', prereqs: ['m2', 'b2'] }]);
  assert.equal(got.topics.base, undefined);
});

test('every story renders identical readiness and inline concept metadata from its slice as from the whole graph', async () => {
  const progressJs = read('js', 'progress.js');
  const readinessJs = read('js', 'story-readiness.js');
  const whole = read('concepts', 'bundle.js');
  const graph = {};
  new Function('window', whole)(graph);
  const wholeById = new Map();
  for (const t of Object.values(graph.__MVConcepts.topics)) {
    for (const c of t.concepts) wholeById.set(c.id, c);
  }

  const dom = new JSDOM('<!doctype html><html data-root="../"><body><p class="ctx-row story-readiness" hidden></p></body></html>', {
    runScripts: 'outside-only',
    url: 'https://mv.test/stories/test.html',
  });
  const { window } = dom;
  if (window.document.readyState !== 'complete') await new Promise((done) => window.addEventListener('load', done));
  window.eval(progressJs);

  const renderReadiness = (relatedTopics, concepts, masteredIds) => {
    window.localStorage.clear();
    if (masteredIds.length) {
      const stored = {};
      for (const id of masteredIds) stored[id] = { v1: true, at: 1 };
      window.localStorage.setItem('mvnb.progress.v1', JSON.stringify(stored));
    }
    const row = window.document.querySelector('.story-readiness');
    row.dataset.topics = relatedTopics.join(' ');
    row.hidden = true;
    row.textContent = '';
    window.__MVConcepts = concepts;
    window.eval(readinessJs);
    return { hidden: row.hidden, html: row.innerHTML };
  };

  const slugs = storySlugs(repoRoot);
  assert.ok(slugs.length > 0, 'expected at least one story');
  for (const slug of slugs) {
    const raw = readFileSync(join(storiesDir(repoRoot), `${slug}.json`), 'utf8');
    const doc = JSON.parse(raw);
    const slice = {};
    new Function('window', read('concepts', 'pages', `${storyConcepts(slug)}.js`))(slice);

    const firstTopic = graph.__MVConcepts.topics[doc.relatedTopics[0]];
    const secondTopic = graph.__MVConcepts.topics[doc.relatedTopics[1]];
    const partial = [
      ...(firstTopic?.concepts || []).map((c) => c.id),
      ...(secondTopic?.concepts || []).slice(1).map((c) => c.id),
    ];
    const allIds = doc.relatedTopics.flatMap((t) => (graph.__MVConcepts.topics[t]?.concepts || []).map((c) => c.id));

    for (const [label, mastered] of [['empty', []], ['partial', partial], ['full', allIds]]) {
      const want = renderReadiness(doc.relatedTopics, graph.__MVConcepts, mastered);
      const got = renderReadiness(doc.relatedTopics, slice.__MVConcepts, mastered);
      assert.deepEqual(got, want, `${slug} (${label}): readiness differs from whole graph`);
    }

    const sliceById = new Map();
    for (const t of Object.values(slice.__MVConcepts.topics)) {
      for (const c of t.concepts) sliceById.set(c.id, c);
    }
    for (const id of linkedConceptIds(raw)) {
      assert.ok(sliceById.has(id), `${slug}: linked concept ${id} missing from slice`);
      const full = wholeById.get(id);
      if (full) {
        assert.equal(sliceById.get(id).title, full.title, `${slug}: title mismatch for ${id}`);
        assert.deepEqual(sliceById.get(id).prereqs, full.prereqs, `${slug}: prereqs mismatch for ${id}`);
      }
    }
  }
});

test('pageMigrations includes concept migrations for external prerequisite IDs referenced by a slice', async () => {
  // Story slice includes `mine` (m1 requires b1) and inline-linked `f2` (requires f1) and `n1` (requires m2, b2);
  // neither `f1`, `b1`, nor `b2` is present as a concept in the slice itself.
  const slice = storyPageConcepts(topics, order, ['mine'], new Set(['f2', 'n1']));
  const mig = pageMigrations(slice, 'stories/demo.html', {
    pages: {},
    fragments: {},
    concepts: {
      'f1-old': 'f1',
      'b1-old': 'b1',
      'b2-old': 'b2',
      'unrelated-old': 'unrelated',
    },
  });
  assert.deepEqual(mig, {
    concepts: {
      'f1-old': 'f1',
      'b1-old': 'b1',
      'b2-old': 'b2',
    },
  });

  // Verify end-to-end with js/progress.js: stored mastery under `f1-old` migrates to `f1`
  // so MVProgress.stateOf('f2') reports `ready` rather than `locked`.
  const progressJs = read('js', 'progress.js');
  const dom = new JSDOM('<!doctype html><html><body></body></html>', {
    runScripts: 'outside-only',
    url: 'https://mv.test/stories/demo.html',
  });
  const { window } = dom;
  if (window.document.readyState !== 'complete') await new Promise((done) => window.addEventListener('load', done));
  window.localStorage.setItem('mvnb.progress.v1', JSON.stringify({ 'f1-old': { v1: true, at: 1 } }));
  window.__MVConcepts = { ...slice, migrations: mig };
  window.eval(progressJs);
  const byId = new Map();
  for (const t of Object.values(slice.topics)) for (const c of t.concepts) byId.set(c.id, c);
  assert.equal(window.MVProgress.stateOf('f2', byId).state, 'ready');

  // Conflicting fragment aliases collapsing onto the same canonical page#hash must throw
  assert.throws(
    () => pageMigrations(slice, 'mine.html', {
      pages: { 'old-mine.html': 'mine.html' },
      fragments: {
        'old-mine.html#old': 'mine.html#s-m2',
        'mine.html#old': '#s-m1',
      },
      concepts: {},
    }),
    /conflicting fragment migration for "mine\.html#old"/,
  );
});
