#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on universal algebra (js/figures/table-charts-scene.mjs), without a browser:
// ABOUTME: laws, congruences, lattices and generated functions against known facts, goals, readouts, labels in frame.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { GOALS, LATTICES, RING, SLIDERS, below, classes, describe, join, laws, made, meet, moved, nudged, opening, readoutTeX, scene, set, sides, sizeOf, step } from '../js/figures/table-charts-scene.mjs';

const MODES = ['law', 'glue', 'triple', 'gate'];
/** All states of a mode, for `glue` with u = 0, 3, 7 only. */
function* states(mode) {
  const s = opening(mode); yield s;
  if (mode === 'law') for (let i = 0; i < 125; i++) yield { ...s, a: i % 5, b: Math.floor(i / 5) % 5, c: Math.floor(i / 25) };
  if (mode === 'glue') for (let a = 0; a < RING; a++) for (let b = 0; b < RING; b++) for (const u of [0, 3, 7]) for (let v = 0; v < RING; v++) if (u !== v) yield { ...s, a, b, u, v };
  if (mode === 'triple') for (let l = 1; l <= 3; l++) { const n = LATTICES[l - 1].names.length; for (let i = 0; i < n ** 3; i++) yield { ...s, l, z: [i % n, Math.floor(i / n) % n, Math.floor(i / n / n)] }; }
  if (mode === 'gate') for (let f = 0; f < 16; f++) for (let g = 0; g < 16; g++) yield { ...s, f, g };
}

test('laws: they follow the conditions on a, b and c', () => {
  for (const s of states('law')) { const { a, b, c } = s, l = laws(s); assert.equal(l.commutative, a === b); assert.equal(l.idempotent, (a + b) % 5 === 1 && !c); assert.equal(l.associative, a < 2 && b < 2 && (c * (a - b)) % 5 === 0); }
});

test('congruences: closed under the map, and no smaller partition with u ~ v is', () => {
  for (const s of states('glue')) {
    const k = classes(s), at = (x) => k.findIndex((c) => c.includes(x)); assert.equal(at(s.u), at(s.v)); assert.equal(k.flat().length, RING);
    for (const c of k) for (const x of c) assert.equal(at(step(s, x)), at(step(s, c[0])));
    // Minimal: the pairs (fⁿ(u), fⁿ(v)) alone connect each class.
    const link = Array.from({ length: RING }, () => new Set()); let [x, y] = [s.u, s.v]; for (let i = 0; i < 200; i++) { link[x].add(y); link[y].add(x); [x, y] = [step(s, x), step(s, y)]; }
    for (const c of k) { const seen = new Set([c[0]]), todo = [c[0]]; while (todo.length) for (const w of link[todo.pop()]) if (!seen.has(w)) { seen.add(w); todo.push(w); } assert.equal(seen.size, c.length); }
  }
  for (let v = 1; v < 12; v++) { const gcd = (a, b) => (b ? gcd(b, a % b) : a); assert.equal(classes({ ...opening('glue'), v }).length, gcd(12, v)); }
});

test('classes in the picture: each one with two or more elements has a line through all of them', () => {
  const s = { ...opening('glue'), a: 1, b: 6, u: 0, v: 1 }; assert.ok(classes(s).some((c) => c.length === 2 && c.join() === '0,1'));
  for (const t of [s, ...states('glue')]) {
    const drawn = scene('glue', t, 640, 512).strokes.filter((x) => /^c\d+$/.test(x.id)).map((x) => [...x.d.matchAll(/[ML]/g)].length);
    assert.deepEqual(drawn, classes(t).filter((c) => c.length > 1).map((c) => c.length), JSON.stringify(t));
  }
});

test('lattices: meet and join, the distributive cube, the modular diamond, the pentagon', () => {
  for (let l = 0; l < 3; l++) { const n = LATTICES[l].names.length; for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) { assert.ok(meet(l, x, y) !== undefined && join(l, x, y) !== undefined); assert.equal(meet(l, x, join(l, x, y)), x); assert.equal(join(l, x, meet(l, x, y)), x); assert.equal(below(l, x, y), meet(l, x, y) === x); } }
  let broken = [0, 0, 0], modular = [0, 0, 0]; for (const s of states('triple')) { const l = s.l - 1, [p, q] = sides({ ...s, l }); if (p !== q) { broken[l]++; if (below(l, s.z[2], s.z[0])) modular[l]++; } }
  assert.equal(broken[0], 0); assert.ok(broken[1] && broken[2]); assert.deepEqual(modular.map(Boolean), [false, false, true]);
});

test('functions: the generated sets agree with Post’s five classes', () => {
  const bit = (f, i) => (f >> i) & 1, five = [(f) => !bit(f, 0), (f) => bit(f, 3), (f) => bit(f, 0) <= bit(f, 1) && bit(f, 0) <= bit(f, 2) && bit(f, 1) <= bit(f, 3) && bit(f, 2) <= bit(f, 3), (f) => !(bit(f, 0) ^ bit(f, 1) ^ bit(f, 2) ^ bit(f, 3)), (f) => bit(f, 0) !== bit(f, 3) && bit(f, 1) !== bit(f, 2)];
  for (const s of states('gate')) assert.equal(made(s).size === 16, !five.some((p) => p(s.f) && p(s.g)), `${s.f} ${s.g}`);
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    let met = 0; for (const s of states(mode)) { const v = g.check(s); if (v === true) met++; else assert.ok(typeof v === 'string' && !/undefined|NaN|Infinity|true/.test(v), String(v)); }
    assert.equal(met > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} at the start`);
  });
});

test('points follow the pointer and the keys and stay at the elements', () => {
  const s = opening('glue'); assert.equal(moved('glue', s, 'v', [2, 0]).v, 3); assert.equal(moved('glue', s, 'v', [0, 3]).v, 4); assert.equal(nudged('glue', { ...s, v: 1 }, 'v', -1, 0).v, 11); assert.equal(describe('glue', s), '0 and 4');
  const t = opening('triple'); assert.equal(moved('triple', t, 'a', [0.1, 3]).z[0], 7); assert.equal(nudged('triple', t, 'a', 0, 1).z[0], 7); assert.equal(nudged('triple', t, 'b', -1, 0).z[1], 4); assert.equal(set('triple', t, 'l', 3).z.join(), '1,2,3'); assert.equal(describe('triple', t), 'a = s, b = t, c = u');
  for (const mode of MODES) for (const { key, min, max } of SLIDERS[mode]) { const v = opening(mode)[key]; assert.ok(v >= min && v <= max); assert.equal(set(mode, opening(mode), key, max)[key], max); }
});

test('readouts are short, curves stay inside, labels stay in the frame and apart', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(mode), [320, 256]]) { let i = 0; for (const s of states(mode)) {
    if (i++ % { law: 5, glue: 23, triple: 3, gate: 7 }[mode]) continue; // a sample is enough
    const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
    assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 40, t);
    for (const x of sc.strokes) { assert.ok(!/NaN|Infinity/.test(x.d), `${mode} ${x.id} ${JSON.stringify(s)}`); for (const [, a, b] of x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+a >= 0 && +a <= w && +b >= 0 && +b <= h, `${mode} ${x.id}`); }
    sc.labels.forEach((l, j) => assert.ok(!l.text || (l.box.x >= 0 && l.box.y >= 0 && l.box.x + l.box.w <= w && l.box.y + l.box.h <= h && !sc.labels.slice(j + 1).some((k) => k.text && boxesOverlap(l.box, k.box))), `${mode} ${l.id} at ${w} ${JSON.stringify(s)}`));
  } }
});
