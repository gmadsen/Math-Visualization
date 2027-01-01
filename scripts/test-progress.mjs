#!/usr/bin/env node
// Unit tests for js/progress.js — the mastery store that backs every
// progress ring, pathway node, and meta-page badge in the notebook.
//
// The module is browser code (an IIFE that assigns window.MVProgress), so we
// load it under a localStorage + window stub and exercise the public API.
// The focus is the compatibility surface — coerce()'s handling of every
// historical storage shape — and masteredSet() (PR #520), which six meta
// pages depend on being byte-identical to the hand-rolled loops it replaced.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = readFileSync(join(repoRoot, 'js', 'progress.js'), 'utf8');

// Fresh MVProgress over an in-memory localStorage seeded with `store`.
function load(store) {
  let raw = JSON.stringify(store);
  const localStorage = {
    getItem: (k) => (k === 'mvnb.progress.v1' ? raw : null),
    setItem: (k, v) => { if (k === 'mvnb.progress.v1') raw = v; },
    removeItem: (k) => { if (k === 'mvnb.progress.v1') raw = null; },
  };
  const win = { localStorage };
  const fn = new Function('window', 'localStorage', SRC + '\nreturn window.MVProgress;');
  return fn(win, localStorage);
}

// Every historical storage shape, with its canonical v1/hard/expert truth.
const SHAPES = {
  legacyTrue:     [true,                         { v1: true,  hard: false, expert: false }],
  legacyAt:       [{ at: 123 },                  { v1: true,  hard: false, expert: false }],
  emptyObject:    [{},                           { v1: true,  hard: false, expert: false }], // no tier keys → legacy
  v1True:         [{ v1: true },                 { v1: true,  hard: false, expert: false }],
  v1False:        [{ v1: false },                { v1: false, hard: false, expert: false }],
  hardOnly:       [{ hard: true },               { v1: false, hard: true,  expert: false }], // no v1 key → v1 false
  tieredFull:     [{ v1: true, hard: true, expert: true }, { v1: true, hard: true, expert: true }],
  falseVal:       [false,                        { v1: false, hard: false, expert: false }],
};

test('masteredSet(v1) matches per-shape v1 truth', () => {
  const store = {};
  for (const [name, [raw]] of Object.entries(SHAPES)) store[name] = raw;
  const set = load(store).masteredSet('v1');
  for (const [name, [, truth]] of Object.entries(SHAPES)) {
    assert.equal(set.has(name), truth.v1, `${name} v1`);
  }
});

test('masteredSet(hard) and (expert) filter by tier', () => {
  const store = {};
  for (const [name, [raw]] of Object.entries(SHAPES)) store[name] = raw;
  const mv = load(store);
  const hard = mv.masteredSet('hard');
  const expert = mv.masteredSet('expert');
  for (const [name, [, truth]] of Object.entries(SHAPES)) {
    assert.equal(hard.has(name), truth.hard, `${name} hard`);
    assert.equal(expert.has(name), truth.expert, `${name} expert`);
  }
});

test("masteredSet() defaults to v1 and returns a real Set", () => {
  const mv = load({ a: true, b: { v1: false } });
  const s = mv.masteredSet();
  assert.ok(s instanceof Set);
  assert.deepEqual([...s], ['a']);
});

test('masteredSet is empty on an empty store', () => {
  assert.equal(load({}).masteredSet('v1').size, 0);
});

test('masteredSet agrees with isMastered per id (the equivalence callers rely on)', () => {
  const store = {};
  for (const [name, [raw]] of Object.entries(SHAPES)) store[name] = raw;
  const mv = load(store);
  const set = mv.masteredSet('v1');
  for (const name of Object.keys(SHAPES)) {
    assert.equal(set.has(name), mv.isMastered(name, 'v1'), `${name} set-vs-isMastered`);
  }
});

// What the store holds for `id`, as stored (undefined when absent).
const stored = (mv, id) => mv.load()[id];

test('undoing a change puts back the exact record, whatever its shape, and nothing else', () => {
  const befores = [undefined, true, { at: 5 }, { v1: true, hard: false, expert: false, at: 5 },
    { v1: true, hard: true, expert: false, at: 5 }, { v1: true, hard: true, expert: true, at: 5 }];
  for (const before of befores) {
    for (const value of [true, false]) {
      const mv = load(before === undefined ? { other: { v1: true, at: 1 } } : { c: before, other: { v1: true, at: 1 } });
      const undo = mv.setMastered('c', 'v1', value);
      assert.equal(mv.isMastered('c', 'v1'), value);
      mv.setMastered('later', 'hard', true);
      const later = stored(mv, 'later');
      assert.equal(undo(), true);
      assert.deepEqual(stored(mv, 'c'), before);
      assert.equal('c' in mv.load(), before !== undefined);
      assert.deepEqual(stored(mv, 'other'), { v1: true, at: 1 });
      assert.deepEqual(stored(mv, 'later'), later);
    }
  }
});

test('undo leaves a record that has changed since', () => {
  const mv = load({ c: { v1: true, hard: true, expert: true, at: 5 } });
  const undo = mv.setMastered('c', 'v1', false);
  const newer = { v1: true, hard: false, expert: false, at: 9 };
  mv.save({ ...mv.load(), c: newer });
  assert.equal(undo(), false);
  assert.deepEqual(stored(mv, 'c'), newer);
});

test('migrateKeys renames legacy keys, follows chains, merges tiers, preserves timestamps, and is idempotent', () => {
  const mv = load({
    oldA: true,
    oldB: { v1: true, hard: true, expert: false, at: 50 },
    newB: { v1: true, hard: false, expert: false, at: 20 },
    chain1: { at: 77 },
    keep: { v1: true, hard: false, expert: false, at: 9 },
  });
  const map = {
    oldA: 'newA',
    oldB: 'newB',
    chain1: 'chain2',
    chain2: 'chain3',
    selfLoop: 'selfLoop',
  };
  const moved = mv.migrateKeys(map);
  assert.deepEqual(moved.sort(), [
    ['chain1', 'chain3'],
    ['oldA', 'newA'],
    ['oldB', 'newB'],
  ]);
  const s = mv.load();
  assert.equal('oldA' in s, false);
  assert.equal('oldB' in s, false);
  assert.equal('chain1' in s, false);
  assert.equal(s.newA.v1, true);
  assert.equal(s.newA.hard, false);
  assert.deepEqual(s.newB, { v1: true, hard: true, expert: false, at: 50 });
  assert.deepEqual(s.chain3, { v1: true, hard: false, expert: false, at: 77 });
  assert.deepEqual(s.keep, { v1: true, hard: false, expert: false, at: 9 });
  // Idempotent on second run
  assert.deepEqual(mv.migrateKeys(map), []);
});

test('migrateKeys skips cycles safely without losing data and enforces tier implication', () => {
  const mv = load({
    cycA: { v1: true, at: 10 },
    legacyExpert: { expert: true, at: 30 },
  });
  const moved = mv.migrateKeys({
    cycA: 'cycB',
    cycB: 'cycA',
    legacyExpert: 'canonicalExpert',
  });
  assert.deepEqual(moved, [['legacyExpert', 'canonicalExpert']]);
  assert.deepEqual(mv.load().cycA, { v1: true, at: 10 }, 'cyclic key stays intact');
  assert.deepEqual(mv.load().canonicalExpert, { v1: true, hard: true, expert: true, at: 30 });
});

test('resolveFragmentMigration follows same-page and cross-page chains and rejects cycles', () => {
  const mv = load({});
  const map = {
    'alpha.html#old': '#mid',
    'alpha.html#mid': '#intro',
    'alpha.html#moved': 'beta.html#sec',
    'alpha.html#cyc1': '#cyc2',
    'alpha.html#cyc2': '#cyc1',
  };
  assert.deepEqual(mv.resolveFragmentMigration(map, 'alpha.html', 'old'), { page: 'alpha.html', hash: 'intro' });
  assert.deepEqual(mv.resolveFragmentMigration(map, 'alpha.html', 'moved'), { page: 'beta.html', hash: 'sec' });
  assert.equal(mv.resolveFragmentMigration(map, 'alpha.html', 'cyc1'), null);
  assert.equal(mv.resolveFragmentMigration(map, 'alpha.html', 'missing'), null);
});

console.log('test-progress: all suites passed');
