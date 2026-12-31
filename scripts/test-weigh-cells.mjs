#!/usr/bin/env node
// ABOUTME: Unit tests for the board of the page on linear models (js/figures/weigh-cells-scene.mjs), without a browser: all plans
// ABOUTME: for four weighings and their variances, goals, the readout and the keyboard.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GOALS, buttons, draw, neighbour, opening, pressed, readoutTeX, variances } from '../js/figures/weigh-cells-scene.mjs';

function* plans() { for (let n = 0; n < 3 ** 12; n++) { const v = []; for (let i = 0, k = n; i < 12; i++, k = Math.floor(k / 3)) v.push((k % 3) - 1); yield { v }; } }

test('known plans: one by one, in pairs, and with both pans', () => {
  assert.deepEqual(variances(opening('plan')), [1, 1, 1]);
  assert.deepEqual(variances({ v: [1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 0, 0] }), [0.75, 0.75, 0.75]);
  assert.deepEqual(variances({ v: [1, 1, 1, 1, -1, -1, -1, 1, -1, -1, -1, 1] }), [0.25, 0.25, 0.25]);
  assert.equal(variances({ v: Array(12).fill(1) }), null);
});

test('no plan gives less than 1/4; each possible goal is met by some plan, no impossible one is, and none at the start', () => {
  const met = GOALS.plan.map(() => 0);
  for (const s of plans()) { const q = variances(s); if (q) for (const x of q) assert.ok(x > 0.25 - 1e-12); GOALS.plan.forEach((g, i) => { if (g.check(s) === true) met[i]++; }); }
  GOALS.plan.forEach((g, i) => { assert.equal(met[i] > 0, !g.impossible, `goal ${i + 1}`); assert.notEqual(g.check(opening('plan')), true); });
});

test('the readout is short, every button is drawn, a press changes one cell, and the keyboard reaches all', () => {
  const list = buttons('plan'); let i = 0;
  for (const s of plans()) if (i++ % 997 === 0) {
    const t = readoutTeX('plan', s), svg = draw('plan', s, 10);
    assert.ok(!/NaN|undefined|Infinity/.test(t + svg) && t.split(' ').length <= 40, t);
    assert.deepEqual([...svg.matchAll(/data-cell="(\d+)"/g)].map((x) => +x[1]), list);
    assert.ok(!draw('plan', s).includes('data-cell'));
    for (const k of list) { assert.equal(pressed('plan', s, k).v.filter((x, j) => x !== s.v[j]).length, 1); assert.deepEqual([1, 2, 3].reduce((u) => pressed('plan', u, k), s), s); }
  }
  const seen = new Set([10]), queue = [10];
  while (queue.length) { const k = queue.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = neighbour('plan', k, dx, dy); assert.ok(list.includes(n)); if (!seen.has(n)) { seen.add(n); queue.push(n); } } }
  assert.equal(seen.size, list.length);
});
