#!/usr/bin/env node
// ABOUTME: Unit tests for the board of the page on ordinary differential equations (js/figures/series-cells-scene.mjs), without a
// ABOUTME: browser: every state against Hermite's equation, goals, the readout and the keyboard.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GOALS, TERMS, TOP, buttons, coefficients, degree, draw, neighbour, opening, pressed, readoutTeX } from '../js/figures/series-cells-scene.mjs';

const ALL = Array.from({ length: TOP + 1 }, (_, l) => [0, 1].flatMap((a) => [0, 1].map((b) => ({ l, a, b })))).flat();

test('the coefficients solve the equation, term by term, and are in lowest terms', () => {
  for (const s of ALL) {
    const c = coefficients(s), v = c.map(([p, q]) => p / q);
    for (let k = 0; k + 2 < TERMS; k++) assert.ok(Math.abs((k + 2) * (k + 1) * v[k + 2] - 2 * k * v[k] + 2 * s.l * v[k]) < 1e-12);
    for (const [p, q] of c) { assert.ok(q > 0 && Number.isInteger(p) && Number.isInteger(q)); let [x, y] = [Math.abs(p), q]; while (y) [x, y] = [y, x % y]; assert.equal(x, 1); }
    const last = v.reduce((m, x, k) => (x ? k : m), -1);
    if (degree(s) === Infinity) assert.ok(last >= TERMS - 2); else assert.equal(last, degree(s));
  }
  assert.deepEqual(coefficients({ l: 4, a: 1, b: 0 }).slice(0, 5), [[1, 1], [0, 1], [-4, 1], [0, 1], [4, 3]]);
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  GOALS.hermite.forEach((g, i) => {
    assert.equal(ALL.some((s) => g.check(s) === true), !g.impossible, `goal ${i + 1}`);
    assert.notEqual(g.check(opening('hermite')), true);
  });
});

test('the readout is short, every button is drawn, and the keyboard reaches it', () => {
  const list = buttons('hermite');
  for (const s of ALL) {
    const t = readoutTeX('hermite', s), svg = draw('hermite', s, 10);
    assert.ok(!/NaN|undefined/.test(t + svg) && t.split(' ').length <= 40, t);
    assert.deepEqual([...svg.matchAll(/data-cell="(\d+)"/g)].map((x) => +x[1]), list);
    assert.ok(!draw('hermite', s).includes('data-cell'));
    for (const k of list) assert.ok(ALL.some((x) => JSON.stringify(x) === JSON.stringify(pressed('hermite', s, k))));
  }
  const seen = new Set([10]), queue = [10];
  while (queue.length) { const k = queue.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = neighbour('hermite', k, dx, dy); assert.ok(list.includes(n)); if (!seen.has(n)) { seen.add(n); queue.push(n); } } }
  assert.equal(seen.size, list.length);
});
