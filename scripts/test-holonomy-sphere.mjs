#!/usr/bin/env node
// ABOUTME: Unit tests for the 3D holonomy-sphere showcase pilot (#849) without a browser:
// ABOUTME: verifies exact Levi-Civita parallel transport (∇_{γ'} v = 0), Gauss-Bonnet area = holonomy, solid geometry, and label placement.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import * as H from '../js/figures/holonomy-sphere-scene.mjs';

const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm3 = (a) => Math.hypot(a[0], a[1], a[2]);
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b} (tol ${tol})`);

const STATES = [
  { loop: 'triangle', thetaDeg: 60, t: 0 },
  { loop: 'triangle', thetaDeg: 60, t: 0.5 },
  { loop: 'triangle', thetaDeg: 60, t: 1 },
  { loop: 'small', thetaDeg: 60, t: 0 },
  { loop: 'small', thetaDeg: 60, t: 1 },
  { loop: 'latitude', thetaDeg: 30, t: 0.4 },
  { loop: 'latitude', thetaDeg: 60, t: 1 },
  { loop: 'latitude', thetaDeg: 90, t: 1 },
];

test('every loop point lies on S² and every transported vector is unit-length and tangent', () => {
  for (const s of STATES) {
    for (let k = 0; k <= 40; k++) {
      const t = k / 40;
      const p = H.pointOnLoop(s, t);
      const v = H.transportedVector(s, t);
      near(norm3(p), 1, 1e-12);
      near(norm3(v), 1, 1e-12);
      near(dot3(p, v), 0, 1e-12);
    }
  }
});

test('Levi-Civita covariant derivative (dv/dt)^T vanishes independently along smooth arcs', () => {
  const eps = 1e-5;
  for (const s of [
    { loop: 'latitude', thetaDeg: 25, t: 0 },
    { loop: 'latitude', thetaDeg: 60, t: 0 },
    { loop: 'latitude', thetaDeg: 85, t: 0 },
    { loop: 'triangle', thetaDeg: 60, t: 0 },
    { loop: 'small', thetaDeg: 60, t: 0 },
  ]) {
    // Sample interior points away from triangle corners (t = 1/3, 2/3).
    const ts = [0.1, 0.2, 0.45, 0.55, 0.75, 0.9];
    for (const t of ts) {
      const p = H.pointOnLoop(s, t);
      const vp = H.transportedVector(s, t + eps);
      const vm = H.transportedVector(s, t - eps);
      const dv = [(vp[0] - vm[0]) / (2 * eps), (vp[1] - vm[1]) / (2 * eps), (vp[2] - vm[2]) / (2 * eps)];
      // Tangential projection: dv - (dv · p) p must vanish for parallel transport on S².
      const radial = dot3(dv, p);
      const tang = [dv[0] - radial * p[0], dv[1] - radial * p[1], dv[2] - radial * p[2]];
      assert.ok(norm3(tang) < 1e-6, `covariant derivative non-zero for ${s.loop} θ=${s.thetaDeg} at t=${t}: ${norm3(tang)}`);
    }
  }
});

test('Gauss-Bonnet holonomy angle matches enclosed spherical area and final vector rotation', () => {
  // Octant triangle: area = π/2, v(0) = (1,0,0), v(1) = (0,1,0).
  const tri = { loop: 'triangle', thetaDeg: 60, t: 1 };
  near(H.holonomyAngle(tri), Math.PI / 2, 1e-12);
  near(dot3(H.transportedVector(tri, 0), H.transportedVector(tri, 1)), 0, 1e-12);
  assert.equal(H.predictionAnswer(tri), 1);

  // Small 30° geodesic triangle: area = π/6, cos(π/6) = √3/2.
  const sml = { loop: 'small', thetaDeg: 60, t: 1 };
  near(H.holonomyAngle(sml), Math.PI / 6, 1e-12);
  near(dot3(H.transportedVector(sml, 0), H.transportedVector(sml, 1)), Math.cos(Math.PI / 6), 1e-12);
  assert.equal(H.predictionAnswer(sml), 1);

  // Latitude circle at θ₀ = 60°: Ω = 2π(1 - 1/2) = π => vector returns reversed (180°).
  const lat60 = { loop: 'latitude', thetaDeg: 60, t: 1 };
  near(H.holonomyAngle(lat60), Math.PI, 1e-12);
  near(dot3(H.transportedVector(lat60, 0), H.transportedVector(lat60, 1)), -1, 1e-12);
  assert.equal(H.predictionAnswer(lat60), 2);

  // Equator (θ₀ = 90°): geodesic, holonomy ≡ 0 => vector returns unchanged.
  const eq = { loop: 'latitude', thetaDeg: 90, t: 1 };
  near(dot3(H.transportedVector(eq, 0), H.transportedVector(eq, 1)), 1, 1e-12);
  assert.equal(H.predictionAnswer(eq), 0);
});

test('solid() coordinates are finite and flat scene() labels stay in frame and non-overlapping', () => {
  for (const s of STATES) {
    const sol = H.solid(s);
    for (const c of sol.curves) {
      assert.ok(c.points.length >= 2);
      for (const p of c.points) assert.ok(p.every(Number.isFinite));
    }
    for (const f of sol.faces) {
      for (const p of f.corners) assert.ok(p.every(Number.isFinite));
    }
    for (const d of sol.dots) assert.ok(d.p.every(Number.isFinite));

    for (const [w, h] of [[400, 320], [340, 272]]) {
      const sc = H.scene(s, w, h);
      const boxes = sc.labels.map((l) => ({
        x: l.cx - (l.text.length * H.LABEL_PX * 0.62) / 2,
        y: l.cy - (H.LABEL_PX * 1.35) / 2,
        w: l.text.length * H.LABEL_PX * 0.62,
        h: H.LABEL_PX * 1.35,
      }));
      for (const b of boxes) {
        assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= w && b.y + b.h <= h, `label out of frame ${w}x${h}`);
      }
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          assert.ok(!boxesOverlap(boxes[i], boxes[j]), `labels overlap in ${s.loop} at ${w}x${h}`);
        }
      }
    }
    // W4 readout length check (<= 40 words).
    const words = H.readoutTeX(s).trim().split(/\s+/).length;
    assert.ok(words <= 40, `readout exceeds 40 words (${words})`);
  }
});
