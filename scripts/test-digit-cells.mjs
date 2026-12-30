#!/usr/bin/env node
// ABOUTME: Unit tests for the digit boards of the page on perfectoid spaces (js/figures/digit-cells-scene.mjs), without a browser:
// ABOUTME: sums with and without carrying, powers and their limit, goals, readouts and the keyboard.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GOALS, PLACES, buttons, carried, digits, draw, firstGap, neighbour, opening, plain, powers, pressed, prime, readoutTeX, value } from '../js/figures/digit-cells-scene.mjs';

const MODES = ['sum', 'powers'];
function* states(mode) {
  const p = prime(mode);
  if (mode === 'powers') for (let v = 0; v < p ** PLACES; v++) yield { a: digits(v, p), b: [] };
  else for (let v = 0; v < 243; v++) for (let w = 0; w < 243; w += v % 7 === 2 || v === 121 ? 1 : 5) yield { a: digits(v, p), b: digits(w, p) };
}

test('sum: with carrying it is the sum of the numbers modulo 3^5, and both sums agree up to the first carry', () => {
  for (const { a, b } of states('sum')) {
    const x = carried(a, b, 3), y = plain(a, b, 3), g = firstGap(x, y), over = a.findIndex((d, i) => d + b[i] >= 3);
    assert.equal(value(x, 3), (value(a, 3) + value(b, 3)) % 243);
    assert.equal(g, over < 0 || over === PLACES - 1 ? -1 : over + 1);
  }
});

test('powers: one more digit is fixed by each fifth power, and the limit depends on the first digit alone', () => {
  const limits = new Map();
  for (const { a } of states('powers')) {
    const rows = powers(a, 5), last = rows[PLACES - 1];
    rows.forEach((r, m) => { const g = firstGap(r, last); assert.ok(g < 0 || g > m); });
    if (limits.has(a[0])) assert.equal(last.join(), limits.get(a[0])); else limits.set(a[0], last.join());
    assert.equal(powers(last, 5)[1].join(), last.join());
  }
  assert.deepEqual([...limits.values()].sort(), ['0,0,0,0,0', '1,0,0,0,0', '2,1,2,1,3', '3,3,2,3,1', '4,4,4,4,4']);
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    const met = [...states(mode)].filter((s) => g.check(s) === true);
    assert.equal(met.length > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true);
    if (mode === 'sum' && i === 0) assert.ok(met.every((s) => ![...s.a, ...s.b].slice(0, 4).includes(2)));
    if (mode === 'powers' && i === 1) assert.equal(met.length, 3);
  });
});

test('readouts are short, and the keyboard reaches every digit', () => {
  for (const mode of MODES) for (const s of [...states(mode)].filter((_, i) => i % 23 === 0)) {
    const t = readoutTeX(mode, s), svg = draw(mode, s, 10), list = buttons(mode);
    assert.ok(!/NaN|undefined/.test(t + svg) && t.split(' ').length <= 40, t);
    assert.deepEqual([...svg.matchAll(/data-cell="(\d+)"/g)].map((x) => +x[1]), list);
    assert.ok(!draw(mode, s).includes('data-cell'));
    for (const k of list) assert.ok(prime(mode) > pressed(mode, s, k)[k < 20 ? 'a' : 'b'][k % 10]);
  }
  for (const mode of MODES) {
    const seen = new Set([10]), queue = [10];
    while (queue.length) { const k = queue.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = neighbour(mode, k, dx, dy); assert.ok(buttons(mode).includes(n)); if (!seen.has(n)) { seen.add(n); queue.push(n); } } }
    assert.equal(seen.size, buttons(mode).length);
  }
});
