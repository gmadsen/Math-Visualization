#!/usr/bin/env node
// ABOUTME: Unit tests for the percolation page's grids and random graph (js/figures/percolation-grid-scene.mjs), without a
// ABOUTME: browser: clusters, crossings, circuits and duality against direct search, and that each goal can be met or never.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GOALS, LEAST, NETS, POINTS, SAMPLES, SLIDER, STARTS, acrossClusters, begin, box, centre, changes, circuit, closedCrossing, clusters, describe, downClusters, draw, drawn, graph, grid, neighbour, openCrossing, opening, pattern, random, reaches, readoutTeX, resampled, round, sizeOf, slid, toggled } from '../js/figures/percolation-grid-scene.mjs';

const MODES = ['build', 'couple', 'circuit', 'dual', 'graph'];
const patterns = (net, count, p = 0.5) => { const r = random(99); return Array.from({ length: count }, () => net.links.map(() => r() < p)); };
/** The points reached from v by open links, by plain search. */
function reached(net, open, v) {
  const seen = new Set([v]), todo = [v];
  while (todo.length) { const x = todo.pop(); net.links.forEach(({ a, b }, e) => { if (!open[e]) return; const y = a === x ? b : b === x ? a : -1; if (y >= 0 && !seen.has(y)) { seen.add(y); todo.push(y); } }); }
  return seen;
}

test('clusters are the sets of points joined by open links', () => {
  for (const open of patterns(NETS.build, 60)) {
    const of = clusters(NETS.build, (e) => open[e]);
    for (let v = 0; v < NETS.build.n; v += 3) { const r = reached(NETS.build, open, v); of.forEach((c, u) => assert.equal(c === of[v], r.has(u))); }
  }
});

test('exactly one of the open crossing and the closed dual crossing exists, and half of all patterns are crossed', () => {
  for (const net of [NETS.dual, NETS.build]) for (const open of patterns(net, 400)) {
    const across = openCrossing(net, open), down = closedCrossing(net, open);
    assert.equal(across.cost === 0, down.cost > 0);
    assert.equal(across.cost === 0, acrossClusters(net, clusters(net, (e) => open[e])).length > 0);
    if (across.cost === 0) assert.ok(across.links.every((e) => open[e])); else assert.ok(down.links.every((e) => !open[e]));
  }
  // The box of 3 by 2 points has 2² + 1² links: every one of its 32 patterns.
  const net = grid(3, 2, { sides: false });
  assert.equal(net.links.length, 5); assert.equal(NETS.dual.links.length, 25);
  const crossed = Array.from({ length: 32 }, (_, k) => net.links.map((_, e) => Boolean((k >> e) & 1))).filter((open) => openCrossing(net, open).cost === 0);
  assert.equal(crossed.length, 16);
});

test('the least numbers of changes named in the goals are the least', () => {
  // No single change makes or breaks the crossing where two are said to be needed; two do.
  const { build, circuit: ring } = NETS, one = (open, e) => open.map((o, i) => (i === e ? !o : o));
  assert.deepEqual([LEAST.cross, LEAST.cut, LEAST.round], [2, 2, 2]);
  const crosses = (open) => openCrossing(build, open).cost === 0, out = (open) => reaches(ring, clusters(ring, (e) => open[e]));
  assert.ok(!crosses(STARTS.build[0]) && crosses(STARTS.build[1]) && out(STARTS.circuit[0]));
  build.links.forEach((_, e) => { assert.ok(!crosses(one(STARTS.build[0], e))); assert.ok(crosses(one(STARTS.build[1], e))); });
  let pairs = 0;
  ring.links.forEach((_, e) => { const o = one(STARTS.circuit[0], e); assert.ok(out(o)); ring.links.forEach((_, f) => { if (f > e && !out(one(o, f))) pairs++; }); });
  assert.ok(pairs > 0);
});

test('a circuit runs round the centre exactly when its cluster stays inside: closed, connected, of even length', () => {
  const net = NETS.circuit;
  let some = 0;
  for (const p of [0.3, 0.45, 0.5]) for (const open of patterns(net, 150, p)) {
    const of = clusters(net, (e) => open[e]), c = circuit(net, of);
    assert.equal(c === null, reaches(net, of));
    if (!c) continue;
    some++;
    assert.ok(c.every((e) => !open[e]) && c.length % 2 === 0 && c.length >= 4);
    // Each end of a dual link is shared by an even number of them, and opening every other link still leaves the centre inside.
    const ends = new Map();
    for (const e of c) { const { a, across } = net.links[e], x = a % net.cols, y = Math.floor(a / net.cols); for (const [i, j] of across ? [[x, y - 1], [x, y]] : [[x - 1, y], [x, y]]) ends.set(`${i},${j}`, (ends.get(`${i},${j}`) ?? 0) + 1); }
    assert.ok([...ends.values()].every((k) => k % 2 === 0));
    assert.ok(!reaches(net, clusters(net, (e) => !c.includes(e))));
  }
  assert.ok(some > 100);
  const lone = net.links.map(() => false); assert.equal(circuit(net, clusters(net, (e) => lone[e])).length, 4);
});

test('raising p never cuts the centre off, and in every sample the goals of couple can be met', () => {
  SAMPLES.couple.forEach((_, sample) => {
    let was = false; const met = [false, false];
    for (let k = 0; k <= 100; k++) {
      const p = k / 100, b = box({ sample, p }); assert.ok(b.joined || !was, `sample ${sample} at ${p}`); was = b.joined;
      const s = { ...opening('couple'), sample, p };
      GOALS.couple.slice(0, 2).forEach((g, i) => { if (g.check(s) === true) met[i] = true; });
      assert.notEqual(GOALS.couple[2].check(slid('couple', { ...s, low: 0.5 }, p)), true);
    }
    assert.deepEqual(met, [true, true], `sample ${sample}`);
  });
  assert.equal(resampled('couple', { ...opening('couple'), low: 0.4 }).low, null);
});

test('the goals about links can be met by changing links, and the impossible ones never are', () => {
  const [cross, cut, both] = GOALS.build, fix = (s, links, to) => links.reduce((t, e) => (t.open[e] === to ? t : toggled(t, e)), s);
  const s0 = begin(opening('build'), STARTS.build[0]), s1 = begin(opening('build'), STARTS.build[1]);
  for (const [g, s, done] of [[cross, s0, fix(s0, openCrossing(NETS.build, s0.open).links, true)], [cut, s1, fix(s1, closedCrossing(NETS.build, s1.open).links, false)]]) {
    assert.notEqual(g.check(s), true); assert.equal(g.check(done), true); assert.ok(changes(done) <= 2);
  }
  for (const p of [0.4, 0.5, 0.6, 0.8]) for (const open of patterns(NETS.build, 300, p)) {
    const v = both.check({ ...s0, open }); assert.equal(typeof v, 'string');
    const of = clusters(NETS.build, (e) => open[e]), a = acrossClusters(NETS.build, of), d = downClusters(NETS.build, of);
    if (a.length && d.length) assert.deepEqual(a, d);
  }
  const all = begin(opening('circuit'), STARTS.circuit[0]), [off, ten, nine] = GOALS.circuit, net = NETS.circuit;
  assert.notEqual(off.check(all), true); assert.notEqual(ten.check(all), true);
  let found = false;
  net.links.forEach((_, e) => net.links.forEach((_, f) => { if (f > e && !found) found = off.check(toggled(toggled(all, e), f)) === true; }));
  assert.ok(found);
  // Clusters of 4 to 6 points, and only those, have a circuit of 10 links.
  const c = centre(net), sizes = new Set();
  for (let k = 0; k < 4000; k++) { const open = pattern(net, [k, 0.42]), n = round({ ...all, open }); assert.notEqual(nine.check({ ...all, open }), true); if (n?.length === 10) { assert.equal(ten.check({ ...all, open }), true); const inside = clusters(net, (e) => !n.includes(e)); sizes.add(inside.filter((x) => x === inside[c]).length); } }
  assert.deepEqual([...sizes].sort(), [4, 5, 6]);
});

test('the random graph has the clusters it says, and a giant near 4/5 at c = 2 in every sample', () => {
  SAMPLES.graph.forEach((_, sample) => {
    for (const p of [0, 0.5, 1, 2, 3]) {
      const g = graph({ sample, p }); assert.equal(g.sizes.reduce((x, y) => x + y, 0), POINTS);
      assert.ok(g.links.every((l) => g.of[l.a] === g.of[l.b]));
    }
    assert.ok(Math.abs(graph({ sample, p: 2 }).sizes[0] / POINTS - 0.8) < 0.05);
    assert.ok(graph({ sample, p: 0.5 }).sizes[0] < POINTS / 5);
  });
  let z = 0.5; for (let i = 0; i < 200; i++) z = 1 - Math.exp(-2 * z);
  assert.ok(Math.abs(z - 0.797) < 5e-4);
});

test('random patterns are counted, arrow keys move along the links, readouts and pictures are clean', () => {
  let s = opening('dual'); const r = random(5);
  for (let i = 0; i < 400; i++) s = drawn(s, r);
  assert.ok(s.tries === 400 && s.hits > 150 && s.hits < 250);
  for (const mode of ['build', 'circuit', 'dual']) {
    const seen = new Set([0]), todo = [0];
    while (todo.length) { const e = todo.pop(); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = neighbour(mode, e, x, y); if (!seen.has(n)) { seen.add(n); todo.push(n); } } }
    assert.equal(seen.size, NETS[mode].links.length, `${mode}: some links cannot be reached with the arrow keys`);
    assert.match(describe(mode, opening(mode), 0), /column 1, row 1, .*: (open|closed)$/);
  }
  for (const mode of MODES) {
    const states = SLIDER[mode] ? [0, 0.5, 1].map((p) => ({ ...opening(mode), p })) : patterns(NETS[mode], 30).map((open) => ({ ...opening(mode), open }));
    for (const st of states) {
      const [w, h] = sizeOf(mode), svg = draw(mode, st, SLIDER[mode] ? null : 0), text = readoutTeX(mode, st);
      assert.ok(!/NaN|undefined/.test(svg + text), mode);
      assert.ok(text.split(' ').length <= 40, text);
      for (const [, x, y] of svg.matchAll(/cx="([\d.-]+)" cy="([\d.-]+)"/g)) assert.ok(+x > 5 && +y > 5 && +x < w - 5 && +y < h - 5);
    }
  }
});
