#!/usr/bin/env node
// ABOUTME: Unit tests for the figures drawn on planes (js/figures/plane-scene.mjs and the pages' scene files), without
// ABOUTME: a browser: the arithmetic, the layouts, pixels and points of a plane, and every figure's opening picture.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WIDE, box, div, fmt, layout, mul, narrowHeight, num, record, rich } from '../js/figures/plane-scene.mjs';
import { FIGURES as COMPLEX } from '../js/figures/complex-planes-scene.mjs';
import { FIGURES as PDE, boxHeat, erfc, slopes, twoHumps } from '../js/figures/pde-planes-scene.mjs';
import { FIGURES as FUNCTIONAL } from '../js/figures/functional-planes-scene.mjs';

const PAGES = { 'complex-planes': COMPLEX, 'pde-planes': PDE, 'functional-planes': FUNCTIONAL };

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

test('two humps of a wave: no spike where two halves meet, and the far one reaches 0 from t = 3 until t = 4', () => {
  for (const t of [0.5, 1]) for (let x = -5; x <= 5; x += 0.25) {
    const beside = Math.max(twoHumps(x - 0.01, t, true), twoHumps(x + 0.01, t, true));
    assert.ok(twoHumps(x, t, true) <= beside, `a spike at x = ${x}, t = ${t}`);
  }
  assert.equal(twoHumps(0, 1, true), 0.5);
  for (const [t, effect] of [[2.75, 0], [3, 0.5], [3.75, 0.5], [4, 0]]) assert.equal(twoHumps(0, t, true) - twoHumps(0, t, false), effect);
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
