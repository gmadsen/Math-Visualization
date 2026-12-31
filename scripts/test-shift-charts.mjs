#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on symbolic dynamics (js/figures/shift-charts-scene.mjs), without a browser:
// ABOUTME: closed walks, words, digits and cellular automata against brute-force counts, goals, readouts, labels in frame.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { GOALS, SLIDERS, SLOPES, WIDE, cycles, describe, digits, growth, letter, moved, next, nudged, oneToOne, onto, opening, path, readoutTeX, rows, scene, set, sizeOf, wordList, words } from '../js/figures/shift-charts-scene.mjs';

const MODES = ['graph', 'word', 'code', 'rule'];
/** All states of a mode. */
function* states(mode) {
  const s = opening(mode); yield s;
  if (mode === 'graph') for (let i = 0; i < 81; i++) yield { ...s, a: i % 3, b: Math.floor(i / 3) % 3, c: Math.floor(i / 9) % 3, d: Math.floor(i / 27) };
  if (mode === 'word') for (let k = 0; k < SLOPES.length; k++) for (let n = 1; n <= 9; n++) yield { ...s, s: k, n };
  if (mode === 'code') for (let m = 2; m <= 16; m++) for (let k = 0; k < m; k++) yield { ...s, m, k };
  if (mode === 'rule') for (let r = 0; r < 256; r++) yield { ...s, r };
}

test('graph: closed walks counted one by one, and the growth of all walks', () => {
  for (const s of states('graph')) {
    const A = [[s.a, s.b], [s.c, s.d]], walk = (v, n, end) => (n ? A[v][0] * walk(0, n - 1, end) + A[v][1] * walk(1, n - 1, end) : +(end === undefined || end === v));
    for (const n of [1, 2, 3, 5]) assert.equal(cycles(s, n), walk(0, n, 0) + walk(1, n, 1));
    const l = growth(s), N = (n) => walk(0, n) + walk(1, n); if (l > 1) assert.ok(Math.abs(Math.sqrt(N(14) / N(12)) - l) < (s.b * s.c ? 0.1 : 0.2), `${JSON.stringify(s)}`); if (!l) assert.equal(N(4), 0);
  }
});

test('words: n + 1 for an irrational slope, the denominator at most for a rational one', () => {
  for (const s of states('word')) { const { q, v } = SLOPES[s.s]; assert.equal(words(s), q ? Math.min(q, s.n + 1) : s.n + 1); if (q) { assert.ok(Math.abs(v * q - Math.round(v * q)) < 1e-9); for (let k = 0; k < 40; k++) assert.equal(letter(v, k), letter(v, k + q)); } }
});

test('words: the picture lists each word once and frames the first one, as long as the slider says', () => {
  const drawn = (sc, id) => (sc.strokes.find((x) => x.id === id)?.d.match(/Z/g) || []).length;
  for (const s of states('word')) {
    const list = wordList(s), long = Array.from({ length: 400 }, (_, k) => letter(SLOPES[s.s].v, k)).join('');
    assert.equal(new Set(list).size, list.length); assert.ok(list.every((w) => w.length === s.n && long.includes(w)) && long.startsWith(list[0]));
    const sc = scene('word', s, ...sizeOf('word')); assert.equal(drawn(sc, 'ones') + drawn(sc, 'zeros'), 16 + s.n * list.length); assert.equal(drawn(sc, 'word'), 2);
    if (s.n < 9) assert.notEqual(sc.strokes.find((x) => x.id === 'word').d, scene('word', { ...s, n: s.n + 1 }, ...sizeOf('word')).strokes.find((x) => x.id === 'word').d);
  }
});

test('words: one step across is as long as one step up, in every frame, so a slope looks as steep as it is', () => {
  for (const [w, h] of [sizeOf('word'), [640, 360], [320, 256]]) { const { kx, ky } = scene('word', opening('word'), w, h).charts[0]; assert.ok(Math.abs(kx - ky) < 1e-9, `${kx} ${ky} at ${w}`); }
});

test('digits: they give the number back, and the period fits the denominator', () => {
  for (const s of states('code')) {
    assert.ok(Math.abs(parseInt(digits(s, 40), 2) / 2 ** 40 - s.k / s.m) < 1e-11);
    const { before, period } = path(s), T = (x, n) => { for (let i = 0; i < n; i++) x = (2 * x) % s.m; return x; }; assert.equal(T(s.k, before + period), T(s.k, before)); if (s.m % 2) assert.equal(before, 0);
  }
});

test('rules: injective and surjective as on rings and words of small length', () => {
  const inj = [], sur = [];
  for (let r = 0; r < 256; r++) {
    if (oneToOne(r)) inj.push(r); if (onto(r)) sur.push(r);
    let all = true; for (let n = 1; n <= 9 && all; n++) { const seen = new Set(); for (let x = 0; x < 2 ** (n + 2); x++) { let y = 0; for (let i = 0; i < n; i++) y |= next(r, (x >> (i + 2)) & 1, (x >> (i + 1)) & 1, (x >> i) & 1) << i; seen.add(y); } all = seen.size === 2 ** n; } assert.equal(onto(r), all, `rule ${r} onto`);
    let one = true; for (let n = 1; n <= 8 && one; n++) { const seen = new Set(); for (let x = 0; x < 2 ** n; x++) { const c = (i) => (x >> ((i + n) % n)) & 1; let y = 0; for (let i = 0; i < n; i++) y |= next(r, c(i + 1), c(i), c(i - 1)) << i; seen.add(y); } one = seen.size === 2 ** n; } assert.equal(oneToOne(r), one, `rule ${r} one to one`);
  }
  assert.deepEqual(inj, [15, 51, 85, 170, 204, 240]); assert.equal(sur.length, 30); assert.ok(sur.includes(90));
  const x = rows(170); assert.deepEqual(x[1], x[0].map((_, i) => x[0][(i + 1) % WIDE]));
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    let met = 0; for (const s of states(mode)) { const v = g.check(s); if (v === true) met++; else assert.ok(typeof v === 'string' && !/undefined|NaN|Infinity|true/.test(v), String(v)); }
    assert.equal(met > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} at the start`);
  });
  for (const s of states('graph')) assert.ok(!(growth(s) > 1.0001 && growth(s) < 1.414));
});

test('the point follows the pointer and the keys and stays in its places', () => {
  const s = opening('code'); assert.equal(moved('code', s, 'x', [0.42, 3]).k, 2); assert.equal(moved('code', s, 'x', [9, 0]).k, 4); assert.equal(nudged('code', s, 'x', -1, 0).k, 2); assert.equal(describe('code', s), 'x = 3/5');
  for (const m of [2, 7, 16]) { const t = set('code', s, 'm', m); assert.ok(t.m === m && t.k >= 0 && t.k < m); }
  for (const mode of MODES) for (const { key, min, max } of SLIDERS[mode]) { const v = opening(mode)[key]; assert.ok(v >= min && v <= max); assert.equal(set(mode, opening(mode), key, max)[key], max); }
});

test('readouts are short, curves stay inside, labels stay in the frame and apart', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(mode), [320, 256]]) for (const s of states(mode)) {
    const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
    assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 40, t);
    for (const x of sc.strokes) { assert.ok(!/NaN|Infinity/.test(x.d), `${mode} ${x.id} ${JSON.stringify(s)}`); for (const [, a, b] of x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+a >= 0 && +a <= w && +b >= 0 && +b <= h, `${mode} ${x.id}`); }
    sc.labels.forEach((l, j) => assert.ok(!l.text || (l.box.x >= 0 && l.box.y >= 0 && l.box.x + l.box.w <= w && l.box.y + l.box.h <= h && !sc.labels.slice(j + 1).some((k) => k.text && boxesOverlap(l.box, k.box))), `${mode} ${l.id} at ${w} ${JSON.stringify(s)}`));
  }
});
