#!/usr/bin/env node
// ABOUTME: Unit tests for the repeated-map figure without a browser: iterates against matrix powers, fixed points against
// ABOUTME: direct application, the kind of map, where orbits go, and every name in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { divide, fate, fixedPoints, flow, kindOf, orbit, pull, shiftFixing, withFixed } from '../js/figures/dynamics.mjs';
import { boxesOverlap } from '../js/figures/layout.mjs';
import * as S from '../js/figures/mobius-orbit-scene.mjs';
import { INFINITY, abs, add, apply, compose, det, distance, finite, mul, onSphere, sub, value } from '../js/figures/projective-line.mjs';

const same = (p, q, tol = 1e-9) => assert.ok(distance(p, q) < tol, `${value(p)} vs ${value(q)}`);
const cx = (z) => (Array.isArray(z) ? z : [z, 0]);
const mat = (a, b, c, d) => [[cx(a), cx(b)], [cx(c), cx(d)]];
const ZERO = finite(0), KS = [[0, 1], [Math.cos(1), Math.sin(1)], [2, 0], [0.5, 0], [0, 2], [-3, 0], [0.3, -0.4]];
const PLACES = [ZERO, INFINITY, finite(1), finite(-1), finite(0.5, 2), finite(-2.5, -0.35), finite(40, 9)];
const pairs = PLACES.flatMap((P) => PLACES.filter((Q) => Q !== P).map((Q) => [P, Q]));

test('iz returns after four steps, from every place and with the fixed points anywhere', () => {
  for (const [P, Q] of pairs) for (const z of PLACES) same(orbit(withFixed([0, 1], P, Q), z, 4)[4], z);
  assert.deepEqual(fate(mat([0, 1], 0, 0, 1), finite(1.5, 0.5), 24), { go: 'back', steps: 4 });
  assert.deepEqual(fate(mat(-1, 0, 0, 1), finite(2), 24), { go: 'back', steps: 2 });
});

test('a turn by 1 radian has not closed after 24 steps', () => {
  const m = mat([Math.cos(1), Math.sin(1)], 0, 0, 1), z = finite(1.5, 0.5), path = orbit(m, z, 24);
  assert.equal(fate(m, z, 24).go, 'round');
  assert.ok(path.slice(1).every((p) => distance(p, z) > 0.01));
  for (const p of path) assert.ok(Math.abs(abs(value(p)) - Math.hypot(1.5, 0.5)) < 1e-9);
});

test('z + 1 fixes infinity alone, and every orbit approaches it', () => {
  const m = shiftFixing(INFINITY), f = fixedPoints(m);
  same(apply(m, finite(2, 1)), finite(3, 1));
  assert.equal(f.length, 1);
  same(f[0].at, INFINITY);
  assert.equal(kindOf(m), 'parabolic');
  assert.ok(distance(orbit(m, finite(-3, 1), 2000)[2000], INFINITY) < 1e-3);
});

test('2z repels at 0 and attracts at infinity; 2iz does the same with a turn; the identity fixes everything', () => {
  for (const [m, kind] of [[mat(2, 0, 0, 1), 'hyperbolic'], [mat([0, 2], 0, 0, 1), 'loxodromic'], [mat(-2, 0, 0, 1), 'loxodromic']]) {
    const f = fixedPoints(m), at = (p) => f.find((x) => distance(x.at, p) < 1e-9);
    assert.equal(pull(at(ZERO).factor), 1);
    assert.equal(pull(at(INFINITY).factor), -1);
    assert.equal(kindOf(m), kind);
    same(fate(m, finite(0.1), 24).at, INFINITY);
  }
  const spiral = orbit(mat([0, 2], 0, 0, 1), finite(1), 3).map(value);
  [[1, 0], [0, 2], [-4, 0], [0, -8]].forEach((z, i) => assert.ok(abs(sub(spiral[i], z)) < 1e-9));
  assert.equal(fixedPoints(mat(3, 0, 0, 3)), 'all');
  assert.equal(kindOf(mat([0, 1], 0, 0, [0, 1])), 'identity');
  assert.equal(fate(mat(1, 0, 0, 1), finite(2), 24).go, 'still');
});

test('fixed points are fixed by direct application, are the chosen ones, and carry the chosen factor', () => {
  for (const [P, Q] of pairs) for (const k of KS) {
    const m = withFixed(k, P, Q), f = fixedPoints(m);
    same(apply(m, P), P); same(apply(m, Q), Q);
    assert.equal(f.length, 2);
    const at = f.find((x) => distance(x.at, P) < 1e-7), other = f.find((x) => x !== at);
    assert.ok(at && distance(other.at, Q) < 1e-7);
    assert.ok(abs(sub(at.factor, k)) < 1e-6 && abs(sub(mul(other.factor, k), [1, 0])) < 1e-6, `${k} at ${value(P)}, ${value(Q)}: ${at.factor}`);
  }
  for (const Q of PLACES) {
    const m = shiftFixing(Q), f = fixedPoints(m);
    same(apply(m, Q), Q);
    assert.ok(abs(sub(det(m), [1, 0])) < 1e-12);
    assert.equal(f.length, 1, `${value(Q)}`);
    assert.ok(distance(f[0].at, Q) < 1e-7);
  }
});

test('the factor is the derivative, measured by a small step', () => {
  const m = mat(2, 1, [0, 1], 3), h = 1e-6;
  for (const { at, factor } of fixedPoints(m)) {
    const z = value(at), d = divide(sub(value(apply(m, finite(z[0] + h, z[1]))), z), [h, 0]);
    assert.ok(abs(sub(d, factor)) < 1e-4);
  }
});

test('iterates agree with powers of the matrix, squared up', () => {
  for (const [P, Q] of pairs.slice(0, 20)) for (const m of [...KS.map((k) => withFixed(k, P, Q)), shiftFixing(Q)]) {
    const m2 = compose(m, m), m4 = compose(m2, m2), m8 = compose(m4, m4), m13 = compose(m8, compose(m4, m));
    for (const z of [finite(1.5, 0.5), finite(-0.3, 2)]) same(orbit(m, z, 13)[13], apply(m13, z), 1e-7);
  }
});

test('the kind is not read from the trace: a determinant-1 matrix with trace 1.5i, and one with real trace 1', () => {
  assert.equal(kindOf(mat([0, 2], 0, 0, [0, -0.5])), 'loxodromic');
  assert.equal(kindOf(mat(1, -1, 1, 0)), 'elliptic');
  assert.equal(fate(mat(1, -1, 1, 0), finite(2), 24).steps, 3);
});

test('the quiz: 2z/(z + 1) draws 5 to 1, (z − 1)/(z + 1) has order 4, z/(z + 1) fixes only 0', () => {
  same(fate(mat(2, 0, 1, 1), finite(5), 24).at, finite(1));
  assert.deepEqual(fate(mat(1, -1, 1, 1), finite(5), 24), { go: 'back', steps: 4 });
  assert.equal(fixedPoints(mat(1, 0, 1, 1)).length, 1);
  assert.equal(fixedPoints(mat(0, 1, 1, 0)).length, 2);
});

test('w-orbit: each map has its answer, whether the fixed points are at home or moved', () => {
  const want = { quarter: 'back', radian: 'round', stretch: 'Q', shrink: 'P', spiral: 'Q', shift: 'Q', identity: 'still' };
  for (const [map, key] of Object.entries(want)) for (const at of [{}, { P: finite(-1), Q: finite(1) }]) {
    const s = { ...S.START, ...at, map };
    assert.equal(S.answer(s).key, key, map);
    // The picture, stepped on its own, goes where the answer says.
    const path = orbit(S.matrix(s), s.z, 400);
    if (key === 'P' || key === 'Q') assert.ok(distance(path[400], s[key]) < 0.01, map);
  }
  assert.equal(S.answer({ ...S.START, z: ZERO }).key, 'still');
});

test('w-orbit: the readout keeps the answer back until the guess, then judges it', () => {
  assert.match(S.readoutTeX(S.START), /P=0\$, \$Q=\\infty\$\.\nWhat will/);
  assert.doesNotMatch(S.readoutTeX(S.START), /neutral|Elliptic/);
  assert.match(S.readoutTeX({ ...S.START, revealed: true, said: 'back' }), /comes back after \$4\$ steps, as you said/);
  assert.match(S.readoutTeX({ ...S.START, revealed: true, said: 'P', n: 2 }), /not what you said\. \$T\^\{2\}\(z\)=-1\.5 - 0\.5i/);
  assert.match(S.readoutTeX({ ...S.START, map: 'shift', revealed: true }), /One fixed point: \$Q=\\infty/);
  assert.match(S.readoutTeX({ ...S.START, map: 'identity' }), /Every point is fixed/);
});

test('w-orbit: P and Q cannot meet, and a move forgets the checked guess', () => {
  const s = { ...S.START, P: finite(-1), Q: finite(1), said: 'back' };
  assert.equal(S.moved(s, 'P', finite(1)), s);
  assert.equal(S.moved(s, 'P', finite(0)).said, '');
  assert.equal(S.moved({ ...s, map: 'shift' }, 'Q', finite(-1)).Q[0][0], finite(-1)[0][0]);
});

test('both charts show one point: the coordinates are reciprocal', () => {
  for (const p of PLACES.slice(2)) assert.ok(abs(sub(mul(S.coordinate(p, 0), S.coordinate(p, 1)), [1, 0])) < 1e-9);
  assert.equal(S.coordinate(INFINITY, 0), null);
  assert.deepEqual(add(S.coordinate(INFINITY, 1), [0, 0]), [0, 0]);
  same(S.pointIn([0, 0], 1), INFINITY);
});

test('the sphere: 0 at the bottom, infinity at the top, |z| = 1 on the equator, and distance is half the chord', () => {
  assert.deepEqual([ZERO, INFINITY, finite(1), finite(0, -1)].map((p) => onSphere(p).map((v) => v + 0)), [[0, 0, -1], [0, 0, 1], [1, 0, 0], [0, -1, 0]]);
  for (const [p, q] of pairs) {
    const a = onSphere(p), b = onSphere(q);
    assert.ok(Math.abs(Math.hypot(...a) - 1) < 1e-12);
    assert.ok(Math.abs(Math.hypot(...a.map((v, i) => v - b[i])) - 2 * distance(p, q)) < 1e-9);
  }
});

test('the curve on the sphere passes through every step the matrix makes, and joins the fixed points', () => {
  const near = (p, c, tol) => assert.ok(Math.min(...c.map((q) => distance(p, q))) < tol, `${value(p)} is off the curve`);
  for (const k of [...KS, null]) for (const [P, Q] of [[ZERO, INFINITY], [finite(-1), finite(1)], [finite(0.5, 2), finite(-2.5, -0.35)]]) {
    const z = finite(1.5, 0.5), m = k ? withFixed(k, P, Q) : shiftFixing(Q), steps = orbit(m, z, 5), { all, ahead } = flow(k, P, Q, z, 5);
    for (const p of steps) { near(p, all, 0.09); near(p, ahead, 0.06); }
    same(ahead[0], z);
    if (!k || pull(k)) { near(Q, all, 1e-2); near(k ? P : Q, all, 1e-2); } else same(all[0], all[all.length - 1]);
  }
  // Whole steps are met exactly, not only nearly.
  same(flow([0, 2], finite(-1), finite(1), finite(1.5, 0.5), 5).ahead.at(-1), orbit(withFixed([0, 2], finite(-1), finite(1)), finite(1.5, 0.5), 5)[5]);
  assert.deepEqual([flow([1, 0], ZERO, INFINITY, finite(2), 3), flow([2, 0], ZERO, INFINITY, INFINITY, 3), flow(null, ZERO, INFINITY, INFINITY, 3)].map((f) => f.all.length + f.ahead.length), [0, 0, 0]);
});

test('w-orbit on the sphere: the same points, and no curve before the guess', () => {
  for (const map of Object.keys(S.MAPS)) for (const revealed of [false, true]) {
    const st = { ...S.START, map, revealed, n: revealed ? 3 : 0, cloud: true }, sol = S.solid(st), curve = sol.curves.find((c) => c.id === 'curve');
    assert.equal(curve.points.length > 1, revealed && map !== 'identity', map);
    for (const c of sol.curves) for (const p of c.points) assert.ok(p.every(Number.isFinite));
    const now = sol.dots.find((d) => d.id === 'now');
    if (!revealed) assert.equal(now, undefined); else onSphere(orbit(S.matrix(st), st.z, 3)[3]).forEach((v, i) => assert.ok(Math.abs(v - now.p[i]) < 1e-9));
    assert.equal(sol.dots.filter((d) => d.id[0] === 'c').length, 60);
  }
  assert.deepEqual(S.solid(S.moved({ ...S.START }, 'P', finite(-1))).dots.map((d) => d.text).filter(Boolean), ['P', 'Q', 'z', '0']);
});

test('names stay in the frame and off one another, side by side and stacked', () => {
  const bad = [];
  for (const [w, h] of [[760, 384], [330, 686], [300, 624]]) for (const map of Object.keys(S.MAPS)) for (const n of [0, 1, 4, 24]) for (const revealed of [false, true])
    for (const at of [{}, { P: finite(-1), Q: finite(1) }, { P: finite(3, 3), Q: finite(-3, 2.9) }]) for (const z of [finite(1.5, 0.5), finite(-3, -3), finite(0.1), finite(0.95, 0.05)]) {
      const sc = S.scene({ ...S.START, ...at, map, n, z, revealed }, w, h), name = `${w} ${map} ${n} ${value(z)}`;
      for (const l of sc.labels) {
        if (!l.box || l.box.x < 0 || l.box.y < 0 || l.box.x + l.box.w > w || l.box.y + l.box.h > h) bad.push(`${name}: ${l.text} leaves the frame`);
        else for (const m of sc.labels) if (m.id > l.id && boxesOverlap(l.box, m.box)) bad.push(`${name}: ${l.text} overlaps ${m.text}`);
      }
      for (const d of sc.dots) if (!d.p.every(Number.isFinite)) bad.push(`${name}: ${d.id} is nowhere`);
      if (sc.strokes.some((x) => /NaN|Infinity/.test(x.d))) bad.push(`${name}: a broken path`);
    }
  assert.deepEqual(bad.slice(0, 12), [], `${bad.length} problems`);
});
