#!/usr/bin/env node
// ABOUTME: Unit tests for the moving-observer figure without a browser: the boost on four-vectors against the same boost as a
// ABOUTME: matrix on the sky, over several headings and the poles, and the figure's verdicts, readout and names.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { angle, boostMatrix, boosted, direction, inSky, seen } from '../js/figures/celestial.mjs';
import { fixedPoints, kindOf, pull } from '../js/figures/dynamics.mjs';
import { boxesOverlap } from '../js/figures/layout.mjs';
import * as S from '../js/figures/mobius-sky-scene.mjs';
import { INFINITY, apply, compose, det, distance, finite, value } from '../js/figures/projective-line.mjs';

const UP = [0, 0, 1], DOWN = [0, 0, -1];
const unit = (v) => v.map((x) => x / Math.hypot(...v));
const HEADINGS = [UP, DOWN, [1, 0, 0], [0, 1, 0], [2 / 3, 2 / 3, 1 / 3], unit([-1, 2, -3]), unit([1e-9, 0, 1])];
const STARS = [UP, DOWN, ...HEADINGS, [-1, 0, 0], unit([1, 1, 0]), unit([3, -1, 2]), unit([-0.2, 0.1, 0.97]), unit([0.3, 0.4, -5])];
const ETAS = [-2, -0.7, 0, 1e-6, 0.3, 1, 2, 5];
const near = (a, b, tol = 1e-9) => assert.ok(a.every((v, i) => Math.abs(v - b[i]) < tol), `${a} vs ${b}`);

test('a direction and its number: up is infinity, down is 0, and the two undo each other', () => {
  assert.deepEqual([UP, DOWN, [1, 0, 0], [0, 1, 0]].map((n) => value(inSky(n))), [null, [0, 0], [1, 0], [0, 1]]);
  for (const n of STARS) {
    near(direction(inSky(n)), n);
    if (n[2] < 0.999) near(value(inSky(n)), [n[0] / (1 - n[2]), n[1] / (1 - n[2])]);
  }
});

test('the four-vector and the matrix agree on every heading, star and speed, the poles included', () => {
  for (const u of HEADINGS) for (const n of STARS) for (const eta of ETAS) near(direction(apply(boostMatrix(u, eta), inSky(n))), seen(n, u, eta), 1e-8);
});

test('a light-like vector stays light-like, and the matrix has determinant 1', () => {
  for (const u of HEADINGS) for (const eta of ETAS) {
    near(det(boostMatrix(u, eta)), [1, 0], 1e-9);
    for (const n of STARS) { const [t, ...x] = boosted([1, ...n], u, eta); assert.ok(t > 0 && Math.abs(t - Math.hypot(...x)) < 1e-9 * t); }
  }
});

test('straight up the map is z → e^η z, with entries e^(±η/2) on the diagonal', () => {
  near(boostMatrix(UP, 0.7).flat(2), [Math.exp(0.35), 0, 0, 0, 0, 0, Math.exp(-0.35), 0]);
  near(value(apply(boostMatrix(UP, 0.7), finite(0.6, 0.8))), [0.6 * Math.exp(0.7), 0.8 * Math.exp(0.7)]);
});

test('speed 0 moves nothing, the opposite speed undoes, and rapidities on one heading add', () => {
  for (const u of HEADINGS) for (const n of STARS) {
    near(seen(n, u, 0), n);
    near(seen(seen(n, u, 1.3), u, -1.3), n);
    near(seen(seen(n, u, 0.4), u, 0.9), seen(n, u, 1.3));
  }
  assert.ok(distance(apply(compose(boostMatrix(HEADINGS[4], 0.4), boostMatrix(HEADINGS[4], 0.9)), finite(2, 1)), apply(boostMatrix(HEADINGS[4], 1.3), finite(2, 1))) < 1e-12);
});

test('the heading and its opposite stay; a star at right angles is seen at cos θ = tanh η', () => {
  for (const u of HEADINGS) for (const eta of ETAS) {
    near(seen(u, u, eta), u);
    near(seen(u.map((v) => -v), u, eta), u.map((v) => -v));
  }
  for (const eta of ETAS) for (const n of [[1, 0, 0], [0, -1, 0], unit([1, 1, 0])]) assert.ok(Math.abs(seen(n, UP, eta)[2] - Math.tanh(eta)) < 1e-12);
});

test('a boost is hyperbolic: it attracts at the heading and repels behind, with factors e^(−η) and e^η', () => {
  for (const u of HEADINGS.slice(0, 6)) {
    const m = boostMatrix(u, 1), f = fixedPoints(m);
    assert.equal(kindOf(m), 'hyperbolic');
    const ahead = f.find((p) => distance(p.at, inSky(u)) < 1e-9), behind = f.find((p) => distance(p.at, inSky(u.map((v) => -v))) < 1e-9);
    assert.ok(Math.abs(ahead.factor[0] - Math.exp(-1)) < 1e-9 && pull(ahead.factor) === -1 && Math.abs(behind.factor[0] - Math.E) < 1e-9);
  }
});

test('the quiz: 60° at half the speed of light, rapidities ln 2 and ln 3, and (5z + 3)/(3z + 5) heads for 1', () => {
  assert.ok(Math.abs(angle(seen([1, 0, 0], UP, Math.atanh(0.5)), UP) - 60) < 1e-9);
  assert.ok(Math.abs(Math.tanh(Math.log(6)) - 35 / 37) < 1e-12);
  const m = [[[5, 0], [3, 0]], [[3, 0], [5, 0]]], b = boostMatrix([1, 0, 0], Math.log(4));
  for (const z of [finite(0), finite(2, 1), INFINITY]) assert.ok(distance(apply(m, z), apply(b, z)) < 1e-12);
});

test('w-sky: the verdict, from the four-vector, agrees with where the matrix draws the star', () => {
  assert.equal(S.answer(S.START), 'ahead');
  for (const axis of Object.keys(S.AXES)) for (const eta of [-2, -0.7, 0, 0.7, 2]) for (const p of [...S.STARS, inSky(S.AXES[axis].u), finite(1), finite(1, 1), finite(0)]) {
    const s = { ...S.START, axis, eta, S: p }, u = S.AXES[axis].u, d = angle(direction(p), u) - angle(direction(S.moved(s, p)), u);
    assert.equal(S.answer(s), Math.abs(d) < 1e-6 ? 'same' : d > 0 ? 'ahead' : 'behind', `${axis} ${eta} ${value(p)}`);
  }
  assert.equal(S.answer({ ...S.START, S: finite(0) }), 'same');
});

test('w-sky: a star dead ahead or dead behind stays at every speed, and one a fine key step away does not', () => {
  assert.equal(S.answer({ ...S.START, axis: 'tilted', eta: -1.1, S: finite(-0.5, -0.5) }), 'same');
  const fixed = { up: [[0, 0]], one: [[1, 0], [-1, 0]], i: [[0, 1], [0, -1]], tilted: [[1, 1], [-0.5, -0.5]] };
  for (const axis of Object.keys(S.AXES)) for (let k = -20; k <= 20; k++) for (const [x, y] of fixed[axis]) {
    if (k === 0) continue;
    const at = (dx, dy) => S.answer({ ...S.START, axis, eta: k / 10, S: finite(x + dx, y + dy) });
    assert.equal(at(0, 0), 'same', `${axis} ${k / 10} ${x} ${y}`);
    for (const [dx, dy] of [[0.01, 0], [-0.01, 0], [0, 0.01], [0, -0.01]]) assert.equal(at(dx, dy), k > 0 ? 'ahead' : 'behind', `${axis} ${k / 10} ${x + dx} ${y + dy}`);
  }
});

test('w-sky: nothing of the answer shows before the guess, and the readout then judges it', () => {
  const sc = S.scene(S.START, 400, 320), sol = S.solid(S.START);
  assert.ok(!sc.dots.some((d) => d.id === 'S1') && !sol.dots.some((d) => d.id === 'S1') && sc.strokes.find((x) => x.id === 'seen').d === '');
  assert.match(S.readoutTeX(S.START), /\$90\^\\circ\$ from the heading\. Where do you see it/);
  assert.match(S.readoutTeX({ ...S.START, revealed: true, said: 'behind' }), /\$53\^\\circ\$ from the heading: nearer to the heading, not what you said/);
  assert.match(S.readoutTeX({ ...S.START, revealed: true, said: 'ahead' }), /, as you said/);
});

test('names stay in the frame and off one another, and every curve in space is finite', () => {
  for (const [w, h] of [[400, 320], [340, 272], [300, 240]]) for (const axis of Object.keys(S.AXES)) for (const eta of [-2, 0, 0.7, 2]) for (const p of [finite(0.6, 0.8), finite(0), finite(1), finite(1, 1), finite(-2.5, 2)]) {
    const s = { ...S.START, axis, eta, S: p, revealed: true }, { labels } = S.scene(s, w, h);
    for (const l of labels) assert.ok(l.box.x >= -0.5 && l.box.y >= -0.5 && l.box.x + l.box.w <= w + 0.5 && l.box.y + l.box.h <= h + 0.5, `${l.text} leaves the frame`);
    labels.forEach((a, i) => labels.slice(i + 1).forEach((b) => assert.ok(!boxesOverlap(a.box, b.box), `${a.text} overlaps ${b.text}: ${axis} ${eta} ${value(p)} ${w}`)));
    for (const c of S.solid(s).curves) for (const q of c.points) assert.ok(q.every(Number.isFinite));
  }
});
