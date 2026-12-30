#!/usr/bin/env node
// ABOUTME: Unit tests for lib/subjects.mjs: unknown and missing subject codes, topics per class and area, and areas
// ABOUTME: without a topic.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { coverage, subjectErrors } from './lib/subjects.mjs';

const doc = (topics) => ({ notSubjects: ['00'], classes: { '00': { title: 'General' }, 11: { title: 'Numbers', areas: { A: 'elementary', F: 'forms' } }, '05': { title: 'Counting', areas: { C: 'graphs' } }, 76: { title: 'Fluids' } }, topics });

test('good codes pass; missing, unknown, double and half codes are named', () => {
  assert.deepEqual(subjectErrors(doc({ a: ['11A', '76'], b: ['05C'] }), ['a', 'b']), []);
  for (const [codes, says] of [[['11B'], 'unknown'], [['11'], 'unknown'], [['76A'], 'unknown'], [['00'], 'unknown'], [['99A'], 'unknown'], [['constructor'], 'unknown'], [[7], 'unknown'], [[], 'at least one'], [['11A', '11A'], 'twice']]) {
    const e = subjectErrors(doc({ a: codes }), ['a']);
    assert.ok(e.length === 1 && e[0].includes(says), `${JSON.stringify(codes)}: ${e}`);
  }
  assert.match(subjectErrors(doc({}), ['a'])[0], /no subject codes/);
  assert.match(subjectErrors(doc({ b: ['76'] }), [])[0], /not a registered topic/);
  assert.equal(subjectErrors({}, []).length, 1);
});

test('a topic counts once per class, classes come in order, and areas without a topic are kept', () => {
  const all = coverage(doc({ a: ['11A', '11F'], b: ['11F'] }));
  assert.deepEqual(all.map((c) => [c.code, c.topics.length]), [['05', 0], ['11', 2], ['76', 0]]);
  assert.deepEqual(all[1].areas.map((x) => x.topics), [['a'], ['a', 'b']]);
  assert.deepEqual(all[0].areas, [{ code: '05C', title: 'graphs', topics: [] }]);
});
