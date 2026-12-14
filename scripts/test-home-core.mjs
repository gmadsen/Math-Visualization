#!/usr/bin/env node
// ABOUTME: Unit tests for the home page's logic: the titles-index builder (scripts/lib/home-index.mjs)
// ABOUTME: and js/home-core.js — typeahead ranking, next steps from mastery, and the lucky pick.
//
// js/home-core.js and js/mindmap-core.js are browser IIFEs; they are loaded
// here under a stub window, the way test-mindmap-core.mjs does. Ranking is
// also checked against the live index, so a change that buries an obvious
// hit ("Yoneda", "Riemann surfaces") fails here.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildHomeIndex, homeIndexScript } from './lib/home-index.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const load = (file, name) =>
  new Function('window', readFileSync(join(repoRoot, 'js', file), 'utf8') + `\nreturn window.${name};`)({});
const core = load('mindmap-core.js', 'MVMindmapCore');
const H = load('home-core.js', 'MVHomeCore');

const SECTIONS = [
  { title: 'Analysis', color: 'p', topics: ['real-analysis', 'complex-analysis'] },
  { title: 'Geometry & topology', color: 'v', topics: ['riemann-surfaces', 'not-registered'] },
];
const DOCS = {
  'real-analysis': { title: 'Real analysis', concepts: [
    { id: 'ra-limits', title: 'Limits', anchor: 'limits' },
    { id: 'ra-zeta', title: 'The $\\zeta$ function', anchor: 'zeta' },
    { id: 'ra-noanchor', title: 'No anchor' },
  ] },
  'complex-analysis': { title: 'Complex analysis', page: 'complex-analysis.html', concepts: [
    { id: 'ca-riemann', title: 'Riemann mapping theorem', anchor: 'rmt' },
  ] },
  'riemann-surfaces': { title: 'Riemann surfaces', concepts: [
    { id: 'rs-def', title: 'Riemann surfaces', anchor: 'def' },
  ] },
};

test('buildHomeIndex: sections, topics by section, concepts with anchors, lucky by page', () => {
  const idx = buildHomeIndex({ sections: SECTIONS, topicDocs: DOCS,
    lucky: [{ topic: 'complex-analysis', widget: 'w-res' }, { topic: 'gone', widget: 'w-x' }] });
  assert.deepEqual(idx.sections, [['Analysis', 'p'], ['Geometry & topology', 'v']]);
  assert.deepEqual(idx.topics, [
    ['real-analysis', 'Real analysis', 0], ['complex-analysis', 'Complex analysis', 0], ['riemann-surfaces', 'Riemann surfaces', 1],
  ]);
  // The concept without an anchor has nowhere to link to and is dropped.
  assert.deepEqual(idx.concepts, [
    ['Limits', 0, 'limits'], ['The $\\zeta$ function', 0, 'zeta'], ['Riemann mapping theorem', 1, 'rmt'], ['Riemann surfaces', 2, 'def'],
  ]);
  // An entry for an unregistered topic is skipped (validate-meta-pages reports it).
  assert.deepEqual(idx.lucky, [['complex-analysis', 'w-res']]);
  assert.match(homeIndexScript(idx), /^\/\/ Auto-generated[^\n]*\nwindow\.__MV_HOME_INDEX = \{.*\};\n$/s);
});

const SMALL = H.prepare(buildHomeIndex({ sections: SECTIONS, topicDocs: DOCS, lucky: [] }), core);

test('prepare: display titles are readable text, links carry page and anchor', () => {
  const zeta = SMALL.concepts.find((c) => c.href.endsWith('#zeta'));
  assert.equal(zeta.title, 'The ζ function');
  assert.equal(zeta.topicTitle, 'Real analysis');
  assert.equal(zeta.href, './real-analysis.html#zeta');
  assert.equal(SMALL.topics[2].topicTitle, 'Geometry & topology');
  assert.equal(SMALL.topics[2].color, 'v');
});

test('search: topics before concepts; TeX matched by its command name', () => {
  const r = H.search(SMALL, 'riemann', core, 8);
  assert.deepEqual(r.topics.map((t) => t.title), ['Riemann surfaces']);
  assert.deepEqual(r.concepts.map((c) => c.title), ['Riemann surfaces', 'Riemann mapping theorem']);
  assert.deepEqual(H.search(SMALL, 'zeta', core).concepts.map((c) => c.href), ['./real-analysis.html#zeta']);
  assert.equal(H.search(SMALL, '   ', core).total, 0);
});

test('search: at most `limit` rows; topics capped at three while concepts wait', () => {
  const many = {
    topics: Array.from({ length: 6 }, (_, i) => ({ title: `Group ${i}`, topicTitle: 'Algebra', id: `g${i}` })),
    concepts: Array.from({ length: 10 }, (_, i) => ({ title: `Group law ${i}`, topicTitle: 'Algebra', id: '' })),
  };
  const r = H.search(many, 'group', core, 8);
  assert.equal(r.topics.length, 3);
  assert.equal(r.concepts.length, 5);
  // With no concept matches, topics take every row.
  const onlyTopics = H.search({ topics: many.topics, concepts: [] }, 'group', core, 8);
  assert.equal(onlyTopics.topics.length, 6);
});

test('search against the live index finds the obvious hits first', () => {
  const live = H.prepare(new Function('window', readFileSync(join(repoRoot, 'home-index.js'), 'utf8') +
    '\nreturn window.__MV_HOME_INDEX;')({}), core);
  assert.equal(H.search(live, 'yoneda', core).concepts[0].href.split('#')[0], './category-theory.html');
  assert.equal(H.search(live, 'riemann surfaces', core).topics[0].href, './riemann-surfaces.html');
  assert.equal(H.search(live, 'galois', core).topics[0].href, './galois.html');
  for (const it of [...live.topics, ...live.concepts]) {
    assert.ok(!/\$|\\[a-zA-Z]/.test(it.title), `raw TeX left in display title: ${it.title}`);
  }
});

test('nextSteps: started topics first, one step per topic, prerequisites respected', () => {
  const topics = {
    alg: { title: 'Algebra', concepts: [
      { id: 'a1', prereqs: [] }, { id: 'a2', prereqs: ['a1'] }, { id: 'a3', prereqs: ['a2'] },
    ] },
    gal: { title: 'Galois', concepts: [
      { id: 'g1', prereqs: ['alg:a2'] }, { id: 'g2', prereqs: ['g1'] },
    ] },
    top: { title: 'Topology', concepts: [{ id: 't1', prereqs: [] }] },
    rep: { title: 'Representations', concepts: [{ id: 'r1', prereqs: ['a3'] }] },
  };
  const mastered = new Set(['a1', 'a2']);
  const steps = H.nextSteps(topics, (id) => mastered.has(id), 3);
  // Algebra is started; Galois is unlocked by a2 (written "alg:a2"); Topology's
  // root concept is open to anyone and Representations still needs a3.
  assert.deepEqual(steps.map((s) => [s.topicId, s.concept.id, s.mastered, s.total]), [['alg', 'a3', 2, 3], ['gal', 'g1', 0, 2]]);
  assert.equal(steps[0].page, 'alg.html');
  assert.deepEqual(H.nextSteps(topics, () => false, 3), []);
  assert.equal(H.nextSteps(topics, () => true, 3).length, 0);
});

test('pickLucky never repeats the last pick when there is a choice', () => {
  const list = [['a', 'w1'], ['b', 'w2'], ['c', 'w3']];
  for (const r of [0, 0.34, 0.67, 0.999]) assert.notEqual(H.luckyKey(H.pickLucky(list, 'b#w2', () => r)), 'b#w2');
  assert.deepEqual(H.pickLucky(list, null, () => 0), ['a', 'w1']);
  assert.deepEqual(H.pickLucky(list, null, () => 0.9999), ['c', 'w3']);
  assert.deepEqual(H.pickLucky([['a', 'w1']], 'a#w1', () => 0.5), ['a', 'w1']);
  assert.equal(H.pickLucky([], null, () => 0), null);
});
