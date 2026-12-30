#!/usr/bin/env node
// ABOUTME: Unit tests for the Möbius chapter's coordinate figures without a browser: a matrix acting on lines, two maps
// ABOUTME: in both orders, the tangent as a slope, the numbers a reader types, and every label in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { field, parse } from '../js/figures/complex-text.mjs';
import { boxesOverlap } from '../js/figures/layout.mjs';
import * as L from '../js/figures/mobius-lines-scene.mjs';
import * as O from '../js/figures/mobius-order-scene.mjs';
import * as T from '../js/figures/mobius-tangent-scene.mjs';

const near = (a, b, tol = 1e-9) => assert.ok(a && b && Math.hypot(a[0] - b[0], a[1] - b[1]) < tol, `${a} vs ${b}`);
const cx = (...zs) => zs.map((z) => (Array.isArray(z) ? z : [z, 0]));
const mat = (a, b, c, d) => { const [p, q, r, s] = cx(a, b, c, d); return [[p, q], [r, s]]; };
const at = (m, X, Y, more = {}) => ({ m, v: cx(X, Y), guess: [0, 0], view: 'lines', revealed: true, ...more });

test('typed numbers', () => {
  const ok = { 2: [2, 0], '-1.5': [-1.5, 0], '−3': [-3, 0], i: [0, 1], '-i': [0, -1], '12i': [0, 12], '-3i': [0, -3], '1 + 2i': [1, 2], '1-i': [1, -1], '1/2-3/4i': [0.5, -0.75], '.5': [0.5, 0] };
  for (const [t, z] of Object.entries(ok)) assert.deepEqual(parse(t), z, t);
  for (const t of ['', 'x', '2+', '1/0', 'i2', '3+4', '1 2i i', '--1', '1e5']) assert.equal(parse(t), null, t);
});

test('an editable entry shows the number itself, not a rounded one', () => {
  for (const z of [[0.001, 0], [-0.003, 0], [1 / 3, -2 / 7], [100000, 0], [1e6, -1e6], [1e-9, 2.5e-8], [0, 1], [0, -1], [-2, 0], [1.5, -1], [0, 0]]) assert.deepEqual(parse(field(z)), z, field(z));
  assert.deepEqual([[0.001, 0], [1, -1], [0, -2]].map(field), ['0.001', '1−i', '−2i']);
});

test('M and −3M give the same image at every point', () => {
  for (const m of [mat(0, 1, 1, 0), mat(1, 1, 1, -1), mat([0, 1], 2, 1, [1, 1])]) {
    const k = m.map((r) => r.map((z) => [-3 * z[0], -3 * z[1]]));
    for (const [X, Y] of [[1, 2], [0, 1], [1, 0], [-2, 0.5]]) {
      const p = L.image(at(m, X, Y)), q = L.image(at(k, X, Y));
      if (p === null) assert.equal(q, null); else near(p, q);
    }
  }
});

test('the scale button keeps tiny entries, however often it is pressed, and tidies 1/3 to −1', () => {
  assert.deepEqual(L.rescaled(mat(1 / 3, 0, 0, 1)), mat(-1, 0, 0, -3));
  assert.deepEqual(L.rescaled(mat(1e-10, 0, 0, 2e-10)), mat(-3e-10, 0, 0, -6e-10));
  let m = mat(1e-10, 2e-10, 0, 1e-10);
  for (let i = 0; i < 40; i++) { m = L.rescaled(m); assert.equal(L.rank(m), 'full'); near(L.image(at(m, 1, 1)), [3, 0]); }
});

test('the reciprocal exchanges 0 and ∞', () => {
  const m = mat(0, 1, 1, 0);
  assert.equal(L.image(at(m, 0, 1)), null);
  near(L.image(at(m, 1, 0)), [0, 0]);
  near(L.image(at(m, 1, 2)), [2, 0]);
});

test('the fraction and the matrix agree, infinity included, though computed apart', () => {
  for (const key of Object.keys(L.EXAMPLES)) {
    for (let i = 0; i < 72; i++) {
      const a = (i * Math.PI) / 36, s = { ...L.opening(key), v: cx(+Math.cos(a).toFixed(12), +Math.sin(a).toFixed(12)), revealed: true };
      const p = L.image(s), v = L.verdict(s);
      if (p === undefined) assert.equal(v, undefined, `${key} ${i}`);
      else if (p === null) assert.equal(v.forced, null, `${key} ${i}`);
      else near(p, v.forced, 1e-8 * (1 + Math.hypot(...p) ** 2));
    }
  }
});

test('rank one: rows (1, 1) have no image at −1 and send every other point to 1; the zero matrix has none', () => {
  const m = mat(1, 1, 1, 1);
  assert.equal(L.rank(m), 'one');
  assert.ok(L.sameLine(L.kernel(m), cx(-1, 1)));
  assert.equal(L.image(at(m, -1, 1)), undefined);
  assert.equal(L.verdict(at(m, 2, -2)), undefined);
  for (const [X, Y] of [[0, 1], [1, 0], [5, 2]]) near(L.image(at(m, X, Y)), [1, 0]);
  assert.match(L.readoutTeX(at(m, -1, 1)), /spans no line: \$x\$ has no image/);
  assert.equal(L.rank(mat(0, 0, 0, 0)), 'zero');
  assert.equal(L.verdict(at(mat(0, 0, 0, 0), 1, 1)), undefined);
  assert.match(L.readoutTeX(at(mat(0, 0, 0, 0), 1, 1)), /no point has an image/);
  assert.equal(L.rank(mat(1, 1, 1, 1.01)), 'near');
  assert.equal(L.rank(mat(-300, -300, -300, -303)), 'near', 'judged whatever the scale');
  assert.equal(L.rank(mat(1, 1, 1, -1)), 'full');
});

test('complex entries: iz turns 2 to 2i', () => near(L.image({ ...L.opening('rotation'), v: cx(2, 1) }), [0, 2]));

test('the lines readout withholds the image until it is checked', () => {
  assert.ok(!/T\(x\) =/.test(L.readoutTeX(L.opening('reciprocal'))));
  assert.match(L.readoutTeX({ ...L.opening('reciprocal'), revealed: true }), /\[2:1\]\$, so \$T\(x\) = 2\$, \$3\$ from \$G\$/);
  assert.match(L.readoutTeX({ ...L.opening('reciprocal'), guess: [2, 0], revealed: true }), /: your \$G\$/);
  const s = L.scene(L.opening('reciprocal'), 760, 384);
  assert.ok(!s.dots.some((d) => d.id === 'image' || d.id === 'Mv') && s.strokes.find((q) => q.id === 'target').d === '');
});

test('T(z) = z + 1 and R(z) = 1/z at 2: T∘R gives 3/2, R∘T gives 1/3', () => {
  assert.deepEqual(O.path('recip', 'shift', 2), [2, 0.5, 1.5]);
  const s = { ...O.START };
  assert.ok(Math.abs(O.verdict(s).forced - 1 / 3) < 1e-9);
  assert.deepEqual(O.product('shift', 'recip'), [1, 1, 1, 0]);
  assert.deepEqual(O.product('recip', 'shift'), [0, 1, 1, 1]);
});

test('the product of the matrices sends every number where the two maps do, through infinity too', () => {
  for (const first of Object.keys(O.MAPS)) for (const second of Object.keys(O.MAPS)) for (const x of [null, 0, 1, -1, 2, 0.5, -3.25]) {
    const [, , end] = O.path(second, first, x), { forced } = O.verdict({ first, second, x, guess: null, revealed: true });
    if (end === null) assert.equal(forced, null, `${first} ${second} ${x}`); else assert.ok(Math.abs(end - forced) < 1e-9, `${first} ${second} ${x}: ${end} vs ${forced}`);
  }
});

test('some pairs commute and some do not', () => {
  const same = (first, second) => [2, 0.5, -3].every((x) => Math.abs(O.path(first, second, x)[2] - O.path(second, first, x)[2]) < 1e-9);
  assert.ok(same('negate', 'double') && same('negate', 'recip'));
  assert.ok(!same('shift', 'recip') && !same('double', 'recip') && !same('shift', 'double'));
});

test('45° and 225° have slope 1 and opposite vectors; 90° has none', () => {
  assert.ok(Math.abs(T.slope(45) - 1) < 1e-12 && Math.abs(T.slope(225) - 1) < 1e-12);
  const [p, q] = [T.unit(45), T.unit(225)];
  assert.ok(Math.hypot(p[0] + q[0], p[1] + q[1]) < 1e-12);
  assert.equal(T.slope(90), null);
  assert.equal(T.slope(270), null);
  assert.equal(T.wrap(-5), 355);
});

test('exactly two whole-degree vectors meet each goal, half a turn apart', () => {
  for (const [key, g] of Object.entries(T.GOALS)) {
    const hits = Array.from({ length: 360 }, (_, d) => d).filter((d) => T.meets(d, key));
    assert.deepEqual(hits, [g.deg, g.deg + 180], key);
    assert.equal(T.nearby(g.deg + 181.5, key, 2), g.deg + 180);
    assert.equal(T.nearby(g.deg + 5, key, 2), null);
    if (key !== 'infinity') assert.ok(Math.abs(T.slope(g.deg) - { one: 1, root: -Math.sqrt(3) }[key]) < 1e-12);
  }
});

test('turning by α and then β adds the angles: the tangent addition formula, 90° and the pole included', () => {
  // In the slope chart y/x a turn by β sends t to (t + tan β)/(1 − t tan β), which is the matrix (cos β, sin β; −sin β, cos β).
  const turn = (b) => { const [c, s] = T.unit(b); return mat(c, s, -s, c); };
  for (let a = 0; a < 360; a += 15) for (let b = 0; b < 360; b += 15) {
    const [x, y] = T.unit(a), got = L.image(at(turn(b), y, x)), want = T.slope(T.wrap(a + b));
    if (want === null) assert.ok(got === null || Math.hypot(...got) > 1e12, `${a} + ${b}: ${got}`); else near(got, [want, 0], 1e-9);
  }
});

test('the tangent graph is drawn in three branches, none crossing 90° or 270°', () => {
  const s = T.scene(T.START, 760, 384), [, g] = s.charts, poles = [90, 270].map((d) => g.plot.x + (d / 360) * g.plot.w);
  const branches = s.strokes.find((q) => q.id === 'tangent').d.split('M').filter(Boolean).map((b) => b.split('L').map((p) => +p.split(',')[0]));
  assert.equal(branches.length, 3);
  for (const b of branches) for (const x of poles) assert.ok(Math.max(...b) < x || Math.min(...b) > x);
});

test('labels stay in the frame and off one another in every figure, side by side and stacked', () => {
  const bad = [];
  const look = (sc, name) => {
    for (const l of sc.labels) {
      if (l.box.x < 0 || l.box.y < 0 || l.box.x + l.box.w > sc.w || l.box.y + l.box.h > sc.h) bad.push(`${name}: ${l.text} leaves the frame`);
      for (const m of sc.labels) if (m.id > l.id && boxesOverlap(l.box, m.box)) bad.push(`${name}: ${l.text} overlaps ${m.text}`);
    }
  };
  for (const [w, h] of [[760, 384], [330, 686]]) {
    for (const key of Object.keys(L.EXAMPLES)) for (const revealed of [false, true]) for (let i = 0; i < 49; i++) {
      const p = [(i % 7) - 3, Math.floor(i / 7) - 3];
      if (p[0] || p[1]) look(L.scene({ ...L.opening(key), v: cx(...p), revealed }, w, h), `lines ${w} ${key} v=${p}`);
      look(L.scene({ ...L.opening(key), guess: L.EXAMPLES[key].view === 'lines' ? [p[0], 0] : p, revealed }, w, h), `lines ${w} ${key} G=${p}`);
    }
    for (const goal of Object.keys(T.GOALS)) for (let d = 0; d < 360; d += 5) for (const n of [0, 1, 2]) {
      const g = T.GOALS[goal].deg;
      look(T.scene({ deg: d, goal, found: [g, g + 180].slice(0, n) }, w, h), `tangent ${w} ${goal} ${d} ${n}`);
    }
  }
  for (const [w, h] of [[760, 290], [330, 495]]) {
    for (const first of Object.keys(O.MAPS)) for (const second of Object.keys(O.MAPS)) for (const revealed of [false, true]) for (const x of [null, -4, -2, -0.5, 0, 0.5, 1, 2, 4]) for (const guess of [null, -4, 0, 0.5, 4]) {
      look(O.scene({ first, second, x, guess, revealed }, w, h), `order ${w} ${first} ${second} ${x} ${guess}`);
    }
  }
  assert.deepEqual(bad.slice(0, 12), [], `${bad.length} problems`);
});
