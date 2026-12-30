#!/usr/bin/env node
// ABOUTME: Unit tests for the figures drawn on planes (js/figures/plane-scene.mjs and the pages' scene files), without
// ABOUTME: a browser: the arithmetic, the layouts, pixels and points of a plane, and every figure's opening picture.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WIDE, box, div, fmt, layout, mul, narrowHeight, num, record, rich } from '../js/figures/plane-scene.mjs';
import { FIGURES as COMPLEX } from '../js/figures/complex-planes-scene.mjs';
<<<<<<< HEAD
import { FIGURES as PDE, boxHeat, erfc, slopes } from '../js/figures/pde-planes-scene.mjs';
import { FIGURES as MANIFOLD, MAPS, around, bumps, eight, flow, legs, onCircle, polar, rank, turns } from '../js/figures/manifold-planes-scene.mjs';
=======
import { FIGURES as PDE, boxHeat, erfc, slopes, twoHumps } from '../js/figures/pde-planes-scene.mjs';
>>>>>>> claude/pde-teaching
import { FIGURES as FUNCTIONAL } from '../js/figures/functional-planes-scene.mjs';

const PAGES = { 'complex-planes': COMPLEX, 'pde-planes': PDE, 'manifold-planes': MANIFOLD, 'functional-planes': FUNCTIONAL };

test('complex arithmetic and how a number is written', () => {
  assert.deepEqual(mul([1, 2], [3, -1]), [5, 5]);
  assert.deepEqual(div([5, 5], [3, -1]), [1, 2]);
  assert.equal(num(-0.001), '0');
  assert.equal(fmt([0, -1]), '−i');
  assert.equal(fmt([1.5, 1]), '1.5 + i');
  assert.equal(rich('a^{2} < b_n'), 'a<sup>2</sup> &lt; b<sub>n</sub>');
});

test('a handle keeps to its grid, its line and its allowed places, and pixels lead back to points', () => {
  let z = [1, 0];
  const drawn = record((fig) => {
    const P = fig.plane(145, 140, 50, 2);
    const draw = () => { fig.clear(); P.drag('z', 'z', z, { ok: box(1.5), flat: true }, (w) => { z = w; draw(); }); };
    draw();
  });
  for (const w of [WIDE, 640, 330]) {
    const { scene, unit } = layout(drawn, w), at = unit('z', scene.dots[0].p);
    assert.ok(Math.hypot(at[0] - z[0], at[1] - z[1]) < 1e-9);
  }
  drawn.handles.get('z').go([-0.6, 1.4]);
  assert.deepEqual(z, [-0.5, 0]);
  drawn.handles.get('z').go([3, 0]);
  assert.deepEqual(z, [-0.5, 0]);
  drawn.handles.get('z').by([1, 0]);
  assert.deepEqual(z, [0, 0]);
});

test('partial differential equations: 1 − erf, the spread of a warm interval, characteristic slopes', () => {
  assert.ok(Math.abs(erfc(1) - 0.15729920705) < 1e-10 && Math.abs(erfc(1.9999) - erfc(2.0001)) < 1e-5 && Math.abs(erfc(4) / 1.541725790e-8 - 1) < 1e-6);
  // Heat is conserved, and the solution satisfies u_t = u_xx.
  let sum = 0; for (let x = -30; x < 30; x += 0.01) sum += 0.01 * boxHeat(x, 2, -1, 1);
  assert.ok(Math.abs(sum - 2) < 1e-6);
  const h = 1e-3, u = (x, t) => boxHeat(x, t, -1, 1);
  for (const x of [0, 0.7, 2.5]) assert.ok(Math.abs((u(x, 1 + h) - u(x, 1 - h)) / (2 * h) - (u(x + h, 1) - 2 * u(x, 1) + u(x - h, 1)) / h ** 2) < 1e-4);
  assert.deepEqual(slopes(1, 1), [1]); assert.deepEqual(slopes(0, 1), []); assert.deepEqual(slopes(0, -1), [1, -1]);
});

<<<<<<< HEAD
test('smooth manifolds: the transition map, the polar components, flows, the walk of four legs', () => {
  const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
  // A line from N through the point meets the axis in u, one from S in 1/u.
  for (const u of [-2, 0.5, 3]) { const [x, y] = onCircle(u); near(x * x + y * y, 1); near(x / (1 - y), u); near(x / (1 + y), 1 / u); }
  // The components in polar coordinates are the velocities of r and θ along a curve with the velocity v.
  const h = 1e-6, p = [1, 2], v = [-1, 0.5], at = (s) => [p[0] + s * v[0], p[1] + s * v[1]], [dr, da] = polar(p, v);
  near((Math.hypot(...at(h)) - Math.hypot(...at(-h))) / (2 * h), dr); near((Math.atan2(...at(h).reverse()) - Math.atan2(...at(-h).reverse())) / (2 * h), da);
  for (const [field, X] of [['x', (x) => x], ['x2', (x) => x * x]]) near((flow(field, 0.5, 1 + h) - flow(field, 0.5, 1 - h)) / (2 * h), X(flow(field, 0.5, 1)));
  assert.ok(Number.isNaN(flow('x2', 0.5, 2)) && Number.isNaN(flow('x2', -1, -1)));
  const gap = (Y, q, t) => { const l = legs(Y, q, t); return [l[4][0] - q[0], l[4][1] - q[1]]; };
  assert.deepEqual(gap('xdy', [1, -1], 0.5), [0, 0.25]); assert.deepEqual(gap('dy', [1, -1], 1), [0, 0]); near(gap('sq', [-1, 0], 0.01)[1] / 1e-4, -1, 0.01);
});

test('smooth manifolds: differentials of the maps, a field round the circle, bumps, the figure eight', () => {
  const h = 1e-6, p = [0.5, -1];
  for (const { f, d } of Object.values(MAPS)) d(p).forEach((col, j) => { const q = p.map((c, k) => c + (k === j ? h : 0)); f(q).forEach((c, k) => assert.ok(Math.abs((c - f(p)[k]) / h - col[k]) < 1e-5)); });
  assert.equal(rank(MAPS.fold.d([1, 0])), 1); assert.equal(rank(MAPS.pinch.d([0, 1])), 1); assert.equal(rank(MAPS.pinch.d([-1, 0])), 2);
  assert.equal(turns([1, 1, 0, -1, -1, 1]), 2); assert.equal(turns([1, 0, 1, 1, 1, 1]), 0); assert.equal(around([2, -1], 0), 2); assert.equal(around([2, -1], 1), -1); assert.equal(around([2, -1], 2), 2);
  assert.deepEqual(bumps(2, 1), [0, 0, 0]); assert.equal(bumps(3, 1.5)[1], 1);
  assert.ok(Math.hypot(...eight(3.1)) < 0.1 && Math.hypot(...eight(1.5)) > 0.9);
=======
test('two humps of a wave: no spike where two halves meet, and the far one reaches 0 from t = 3 until t = 4', () => {
  for (const t of [0.5, 1]) for (let x = -5; x <= 5; x += 0.25) {
    const beside = Math.max(twoHumps(x - 0.01, t, true), twoHumps(x + 0.01, t, true));
    assert.ok(twoHumps(x, t, true) <= beside, `a spike at x = ${x}, t = ${t}`);
  }
  assert.equal(twoHumps(0, 1, true), 0.5);
  for (const [t, effect] of [[2.75, 0], [3, 0.5], [3.75, 0.5], [4, 0]]) assert.equal(twoHumps(0, t, true) - twoHumps(0, t, false), effect);
>>>>>>> claude/pde-teaching
});

for (const [page, figures] of Object.entries(PAGES)) {
  for (const [name, { draw, desc, height, last }] of Object.entries(figures)) {
    test(`${page} ${name}: the opening picture is whole, and lies inside its frame on a wide and a narrow board`, () => {
      const drawn = record(draw);
      assert.ok(desc.length > 20);
      for (const [w, h] of [[640, height], [WIDE, height], [330, narrowHeight(drawn, last)]]) {
        const { scene } = layout(drawn, w);
        assert.ok(scene.strokes.length && !/NaN|undefined|Infinity/.test(JSON.stringify(scene)), `w = ${w}: a number is missing`);
        for (const { plot } of scene.charts) assert.ok(plot.x >= 0 && plot.x + plot.w <= w && plot.y + plot.h <= h, `w = ${w}: a plane leaves the frame`);
        for (const t of scene.captions) {
          const wide = 0.52 * t.size * t.text.replace(/[_^{}]/g, '').length, x = t.left ?? t.cx - wide / 2;
          assert.ok(x >= -4 && x + wide <= w + 6 && t.cy > 0 && t.cy < h, `w = ${w}: "${t.text}" leaves the frame (${Math.round(x)}–${Math.round(x + wide)}, ${t.cy} of ${h})`);
        }
      }
    });
  }
}
