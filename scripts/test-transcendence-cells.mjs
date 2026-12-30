#!/usr/bin/env node
// ABOUTME: Unit tests for the boards of the transcendence page (js/figures/transcendence-cells-scene.mjs), without a browser:
// ABOUTME: the exact root test against numbers, the marks of the nine numbers, the goals, the picture and the keyboard.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GOALS, LIMIT, NINE, NUMBERS, PRODUCT, SUM, buttons, clash, draw, exact, isRoot, neighbour, opening, pressed, readoutTeX, settle, show, sizeOf, value } from '../js/figures/transcendence-cells-scene.mjs';

const MODES = ['poly', 'sort'];
/** Every polynomial the reader can build for a goal. */
function* polys(goal) {
  const n = NUMBERS[goal].degree + 1, W = 2 * LIMIT + 1;
  for (let i = 0; i < W ** n; i++) yield { ...opening('poly', goal), c: Array.from({ length: n }, (_, j) => (Math.floor(i / W ** j) % W) - LIMIT) };
}

test('poly: the exact test agrees with the value, and a value near 0 is not taken for 0', () => {
  NUMBERS.forEach(({ value: x, low }, g) => {
    assert.ok(Math.abs(x ** low.length - low.reduce((a, v, i) => a + v * x ** i, 0)) < 1e-12);
    let least = 1;
    for (const s of polys(g)) {
      assert.ok(Math.abs(exact(s).reduce((a, v, i) => a + v * x ** i, 0) - value(s)) < 1e-9);
      if (isRoot(s)) assert.ok(Math.abs(value(s)) < 1e-9); else least = Math.min(least, Math.abs(value(s)));
    }
    assert.ok(least > 5e-5, `the readout would show 0.0000 for ${least}`);
  });
});

test('poly: the roots found are the multiples of the smallest polynomial', () => {
  const found = [0, 1, 2].map((g) => [...polys(g)].filter((s) => GOALS.poly[g].check(s) === true).map((s) => s.c.join()));
  assert.deepEqual(found[0].sort(), ['-1,-2,1', '-2,-4,2', '1,2,-1', '2,4,-2'].sort());
  assert.deepEqual(found[1].sort(), ['-1,0,-2,0,1', '-2,0,-4,0,2', '1,0,2,0,-1', '2,0,4,0,-2'].sort());
  assert.deepEqual(found[2], []);
  assert.equal(show([-1, 0, -2, 0, 1]), 'x⁴ − 2x² − 1'); assert.equal(show([0, -1]), '−x'); assert.equal(show([0, 0]), '0');
});

test('sort: two algebraic numbers, four transcendental ones, three open ones, and the goals follow them', () => {
  assert.deepEqual([1, 2, 3].map((k) => NINE.filter((n) => n.kind === k).length), [2, 4, 3]);
  assert.deepEqual([NINE[SUM].name, NINE[PRODUCT].name], ['e plus pi', 'e times pi']);
  const s = { ...opening('sort'), marks: NINE.map((n) => n.kind) };
  assert.equal(GOALS.sort[0].check(s), true);
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
    const t = { ...s, marks: s.marks.map((v, i) => (i === SUM ? a : i === PRODUCT ? b : v)) };
    assert.equal(GOALS.sort[1].check(t) === true, a === 1 && b === 2);
    assert.equal(clash(t), a === 1 && b === 1); assert.notEqual(GOALS.sort[2].check(t), true);
  }
});

test('no goal is met at the start; readouts are short; the keyboard reaches every button', () => {
  for (const mode of MODES) for (const g of [0, 1, 2]) {
    assert.notEqual(GOALS[mode][g].check(opening(mode, g)), true);
    const all = mode === 'poly' ? [...polys(g)].filter((_, i) => i % 53 === 0) : [opening(mode), ...[1, 2, 3].map((v) => ({ ...opening(mode), marks: Array(9).fill(v) }))];
    for (const s of all) {
      const t = readoutTeX(mode, s), svg = draw(mode, s, 0), list = buttons(mode, s);
      assert.ok(!/NaN|undefined/.test(t + svg) && t.split(' ').length <= 40, t);
      assert.deepEqual([...svg.matchAll(/data-cell="(\d+)"/g)].map((m) => +m[1]).sort((a, b) => a - b), [...list].sort((a, b) => a - b));
      assert.ok(!draw(mode, s).includes('data-cell'));
      const seen = new Set(), queue = [settle(mode, s, 0)];
      while (queue.length) { const k = queue.pop(); if (seen.has(k)) continue; assert.ok(list.includes(k), `${k} is no button`); seen.add(k); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) queue.push(neighbour(mode, k, x, y, s)); }
      assert.equal(seen.size, list.length);
      for (const k of list) assert.ok(buttons(mode, pressed(mode, s, k)).includes(settle(mode, pressed(mode, s, k), k)));
    }
    assert.equal(sizeOf(mode)[0], 480);
  }
});
