#!/usr/bin/env node
// ABOUTME: Unit tests for the Möbius chapter's circle figures without a browser: shadows of circles on the sphere against
// ABOUTME: rays from the north pole, images of circles under 1/z against their points, and every name in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import * as I from '../js/figures/mobius-invert-scene.mjs';
import * as S from '../js/figures/mobius-sphere-scene.mjs';
import { abs, sub } from '../js/figures/projective-line.mjs';

/** A|w|² + 2 Re(conj(B) w) + C, against its largest term or coefficient. */
const off = ({ A, B, C }, w) => { const t = [A * (w[0] ** 2 + w[1] ** 2), 2 * (B[0] * w[0] + B[1] * w[1]), C]; return Math.abs(t[0] + t[1] + t[2]) / Math.max(...t.map(Math.abs), Math.abs(A), abs(B), Math.abs(C)); };
const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${a} vs ${b}`);
const CUTS = [];
for (let a = 0; a < 360; a += 10) for (const b of [30, 90, 91, 170, 265]) { const g = Math.abs(a - b); if (Math.min(g, 360 - g) >= S.APART) CUTS.push({ a, b, c: 45 }); }

test('w-sphere: the point over z and the shadow undo each other, and lie on the sphere', () => {
  for (const z of [[0, 0], [1, 0], [-0.3, 2], [12, -40]]) {
    const p = S.over(z);
    near(Math.hypot(...p), 1);
    assert.ok(abs(sub(S.shadow(p), z)) < 1e-9);
  }
  assert.equal(S.shadow([0, 0, 1]), null);
});

test('w-sphere: every point of the cut is on the sphere, and its ray lands on the shadow the equation gives', () => {
  for (const s of CUTS) {
    const circle = S.shadowCircle(s);
    for (let d = 0; d < 360; d += 15) {
      const p = S.onSection(s, d), z = S.shadow(p);
      near(Math.hypot(...p), 1);
      if (z) assert.ok(off(circle, z) < 1e-9, `${s.a} ${s.b} at ${d}: ${off(circle, z)}`);
    }
  }
});

test('w-sphere: the shadow is a line exactly when the cut passes through N, and then N is its point at infinity', () => {
  for (const s of CUTS) assert.equal(S.shadowCircle(s).A === 0, s.a === 90 || s.b === 90);
  const s = { a: 200, b: 90, c: 180 }, x = S.shadow(S.onSection(s, 0))[0];
  assert.equal(S.shadow(S.onSection(s, 180)), null);
  for (let d = 10; d < 180; d += 10) near(S.shadow(S.onSection(s, d))[0], x);
  // Towards N the shadow runs off to infinity.
  assert.ok(abs(S.shadow(S.onSection(s, 179))) > 50);
  assert.match(S.readoutTeX(s), /goes through \$N\$.*line.*\nThe point \$C\$ is at \$N\$/);
});

test('w-sphere: a line in the plane, with infinity, is one circle of the sphere', () => {
  // Re z = −0.7: the points over it lie on one plane, and that plane goes through N.
  const [p, q, r, u] = [-3, 0, 0.5, 40].map((y) => S.over([-0.7, y])), N = [0, 0, 1];
  const minus = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a.reduce((t, v, i) => t + v * b[i], 0);
  const n = cross(minus(q, p), minus(r, p));
  for (const v of [u, N]) near(dot(n, minus(v, p)), 0);
});

test('w-sphere: N catches A and B from 4 degrees, a step leaves it, and the ends stay apart', () => {
  assert.equal(S.turned(S.START, 'b', 86.2).b, 90);
  assert.equal(S.turned(S.START, 'b', 94).b, 90);
  assert.equal(S.turned({ ...S.START, b: 90 }, 'b', 95).b, 95);
  assert.equal(S.turned(S.START, 'b', -30).b, 330);
  assert.equal(S.turned(S.START, 'b', 203), S.START);
  assert.equal(S.turned({ ...S.START, a: 356 }, 'b', 2).b, S.START.b);
});

test('the button takes the plane through N from everywhere, by its nearer end, and keeps the two ends apart', () => {
  assert.deepEqual(S.throughN(S.START), { ...S.START, b: 90 });
  assert.deepEqual(S.throughN({ ...S.START, a: 95 }), { ...S.START, a: 90 });
  assert.deepEqual(S.throughN({ ...S.START, a: 85 }), { ...S.START, a: 90 });
  assert.deepEqual(S.throughN({ ...S.START, a: 95, b: 85 }), { ...S.START, a: 98, b: 90 });
  for (let a = 0; a < 360; a++) for (let b = 0; b < 360; b++) {
    const gap = Math.abs(a - b);
    if (Math.min(gap, 360 - gap) < S.APART) continue;
    const t = S.throughN({ ...S.START, a, b }), now = Math.abs(t.a - t.b);
    assert.ok(S.isLine(t) && Math.min(now, 360 - now) >= S.APART, `${a}, ${b}`);
  }
});

test('w-sphere: what is drawn in space stays on the ground drawn, and is finite', () => {
  for (const s of CUTS) for (const c of [0, 45, 180]) {
    const { curves, dots, faces } = S.solid({ ...s, c });
    for (const v of [...curves.flatMap((x) => x.points), ...dots.map((d) => d.p), ...faces.flatMap((f) => f.corners)]) assert.ok(v.every(Number.isFinite), `${s.a} ${s.b}`);
    for (const x of curves.filter((k) => k.id.startsWith('shadow'))) for (const [a, b, t] of x.points) assert.ok(Math.abs(a) <= S.REACH + 1e-6 && Math.abs(b) <= S.REACH + 1e-6 && t === 0, `${s.a} ${s.b}: ${a}, ${b}`);
    for (const r of curves.filter((k) => k.id.startsWith('ray'))) assert.ok(Math.abs(r.points[1][0]) <= S.REACH + 1e-6 && Math.abs(r.points[1][1]) <= S.REACH + 1e-6 && r.points[1][2] > -1.01);
  }
});

test('w-invert: |z − 1| = 1 goes to Re w = 1/2, 0.9 and 1.1 to circles on either side, the unit circle to itself', () => {
  const at = (r, c = [1, 0]) => ({ ...I.START, c, r }), one = I.curves(at(1)).image;
  assert.equal(I.answer(at(1)), 'line');
  near(one.A, 0); near(-one.C / (2 * one.B[0]), 0.5); near(one.B[1], 0);
  const [small, large] = [0.9, 1.1].map((r) => { const { A, B, C } = I.curves(at(r)).image, x = -B[0] / A, k = Math.sqrt(B[0] ** 2 - A * C) / Math.abs(A); return [x - k, x + k]; });
  near(small[0], 1 / 1.9); near(small[1], 10); // right of the line, 0 outside
  near(large[1], 1 / 2.1); near(large[0], -10); // left of it, 0 inside
  assert.deepEqual([I.answer(at(0.9)), I.answer(at(1.1))], ['beside', 'around']);
  const unit = I.curves(at(1, [0, 0])).image;
  near(-unit.C / unit.A, 1); near(abs(unit.B), 0);
});

test('w-invert: 1/z of every point of the circle is on the image, wherever the circle is', () => {
  for (let x = -3; x <= 3; x += 0.75) for (const y of [-2, 0, 0.8]) for (const r of [0.1, 0.6, 1, 2.5]) {
    const s = I.moved(I.START, { c: [x, y], r }), { image } = I.curves(s);
    for (let d = 0.01; d < 6.28; d += 0.4) {
      const z = [s.c[0] + s.r * Math.cos(d), s.c[1] + s.r * Math.sin(d)], n = z[0] ** 2 + z[1] ** 2;
      assert.ok(off(image, [z[0] / n, -z[1] / n]) < 1e-7);
    }
    // The verdict, from where 0 lies, against the picture's equation: its value at w = 0 has the sign of being outside or in.
    const kind = Math.abs(image.A) < 1e-9 ? 'line' : image.C * image.A > 0 ? 'beside' : 'around';
    assert.equal(I.answer(s), kind, `${s.c} ${s.r}`);
  }
});

test('w-invert: exact contact is found off the axes too, and the readout keeps the answer back', () => {
  assert.equal(I.answer({ ...I.START, c: [0.6, 0.8], r: 1 }), 'line');
  assert.equal(I.answer({ ...I.START, c: [0.65, 0.8], r: 1 }), 'beside');
  assert.doesNotMatch(I.readoutTeX(I.START), /line/);
  assert.match(I.readoutTeX({ ...I.START, revealed: true, said: 'around' }), /the line \$\\operatorname\{Re\}w=0\.5\$\. Not what you said/);
  assert.match(I.readoutTeX({ ...I.START, c: [0, 1], revealed: true }), /the line \$\\operatorname\{Im\}w=-0\.5\$/);
  assert.match(I.readoutTeX({ ...I.START, c: [0, 0], revealed: true, said: 'around' }), /centre \$0\$ and radius \$1\$\. As you said/);
});

test('the quiz: the image of |z − 2| = 2 is Re w = 1/4, and |z − 1| = 1/2 has an image of radius 2/3', () => {
  const a = I.curves({ ...I.START, c: [2, 0], r: 2 }).image, { A, B, C } = I.curves({ ...I.START, r: 0.5 }).image;
  near(-a.C / (2 * a.B[0]), 0.25);
  near(Math.sqrt(B[0] ** 2 - A * C) / Math.abs(A), 2 / 3);
});

test('names stay in the frame and off one another, side by side and stacked', () => {
  const bad = [];
  const look = (sc, name) => {
    for (const l of sc.labels) {
      if (!l.box || l.box.x < 0 || l.box.y < 0 || l.box.x + l.box.w > sc.w || l.box.y + l.box.h > sc.h) bad.push(`${name}: ${l.text} leaves the frame`);
      else for (const m of sc.labels) if (m.id > l.id && boxesOverlap(l.box, m.box)) bad.push(`${name}: ${l.text} overlaps ${m.text}`);
    }
    if (sc.strokes.some((x) => /NaN|Infinity/.test(x.d))) bad.push(`${name}: a broken path`);
  };
  for (const s of CUTS) for (const [w, h] of [[400, 320], [300, 240]]) look(S.scene(s, w, h), `sphere ${w} ${s.a} ${s.b}`);
  for (let x = -3; x <= 3; x += 1) for (const y of [-3, 0, 0.8, 3]) for (const r of [0.1, 1, 2.5]) for (const revealed of [false, true]) for (const [w, h] of [[760, 384], [330, 686]]) look(I.scene({ ...I.START, c: [x, y], r, revealed }, w, h), `invert ${w} ${x},${y} ${r}`);
  assert.deepEqual(bad.slice(0, 12), [], `${bad.length} problems`);
});
