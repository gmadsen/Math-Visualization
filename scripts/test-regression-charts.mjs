#!/usr/bin/env node
// ABOUTME: Unit tests for the charts of the page on linear models (js/figures/regression-charts-scene.mjs), without a browser: fits,
// ABOUTME: sums of squares and errors against direct calculations, goals, readouts, and labels in frame and apart.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxesOverlap } from '../js/figures/layout.mjs';
import { DATA, FIVE, GOALS, SLIDERS, errors, fit, groups, opening, parts, readoutTeX, risk, scene, sixth, sizeOf } from '../js/figures/regression-charts-scene.mjs';

const MODES = ['line', 'lever', 'groups', 'shrink'];
const near = (a, b, d = 1e-9) => assert.ok(Math.abs(a - b) < d * (1 + Math.abs(b)), `${a} and ${b}`);
function* states(mode) {
  const [p, q] = SLIDERS[mode], grid = ({ min, max, step }) => Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => +(min + step * i).toFixed(2) + 0);
  for (const u of grid(p)) for (const v of grid(q)) yield { ...opening(mode), [p.key]: u, [q.key]: v };
}

test('the best line is 1 + x/2 with the sum 1, and no line of the figure does better', () => {
  const f = fit(DATA); near(f.at0, 1); near(f.slope, 0.5); near(errors(1, 0.5)[0], 1);
  for (const s of states('line')) assert.ok(errors(s.a, s.b)[0] >= 1 - 1e-12);
  for (const x of [0, 1]) near(DATA.reduce((t, [u, y]) => t + (y - 1 - u / 2) * u ** x, 0), 0);
});

test('the leverage is the part of the residual that the fit takes away, and x = 3 has no say in the slope', () => {
  for (const s of states('lever')) {
    const { old, now, far, left } = sixth(s); near(left, (1 - now.lever) * far, 1e-8);
    near(now.at0 + now.slope * s.u - (fit([...FIVE, [s.u, s.z - 1]]).at0 + fit([...FIVE, [s.u, s.z - 1]]).slope * s.u), now.lever, 1e-8);
    if (s.u === 3) near(now.slope, old.slope);
  }
});

test('the sums of squares come from the points, and add up to the total', () => {
  for (const s of states('groups')) {
    const g = groups(s), mean = (l) => l.reduce((a, b) => a + b, 0) / l.length, sq = (l, m) => l.reduce((t, y) => t + (y - m) ** 2, 0), p = parts(s), all = mean(g.flat());
    near(g.reduce((t, l) => t + 4 * (mean(l) - all) ** 2, 0), p.between); near(g.reduce((t, l) => t + sq(l, mean(l)), 0), p.within); near(sq(g.flat(), all), p.between + p.within);
  }
});

test('the smallest error is at λ = 1/β²', () => {
  for (const t of [0.5, 1, 2]) for (const s of states('shrink')) { assert.ok(risk(t, s.l).sum >= risk(t, 1 / t ** 2).sum - 1e-12); near(risk(t, s.l).sum, risk(t, s.l).bias + risk(t, s.l).noise); }
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) GOALS[mode].forEach((g, i) => {
    const met = [...states(mode)].filter((s) => g.check(s) === true);
    assert.equal(met.length > 0, !g.impossible, `${mode} goal ${i + 1}`);
    assert.notEqual(g.check(opening(mode)), true, `${mode} goal ${i + 1} at the start`);
    for (const s of states(mode)) { const v = g.check(s); assert.ok(v === true || !/undefined|NaN|Infinity/.test(v)); }
  });
});

test('readouts are short, curves stay inside, labels stay in the frame and apart', () => {
  for (const mode of MODES) for (const [w, h] of [sizeOf(), [320, 256], [320, 420]]) for (const s of states(mode)) {
    const t = readoutTeX(mode, s), sc = scene(mode, s, w, h);
    assert.ok(!/NaN|undefined|Infinity/.test(t) && t.split(' ').length <= 40, t);
    for (const x of sc.strokes) { assert.ok(!/NaN|Infinity/.test(x.d)); for (const [, a, b] of x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) assert.ok(+a >= 0 && +a <= w && +b >= 0 && +b <= h, `${mode} ${x.id}`); }
    sc.labels.forEach((l, i) => assert.ok(l.box.x >= 0 && l.box.y >= 0 && l.box.x + l.box.w <= w && l.box.y + l.box.h <= h && !sc.labels.slice(i + 1).some((k) => boxesOverlap(l.box, k.box)), `${mode} ${l.id} at ${w}`));
  }
  for (const mode of MODES) for (const { key, min, max } of SLIDERS[mode]) { const v = opening(mode)[key]; assert.ok(v >= min && v <= max); }
});

test('no line runs through a name in a key', () => {
  const hits = ([x0, y0], [x1, y1], b) => { for (let i = 0; i <= 40; i++) { const x = x0 + ((x1 - x0) * i) / 40, y = y0 + ((y1 - y0) * i) / 40; if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) return true; } return false; };
  for (const mode of MODES) for (const [w, h] of [sizeOf(), [320, 256], [320, 420]]) for (const s of states(mode)) {
    const sc = scene(mode, s, w, h), keys = sc.labels.filter((l) => l.id.startsWith('n-'));
    for (const x of sc.strokes) if (!x.id.startsWith('k-')) { const ps = [...x.d.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]); for (let i = 1; i < ps.length; i++) for (const l of keys) assert.ok(!hits(ps[i - 1], ps[i], l.box), `${mode} ${x.id} through ${l.id} at ${w}`); }
  }
});
