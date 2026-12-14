#!/usr/bin/env node
// ABOUTME: Unit tests for js/topics-core.js, the logic behind topics.html: grouping by level, the filter,
// ABOUTME: progress counts and their words, and which field opens first.
//
// js/topics-core.js and js/mindmap-core.js are browser IIFEs; they are loaded
// here under a stub window, the way test-home-core.mjs does.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const load = (file, name) =>
  new Function('window', readFileSync(join(repoRoot, 'js', file), 'utf8') + `\nreturn window.${name};`)({});
const { fold } = load('mindmap-core.js', 'MVMindmapCore');
const T = load('topics-core.js', 'MVTopicsCore');

test('groupByLevel: reading order, empty groups left out, unknown level is standard', () => {
  const g = T.groupByLevel([
    { id: 'a', level: 'advanced' }, { id: 'b', level: 'prereq' }, { id: 'c' },
    { id: 'd', level: 'advanced' }, { id: 'e', level: 'standard' },
  ]);
  assert.deepEqual(g.map((x) => x.level), ['prereq', 'standard', 'advanced']);
  assert.deepEqual(g.map((x) => x.items.map((i) => i.id)), [['b'], ['c', 'e'], ['a', 'd']]);
  assert.deepEqual(T.groupByLevel([]), []);
});

test('filterTopics: every word must match; fields in page order; accents and TeX folded', () => {
  const t = (id, title, desc, tags) => ({ id, text: T.topicText(title, desc, tags, fold) });
  const fields = [
    { id: 'nt', topics: [t('galois', 'Galois theory', 'Field extensions and their symmetries', 'groups · fields'),
      t('padic', 'p-adic numbers', 'Hensel and $\\mathbb{Q}_p$', 'valuations')] },
    { id: 'ag', topics: [t('etale', 'Étale cohomology', 'Weil conjectures', 'sites · sheaves')] },
    { id: 'an', topics: [t('real', 'Real analysis', 'Limits', 'epsilon')] },
  ];
  let r = T.filterTopics(fields, 'galois', fold);
  assert.equal(r.total, 1);
  assert.deepEqual(r.fields.map((f) => [f.id, f.topics.map((x) => x.id)]), [['nt', ['galois']]]);
  r = T.filterTopics(fields, 'etale', fold);
  assert.deepEqual(r.fields.map((f) => f.id), ['ag'], 'an accent-free query finds Étale');
  r = T.filterTopics(fields, 'mathbb', fold);
  assert.equal(r.fields[0].topics[0].id, 'padic', 'TeX command words are searchable as words');
  r = T.filterTopics(fields, 'sheaves weil', fold);
  assert.equal(r.total, 1, 'words may come from different parts of the card');
  r = T.filterTopics(fields, 'galois weil', fold);
  assert.equal(r.total, 0, 'all words must match one topic');
  assert.deepEqual(r.fields, []);
  r = T.filterTopics(fields, 'i', fold);
  assert.deepEqual(r.fields.map((f) => f.id), ['nt', 'ag', 'an'], 'fields keep page order');
  assert.equal(T.filterTopics(fields, '   ', fold).total, 0, 'a blank query matches nothing');
});

test('topicProgress, fieldProgress and their words', () => {
  const done = new Set(['a1', 'a2', 'b1']);
  const m = (id) => done.has(id);
  const a = T.topicProgress(['a1', 'a2'], m);
  const b = T.topicProgress(['b1', 'b2', 'b3'], m);
  const c = T.topicProgress(['c1'], m);
  const empty = T.topicProgress([], m);
  assert.deepEqual(a, { mastered: 2, total: 2, started: true, complete: true });
  assert.deepEqual(b, { mastered: 1, total: 3, started: true, complete: false });
  assert.equal(c.started, false);
  assert.equal(empty.complete, false, 'a topic with no concepts is never complete');
  assert.equal(T.topicProgressText(a), 'Complete: all 2 concepts');
  assert.equal(T.topicProgressText(b), '1 of 3 concepts');
  assert.equal(T.topicProgressText(c), null);
  const f = T.fieldProgress([a, b, c]);
  assert.deepEqual(f, { topics: 3, started: 2, complete: 1, mastered: 3, total: 6 });
  assert.equal(T.fieldLabel('Analysis', f), 'Analysis, 3 topics, 2 started, 1 complete');
  assert.equal(T.fieldLabel('Analysis', T.fieldProgress([c])), 'Analysis, 1 topic');
});

test('latestTopic: newest v1 record wins; untimed records lose; unknown concepts ignored', () => {
  const owner = { x: 'alpha', y: 'beta', z: 'gamma' };
  const of = (id) => owner[id];
  assert.equal(T.latestTopic([['x', { v1: true, at: 5 }], ['y', { v1: true, at: 9 }]], of), 'beta');
  assert.equal(T.latestTopic([['y', { v1: true, at: 0 }], ['x', { v1: true, at: 3 }]], of), 'alpha');
  assert.equal(T.latestTopic([['y', { v1: true, at: 0 }]], of), 'beta', 'an untimed record still counts');
  assert.equal(T.latestTopic([['q', { v1: true, at: 99 }], ['z', { v1: false, at: 100 }]], of), null);
  assert.equal(T.latestTopic([], of), null);
});

test('fieldFromHash: only known ids', () => {
  const ids = ['analysis', 'algebra'];
  assert.equal(T.fieldFromHash('#analysis', ids), 'analysis');
  assert.equal(T.fieldFromHash('analysis', ids), 'analysis');
  assert.equal(T.fieldFromHash('#nope', ids), null);
  assert.equal(T.fieldFromHash('', ids), null);
});

// The live page: grouped by level, no field shows a run of more than about
// fifteen cards without a heading (rule S2 in docs/design-principles.md).
test('live corpus: every level group of every field stays near fifteen', () => {
  const levels = JSON.parse(readFileSync(join(repoRoot, 'concepts/index.json'), 'utf8')).levels;
  const sections = JSON.parse(readFileSync(join(repoRoot, 'concepts/sections.json'), 'utf8')).sections;
  for (const s of sections) {
    for (const g of T.groupByLevel(s.topics.map((id) => ({ id, level: levels[id] })))) {
      assert.ok(g.items.length <= 18, `${s.title}: ${g.items.length} ${g.level} topics in one group`);
    }
  }
});
