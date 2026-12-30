#!/usr/bin/env node
// ABOUTME: Unit tests for the boards of the extreme value theory page (js/figures/extreme-cells-scene.mjs), without a
// ABOUTME: browser: the number of records over all orders, clusters against a day-by-day count, goals, readouts, keyboard.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DAYS, GOALS, MOST, buttons, clusters, draw, high, neighbour, opening, pressed, readoutTeX, records, settle, sizeOf } from '../js/figures/extreme-cells-scene.mjs';

const MODES = ['records', 'clusters'];
function reachable(mode) {
  const seen = new Map(), queue = [opening(mode)];
  while (queue.length) { const s = queue.pop(), key = JSON.stringify(s); if (seen.has(key)) continue; seen.set(key, s); for (const k of buttons(mode, s)) queue.push(pressed(mode, s, k)); }
  return [...seen.values()];
}
const all = Object.fromEntries(MODES.map((m) => [m, reachable(m)]));

test('records: over all orders, year n has a record in one case out of n', () => {
  assert.equal(all.records.length, 720);
  for (let n = 1; n <= 6; n++) assert.equal(all.records.filter((s) => records(s.Q).includes(n - 1)).length, 720 / n);
  // The mean number of records is 1 + 1/2 + … + 1/6, and one record alone has probability 1/6.
  assert.equal(all.records.reduce((a, s) => a + records(s.Q).length, 0), 720 + 360 + 240 + 180 + 144 + 120);
  assert.equal(all.records.filter((s) => records(s.Q).length === 1).length, 120);
});

test('clusters: they agree with a walk through the days', () => {
  assert.equal(all.clusters.length, 1 + 11 + 55 + 165 + 330);
  for (const { Z } of all.clusters) {
    const wet = Array(DAYS).fill(false); Z.forEach((v, d) => { if (v) wet[d] = wet[d + 1] = true; });
    assert.deepEqual(high(Z), wet);
    const runs = []; wet.forEach((v, d) => { if (v) { if (d && wet[d - 1]) runs[runs.length - 1]++; else runs.push(1); } });
    assert.deepEqual(clusters(Z), runs);
    assert.ok(runs.every((n) => n >= 2) && Z.filter(Boolean).length <= MOST);
  }
  assert.equal(Math.min(...all.clusters.filter((s) => s.Z.filter(Boolean).length === 3).map((s) => high(s.Z).filter(Boolean).length)), 4);
});

test('each possible goal can be met, no impossible one is, and none is met at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    assert.equal(all[mode].some((s) => g.check(s) === true), !g.impossible, `${mode} goal ${i + 1}`);
    for (const s of all[mode]) { const v = g.check(s); assert.ok(v === true || (typeof v === 'string' && !/undefined|NaN/.test(v))); }
    assert.notEqual(g.check(opening(mode)), true);
  });
});

test('readouts are short and the keyboard reaches every button', () => {
  for (const mode of MODES) for (const s of all[mode]) {
    const t = readoutTeX(mode, s), svg = draw(mode, s, 0), list = buttons(mode, s);
    assert.ok(!/NaN|undefined/.test(t + svg) && t.split(' ').length <= 40, t);
    assert.deepEqual([...svg.matchAll(/data-cell="(\d+)"/g)].map((m) => +m[1]).sort(), [...list].sort());
    assert.ok(!draw(mode, s).includes('data-cell'));
    let at = list[0]; const seen = new Set([at]);
    for (let i = 0; i < 12; i++) { at = neighbour(mode, at, 1, 0, s); seen.add(at); }
    assert.equal(seen.size, list.length); assert.ok(list.includes(settle(mode, s, 2))); assert.equal(sizeOf(mode)[0], 480);
  }
});
