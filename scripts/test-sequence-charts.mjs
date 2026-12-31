#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on spectral sequences (js/figures/sequence-charts-scene.mjs), without a browser:
// ABOUTME: pages against ranks of a filtered complex, lens spaces, loop spaces, the table of the Adams sequence, goals, the frame.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GOALS, GROUPS, POINTS, SLIDERS, STEMS, STEPS, TOWERS, alive, arrows, elements, left, lens, looped, opening, readoutTeX, scene, set, shown, sizeOf } from '../js/figures/sequence-charts-scene.mjs';

const MODES = ['pages', 'bundle', 'loops', 'adams'];
/** All states of a mode. */
function* states(mode) {
  const [one, two] = SLIDERS[mode]; yield opening(mode);
  for (let x = one.min; x <= one.max; x += one.step) for (let y = two.min; y <= two.max; y += two.step) yield set(mode, set(mode, opening(mode), one.key, x), two.key, y);
}

test('pages: the size of page r from the definition Z^r / (Z^(r−1) + B^(r−1))', () => {
  const d = { a: 'u', b: 'v' };
  for (const s of states('pages')) {
    const el = elements(s), level = Object.fromEntries(el.map((e) => [e.id, e.level])); let n = 0;
    for (let p = 0; p <= 5; p++) for (const degree of [0, 1]) {
      const here = el.filter((e) => e.degree === degree).map((e) => e.id), dim = (keep) => here.filter(keep).length; // all maps go from basis element to basis element, so counting them is enough
      const Z = (q, r) => (id) => level[id] <= q && (!d[id] || level[d[id]] <= q - r), B = (q, r) => (id) => Object.keys(d).some((x) => d[x] === id && level[x] <= q + r && level[id] <= q);
      n += dim((id) => Z(p, s.r)(id) && !(Z(p - 1, s.r - 1)(id) || B(p, s.r - 1)(id)));
    }
    assert.equal(left(s).length, n, JSON.stringify(s));
  }
});

test('circle bundles: homology from kernels and cokernels, and the Euler characteristic 0', () => {
  for (const s of states('bundle')) {
    const g = lens(s); assert.equal(g.length, 2 * s.n + 2); assert.equal(g.reduce((t, o, i) => t + (o === 0 ? (-1) ** i : 0), 0), 0);
    for (let i = 0; i < g.length; i++) { const kernel = i % 2 === 0 && (i === 0 || s.k === 0), cokernel = i % 2 === 1 ? (i === 2 * s.n + 1 ? 0 : s.k) : 1; assert.equal(g[i], i % 2 ? cokernel : kernel ? 0 : 1); }
  }
});

test('loop spaces: (1 + t^n) times their series, with the steps removed, is 1', () => {
  for (let n = 2; n <= 7; n++) for (let i = 1; i <= 40; i++) assert.equal(+looped(n, i), i >= n - 1 ? +looped(n, i - (n - 1)) : 0);
});

test('the Adams table: arrows go one column left and r up, and the last page has the orders of the groups', () => {
  for (const r of [2, 3]) for (const [a, b] of STEPS[r]) { assert.deepEqual([a[0] - b[0], b[1] - a[1]], [1, r]); for (const z of [a, b]) assert.equal(POINTS.filter((p) => p[0] === z[0] && p[1] === z[1] && !p[3])[0][2], r); }
  assert.equal(POINTS.filter((p) => p[2]).length, 6);
  for (let t = 1; t <= STEMS; t++) assert.equal(2 ** alive(4).filter((p) => p[0] === t).length, GROUPS[t].reduce((x, y) => x * y, 1), `column ${t}`);
  // the known orders of the stable groups, of which the table has the part at 2
  [2, 2, 24, 1, 1, 2, 240, 4, 8, 6, 504, 1, 3, 4, 960].forEach((o, i) => { let two = 1; while (o % (2 * two) === 0) two *= 2; assert.equal(GROUPS[i + 1].reduce((x, y) => x * y, 1), two, `column ${i + 1}`); });
  for (const [t, from, to] of TOWERS) for (let y = from; y <= to; y++) assert.ok(POINTS.some((p) => p[0] === t && p[1] === y));
  assert.equal(shown('p', 4), 'last'); assert.equal(shown('q', 4), '4'); assert.equal(arrows(opening('pages')).length, 2);
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    let met = 0; for (const s of states(mode)) { const v = g.check(s); if (v === true) met++; else assert.ok(typeof v === 'string' && !/undefined|NaN|Infinity|true|false/.test(v), String(v)); }
    assert.equal(met > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} at the start`);
  });
});

test('readouts are short, and curves stay inside', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(mode), [320, mode === 'bundle' ? 420 : 290]]) for (const s of states(mode)) {
    const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
    assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 45, t);
    for (const x of sc.strokes) { assert.ok(!/NaN|Infinity/.test(x.d), `${mode} ${x.id}`); const f = sc.charts[x.chart].plot; for (const [, a, b] of x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+a >= f.x - 0.2 && +a <= f.x + f.w + 0.2 && +b >= f.y - 0.2 && +b <= f.y + f.h + 0.2, `${mode} ${x.id} ${a},${b} ${JSON.stringify(s)}`); }
  }
});
