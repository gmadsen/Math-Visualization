#!/usr/bin/env node
// ABOUTME: Unit tests for the board of the page on integral transforms (js/figures/shadow-cells-scene.mjs), without a browser: all
// ABOUTME: 512 pictures and their sums, what the sums decide, goals, the readout and the keyboard.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GOALS, buttons, draw, neighbour, opening, pressed, readoutTeX, shadows } from '../js/figures/shadow-cells-scene.mjs';

const ALL = Array.from({ length: 512 }, (_, n) => ({ v: Array.from({ length: 9 }, (_, i) => (n >> i) & 1) }));
const count = (rows, cols) => ALL.filter((s) => { const q = shadows(s); return `${q.rows}` === `${rows}` && `${q.cols}` === `${cols}`; }).length;

test('rows and columns count the same cells, and several pictures can share their sums', () => {
  for (const s of ALL) { const { rows, cols } = shadows(s), n = s.v.reduce((a, b) => a + b, 0); assert.equal(rows.reduce((a, b) => a + b), n); assert.equal(cols.reduce((a, b) => a + b), n); }
  assert.equal(count([1, 1, 1], [1, 1, 1]), 6); assert.ok(count([2, 1, 1], [1, 1, 2]) > 1);
});

test('each possible goal is met by some picture, no impossible one is, and none at the start', () => {
  GOALS.square.forEach((g, i) => {
    assert.equal(ALL.some((s) => g.check(s) === true), !g.impossible, `goal ${i + 1}`);
    assert.notEqual(g.check(opening('square')), true);
  });
});

test('the readout is short, every button is drawn, a press changes one cell, and the keyboard reaches all', () => {
  const list = buttons('square');
  for (const s of ALL) {
    const t = readoutTeX('square', s), svg = draw('square', s, 10);
    assert.ok(!/NaN|undefined/.test(t + svg) && t.split(' ').length <= 40, t);
    assert.deepEqual([...svg.matchAll(/data-cell="(\d+)"/g)].map((x) => +x[1]), list);
    assert.ok(!draw('square', s).includes('data-cell'));
    for (const k of list) assert.equal(pressed('square', s, k).v.filter((x, i) => x !== s.v[i]).length, 1);
  }
  const seen = new Set([10]), queue = [10];
  while (queue.length) { const k = queue.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = neighbour('square', k, dx, dy); assert.ok(list.includes(n)); if (!seen.has(n)) { seen.add(n); queue.push(n); } } }
  assert.equal(seen.size, list.length);
});
