#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on quiver representations (js/figures/quiver-charts-scene.mjs), without a browser:
// ABOUTME: bars, the Tits form, maps and extensions and the cross-ratio against known facts, goals, readouts, and labels in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { ALL, DIMS, GOALS, NODES, SIDE, SLIDERS, bars, between, crossRatio, describe, directions, ext, hom, moved, nudged, opening, place, readoutTeX, same, scene, set, sizeOf, tits, translate } from '../js/figures/quiver-charts-scene.mjs';

const MODES = ['bars', 'form', 'knit', 'lines'];
const grid = ({ min, max, step }) => Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => min + step * i);
/** All states of a mode. */
function* states(mode) {
  let all = [opening(mode)]; for (const l of SLIDERS[mode]) all = all.flatMap((s) => grid(l).map((v) => set(mode, s, l.key, v)));
  for (const s of all) {
    if (mode === 'form') for (let x = 0; x <= SIDE; x++) for (let y = 0; y <= SIDE; y++) yield { ...s, x, y };
    else if (mode === 'knit') for (const M of ALL) for (const N of ALL) { if (!same(M, N)) yield { ...s, M, N }; }
    else yield s;
  }
}
const close = (u, v, e = 1e-9) => assert.ok(Math.abs(u - v) < e, `${u} ${v}`);

test('the bars have the given dimensions and ranks', () => {
  for (const s of states('bars')) {
    const l = bars(s), over = (a, b) => l.filter(([p, q]) => p <= a && q >= b).length;
    DIMS.forEach((d, i) => assert.equal(over(i + 1, i + 1), d)); assert.deepEqual([over(1, 2), over(2, 3), over(1, 3)], [s.r, s.s, s.c]);
    const [lo, hi] = between(s.r, s.s); assert.ok(lo <= s.c && s.c <= hi && l.every(([a, b]) => a <= b));
  }
});

test('the Tits form: roots of the quivers with one and two arrows', () => {
  const roots = (m, v) => { const out = []; for (let x = 0; x <= SIDE; x++) for (let y = 0; y <= SIDE; y++) if ((x || y) && tits(m, x, y) === v) out.push([x, y]); return out; };
  assert.deepEqual(roots(1, 1), [[0, 1], [1, 0], [1, 1]]); assert.equal(roots(1, 0).length, 0); assert.ok(roots(2, 1).every(([x, y]) => Math.abs(x - y) === 1)); assert.equal(roots(2, 1).length, 2 * SIDE); assert.ok(roots(2, 0).every(([x, y]) => x === y)); assert.equal(tits(3, 2, 2), -4);
});

// A map [a,b] → [c,d] is one number per common vertex; the squares over the arrows decide which numbers are free.
const homBySquares = ([a, b], [c, d]) => {
  const lo = Math.max(a, c), hi = Math.min(b, d); if (lo > hi) return 0;
  const fromLeft = a < lo; // it lives in the source at lo-1 but the target starts at lo: the map at lo must vanish
  const toRight = d > hi; // the target goes on after the source has ended: the map at hi must vanish
  return fromLeft || toRight ? 0 : 1;
};
test('maps, translates and extensions of bars', () => {
  assert.equal(ALL.length, (NODES * (NODES + 1)) / 2); assert.equal(new Set(ALL.map((b) => String(place(b)))).size, ALL.length);
  const euler = ([a, b], [c, d]) => { let n = 0; for (let i = 1; i <= NODES; i++) { const x = a <= i && i <= b, y = c <= i && i <= d, z = c <= i + 1 && i + 1 <= d; n += (x && y ? 1 : 0) - (x && z && i < NODES ? 1 : 0); } return n; };
  for (const M of ALL) for (const N of ALL) {
    assert.equal(hom(M, N), homBySquares(M, N), `${M} ${N}`); assert.equal(hom(M, N) - ext(M, N), euler(M, N), `${M} ${N}`);
    if (!same(M, N)) assert.ok(!(hom(M, N) && hom(N, M))); if (hom(M, N)) assert.ok(place(N)[0] >= place(M)[0]);
  }
  for (const M of ALL) { const T = translate(M); if (T) { assert.deepEqual([place(T)[0], place(T)[1]], [place(M)[0] - 2, place(M)[1]]); assert.equal(ext(M, T), 1); } else assert.ok(ALL.every((N) => !ext(M, N))); }
});

test('the cross-ratio does not change under the shear', () => {
  for (const s of states('lines')) close(crossRatio(directions(s)), s.t);
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    const met = [...states(mode)].filter((s) => g.check(s) === true);
    assert.equal(met.length > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} at the start`);
    for (const s of states(mode)) { const v = g.check(s); assert.ok(v === true || !/undefined|NaN|Infinity/.test(v)); }
  });
});

test('points follow the pointer and the keys, and every place can be reached with the keys', () => {
  assert.deepEqual(moved('knit', opening('knit'), 'M', [4.1, 3.8]).M, [1, 5]); assert.equal(moved('form', opening('form'), 'd', [9, -2]).x, SIDE);
  for (const mode of ['form', 'knit']) assert.notEqual(describe(mode, opening(mode)), describe(mode, nudged(mode, opening(mode), mode === 'form' ? 'd' : 'M', 0, 1)));
  const seen = new Map(), todo = [opening('knit')]; while (todo.length) { const s = todo.pop(); if (seen.has(String(s.M))) continue; seen.set(String(s.M), 1); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) todo.push(nudged('knit', s, 'M', a, b)); }
  assert.equal(seen.size, ALL.length - 1); // all but the place of N
});

test('readouts are short, curves stay inside, labels stay in the frame and apart', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(mode), [320, 256]]) for (const s of states(mode)) {
    const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
    assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 40, t);
    for (const x of sc.strokes) { assert.ok(!/NaN|Infinity/.test(x.d)); for (const [, a, b] of x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+a >= 0 && +a <= w && +b >= 0 && +b <= h, `${mode} ${x.id}`); }
    sc.labels.forEach((l, i) => assert.ok(!l.text || (l.box.x >= 0 && l.box.y >= 0 && l.box.x + l.box.w <= w && l.box.y + l.box.h <= h && !sc.labels.slice(i + 1).some((k) => k.text && boxesOverlap(l.box, k.box))), `${mode} ${l.id} at ${w} ${JSON.stringify(s)}`));
  }
  for (const mode of MODES) for (const { key, min, max } of SLIDERS[mode]) { const v = opening(mode)[key]; assert.ok(v >= min && v <= max); }
});
