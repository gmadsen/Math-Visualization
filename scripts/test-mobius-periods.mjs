// ABOUTME: Unit tests for the period figures of the Möbius chapter (js/figures/mobius-period-scene.mjs and
// ABOUTME: mobius-torus-scene.mjs): q under steps, the lattice against a doubly periodic function, gluing, and labels.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../js/figures/mobius-period-scene.mjs';
import * as T from '../js/figures/mobius-torus-scene.mjs';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { add, mul, sub } from '../js/figures/projective-line.mjs';

const size = (z) => Math.hypot(...z), near = (a, b, tol = 1e-9) => size(sub(a, b)) <= tol * Math.max(1, size(b));

test('adding 1 keeps q, adding i scales it by exp(−2π) without turning it', () => {
  for (const z of [[0.3, 0.15], [-0.85, 0], [1.25, -0.2], [0, 1]]) {
    assert.ok(near(P.q([z[0] + 1, z[1]]), P.q(z)));
    const up = P.q([z[0], z[1] + 1]), k = Math.exp(-2 * Math.PI);
    assert.ok(near(up, P.q(z).map((v) => v * k), 1e-12));
  }
  assert.ok(near(P.q([0, 0]), [1, 0]) && near(P.q([0.25, 0]), [0, 1]) && near(P.q([0.5, 0]), [-1, 0]));
});

test('the upper half-plane goes inside the unit circle, the real line onto it', () => {
  for (let x = -1; x <= 2; x += 0.1) {
    assert.ok(Math.abs(size(P.q([x, 0])) - 1) < 1e-12);
    for (const y of [0.05, 0.5, 1.4]) { const r = size(P.q([x, y])); assert.ok(r > 0 && r < 1); }
    assert.ok(size(P.q([x, -0.1])) > 1);
  }
});

test('over the whole grid, a guess passes exactly when it is a whole step away', () => {
  const z = [0.3, 0.15];
  for (let i = 0; i <= 60; i++) for (let j = 0; j <= 32; j++) {
    const guess = P.snap([-1 + i * P.STEP, -0.2 + j * P.STEP]), v = P.verdict({ z, guess, revealed: true });
    const step = guess[1] === z[1] && [-1, 1].some((n) => Math.abs(guess[0] - z[0] - n) < 1e-9);
    assert.equal(v === 'equal', step, String(guess));
    if (guess[0] === z[0] && guess[1] === z[1]) assert.equal(v, 'self');
    else if (!step) assert.equal(v, guess[1] === z[1] ? 'turned' : 'scaled');
  }
  assert.deepEqual(P.meant({ z, guess: [1.35, 0.1] }, 1), [1.3, 0.15]);
  assert.equal(P.meant({ z, guess: [0.35, 0.15] }, 1), null);
  assert.equal(P.meant({ z, guess: [1.4, 0.15] }, 1), null);
});

test('the period readout says which part of q differs', () => {
  const say = (guess) => P.readoutTeX({ ...P.START, guess, revealed: true });
  assert.match(say([1.3, 0.15]), /G=z\+1\$ has the same/);
  assert.match(say([-0.7, 0.15]), /G=z-1\$/);
  assert.match(say([0.8, 0.15]), /same size, another direction/);
  assert.match(say([0.3, 1.15]), /another size/);
  assert.equal(P.qTeX([-1, 0]), '1');
  assert.equal(P.qTeX([0.3, 1.15]), '7.3\\cdot10^{-4}\\,e^{2\\pi i\\cdot0.3}');
});

// ℘ and ℘′ by summing over a square of lattice points: together they tell any
// two points of the torus apart, and they know nothing of lattice coordinates.
// The tail of ℘′ falls like 1/N², that of ℘ like 1/N, hence the tolerance.
function weierstrass(z, tau, N = 40) {
  const inv = (w) => { const r = w[0] ** 2 + w[1] ** 2; return [w[0] / r, -w[1] / r]; };
  let p = [0, 0], d = [0, 0];
  for (let m = -N; m <= N; m++) for (let n = -N; n <= N; n++) {
    const l = [m + n * tau[0], n * tau[1]], i = inv(sub(z, l)), i2 = mul(i, i);
    p = add(p, i2); d = sub(d, mul([2, 0], mul(i2, i)));
    if (m || n) { const k = inv(l); p = sub(p, mul(k, k)); }
  }
  return [p, d];
}
test('the verdict on the torus agrees with the Weierstrass functions, on a skew lattice too', () => {
  for (const tau of [[0.4, 1.1], [-0.95, 0.6], [0, 1]]) for (const z of [[1.6, 0.7], [-0.3, 1.6], [1, 0.4]]) {
    const [p, d] = weierstrass(T.place(z, tau), tau);
    for (const guess of [T.reduce(z), [0.6, 0.7], [0.7, 0.6], [0.3, 0.3], [0.4, 0.3], [1, 0.4], [0.9, 0.5]]) {
      const [p1, d1] = weierstrass(T.place(guess, tau), tau);
      const same = near(p1, p, 0.05) && near(d1, d, 0.01);
      assert.equal(T.verdict({ ...T.START, tau, z, guess }).equal, same, `τ=${tau} z=${z} G=${guess}`);
    }
  }
});

test('steps by 1 and τ keep the representative, and crossing a seam re-enters opposite', () => {
  for (const st of [[0.6, 0.7], [0, 0], [0.9, 0]]) for (const m of [-2, 0, 1]) for (const n of [-1, 0, 2]) assert.deepEqual(T.reduce([st[0] + m, st[1] + n]), st);
  assert.deepEqual(T.reduce([1, 0.3]), [0, 0.3]);
  assert.deepEqual(T.reduce([-0.1, 0.3]), [0.9, 0.3]);
  // On an edge both copies are right; at a corner all four.
  for (const guess of [[0, 0.4], [1, 0.4]]) assert.ok(T.verdict({ ...T.START, z: [2, 0.4], guess }).equal);
  assert.deepEqual(T.meant({ ...T.START, z: [2, 0.4], guess: [0.9, 0.4] }, 1), [1, 0.4]);
  assert.equal(T.meant({ ...T.START, guess: [0.3, 0.2] }, 1), null);
  for (const tau of [[0.4, 1.1], [-1, 0.4], [1.2, 1.8]]) { const st = [1.6, -0.3], back = T.coordinates(T.place(st, tau), tau); assert.ok(near(back, st)); }
});

test('τ stays above the real line and in reach', () => {
  assert.deepEqual(T.snapTau([0.33, -2]), [0.35, 0.4]);
  assert.deepEqual(T.snapTau([9, 9]), [1.2, 1.8]);
});

test('gluing joins a to a from the cylinder on and b to b on the torus only', () => {
  const gap = (p, q) => size(sub(p, q)), run = [0, 0.1, 0.35, 0.5, 0.8, 1];
  for (const glue of [1, 1.4, 2]) for (const t of run) assert.ok(gap(T.glued(0, t, glue), T.glued(1, t, glue)) < 1e-9);
  for (const s of run) assert.ok(gap(T.glued(s, 0, 2), T.glued(s, 1, 2)) < 1e-9);
  assert.ok(gap(T.glued(0, 0.5, 0.5), T.glued(1, 0.5, 0.5)) > 0.1);
  assert.ok(gap(T.glued(0.5, 0, 1.5), T.glued(0.5, 1, 1.5)) > 0.1);
  // No jump as the slider moves, and the sheet is never turned over.
  for (let g = 0; g < 2; g += 0.01) assert.ok(gap(T.glued(0.3, 0.2, g), T.glued(0.3, 0.2, g + 0.01)) < 0.1, `at ${g}`);
  assert.ok(T.faces(0.5, 0.5, 0) && T.faces(0.5, 0.5, 1) && T.faces(0.6, 0.7, 2));
});

test('the torus readout', () => {
  assert.match(T.readoutTeX({ ...T.START, revealed: true, guess: [0.6, 0.7] }), /G=0\.6 \+ 0\.7\\tau=z - 1\$ is the same/);
  assert.match(T.readoutTeX({ ...T.START, revealed: true, z: [-0.3, 1.6], guess: [0.7, 0.6] }), /=z \+ 1 - \\tau\$/);
  assert.match(T.readoutTeX({ ...T.START, revealed: true }), /z-G=1\.3 \+ 0\.5\\tau\$ is not/);
  assert.equal(T.combo([0, -1]), '-\\tau');
  assert.equal(T.combo([0, 0]), '0');
});

test('names stay in the frame and off one another, side by side and stacked', () => {
  const bad = [];
  const look = (sc, name) => {
    for (const l of sc.labels) {
      if (l.box.x < 0 || l.box.y < 0 || l.box.x + l.box.w > sc.w || l.box.y + l.box.h > sc.h) bad.push(`${name}: ${l.text} leaves the frame`);
      for (const m of sc.labels) if (m.id > l.id && boxesOverlap(l.box, m.box)) bad.push(`${name}: ${l.text} overlaps ${m.text}`);
    }
    for (const d of sc.dots) if (!d.p.every(Number.isFinite)) bad.push(`${name}: ${d.id} is nowhere`);
  };
  for (const [w, h] of [[760, 250], [330, 495]]) for (const revealed of [false, true]) for (let i = 0; i <= 12; i++) for (let j = 0; j <= 8; j++) {
    const p = P.snap([-1 + i / 4, -0.2 + j / 5]);
    look(P.scene({ ...P.START, z: p, revealed }, w, h), `period ${w} z=${p}`);
    look(P.scene({ ...P.START, guess: p, revealed }, w, h), `period ${w} G=${p}`);
  }
  for (const [w, h] of [[760, 290], [330, 495]]) for (const revealed of [false, true]) for (const tau of [[0.4, 1.1], [-1, 0.4], [1.2, 0.4], [1.2, 1.8], [0, 1], [-1, 1.8]]) for (const guess of [[0.3, 0.2], [0, 0], [1, 1], [0.6, 0.7]]) for (const z of [...T.POINTS, [0, 0], [0.3, 0.2], [0, 1], [1, 0.5]]) {
    if (T.inView(z, tau)) look(T.scene({ ...T.START, tau, guess, z, revealed }, w, h), `torus ${w} τ=${tau} z=${z} G=${guess}`);
  }
  assert.deepEqual(bad.slice(0, 12), [], `${bad.length} problems`);
});
