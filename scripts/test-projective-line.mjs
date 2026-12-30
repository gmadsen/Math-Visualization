#!/usr/bin/env node
// ABOUTME: Unit tests for js/figures/projective-line.mjs, the mathematics under the Möbius figures, without a browser:
// ABOUTME: maps of triples (infinity, near collisions), the cross-ratio, the forced fourth point, images of lines.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EPS, INFINITY, abs, add, apply, arcNear, compose, crossRatio, det, distance, finite, fourthPoint, imageCircle, inverse, line, mapOfTriples, mul, point, scale, separation, sub, value } from '../js/figures/projective-line.mjs';

const f = finite, inf = INFINITY;
const same = (p, q, tol = 1e-10, msg = '') => assert.ok(distance(p, q) < tol, `${msg} ${value(p)} vs ${value(q)}`);

// A fixed pseudo-random sequence: the same cases on every run.
function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1; }
function randomPoint(r) { return point([r(), r()], [r(), r()]); }

test('points: scaling does not matter, infinity is a point, [0, 0] is not', () => {
  same(point([2, 0], [1, 0]), point([-6, 0], [-3, 0]));
  same(point([0, 5], [0, 0]), inf);
  assert.equal(value(inf), null);
  assert.throws(() => point([0, 0], [0, 0]), RangeError);
  assert.deepEqual(value(f(1e6, -2)).map((v) => +v.toFixed(3)), [1e6, -2], 'a large finite value is not infinity');
});

test('identical triples give the identity', () => {
  for (const t of [[f(0), f(1), inf], [f(1, 2), f(-3), f(0, 1)]]) {
    const m = mapOfTriples(t, t);
    for (const p of [f(0), f(2, -1), f(100), inf]) same(apply(m, p), p);
  }
});

test('(0, 1, ∞) → (∞, 1, 0) is 1/z: 2 goes to 1/2, 2i to −i/2, 0 and ∞ change places', () => {
  const m = mapOfTriples([f(0), f(1), inf], [inf, f(1), f(0)]);
  same(apply(m, f(2)), f(0.5));
  same(apply(m, f(0, 2)), f(0, -0.5));
  assert.equal(value(apply(m, f(0))), null);
  same(apply(m, inf), f(0));
});

test('(0, 1, ∞) → (−1, 0, 1) is (z − 1)/(z + 1), and fixes i; 0, 1, ∞ → 0, 1, 2 is 2z/(z + 1)', () => {
  const m = mapOfTriples([f(0), f(1), inf], [f(-1), f(0), f(1)]);
  same(apply(m, f(0, 1)), f(0, 1));
  same(apply(m, f(3)), f(0.5));
  assert.equal(value(apply(m, f(-1))), null);
  same(apply(mapOfTriples([f(0), f(1), inf], [f(0), f(1), f(2)]), f(3)), f(1.5));
});

test('any triple goes to any other in order, and a fourth point to the one its cross-ratio forces', () => {
  const r = rng(7);
  for (let i = 0; i < 2000; i++) {
    const s = [0, 1, 2].map(() => randomPoint(r)), t = [0, 1, 2].map(() => randomPoint(r)), d = randomPoint(r);
    if (Math.min(separation(s), separation(t)) < 0.01) continue;
    const m = mapOfTriples(s, t);
    assert.ok(abs(det(m)) > 1e-9);
    s.forEach((p, k) => same(apply(m, p), t[k], 1e-9));
    // Two computations that share no step: the matrix, and the ratio solved for d.
    same(apply(m, d), fourthPoint(...t, crossRatio(...s, d)), 1e-7);
    same(crossRatio(...s, d), crossRatio(...t, apply(m, d)), 1e-7);
    same(apply(inverse(m), apply(m, d)), d, 1e-8);
    same(apply(compose(m, inverse(m)), d), d, 1e-8);
  }
});

test('triples with exact infinity on either side', () => {
  const r = rng(11);
  for (let i = 0; i < 300; i++) {
    const s = [randomPoint(r), randomPoint(r), randomPoint(r)], t = [randomPoint(r), randomPoint(r), randomPoint(r)];
    s[i % 3] = inf; t[(i + 1) % 3] = inf;
    if (Math.min(separation(s), separation(t)) < 0.01) continue;
    const m = mapOfTriples(s, t);
    s.forEach((p, k) => same(apply(m, p), t[k], 1e-9));
  }
});

test('the cross-ratio: [0, 1; 2, 3] = 4/3, its values where d meets an anchor, and 0/0', () => {
  same(crossRatio(f(0), f(1), f(2), f(3)), f(4 / 3));
  const [a, b, c] = [f(1, 1), f(-2), f(0, 3)];
  same(crossRatio(a, b, c, a), inf);
  same(crossRatio(a, b, c, b), f(0));
  same(crossRatio(a, b, c, c), f(1));
  same(crossRatio(inf, f(0), f(1), f(5, 2)), f(5, 2), 1e-12, '[∞, 0; 1, d] = d');
  assert.equal(crossRatio(a, a, c, a), null);
  same(crossRatio(f(1), f(2), f(3), f(5)), f(3 / 2));
});

test('a collision has no map, a near collision has one, and separating recovers', () => {
  const t = [f(0), f(1), inf];
  assert.equal(mapOfTriples([f(1), f(1), f(2)], t), null);
  assert.equal(mapOfTriples(t, [inf, f(3), inf]), null);
  const near = [f(1), f(1 + 1e-6), f(2)], m = mapOfTriples(near, t);
  near.forEach((p, k) => same(apply(m, p), t[k], 1e-8));
  assert.ok(separation(near) < 1e-5);
  same(apply(mapOfTriples([f(1), f(1.5), f(2)], t), f(1.5)), f(1));
});

const on = ({ A, B, C }, w) => A * (w[0] ** 2 + w[1] ** 2) + 2 * (B[0] * w[0] + B[1] * w[1]) + C;

test('images of lines pass through the images of their points, infinity included', () => {
  const r = rng(23);
  for (let i = 0; i < 500; i++) {
    const s = [0, 1, 2].map(() => randomPoint(r)), t = [0, 1, 2].map(() => randomPoint(r));
    if (Math.min(separation(s), separation(t)) < 0.05) continue;
    const m = mapOfTriples(s, t), z = [3 * r(), 3 * r()], d = [r(), r()];
    const image = imageCircle(m, line(z, d));
    for (const u of [-2, -0.5, 0, 1, 4, null]) {
      const w = value(apply(m, u === null ? inf : f(...add(z, scale(d, u)))));
      if (w) assert.ok(Math.abs(on(image, w)) < 1e-8 * (1 + abs(w) ** 2), `${u}: ${on(image, w)}`);
    }
  }
});

test('under 1/z the line Re z = 1/2 becomes |w − 1| = 1, and a line through 0 stays a line', () => {
  const m = [[[0, 0], [1, 0]], [[1, 0], [0, 0]]];
  const c = imageCircle(m, line([0.5, 0], [0, 1]));
  for (const w of [[0, 0], [2, 0], [1, 1], [1, -1]]) assert.ok(Math.abs(on(c, w)) < 1e-12);
  assert.ok(Math.abs(imageCircle(m, line([0, 0], [1, 2])).A) < 1e-15);
});

test('arcNear draws points of the curve, for small circles, huge ones and lines, and covers what is in reach', () => {
  for (const radius of [0.3, 1, 5, 5.1, 80, 1e5, 1e9]) {
    // The circle of this radius through 0.4, centred on the negative real axis.
    const x = 0.4 - radius, circle = { A: 1 / radius, B: [-x / radius, 0], C: (x * x - radius * radius) / radius };
    const arc = arcNear(circle, [0, 0], 5);
    for (const w of arc) assert.ok(Math.abs(abs(sub(w, [x, 0])) - radius) < 1e-6 * Math.max(1, radius / 1e3), `radius ${radius}`);
    const top = Math.max(...arc.map((w) => w[1]));
    assert.ok(top >= Math.min(radius, 4.9) - 1e-3, `radius ${radius} reaches ${top}`);
  }
  const straight = arcNear(line([0.4, 0], [0, 1]), [0, 0], 5);
  assert.ok(straight.every((w) => Math.abs(w[0] - 0.4) < 1e-12) && Math.abs(straight[0][1]) >= 5 - 1e-9);
  assert.equal(arcNear(line([9, 0], [0, 1]), [0, 0], 5), null);
});

test('EPS is chordal: 1e-13 apart is one point, 1e-9 apart is two', () => {
  assert.ok(distance(f(1), f(1 + 1e-13)) < EPS);
  assert.ok(distance(f(1), f(1 + 1e-9)) > EPS);
  assert.deepEqual(mul([0, 1], [0, 1]), [-1, 0]);
});
