#!/usr/bin/env node
// ABOUTME: Unit tests for the boards of the online learning page (js/figures/online-experts-scene.mjs), without a browser:
// ABOUTME: the learners' rules, the bounds the page states for every sequence, the goals, and the buttons of the picture.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ADVICE, DAYS, GOALS, ROUNDS, SLIDER, bounds, buttons, choice, draw, followed, halving, hedgeBound, neighbour, opening, pressed, readoutTeX, regret, totals, weightsOnA } from '../js/figures/online-experts-scene.mjs';

const MODES = ['leader', 'halving', 'hedge', 'arms'];
const bits = (k, n) => Array.from({ length: n }, (_, i) => (k >> i) & 1);
const sequences = Array.from({ length: 1 << ROUNDS }, (_, k) => bits(k, ROUNDS));
const rates = Array.from({ length: 50 }, (_, k) => (k + 1) / 10);
function* states(mode) {
  const s = opening(mode);
  if (mode === 'leader') for (const who of sequences) yield { ...s, who };
  if (mode === 'halving') for (let k = 0; k < 1 << DAYS; k++) yield { ...s, truth: bits(k, DAYS) };
  if (mode === 'hedge') for (const eta of rates) for (const who of sequences) yield { ...s, who, eta };
  if (mode === 'arms') {
    // Every way to pull seven times, then the rule itself for 200 pulls.
    let layer = [s];
    for (let d = 0; d < 7; d++) { layer = layer.flatMap((x) => [0, 1, 2].map((k) => pressed(mode, x, k))); yield* layer; }
    for (let x = s, t = 0; t < 200; t++) { x = pressed(mode, x, choice(x.n)); yield x; }
  }
}

test('follow-the-leader: the regret is at most (L + 1)/2, and the alternating sequence costs 10 against 5', () => {
  for (const who of sequences) { const r = regret('leader', { ...opening('leader'), who }); assert.ok(2 * r.best >= r.total - 1, who.join('')); }
  assert.deepEqual(regret('leader', { ...opening('leader'), who: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1] }), { total: 10, best: 5, regret: 5 });
  assert.deepEqual(followed([0, 0, 1, 1, 1]), [0, 1, 1, 1, 0]);
});

test('halving: at most log2 8 = 3 errors if an expert is perfect; eight different experts', () => {
  assert.equal(new Set(ADVICE.map(String)).size, 8);
  for (const row of ADVICE) { const h = halving(row); assert.ok(h.alive.some(Boolean) && h.mistakes <= 3); }
  assert.equal(halving(ADVICE[6]).mistakes, 3);
});

test('Hedge: the regret stays under ln 2/η + ηT/8 for every sequence and every rate on the slider', () => {
  for (const eta of rates) for (const who of sequences) assert.ok(regret('hedge', { ...opening('hedge'), who, eta }).regret <= hedgeBound(eta) + 1e-9);
  const p = weightsOnA([0, 0, 1], 0.7);
  assert.equal(p[0], 0.5); assert.ok(Math.abs(p[2] - Math.exp(-1.4) / (1 + Math.exp(-1.4))) < 1e-12);
  assert.ok(Math.abs(hedgeBound(0.7) - 1.865) < 1e-3);
});

test('arms: a pull lowers the bound of the arm and raises the others', () => {
  for (const s of states('arms')) if (s.last) {
    assert.ok(s.last.after < s.last.before);
    const prev = s.n.map((c, i) => c - (i === s.last.arm ? 1 : 0)), b0 = bounds(prev), b1 = bounds(s.n);
    b1.forEach((v, i) => { if (i !== s.last.arm) assert.ok(v > b0[i]); });
  }
});

test('each possible goal can be met, no impossible one is, and none is met at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    let met = 0;
    for (const s of states(mode)) if (g.check(s) === true) met++;
    assert.equal(met > 0, !g.impossible, `${mode} goal ${i + 1}: ${met}`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} is met before the reader does anything`);
  });
});

test('readouts are short; the picture has the buttons the keyboard reaches', () => {
  for (const mode of MODES) {
    let k = 0;
    for (const s of states(mode)) { if (k++ % 97) continue; const t = readoutTeX(mode, s); assert.ok(!/NaN|undefined/.test(t) && t.split(' ').length <= 40, t); assert.ok(!/NaN|undefined/.test(draw(mode, s, 0))); }
    assert.equal(draw(mode, opening(mode), 0).split('data-cell=').length - 1, buttons(mode));
    assert.ok(!draw(mode, opening(mode)).includes('data-cell'));
    const seen = new Set([0]), queue = [0];
    while (queue.length) { const at = queue.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const to = neighbour(mode, at, dx, dy); if (!seen.has(to)) { seen.add(to); queue.push(to); } } }
    assert.equal(seen.size, buttons(mode), mode);
  }
  const { min, max } = SLIDER.hedge; assert.ok(opening('hedge').eta >= min && opening('hedge').eta <= max);
  assert.deepEqual(totals([0, 1, 1]), [1, 2]);
});
