#!/usr/bin/env node
// ABOUTME: Unit tests for the boards of the page on permutation groups (js/figures/group-cells-scene.mjs), without a browser: the sizes
// ABOUTME: of the four groups, blocks, goals, readouts and the keyboard.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DISTANCE, GOALS, buttons, draw, images, isBlock, neighbour, opening, pressed, readoutTeX, symmetry } from '../js/figures/group-cells-scene.mjs';

const MODES = ['puzzle', 'blocks', 'fano', 'tree'];
/** Every state that presses can reach. */
function reach(mode) {
  const seen = new Map([[opening(mode).v.join(), opening(mode)]]);
  for (const s of seen.values()) for (const k of buttons(mode)) { const t = pressed(mode, s, k); if (!seen.has(t.v.join())) seen.set(t.v.join(), t); }
  return [...seen.values()];
}
const odd = (v) => v.reduce((n, a, i) => n + v.slice(i + 1).filter((b) => b < a).length, 0) % 2;

test('the puzzle reaches the 60 even orders, and the tree 128 orders', () => {
  const all = reach('puzzle'); assert.equal(all.length, 60); assert.equal(DISTANCE.size, 60);
  for (const { v } of all) assert.equal(odd(v), 0);
  assert.equal(reach('tree').length, 128);
  for (const { v } of reach('tree')) for (let i = 0; i < 8; i += 2) assert.equal((v[i] - 1) >> 1, (v[i + 1] - 1) >> 1);
});

test('the blocks of the hexagon: 6 points, 3 diagonals, 2 triangles and the whole', () => {
  const blocks = reach('blocks').filter((s) => isBlock(s.v)); assert.equal(blocks.length, 12);
  for (const { v } of blocks) { const n = v.reduce((a, b) => a + b); assert.equal(n * images(v).length, 6); }
});

test('the Fano plane has 168 symmetries, and each takes lines to lines', () => {
  const all = reach('fano').filter((s) => symmetry(s.v)); assert.equal(all.length, 168);
  for (const { v } of all) { const m = symmetry(v); assert.equal(new Set(m).size, 8); for (let a = 1; a < 8; a++) for (let b = 1; b < 8; b++) assert.equal(m[a ^ b], m[a] ^ m[b]); }
  assert.equal(all.filter(({ v }) => symmetry(v).every((x, i) => !i || x !== i)).length, 48);
  const twice = pressed('fano', { v: [5, 3] }, 3); assert.deepEqual(twice.v, [5, 3]); assert.match(readoutTeX('fano', twice), /^Point \$2\$ is already there\. Press another place for \$4\$\.$/);
  assert.equal(readoutTeX('fano', pressed('fano', twice, 6)), readoutTeX('fano', { v: [5, 3, 6] }));
});

test('each possible goal is met by some state, no impossible one is, and none at the start', () => {
  for (const mode of MODES) for (const [i, g] of GOALS[mode].entries()) {
    const met = reach(mode).filter((s) => { const c = g.check(s); assert.ok(c === true || !/undefined|NaN/.test(c)); return c === true; }).length;
    assert.equal(met > 0, !g.impossible, `${mode} ${i + 1}`); assert.notEqual(g.check(opening(mode)), true);
  }
});

test('readouts are short, every button is drawn, and the keyboard reaches all', () => {
  for (const mode of MODES) {
    const list = buttons(mode);
    for (const s of reach(mode)) {
      const t = readoutTeX(mode, s), svg = draw(mode, s, 1);
      assert.ok(!/NaN|undefined|Infinity/.test(t + svg) && t.split(' ').length <= 40, t);
      assert.deepEqual([...svg.matchAll(/data-cell="(\d+)"/g)].map((x) => +x[1]), list); assert.ok(!draw(mode, s).includes('data-cell'));
    }
    const seen = new Set([1]);
    for (const k of seen) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = neighbour(mode, k, dx, dy); assert.ok(list.includes(n)); seen.add(n); }
    assert.equal(seen.size, list.length, mode);
  }
});
