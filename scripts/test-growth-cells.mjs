#!/usr/bin/env node
// ABOUTME: Unit tests for the growing surface of the stochastic PDE page (js/figures/growth-cells-scene.mjs), without a browser:
// ABOUTME: every surface that can be reached, its number of blocks, the goals, readouts and the keyboard.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GOALS, STEPS, buttons, draw, heights, middle, neighbour, opening, pressed, readoutTeX, settle } from '../js/figures/growth-cells-scene.mjs';

const seen = new Map(), queue = [opening()];
while (queue.length) { const s = queue.pop(), key = JSON.stringify(s); if (seen.has(key)) continue; seen.set(key, s); for (const k of buttons('corner', s)) queue.push(pressed('corner', s, k)); }
const all = [...seen.values()];

test('every surface with as many slopes up as down is reached, each with one number of blocks: the area it has gained', () => {
  assert.equal(all.length, 252); assert.equal(new Set(all.map((s) => s.up.join())).size, 252);
  const first = heights(opening());
  for (const s of all) { const h = heights(s); assert.equal(h[STEPS], 0); assert.equal(s.blocks, h.reduce((a, v, i) => a + (v - first[i]) / 2, 0)); assert.ok(Number.isInteger(middle(s))); }
  for (let k = 1; k <= 5; k++) assert.equal(Math.min(...all.filter((s) => middle(s) >= k).map((s) => s.blocks)), k * k);
});

test('each possible goal can be met, no impossible one is, and none is met at the start', () => {
  GOALS.corner.forEach((g, i) => {
    assert.equal(all.some((s) => g.check(s) === true), !g.impossible, `goal ${i + 1}`);
    for (const s of all) { const v = g.check(s); assert.ok(v === true || !/undefined|NaN/.test(v)); }
    assert.notEqual(g.check(opening()), true);
  });
  const even = all.filter((s) => Math.max(...heights(s)) - Math.min(...heights(s)) <= 1);
  assert.equal(Math.min(...even.map((s) => s.blocks)), 10);
});

test('readouts are short and the keyboard reaches every valley', () => {
  for (const s of all) {
    const t = readoutTeX('corner', s), svg = draw('corner', s, 0), list = buttons('corner', s);
    assert.ok(!/NaN|undefined/.test(t + svg) && t.split(' ').length <= 40, t);
    assert.deepEqual([...svg.matchAll(/data-cell="(\d+)"/g)].map((m) => +m[1]), list);
    assert.ok(!draw('corner', s).includes('data-cell'));
    if (!list.length) { assert.equal(settle('corner', s, 3), -1); continue; }
    let at = list[0]; const met = new Set([at]);
    for (let i = 0; i < 6; i++) { at = neighbour('corner', at, 1, 0, s); met.add(at); }
    assert.equal(met.size, list.length); assert.ok(list.includes(settle('corner', s, 5)));
  }
});
