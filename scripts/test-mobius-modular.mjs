// ABOUTME: Unit tests for the modular figures of the Möbius chapter: the group, reduction and tiles, the q-series of
// ABOUTME: E4, E6, Δ and j against special values, lattice sums and one another, both figures' verdicts, and labels.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/figures/modular.mjs';
import { add, mul, sub } from '../js/figures/projective-line.mjs';
import * as I from '../js/figures/mobius-modular-scene.mjs';
import * as W from '../js/figures/mobius-weight-scene.mjs';
import { boxesOverlap } from '../js/figures/layout.mjs';

const size = (z) => Math.hypot(...z), near = (a, b, tol = 1e-9) => size(sub(a, b)) <= tol * Math.max(1, size(b));
const RHO = [-0.5, Math.sqrt(3) / 2], GENERIC = [-0.55, 0.35];

test('S² and (ST)³ are the identity map, and ST fixes exp(2πi/3)', () => {
  const st = M.times(M.S, M.T);
  assert.deepEqual(M.canonical(M.times(M.S, M.S)), M.I);
  assert.deepEqual(M.canonical(M.times(st, M.times(st, st))), M.I);
  assert.notDeepEqual(M.canonical(M.times(st, st)), M.I);
  assert.ok(near(M.act(M.S, [0, 1]), [0, 1]) && near(M.act(st, RHO), RHO));
  assert.ok(near(M.act(M.S, GENERIC), M.divide([-1, 0], GENERIC)));
});

test('reduction ends in the standard domain, by moves that do what they say', () => {
  for (let x = -2; x <= 2; x += 0.05) for (let y = 0.05; y <= 2.2; y += 0.05) {
    const { moves, end } = M.reduction([x, y]), m = M.matrixOf(moves);
    assert.equal(m[0] * m[3] - m[1] * m[2], 1);
    assert.ok(near(M.act(m, [x, y]), end, 1e-7), `${x},${y}`);
    assert.equal(M.standing(end), 'in');
  }
  assert.deepEqual(M.reduction(GENERIC).moves, ['T', 'S', 'T']);
});

test('the boundary counts once: left side and left arc in, their partners not', () => {
  assert.equal(M.standing([-0.5, 1.3]), 'in');
  assert.equal(M.standing([0.5, 1.3]), 'right side');
  assert.equal(M.standing([-0.6, 0.8]), 'out');
  assert.equal(M.standing([-0.28, 0.96]), 'in');
  assert.equal(M.standing([0.28, 0.96]), 'right arc');
  assert.equal(M.standing([0, 1]), 'in');
  assert.equal(M.standing(RHO), 'in');
  assert.equal(M.standing([0.5, RHO[1]]), 'right side');
  assert.ok(near(M.reduction([0.28, 0.96]).end, [-0.28, 0.96]));
  assert.ok(near(M.reduction([0.5, 1.3]).end, [-0.5, 1.3]));
});

test('tiles are distinct and do not overlap: no two share the image of an inner point', () => {
  const maps = M.wordsUpTo(6), inner = maps.map((m) => M.act(m, [0.13, 1.4]));
  assert.equal(M.wordsUpTo(0).length, 1);
  assert.equal(M.wordsUpTo(1).length, 4);
  for (const p of inner) assert.ok(near(M.reduction(p).end, [0.13, 1.4], 1e-6));
  assert.equal(new Set(inner.map((p) => p.map((v) => v.toFixed(8)).join())).size, maps.length);
});

test('special values: j(i) = 1728, j(ρ) = 0, E6(i) = 0, E4(ρ) = 0', () => {
  assert.ok(near(M.j([0, 1]), [1728, 0], 1e-10));
  assert.ok(size(M.j(RHO)) < 1e-9);
  assert.ok(size(M.E6([0, 1])) < 1e-12 && size(M.E4(RHO)) < 1e-12);
  assert.ok(near(M.E4([0, 1]), [1.4557628922687093, 0], 1e-12));
  assert.ok(near(M.j([0, Math.SQRT2]), [8000, 0], 1e-9), 'j(√2 i) = 20³');
  assert.ok(near(M.j([0, 2]), [287496, 0], 1e-9), 'j(2i) = 66³');
});

// E_k from its definition, a sum over the lattice: no q anywhere.
function overLattice(z, k, N = 60) {
  let sum = [0, 0];
  for (let m = -N; m <= N; m++) for (let n = -N; n <= N; n++) if (m || n) sum = add(sum, M.divide([1, 0], M.power([m * z[0] + n, m * z[1]], k)));
  const zeta = { 4: Math.PI ** 4 / 90, 6: Math.PI ** 6 / 945 }[k];
  return sum.map((v) => v / (2 * zeta));
}
test('E4 and E6 agree with their lattice sums', () => {
  for (const z of [[1, 1], [0.3, 0.7], GENERIC, [-0.5, 0.5]]) {
    assert.ok(near(M.E4(z), overLattice(z, 4), 1e-3), `E4 at ${z}`);
    assert.ok(near(M.E6(z), overLattice(z, 6), 1e-5), `E6 at ${z}`);
  }
});

test('1728Δ = E4³ − E6², with Δ from its product', () => {
  for (const z of [[0.3, 0.7], GENERIC, [1, 1], [0.1, 0.2]]) assert.ok(near(M.delta(z).map((v) => 1728 * v), sub(M.power(M.E4(z), 3), M.power(M.E6(z), 2)), 1e-7));
});

test('S changes q and keeps j; summed separately, E4 and E6 pick up the factor', () => {
  for (const g of [M.S, M.T, [1, 0, 1, 1], M.times(M.S, M.T)]) for (const z of [GENERIC, [0.35, 1.2], [1, 1], [-1.4, 0.5]]) {
    const w = M.act(g, z), f = M.factor(g, z);
    assert.ok(size(sub(M.j(w), M.j(z))) < 1e-7 * Math.max(1728, size(M.j(z))), `j ${g} ${z}`);
    assert.ok(near(M.E4(w), mul(M.power(f, 4), M.E4(z)), 1e-8) && near(M.E6(w), mul(M.power(f, 6), M.E6(z)), 1e-8), `E ${g} ${z}`);
  }
  assert.ok(!near(M.nome(M.act(M.S, GENERIC)), M.nome(GENERIC), 0.01));
  assert.ok(near(M.nome(M.act(M.T, GENERIC)), M.nome(GENERIC)));
  assert.deepEqual(M.factor(M.T, GENERIC), [1, 0]);
  assert.deepEqual(M.factor(M.S, GENERIC), GENERIC);
});

test('outside the numerical domain the answer is null, not a wrong number', () => {
  assert.equal(M.E4([0, 0.005]), null);
  assert.equal(M.j([0, 51]), null);
  assert.ok(M.j([0, 50]).every(Number.isFinite));
});

test('w-modular: arrival is decided by the inequalities, and "show me" finishes from anywhere', () => {
  assert.equal(I.arrival(I.START), 'out');
  assert.equal(I.arrival({ ...I.START, moves: ['S', 'T', 'T', 'S'] }), 'in');
  assert.equal(I.arrival({ ...I.START, z: [-0.55, 0.35], moves: ['T'], group: 'shift' }), 'in');
  for (const group of ['both', 'shift']) for (let x = -2; x <= 2; x += 0.25) for (const y of [0.15, 0.4, 0.9, 1.5]) for (const start of [[], ['S'], ['T', 'S']]) {
    const s = { ...I.START, z: [x, y], group, moves: group === 'shift' ? ['T'] : start };
    assert.equal(I.arrival({ ...s, moves: [...s.moves, ...I.finish(s)] }), 'in');
  }
});

test('w-modular: words are written last move first, and the readout gives both sums of j', () => {
  assert.equal(I.wordTeX(['S', 'T', 'T', 'S']), 'ST^{2}S');
  assert.equal(I.wordTeX(['t', 't', 'S']), 'ST^{-2}');
  const [, a, b] = /\$j\$: \$(.*?)\$, now \$(.*?)\$/.exec(I.readoutTeX({ ...I.START, moves: ['S', 'T', 'T', 'S'] }));
  assert.equal(a, b);
  assert.match(I.readoutTeX({ ...I.START, z: [0, 1] }), /j=1728\$/);
  assert.match(I.readoutTeX({ ...I.START, z: RHO }), /j=0\$/);
});

test('w-weight: at 1 + i weight 4 turns by half a turn and stretches by 4', () => {
  const s = { ...W.START, revealed: true }, { p, here, there } = W.sides(s);
  assert.ok(near(p, [-4, 0]) && near(there, [-4 * here[0], 0], 1e-9));
  assert.match(W.readoutTeX(s), /size \$4\$ and angle \$180/);
  assert.ok(W.off(s) > W.NEAR);
  assert.ok(W.off({ ...s, guess: W.exact(s) }) < 1e-12);
});

test('w-weight: T has factor 1, a zero has no angle, the bare factor evaluates nothing', () => {
  const t = W.sides({ ...W.START, map: 'T' });
  assert.ok(near(t.p, [1, 0]) && near(t.there, t.here));
  assert.match(W.readoutTeX({ ...W.START, form: 'E6', z: [0, 1], revealed: true }), /zero stays zero/);
  assert.match(W.readoutTeX({ ...W.START, form: 'factor' }), /not a form/);
  assert.match(W.readoutTeX({ ...W.START, form: 'j' }), /Weight \$0\$/);
});

test('w-modular hands on its point in the standard domain, with the same j, whatever was done to it', () => {
  for (let x = -2; x <= 2; x += 0.35) for (const y of [0.15, 0.5, 1.1]) for (const moves of [[], ['S', 'T'], ['t', 'S', 'S', 'T']]) for (const group of ['both', 'shift']) {
    const s = { ...I.START, z: [x, y], moves, group }, end = I.settled(s), a = M.j(end), b = M.j([x, y]);
    assert.equal(M.standing(end), 'in', `${x},${y} ${moves}`);
    assert.ok(size(sub(a, b)) < 1e-6 * (1 + size(b)), `${x},${y}: j ${a} and ${b}`);
  }
});

test('w-weight: the two sides agree wherever the reader can put z', () => {
  for (const form of ['E4', 'E6', 'j']) for (const map of Object.keys(W.MAPS)) for (let x = -2; x <= 2; x += 0.2) for (let y = W.LOWEST; y <= 2.1; y += 0.3) {
    const { carried, there, here } = W.sides({ ...W.START, form, map, z: [x, y] });
    assert.ok(near(there, carried, 1e-7) || size(sub(there, carried)) < 1e-6 * size(here), `${form} ${map} ${x},${y}`);
  }
});

test('names stay in the frame and off one another, side by side and stacked', () => {
  const bad = [];
  const look = (sc, name) => {
    for (const l of sc.labels) {
      if (l.box.x < 0 || l.box.y < 0 || l.box.x + l.box.w > sc.w || l.box.y + l.box.h > sc.h) bad.push(`${name}: ${l.text} leaves the frame`);
      for (const m of sc.labels) if (m.id > l.id && boxesOverlap(l.box, m.box)) bad.push(`${name}: ${l.text} overlaps ${m.text}`);
    }
    const ticks = sc.charts.flatMap((c) => c.tickLabels);
    ticks.forEach((t, i) => { for (const o of ticks.slice(i + 1)) if (boxesOverlap(t.box, o.box)) bad.push(`${name}: tick ${t.text} overlaps ${o.text}`); });
    for (const d of sc.dots) if (!d.p.every(Number.isFinite)) bad.push(`${name}: ${d.id} is nowhere`);
  };
  for (let x = -2; x <= 2; x += 0.5) for (const y of [0.3, 0.6, 1, 1.5, 2.1]) {
    for (const [w, h] of [[760, 300], [330, 422]]) for (const moves of [[], ['S'], ['T', 'S', 'T']]) look(I.scene({ ...I.START, z: [x, y], moves }, w, h), `modular ${w} ${x},${y} ${moves}`);
    for (const [w, h] of [[760, 290], [330, 495]]) for (const form of Object.keys(W.FORMS)) for (const map of Object.keys(W.MAPS)) for (const revealed of [false, true]) look(W.scene({ ...W.START, z: [x, y], form, map, revealed }, w, h), `weight ${w} ${form} ${map} ${x},${y}`);
  }
  assert.deepEqual(bad.slice(0, 12), [], `${bad.length} problems`);
});
