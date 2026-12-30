#!/usr/bin/env node
// ABOUTME: Unit tests for the three-point rigidity figure's scene (js/figures/mobius-three-points-scene.mjs), without a
// ABOUTME: browser: its answers and verdicts, the readout in every kind of state, and its labels in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { plain, tex } from '../js/figures/complex-text.mjs';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { EXAMPLES, HALF, HANDLES, START, collision, imageOfD, opening, ratios, readoutTeX, scene, valueAt, verdict } from '../js/figures/mobius-three-points-scene.mjs';
import { value } from '../js/figures/projective-line.mjs';

const near = (a, b, tol = 1e-9) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < tol, `${a} vs ${b}`);
const withAt = (key, at, revealed = false) => ({ at: { ...opening(key).at, ...at }, revealed });

test('each example has a map, and its answer can be placed in the chart but is not where G starts', () => {
  for (const key of Object.keys(EXAMPLES)) {
    const s = opening(key), d = imageOfD(s);
    assert.equal(collision(s), null);
    assert.ok(d && Math.abs(d[0]) < HALF - 0.2 && Math.abs(d[1]) < HALF - 0.2, `${key}: ${d}`);
    assert.ok(verdict(s).off > 0.5, `${key}: G starts ${verdict(s).off} from the answer`);
  }
});

test('identical triples give the identity, at infinity too', () => {
  for (let x = -2.5; x <= 2.5; x += 0.5) for (let y = -2.5; y <= 2.5; y += 0.5) near(imageOfD(withAt('same', { D: [x, y] })), [x, y]);
  assert.equal(imageOfD(withAt('same', { D: null })), null);
});

test('the answers of the examples', () => {
  near(imageOfD(opening('same')), [1, 1]);
  near(imageOfD(opening('reciprocal')), [0.5, 0]);
  near(imageOfD(opening('cayley')), [0.6, 0.8]);
  near(imageOfD(withAt('reciprocal', { D: [0, 2] })), [0, -0.5]);
  assert.equal(imageOfD(withAt('reciprocal', { D: [0, 0] })), null, 'the pole goes to infinity');
  near(imageOfD(withAt('reciprocal', { D: null })), [0, 0]);
});

test('the verdict and the picture agree, though one uses the cross-ratio and the other the matrix', () => {
  for (const key of Object.keys(EXAMPLES)) {
    for (let i = 0; i < 200; i++) {
      const D = [Math.sin(i * 1.7) * 3, Math.cos(i * 2.3) * 3], s = withAt(key, { D });
      const d = imageOfD(s), v = verdict(s);
      if (d && Math.hypot(...d) < 1e4) near(d, v.forced, 1e-6 * (1 + Math.hypot(...d) ** 2));
      assert.ok(verdict(withAt(key, { D, G: d })).off < 1e-4 * (1 + (d ? Math.hypot(...d) ** 2 : 0)));
      if (d) assert.ok(Math.abs(verdict(withAt(key, { D, G: [d[0] + 1, d[1]] })).off - 1) < 1e-3, 'a wrong guess is told so');
    }
  }
});

test('a guess at infinity is right exactly when the image is infinity', () => {
  assert.equal(verdict(withAt('reciprocal', { D: [0, 0], G: null })).off, 0);
  assert.equal(verdict(withAt('reciprocal', { D: [0, 0], G: [1, 1] })).off, null);
  assert.equal(verdict(withAt('reciprocal', { G: null })).off, null);
});

test('(0, 1, 2, 3) has ratio 4/3', () => near(value(ratios(withAt('free', { A: [0, 0], B: [1, 0], C: [2, 0], D: [3, 0] })).source), [4 / 3, 0]));

test('the readout does not give the answer away before the check', () => {
  const s = opening('reciprocal');
  assert.match(readoutTeX(s), /\[A,B;C,D\] = 0\.5\$\n\$G\$ is your guess/);
  assert.ok(!/D'|equal/i.test(readoutTeX(s)));
  assert.match(readoutTeX({ ...s, revealed: true }), /Not equal: the image is \$D' = 0\.5\$, \$1\.8\d?\$ from \$G\$/);
  assert.match(readoutTeX(withAt('reciprocal', { G: [0.5, 0] }, true)), /Equal: \$G\$ is the image \$D' = 0\.5\$/);
  assert.match(readoutTeX(withAt('reciprocal', { D: [0, 0], G: [0, 0] }, true)), /the image is \$D' = \\infty\$\./);
});

test('collisions name the points and recover; near collisions keep the map and say so', () => {
  const s = withAt('free', { B2: [-2, 0] }, true);
  assert.deepEqual(collision(s), ['A2', 'B2']);
  assert.match(readoutTeX(s), /^\$A'\$ and \$B'\$ are the same point/);
  const sc = scene(s, 760, 392);
  assert.equal(sc.hasMap, false);
  assert.equal(sc.strokes.find((x) => x.id === 're1').d, '', 'no grid without a map');
  assert.ok(!sc.dots.some((d) => d.id === 'D2'));
  const close = withAt('free', { B2: [-1.95, 0] });
  assert.equal(collision(close), null);
  assert.match(readoutTeX(close), /\$A'\$ and \$B'\$ nearly coincide/);
  assert.equal(scene(close, 760, 392).hasMap, true);
  assert.ok(!/coincide/.test(readoutTeX(withAt('free', { B2: [-1, 0] }))));
  assert.deepEqual(collision(withAt('reciprocal', { A: null })), ['A', 'C'], 'two points at infinity');
});

test('numbers are written the way a person writes them', () => {
  assert.deepEqual([[1, 0], [0, 1], [0, -1], [1.5, -2.25], [0, 0], [-0.001, 0.5], null].map((z) => tex(z)), ['1', 'i', '-i', '1.5 - 2.25i', '0', '0.5i', '\\infty']);
  assert.equal(tex([1e6, 0]), '1 \\cdot 10^{6}');
  assert.equal(plain([-1, -2]), '−1 − 2i');
});

test('valueAt undoes the chart, in steps of 0.05, and stays inside', () => {
  const sc = scene(opening(START), 760, 392);
  for (const chart of [0, 1]) for (const z of [[1.05, -2.5], [0, 0], [-3, 3]]) near(valueAt(sc, chart, sc.charts[chart].px(...z)), z);
  near(valueAt(sc, 0, [-500, 9000]), [-3, -3]);
});

test('labels stay in the frame and off one another, side by side and stacked', () => {
  const bad = [];
  for (const [w, h] of [[760, 392], [600, 310], [330, 686], [300, 624]]) {
    for (const key of Object.keys(EXAMPLES)) {
      for (const revealed of [false, true]) {
        for (const { id } of HANDLES) {
          for (let i = 0; i <= 5; i++) for (let j = 0; j <= 5; j++) {
            const s = withAt(key, { [id]: [i * 1.2 - 3, j * 1.2 - 3] }, revealed), sc = scene(s, w, h), at = `${w}x${h} ${key} ${id}=${s.at[id]} ${revealed}`;
            for (const l of sc.labels) {
              if (l.box.x < 0 || l.box.y < 0 || l.box.x + l.box.w > w || l.box.y + l.box.h > h) bad.push(`${at}: ${l.text} leaves the frame`);
              for (const m of sc.labels) if (m !== l && m.id > l.id && boxesOverlap(l.box, m.box)) bad.push(`${at}: ${l.text} overlaps ${m.text}`);
            }
          }
        }
      }
    }
  }
  assert.deepEqual(bad.slice(0, 10), [], `${bad.length} problems`);
});
