#!/usr/bin/env node
// ABOUTME: Unit tests for the board of the page on special functions (js/figures/hyper-cells-scene.mjs), without a browser: every
// ABOUTME: state against the hypergeometric equation, the named functions against long sums, goals, the readout and the keyboard.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GOALS, LOWER, TERMS, UPPER, buttons, coefficients, degree, draw, known, neighbour, opening, pressed, readoutTeX } from '../js/figures/hyper-cells-scene.mjs';

const ALL = UPPER.flatMap((_, a) => UPPER.flatMap((_, b) => LOWER.map((_, c) => ({ a, b, c }))));
const val = ([p, q]) => p / q;

test('the coefficients solve the hypergeometric equation, are in lowest terms, and stop where they should', () => {
  for (const s of ALL) {
    const [a, b, c] = [val(UPPER[s.a]), val(UPPER[s.b]), val(LOWER[s.c])], q = coefficients(s), v = q.map(val);
    // x(1−x)u″ + (c − (a+b+1)x)u′ − ab·u = 0, the coefficient of xᵏ.
    for (let k = 0; k + 1 < TERMS; k++) assert.ok(Math.abs((k + 1) * k * v[k + 1] - k * (k - 1) * v[k] + c * (k + 1) * v[k + 1] - (a + b + 1) * k * v[k] - a * b * v[k]) < 1e-12);
    for (const [p, d] of q) { let [x, y] = [Math.abs(p), d]; assert.ok(d > 0 && Number.isInteger(p) && Number.isInteger(d)); while (y) [x, y] = [y, x % y]; assert.equal(x, 1); }
    const last = v.reduce((m, x, k) => (x ? k : m), -1);
    assert.equal(last, Math.min(degree(s), TERMS - 1));
  }
});

test('each named function is the sum of its series', () => {
  let named = 0;
  for (const s of ALL) {
    const k = known(s); if (!k) continue; named++;
    for (const x of [0.1, 0.4, 0.7]) { let t = 1, sum = 0; for (let j = 0; j < 400; j++) { sum += t; t *= ((val(UPPER[s.a]) + j) * (val(UPPER[s.b]) + j) * x) / ((val(LOWER[s.c]) + j) * (j + 1)); } assert.ok(Math.abs(sum - k.f(x)) < 1e-9 * sum, readoutTeX('gauss', s)); }
  }
  assert.ok(named >= 15);
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  GOALS.gauss.forEach((g, i) => {
    assert.equal(ALL.some((s) => g.check(s) === true), !g.impossible, `goal ${i + 1}`);
    assert.notEqual(g.check(opening('gauss')), true);
  });
});

test('the readout is short, every button is drawn, and the keyboard reaches it', () => {
  const list = buttons('gauss');
  for (const s of ALL) {
    const t = readoutTeX('gauss', s), svg = draw('gauss', s, 10);
    assert.ok(!/NaN|undefined/.test(t + svg) && t.split(' ').length <= 40, t);
    assert.deepEqual([...svg.matchAll(/data-cell="(\d+)"/g)].map((x) => +x[1]), list);
    assert.ok(!draw('gauss', s).includes('data-cell'));
    for (const k of list) assert.ok(ALL.some((x) => JSON.stringify(x) === JSON.stringify(pressed('gauss', s, k))));
  }
  const seen = new Set([10]), queue = [10];
  while (queue.length) { const k = queue.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = neighbour('gauss', k, dx, dy); assert.ok(list.includes(n)); if (!seen.has(n)) { seen.add(n); queue.push(n); } } }
  assert.equal(seen.size, list.length);
});
