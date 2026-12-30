#!/usr/bin/env node
// ABOUTME: Unit tests for the online learning page's charts (js/figures/bandit-curves-scene.mjs), without a browser: the
// ABOUTME: game's value, the regret formula against simulation, the race, the goals, and labels in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { CHARTS, GOALS, GOAL_CHANCE, LOSS, MARKS, PULLS, QUESTION, RACE, RULES, SLIDER, commitRegret, estimate, moved, opening, phi, race, readoutTeX, scene, scored, sizeOf, worst, worstGap, xAt } from '../js/figures/bandit-curves-scene.mjs';

const near = (a, b, tol = 1e-9, what = '') => assert.ok(Math.abs(a - b) < tol, `${what} ${a} vs ${b}`);
const MODES = Object.keys(CHARTS);
const steps = ({ min, max, step }) => Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => +(min + i * step).toFixed(2));
function* states(mode) {
  const s = opening(mode);
  if (mode === 'game') for (let k = 0; k <= 100; k++) yield { ...s, p: k / 100 };
  if (mode === 'commit') for (let m = 1; m <= 100; m += 1) for (const gap of m % 10 ? [s.gap] : steps(SLIDER.commit)) yield { ...s, m, gap };
  if (mode === 'race') for (const gap of steps(SLIDER.race)) yield { ...s, gap, shown: true };
  if (mode === 'weigh') for (const p of steps(SLIDER.weigh)) yield { ...s, p };
}

test('the game has value 0.7, reached at p = 0.4, and the kicker can hold it with 1/3', () => {
  near(worst(0.4), 0.7); for (let k = 0; k <= 1000; k++) assert.ok(worst(k / 1000) >= 0.7 - 1e-12);
  for (const row of GOAL_CHANCE) near(row[0] / 3 + (2 * row[1]) / 3, 0.7);
  near(scored(1, 1), 0.85);
});

test('phi and the regret of explore-then-commit', () => {
  near(phi(0), 0.5, 1e-7); near(phi(-1.96), 0.0249979, 1e-6); near(phi(1), 0.8413447, 1e-6);
  // Against a simulation of the two averages.
  let a = 12345; const u = () => (a = (a * 48271) % 2147483647) / 2147483647, z = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
  const m = 20, gap = 0.2; let bad = 0; const runs = 40000;
  for (let r = 0; r < runs; r++) if (gap + (z() - z()) * 0.5 / Math.sqrt(m) < 0) bad++;
  near(commitRegret(m, gap), m * gap + ((PULLS - 2 * m) * gap * bad) / runs, 2);
  // The bound the page states: mΔ + nΔ exp(−mΔ²).
  for (const mm of [1, 10, 50, 300]) for (const g of [0.05, 0.3, 1]) assert.ok(commitRegret(mm, g) <= mm * g + PULLS * g * Math.exp(-mm * g * g) + 1e-6);
  // What the third goal says: from m = 20 the gap 1 costs 20, below it the gap 0.15 costs more.
  for (let mm = 1; mm <= 300; mm++) assert.ok(mm >= 20 ? commitRegret(mm, 1) >= 20 - 1e-9 : commitRegret(mm, 0.15) > 20, `m=${mm}`);
});

test('the race: greedy loses most at the gap of the question and at every gap on the slider', () => {
  for (const gap of steps(SLIDER.race)) {
    const end = Object.fromEntries(RULES.map((r) => [r, race(r, gap)[RACE / 100]]));
    for (const r of RULES) { assert.equal(race(r, gap)[0], 0); race(r, gap).reduce((x, y) => { assert.ok(y >= x); return y; }); }
    assert.equal(Object.entries(end).sort((x, y) => y[1] - x[1])[0][0], 'greedy', JSON.stringify(end));
  }
  assert.equal(QUESTION.answer, 'greedy'); assert.equal(opening('race').gap, 0.2);
});

test('the weighted estimate has the right mean and mean square', () => {
  for (const p of steps(SLIDER.weigh)) { const e = estimate(p); near(p * e.value, LOSS); near(p * e.value ** 2, e.square); }
});

test('each possible goal is met by some state the reader can reach, and no impossible one is', () => {
  for (const mode of MODES) (GOALS[mode] ?? []).forEach((g, i) => {
    const met = [...states(mode)].filter((s) => g.check(s) === true);
    assert.equal(met.length > 0, !g.impossible, `${mode} goal ${i + 1}: ${met.length} states meet it`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} is met before the reader does anything`);
  });
  assert.ok(worstGap(25).regret < 30);
});

test('readouts are short, the point lands where its pixel says, labels stay in the frame and apart', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(mode), /** @type {Record<string, number[]>} */ ({ commit: [340, 578], race: [340, 400], weigh: [300, 240] })[mode] ?? [300, 300]]) {
    const ids = scene(mode, opening(mode), w, h).strokes.map((s) => s.id).join();
    let bad = 0, all = 0;
    for (const s of states(mode)) {
      const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
      assert.ok(!/NaN|undefined/.test(t) && t.split(' ').length <= 40, t);
      assert.equal(sc.strokes.map((x) => x.id).join(), ids);
      for (const x of sc.strokes) assert.ok(!/NaN|Infinity/.test(x.d));
      assert.deepEqual(sc.labels.map((l) => l.id).sort(), MARKS[mode].map((m) => m.id).sort(), 'a name without a mark is not drawn live');
      const mine = MARKS[mode].find((m) => m.name);
      if (mine) assert.equal(moved(mode, s, xAt(mode, sc, sc.dots.find((d) => d.id === mine.id).p))[mine.id], s[mine.id]);
      sc.labels.forEach((l, i) => {
        all++;
        if (!l.ok || l.box.x < 0 || l.box.y < 0 || l.box.x + l.box.w > w || l.box.y + l.box.h > h || sc.labels.slice(i + 1).some((k) => boxesOverlap(l.box, k.box))) bad++;
      });
    }
    assert.ok(bad <= Math.max(1, 0.04 * all), `${mode} at ${w}×${h}: ${bad} of ${all} labels are crowded`);
  }
});
