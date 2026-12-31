#!/usr/bin/env node
// ABOUTME: Unit tests for the home page's logic: the titles-index builder (scripts/lib/home-index.mjs)
// ABOUTME: and js/home-core.js — typeahead ranking, next steps from mastery, and the lucky pick — and index.html's Continue.
//
// js/home-core.js and js/mindmap-core.js are browser IIFEs; they are loaded
// here under a stub window, the way test-mindmap-core.mjs does. Ranking is
// also checked against the live index, so a change that buries an obvious
// hit ("Yoneda", "Riemann surfaces") fails here.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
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

// index.html itself in jsdom, its scripts run by hand, over a store holding
// `progress`. Returns the Continue links ([title, href]; null when hidden),
// how many times the saved record was read, and which scripts were asked for.
const { JSDOM } = await import(pathToFileURL(join(repoRoot, 'scripts/node_modules/jsdom/lib/api.js')).href);
const HOME = readFileSync(join(repoRoot, 'index.html'), 'utf8');
const HOME_INLINE = [...HOME.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((s) => s.includes('showContinue'));
function homeContinue(progress, topics) {
  const w = new JSDOM(HOME.replace(/<script[\s\S]*?<\/script>/g, ''), { url: 'http://localhost/index.html', runScripts: 'outside-only' }).window;
  w.localStorage.setItem('mvnb.progress.v1', JSON.stringify(progress));
  let reads = 0;
  const getItem = w.Storage.prototype.getItem;
  w.Storage.prototype.getItem = function (k) { if (k === 'mvnb.progress.v1') reads++; return getItem.call(this, k); };
  for (const f of ['progress.js', 'mindmap-core.js', 'home-core.js']) w.eval(readFileSync(join(repoRoot, 'js', f), 'utf8'));
  w.eval(HOME_INLINE);
  w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
  const asked = [...w.document.querySelectorAll('head script')];
  w.__MVConcepts = { topics };
  for (const s of asked) s.onload();
  const box = w.document.getElementById('continue');
  return { reads, asked: asked.map((s) => s.getAttribute('src')),
    links: box.hidden ? null : [...box.querySelectorAll('.steps a')].map((a) => [a.textContent, a.getAttribute('href')]) };
}

test("the home page's Continue reads the saved record once, however long the history, and suggests the same steps", () => {
  const chain = (t, n, first = []) => ({ title: t, page: t + '.html', concepts: Array.from({ length: n }, (_, i) =>
    ({ id: `${t}${i}`, title: `${t} ${i}`, anchor: `s${i}`, prereqs: i ? [`${t}${i - 1}`] : first })) });
  // `a` is started, `b` is unlocked by a0, `c` waits for a concept not yet mastered.
  const topics = { b: chain('b', 5, ['a:a0']), a: chain('a', 1500), c: chain('c', 5, ['a1499']) };
  for (const n of [1, 50, 500]) {
    const progress = Object.fromEntries(Array.from({ length: n }, (_, i) => [`a${i}`, { v1: true, hard: false, expert: false, at: i }]));
    const got = homeContinue(progress, topics);
    assert.deepEqual(got.links, [[`a ${n}`, `./a.html#s${n}`], ['b 0', './b.html#s0']]);
    assert.equal(got.reads, 1, `${n} saved records`);
  }
});

test('with nothing mastered, Continue stays hidden and the concept graph is not loaded', () => {
  for (const progress of [{}, { a0: { v1: false, hard: false, expert: false } }]) {
    assert.deepEqual(homeContinue(progress, {}), { reads: 1, asked: [], links: null });
  }
});
