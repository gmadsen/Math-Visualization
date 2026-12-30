#!/usr/bin/env node
// ABOUTME: Unit tests for the minimal-model boards of the conformal field theory page (js/figures/kac-cells-scene.mjs), without a
// ABOUTME: browser: weights against known tables, products against the S matrix, goals, readouts and the keyboard.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GOALS, MODELS, buttons, cells, charge, draw, field, neighbour, opening, partner, pressed, product, readoutTeX, settle, weight } from '../js/figures/kac-cells-scene.mjs';

const MODES = ['weights', 'product'];
const fields = (m) => [...new Map(cells(m).map((c) => { const f = field(m, c); return [f.join(), f]; })).values()];
function* states(mode) {
  if (mode === 'weights') for (const m of MODELS) for (const a of cells(m)) yield { ...opening(mode), m, a };
  else for (const a of cells(4)) for (const b of cells(4)) for (const second of [false, true]) yield { ...opening(mode), a, b, second };
}

test('weights: central charges, the known tables for m = 3, 4, 5, and each field in two cells', () => {
  assert.deepEqual(MODELS.map((m) => charge(m).join('/')), ['1/2', '7/10', '4/5', '6/7']);
  const table = (m) => fields(m).map((f) => weight(m, f)).map(([p, q]) => (q === 1 ? `${p}` : `${p}/${q}`)).sort();
  assert.deepEqual(table(3), ['0', '1/16', '1/2'].sort());
  assert.deepEqual(table(4), ['0', '3/80', '1/10', '7/16', '3/5', '3/2'].sort());
  assert.deepEqual(table(5), ['0', '1/40', '1/15', '1/8', '2/5', '21/40', '2/3', '7/5', '13/8', '3'].sort());
  for (const m of MODELS) { assert.equal(fields(m).length, (m * (m - 1)) / 2); for (const c of cells(m)) { assert.deepEqual(weight(m, c), weight(m, partner(m, c))); assert.notDeepEqual(c, partner(m, c)); assert.ok(weight(m, c)[0] >= 0); } }
});

test('product: the rule agrees with the Verlinde formula for the S matrix of each model', () => {
  for (const m of MODELS) {
    const F = fields(m), S = (a, b) => Math.sqrt(8 / (m * (m + 1))) * (-1) ** (1 + a[1] * b[0] + a[0] * b[1]) * Math.sin((Math.PI * (m + 1) * a[0] * b[0]) / m) * Math.sin((Math.PI * m * a[1] * b[1]) / (m + 1));
    for (const a of F) for (const b of F) {
      const mine = product(m, a, b).map(String);
      for (const c of F) { const n = F.reduce((t, k) => t + (S(a, k) * S(b, k) * S(c, k)) / S([1, 1], k), 0); assert.ok(Math.abs(n - (mine.includes(String(c)) ? 1 : 0)) < 1e-9, `${m}: ${a} ${b} ${c} ${n}`); }
    }
  }
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    const met = [...states(mode)].filter((s) => g.check(s) === true);
    assert.equal(met.length > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true);
    for (const s of states(mode)) { const v = g.check(s); assert.ok(v === true || !/undefined|NaN/.test(v)); }
    if (mode === 'weights' && i < 2) assert.ok(met.every((s) => s.m === [3, 5][i]));
    if (mode === 'product' && i === 0) assert.ok(met.every((s) => [s.a, s.b].some((c) => weight(4, c).join() === '3,2')));
    if (mode === 'product' && i === 1) assert.ok(met.every((s) => [s.a, s.b].every((c) => weight(4, c).join() === '3,80')));
  });
});

test('readouts are short, and the keyboard reaches every button', () => {
  for (const mode of MODES) for (const s of states(mode)) {
    const t = readoutTeX(mode, s), svg = draw(mode, s, buttons(mode, s)[0]), list = buttons(mode, s);
    assert.ok(!/NaN|undefined/.test(t + svg) && t.split(' ').length <= 40, t);
    assert.deepEqual([...svg.matchAll(/data-cell="(\d+)"/g)].map((x) => +x[1]).sort((a, b) => a - b), [...list].sort((a, b) => a - b));
    assert.ok(!draw(mode, s).includes('data-cell'));
    const seen = new Set([list[0]]), queue = [list[0]];
    while (queue.length) { const k = queue.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = neighbour(mode, k, dx, dy, s); assert.ok(list.includes(n), `${mode} ${k} -> ${n}`); if (!seen.has(n)) { seen.add(n); queue.push(n); } } }
    assert.equal(seen.size, list.length);
    for (const k of list) { const n = pressed(mode, s, k); assert.ok(buttons(mode, n).includes(settle(mode, n, k))); }
  }
});
