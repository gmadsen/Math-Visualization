#!/usr/bin/env node
// ABOUTME: Unit tests for scripts/lib/page-concepts.mjs, and a check that every topic page's own "Builds on" /
// ABOUTME: "Leads to" lines come out the same from its concepts/pages/<topic>.js as from the whole concept graph.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { linkedConceptIds, pageConcepts } from './lib/page-concepts.mjs';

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
