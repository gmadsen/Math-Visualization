#!/usr/bin/env node
// ABOUTME: Unit tests for js/figures/roving-board.mjs and module-boundary decoupling (#637 item 8):
// ABOUTME: verifies click, roving-tabindex arrow navigation, Enter/Space activation, focus restoration/fallback,
// ABOUTME: and proves plain-SVG cell/grid boards (cells.mjs, percolation-grid.mjs) no longer pull in JSXGraph.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { wireRovingBoard } from '../js/figures/roving-board.mjs';
import { setReadout } from '../js/figures/mount.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function collectStaticImports(relPath, seen = new Set()) {
  if (seen.has(relPath)) return seen;
  seen.add(relPath);
  const abs = join(repoRoot, relPath);
  const src = readFileSync(abs, 'utf8');
  for (const m of src.matchAll(/\b(?:import|export)\b[^'"]*?\bfrom\s+['"]([^'"]+)['"]/g)) {
    const spec = m[1];
    if (!spec.startsWith('.')) continue;
    const next = resolve(dirname(abs), spec).slice(repoRoot.length + 1).replace(/\\/g, '/');
    collectStaticImports(next, seen);
  }
  return seen;
}

test('wireRovingBoard handles click, arrow-key roving tabindex, Enter/Space activation, and focus restoration', () => {
  const dom = new JSDOM(`<!doctype html><html><body>
    <svg id="s" viewBox="0 0 100 100"><g class="mv-cells"></g></svg>
    <button id="reset">Reset</button>
  </body></html>`);
  const { window } = dom;
  const svg = window.document.getElementById('s');
  const shapes = svg.querySelector('.mv-cells');
  const reset = window.document.getElementById('reset');

  let activeCells = [0, 1, 2, 3];
  const activated = [];
  const draw = (focus) => activeCells
    .map((k) => `<g role="button" data-cell="${k}" tabindex="${k === focus ? 0 : -1}"><rect width="20" height="20"/></g>`)
    .join('');

  const board = wireRovingBoard(svg, shapes, {
    attr: 'cell',
    neighbour: (k, dx, dy) => {
      const col = (k % 2) + dx;
      const row = Math.floor(k / 2) + dy;
      if (col < 0 || col > 1 || row < 0 || row > 1) return k;
      return row * 2 + col;
    },
    onActivate: (k) => {
      activated.push(k);
      board.render(draw, reset);
    },
    settle: (k) => (activeCells.includes(k) ? k : (activeCells[0] ?? -1)),
  });

  assert.equal(svg.getAttribute('role'), 'group');
  board.render(draw, reset);
  assert.equal(shapes.querySelector('[data-cell="0"]').getAttribute('tabindex'), '0');
  assert.equal(shapes.querySelector('[data-cell="1"]').getAttribute('tabindex'), '-1');

  // ArrowRight moves roving tabindex 0 -> 1 and moves focus
  const c0 = shapes.querySelector('[data-cell="0"]');
  c0.focus();
  c0.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
  assert.equal(board.focus, 1);
  assert.equal(shapes.querySelector('[data-cell="0"]').getAttribute('tabindex'), '-1');
  assert.equal(shapes.querySelector('[data-cell="1"]').getAttribute('tabindex'), '0');
  assert.equal(window.document.activeElement.getAttribute('data-cell'), '1');

  // ArrowDown moves 1 -> 3
  shapes.querySelector('[data-cell="1"]').dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
  assert.equal(board.focus, 3);
  assert.equal(window.document.activeElement.getAttribute('data-cell'), '3');

  // Enter activates cell 3 and preserves focus across full innerHTML redraw
  shapes.querySelector('[data-cell="3"]').dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  assert.deepEqual(activated, [3]);
  assert.equal(window.document.activeElement.getAttribute('data-cell'), '3');

  // Space activates cell 3 too
  shapes.querySelector('[data-cell="3"]').dispatchEvent(new window.KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
  assert.deepEqual(activated, [3, 3]);

  // Click on cell 2's inner <rect> updates focus to 2 and activates 2
  shapes.querySelector('[data-cell="2"] rect').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  assert.equal(board.focus, 2);
  assert.deepEqual(activated, [3, 3, 2]);

  // When every cell disappears while focus is inside shapes, render() falls back to Reset button
  shapes.querySelector('[data-cell="2"]').focus();
  activeCells = [];
  board.render(draw, reset);
  assert.equal(board.focus, -1);
  assert.equal(window.document.activeElement, reset);
  window.close();
});

test('plain-SVG board families (cells.mjs and percolation-grid.mjs) do not transitively import JSXGraph', () => {
  for (const entry of ['js/figures/cells.mjs', 'js/figures/percolation-grid.mjs']) {
    const deps = collectStaticImports(entry);
    assert.ok(deps.has('js/figures/roving-board.mjs'), `${entry} should share roving-board.mjs`);
    assert.ok(deps.has('js/figures/mount.mjs'), `${entry} should import setReadout from mount.mjs`);
    assert.ok(!deps.has('js/figures/panels.mjs'), `${entry} must not pull in JSXGraph via panels.mjs`);
    assert.ok(![...deps].some((d) => d.includes('jsxgraph')), `${entry} transitively imported JSXGraph: ${[...deps].join(', ')}`);
  }
  assert.equal(typeof setReadout, 'function');
});
