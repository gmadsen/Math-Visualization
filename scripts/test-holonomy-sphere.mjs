#!/usr/bin/env node
// ABOUTME: Unit tests for the 3D holonomy-sphere showcase pilot (#849) without a browser:
// ABOUTME: verifies exact Levi-Civita parallel transport (∇_{γ'} v = 0), Gauss-Bonnet area = holonomy, solid geometry, and label placement.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
import { boxesOverlap } from '../js/figures/layout.mjs';
import * as H from '../js/figures/holonomy-sphere-scene.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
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

test('solid() coordinates are finite, comparison label IDs match MARKS, and labels stay in frame', () => {
  const markIds = new Set(H.MARKS.map((m) => m.id));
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
      for (const l of sc.labels) {
        assert.ok(markIds.has(l.id), `label id "${l.id}" must match a registered MARKS entry (${[...markIds].join(', ')})`);
      }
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

test('the shaded area lies on the sphere and has the area of the loop', () => {
  for (const s of STATES) {
    let area = 0;
    for (const { corners: c } of H.solid(s).faces) {
      for (const p of c) near(norm3(p), 1, 1e-12);
      // Halfway along every edge a flat tile must still be close under the surface.
      c.forEach((p, i) => { const q = c[(i + 1) % c.length]; assert.ok(norm3(p.map((x, k) => (x + q[k]) / 2)) > 0.99); });
      for (let i = 1; i + 1 < c.length; i++) {
        const u = c[i].map((x, k) => x - c[0][k]), v = c[i + 1].map((x, k) => x - c[0][k]);
        area += norm3([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]) / 2;
      }
    }
    near(area / H.areaOfLoop(s), 1, 0.02);
  }
});

test('the readout keeps the angle for the end of the loop, and reads the equator as a full turn', () => {
  for (const loop of ['triangle', 'small', 'latitude']) {
    for (const thetaDeg of [15, 45, 60, 90]) {
      for (const t of [0.05, 0.5, 0.95]) assert.doesNotMatch(H.readoutTeX({ loop, thetaDeg, t }), /alpha|Omega/, `${loop} at t=${t} gives the answer away`);
    }
  }
  assert.match(H.readoutTeX({ loop: 'triangle', thetaDeg: 60, t: 1 }), /alpha=90\^/);
  const equator = H.readoutTeX({ loop: 'latitude', thetaDeg: 90, t: 1 });
  assert.match(equator, /same way as \$v_0\$.*Omega=6\.28.*2\\pi\$, one full turn/);
});

test('the flat view\'s two captions stay apart at every width, and do not change on the way', () => {
  for (const w of [260, 300, 340, 400, 480]) {
    const titles = new Set();
    for (const s of STATES) {
      const [title, angle] = H.scene(s, w, w * 0.8).captions;
      const wide = (c) => c.text.length * H.TICK_PX * 0.62;
      assert.ok(title.left + wide(title) + 8 <= w - angle.right - wide(angle), `captions touch at ${w} px: "${title.text}" and "${angle.text}"`);
      titles.add(title.text);
    }
    assert.equal(titles.size, 1);
  }
});

test('holonomy-sphere MVTeach.commit wiring renders prompt, options, and explanation in jsdom', () => {
  const src = readFileSync(join(repoRoot, 'js', 'figures', 'holonomy-sphere.mjs'), 'utf8');
  assert.ok(src.includes('prompt:'), 'passes supported prompt option to MVTeach.commit');
  assert.ok(src.includes('explain:'), 'passes supported explain option to MVTeach.commit');
  assert.ok(src.includes('options: PREDICTIONS'), 'passes the scene\'s { value, label } options to MVTeach.commit');

  const teachSrc = readFileSync(join(repoRoot, 'js', 'widget-teach.js'), 'utf8');
  const dom = new JSDOM('<!doctype html><html><body><div class="widget" id="w-hol"><div id="host"></div></div></body></html>', {
    runScripts: 'outside-only',
  });
  vm.runInContext(teachSrc, dom.getInternalVMContext());

  const state = { loop: 'triangle', thetaDeg: 60, t: 0 };
  let revealed = false;
  const host = dom.window.document.getElementById('host');
  dom.window.MVTeach.commit(host, {
    prompt: 'After carrying $v_0$ all the way around this loop, will it return pointing the same way?',
    options: H.PREDICTIONS,
    answer: () => H.predictionAnswer(state),
    explain: () => H.predictionWhy(state),
    onReveal: () => { revealed = true; },
  });

  const q = host.querySelector('.mv-commit-q');
  assert.ok(q && q.textContent.trim().length > 10, 'prediction prompt renders non-empty text');
  const btns = [...host.querySelectorAll('.mv-choice')];
  assert.equal(btns.length, 3, 'renders 3 option buttons');
  for (const b of btns) assert.ok(b.textContent.trim().length > 0, 'option button has label text');

  const revealBtn = host.querySelector('.mv-commit-reveal');
  assert.equal(revealBtn.disabled, true, 'check button starts disabled before picking');
  btns[1].click();
  assert.equal(revealBtn.disabled, false, 'picking an option enables check button');
  revealBtn.click();
  assert.equal(revealed, true, 'onReveal fired');
  const out = host.querySelector('.mv-commit-out');
  assert.match(out.textContent, /Your prediction holds\./);
  assert.match(out.textContent, /90/);
});
