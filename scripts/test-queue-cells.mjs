#!/usr/bin/env node
// ABOUTME: Unit tests for the boards of the queueing theory page (js/figures/queue-cells-scene.mjs), without a browser: the
// ABOUTME: waits against a minute-by-minute run of the server, Little's law, the best orders, goals, readouts and keyboard.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { END, GOALS, JOBS, LEAST, MOST, SERVICE, buttons, cost, draw, idle, neighbour, opening, present, pressed, readoutTeX, settle, sizeOf, starts, total, visits, waiting } from '../js/figures/queue-cells-scene.mjs';

const MODES = ['slots', 'order'];
function reachable(mode) {
  const seen = new Map(), queue = [opening(mode)];
  while (queue.length) { const s = queue.pop(), key = JSON.stringify(s); if (seen.has(key)) continue; seen.set(key, s); for (const k of buttons(mode, s)) queue.push(pressed(mode, s, k)); }
  return [...seen.values()];
}
const all = Object.fromEntries(MODES.map((m) => [m, reachable(m)]));

test('slots: the waits agree with a server that is run minute by minute', () => {
  assert.equal(all.slots.length, 638); // the subsets of ten minutes with at most five elements
  for (const { T } of all.slots) {
    let line = 0, left = 0, waited = 0, first = -1, last = -1, lazy = 0;
    const there = [];
    for (let t = 0; t < END; t++) {
      if (T[t]) { line++; if (first < 0) first = t; }
      if (!left && line) { line--; left = SERVICE; }
      waited += line; there.push(line + +(left > 0));
      if (left) { left--; last = t + 1; }
    }
    assert.equal(waiting(T), waited); assert.deepEqual(present(T), there); assert.equal(line + left, 0);
    for (let t = first; first >= 0 && t < last; t++) if (!there[t]) lazy++;
    assert.equal(idle(T), lazy);
    // Little's law: counted by customers and by minutes, the time spent there is the same.
    assert.equal(visits(T).reduce((a, v) => a + v.go - v.come, 0), there.reduce((a, b) => a + b, 0));
    assert.ok(visits(T).length <= MOST);
  }
});

test('order: shortest first and highest cost per minute first are the only best orders', () => {
  assert.equal(all.order.length, 24);
  const names = (s) => s.Q.map((j) => JOBS[j].name).join('');
  assert.deepEqual(all.order.filter((s) => total(s.Q) === LEAST.total).map(names), ['BDCA']);
  assert.deepEqual(all.order.filter((s) => cost(s.Q) === LEAST.cost).map(names), ['CABD']);
  for (const { Q } of all.order) assert.equal(starts(Q)[3] + JOBS[Q[3]].time, 12);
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
    for (let i = 0; i < 10; i++) { at = neighbour(mode, at, 1, 0, s); seen.add(at); }
    assert.equal(seen.size, list.length); assert.ok(list.includes(settle(mode, s, 2))); assert.equal(sizeOf(mode)[0], 480);
  }
});
