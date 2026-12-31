#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on arithmetic dynamics (js/figures/orbit-charts-scene.mjs), without a browser:
// ABOUTME: finite orbits against exact fractions, orbits modulo m, canonical heights, parities, goals, readouts, the frame.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHARTS, GOALS, SLIDERS, STEPS, agree, canonical, clock, cycles, finite, heights, opening, parities, readoutTeX, scene, set, sizeOf, small } from '../js/figures/orbit-charts-scene.mjs';

const MODES = ['points', 'clock', 'height', 'bits'];
/** All states of a mode. */
function* states(mode) {
  const [one, two] = SLIDERS[mode]; yield opening(mode);
  for (let x = one.min; x <= one.max; x += one.step) for (let y = two.min; y <= two.max; y += two.step) yield set(mode, set(mode, opening(mode), one.key, x), two.key, y);
}
const gcd = (a, b) => { a = a < 0n ? -a : a; while (b) [a, b] = [b, a % b]; return a; };

test('finite orbits: the same numbers as a search with exact fractions of any denominator up to 12', () => {
  for (const s of states('points')) {
    const { den, to } = finite(s.a, s.b), found = new Set([...to.keys()].map((k) => { const g = gcd(BigInt(k), BigInt(den)); return `${BigInt(k) / g}/${BigInt(den) / g}`; })), A = BigInt(s.a), B = BigInt(s.b * s.b); let n = 0;
    for (let q = 1n; q <= 12n; q++) for (let p = -4n * q; p <= 4n * q; p++) if (gcd(p, q) === 1n) {
      let x = p, y = q; const seen = new Set(); let ends = false;
      for (let i = 0; i < 12; i++) { const key = `${x}/${y}`; if (seen.has(key)) { ends = true; break; } seen.add(key); [x, y] = [x * x * B + A * y * y, y * y * B]; const g = gcd(x, y); x /= g; y /= g; if (y > 10n ** 6n) break; }
      if (ends) n++;
      assert.equal(ends, found.has(`${p}/${q}`), `${p}/${q} for c = ${s.a}/${s.b}²`);
    }
    assert.equal(n, to.size); assert.ok(n <= 8); for (const c of cycles(to)) assert.ok(c.length <= 3);
    for (const k of to.keys()) assert.ok(Math.abs(k / den) <= CHARTS.points[0].x[1]);
  }
});

test('the clock: the orbit is one of x² + c modulo m, and fits into the chart', () => {
  for (const s of states('clock')) { const { values, start } = clock(s); values.forEach((v, i) => { if (i) assert.equal(v, (values[i - 1] ** 2 + s.c) % s.m); }); assert.equal((values[values.length - 1] ** 2 + s.c) % s.m, values[start]); assert.equal(new Set(values).size, values.length); assert.ok(values.length <= CHARTS.clock[0].x[1]); }
});

test('canonical heights: 0 for eight numbers, doubled by a step, and near the limit', () => {
  const zero = new Set(); let gap = 0;
  for (const { p, q } of states('height')) {
    if (small(p, q)) zero.add(p / q); const long = heights(p, q, 12)[12]; assert.ok(Math.abs(long - canonical(p, q)) < 0.001);
    const [a, b] = [16 * p * p - 29 * q * q, 16 * q * q]; assert.ok(Math.abs(heights(a, b, 11)[11] - 2 * long) < 1e-9);
    const h = heights(p, q); gap = Math.max(gap, Math.abs(h[1] * 2 - 2 * h[0])); assert.ok(small(p, q) || canonical(p, q) > 0.2);
  }
  assert.equal(zero.size, 8); assert.ok(gap < 4); assert.equal(heights(1, 2).length, STEPS + 1);
});

test('parities: the first k places agree exactly if 2^k divides the difference', () => {
  for (const s of states('bits')) if (s.x !== s.y) { let k = 0; while (Math.abs(s.x - s.y) % 2 ** (k + 1) === 0) k++; assert.equal(agree(s), k); }
  assert.equal(new Set(Array.from({ length: 32 }, (_, x) => parities(x, 5).join(''))).size, 32);
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    let met = 0; for (const s of states(mode)) { const v = g.check(s); if (v === true) met++; else assert.ok(typeof v === 'string' && !/undefined|NaN|Infinity|true/.test(v), String(v)); }
    assert.equal(met > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} at the start`);
  });
});

test('readouts are short, and curves stay inside', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(mode), [320, 290]]) for (const s of states(mode)) {
    const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
    assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 45, t);
    for (const x of sc.strokes) { assert.ok(!/NaN|Infinity/.test(x.d), `${mode} ${x.id} ${JSON.stringify(s)}`); const f = sc.charts[x.chart].plot; for (const [, a, b] of x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+a >= f.x - 0.2 && +a <= f.x + f.w + 0.2 && +b >= f.y - 0.2 && +b <= f.y + f.h + 0.2, `${mode} ${x.id} ${a},${b} ${JSON.stringify(s)}`); }
  }
});
