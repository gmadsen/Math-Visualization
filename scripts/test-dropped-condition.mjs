#!/usr/bin/env node
// ABOUTME: Unit tests for "Drop one condition" on counterexamples.html (js/figures/dropped-{charts,region}-scene.mjs), without
// ABOUTME: a browser: each claim against a computation of its own, the goals over all states, and labels in the frame.

//
// The page is hand-written, so the static forms of its three figures (what a
// reader sees where the modules do not load, as from file://) stand in it as
// markup. `--write` puts them there from the scenes the live figures use; the
// last test fails when they differ.

import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { LABEL_PX, RADIUS, TICK_PX } from '../js/figures/chart-scene.mjs';
import * as C from '../js/figures/dropped-charts-scene.mjs';
import * as R from '../js/figures/dropped-region-scene.mjs';
import { escapeHtml } from '../widgets/_shared/escape.mjs';
import { figureWidget, staticPanels } from '../widgets/_shared/static-figure.mjs';

const PAGE = new URL('../counterexamples.html', import.meta.url);
/** The widgets of the page: id, module, mode, title, hint. */
const WIDGETS = [
  ['w-drop-slope', 'dropped-charts', 'slope', 'The average slope', 'move a and b along the graph; the dashed line has the average slope, pink circles have no derivative'],
  ['w-drop-region', 'dropped-region', 'region', 'A region in the complex plane', 'press a square of side 1 to add it to the region or to take it away; the first cross is the point 0; in a hole stands the integral once round it'],
  ['w-drop-limit', 'dropped-charts', 'limit', 'Heights that grow', 'drag the blue point or use the slider; yellow is the smallest function above all blue ones'],
];
function markup([id, figure, mode, title, hint]) {
  const cells = figure === 'dropped-region', slider = `<span class="mv-slider"><label for="${id}-k">exponent $k$</label><input type="range" id="${id}-k" min="-2" max="1" step="0.25" value="${C.opening().k}"><span id="${id}-k-v">${C.opening().k}</span></span>`;
  const [w, h] = cells ? R.sizeOf() : C.sizeOf(mode);
  return figureWidget({
    widgetId: id, figure, title, hint, boardClass: cells ? 'mv-table-board' : 'mv-board',
    board: cells ? `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${escapeHtml(title)}"><g class="mv-cells">${R.draw(mode, R.opening(mode))}</g></svg>`
      : staticPanels({ id, title, desc: 'The opening state of the figure.', w, h, scene: C.scene(mode, C.opening(), w, h), marks: C.MARKS[mode], dotR: RADIUS, labelPx: LABEL_PX, tickPx: TICK_PX }),
    controls: [`${mode === 'limit' ? slider : ''}<button type="button" id="${id}-reset">Reset</button>`, `<div class="mv-teach" id="${id}-teach" data-runtime="MVTeach"></div>`],
    readout: escapeHtml(cells ? R.readoutTeX(mode, R.opening(mode)) : C.readoutTeX(mode, C.opening())),
  }).replace(`data-figure="${figure}"`, `data-figure="${figure}" data-mode="${mode}"`)
    .replace(/ role="img"><title>([^<]*)<\/title>/, ' role="img" aria-label="$1">'); // the name as fix-a11y.mjs writes it
}
const fence = (id) => new RegExp(`(<!-- static-figure ${id} begin -->\n)[\\s\\S]*?(\n<!-- static-figure ${id} end -->)`);
if (process.argv.includes('--write')) {
  const html = readFileSync(PAGE, 'utf8');
  writeFileSync(PAGE, WIDGETS.reduce((t, w) => t.replace(fence(w[0]), (_, a, b) => a + markup(w) + b), html));
}

const tenths = Array.from({ length: 51 }, (_, i) => +(-2.5 + i / 10).toFixed(1));
/** @returns {any[]} */
const intervals = (/** @type {number} */ goal) => tenths.flatMap((a) => tenths.filter((b) => b - a > 0.29).map((b) => ({ ...C.opening(goal), a, b })));

test('mean value theorem: a point has the average slope exactly when a fine sweep of the slopes finds one', () => {
  for (const goal of [0, 1, 2]) for (const s of intervals(goal)) {
    const { f, bad } = C.CURVES[goal], m = C.average(s), n = 4000, e = 1e-6;
    for (const c of C.witnesses(s)) assert.ok(c > s.a && c < s.b && Math.abs((f(c + e) - f(c - e)) / (2 * e) - m) < 1e-3, `${goal} ${s.a} ${s.b} ${c}`);
    // The sign of slope - m changes without a jump, or the slope is m on a piece.
    let seen = false, last = /** @type {number | null} */ (null);
    for (let i = 1; i < n; i++) {
      const x = s.a + ((s.b - s.a) * (i + 0.137)) / n;
      if (x > s.b - e || bad.some((p) => Math.abs(p - x) < 2 * (s.b - s.a) / n)) { last = null; continue; }
      const d = (f(x + e) - f(x - e)) / (2 * e) - m;
      if (Math.abs(d) < 1e-7 || (last !== null && d * last < 0)) seen = true;
      last = d;
    }
    // Within a grid step of an end or a corner the sweep is blind.
    const near = C.witnesses(s).every((c) => [s.a, s.b, ...bad].some((p) => Math.abs(p - c) < (4 * (s.b - s.a)) / n));
    assert.ok(seen === C.witnesses(s).length > 0 || near, `${goal} ${s.a} ${s.b}: sweep ${seen}, formula ${C.witnesses(s)}`);
  }
});

test('mean value theorem: an end of the interval is never given as a point between', () => {
  for (const goal of [0, 1, 2]) for (const s of intervals(goal)) for (const c of C.witnesses(s)) assert.ok(Math.min(c - s.a, s.b - c) > 1e-6, `${goal} ${s.a} ${s.b} ${c}`);
});

test('mean value theorem: where the theorem applies there is a witness, and the goals', () => {
  for (const goal of [0, 1, 2]) for (const s of intervals(goal)) if (!C.corners(s).length) assert.ok(C.witnesses(s).length, `${goal} ${s.a} ${s.b}`);
  const met = (/** @type {number} */ g) => intervals(g).filter((s) => C.GOALS.slope[g].check(s) === true);
  assert.ok(met(0).length && met(0).every((s) => s.a < 0 && s.b > 0));
  assert.deepEqual(met(1).map((s) => [s.a, s.b]), [[-1, 1]]);
  assert.equal(met(2).length, 0);
});

test('limits: the integrals and the supremum against sums, for every k on the slider', () => {
  const ks = Array.from({ length: 13 }, (_, i) => -2 + i / 4);
  for (const goal of [0, 2]) for (const k of ks) {
    const s = { ...C.opening(goal), k }, I = (/** @type {number} */ n) => (goal === 2 ? n ** k : n ** k / (n + 1));
    const [p, q] = [I(1e8), I(1e12)], lim = C.limit(s);
    assert.ok(lim === Infinity ? q > 2 * p : lim === 1 ? Math.abs(q - 1) < 1e-6 : q < 0.9 * p, `${goal} ${k}`);
    if (goal === 0) for (const x of [0.1, 0.5, 0.9, 0.99]) {
      let best = 0; for (let n = 1; n < 3000; n++) best = Math.max(best, n ** k * x ** n);
      assert.ok(Math.abs(C.top(s, x) - best) < 1e-9, `${k} ${x}: ${C.top(s, x)} ${best}`);
    }
    // The area of g up to 1 - e (or up to 1/e) goes on growing by as much per octave, or not.
    const piece = (/** @type {number} */ j) => { let t = 0; const m = 400; for (let i = 0; i < m; i++) { const u = 2 ** -(j + (i + 0.5) / m); t += goal === 2 ? Math.floor(1 / u) ** k * (1 / u) * Math.LN2 / m : C.top(s, 1 - u) * u * Math.LN2 / m; } return t; };
    assert.equal(C.dominated(s), piece(20) < 0.95 * piece(19), `${goal} ${k}`);
  }
  const met = (/** @type {number} */ g) => ks.filter((k) => C.GOALS.limit[g].check({ ...C.opening(g), k }) === true);
  assert.deepEqual(met(0), [1]); assert.deepEqual(met(1), [0.75]); assert.deepEqual(met(2), [-1, -0.75, -0.5, -0.25]);
});

test('charts: labels inside the frame, the same strokes in every state, no start that meets its goal', () => {
  for (const mode of /** @type {const} */ (['slope', 'limit'])) {
    let ids = '';
    for (const goal of [0, 1, 2]) {
      assert.notEqual(C.GOALS[mode][goal].check(C.opening(goal)), true);
      const states = mode === 'slope' ? intervals(goal).filter((_, i) => i % 7 === 0) : Array.from({ length: 13 }, (_, i) => ({ ...C.opening(goal), k: -2 + i / 4 }));
      for (const s of states) for (const [w, h] of [[640, 400], [330, 280]]) {
        const sc = C.scene(mode, s, w, h), now = sc.strokes.map((x) => x.id).join();
        ids ||= now; assert.equal(now, ids);
        assert.ok(!sc.strokes.some((x) => /NaN|Infinity/.test(x.d)));
        for (const l of sc.labels) assert.ok(l.cx > 0 && l.cx < w && l.cy > 0 && l.cy < h, `${mode} ${l.id}`);
        if (mode === 'limit') assert.ok(sc.labels.every((l) => l.ok), `goal ${goal}, k = ${s.k}, ${w} px: a name lies on a curve`);
        assert.ok(C.readoutTeX(mode, s).replace(/\$[^$]*\$/g, 'x').split(' ').length < 45);
      }
    }
  }
});

test('regions: an antiderivative exists exactly when the logarithm can be continued to every square without a contradiction', () => {
  for (const goal of [0, 2]) {
    const met = [0, 0, 0];
    for (let bits = 0; bits < 1 << 15; bits++) {
      const s = { goal, on: Array.from({ length: 15 }, (_, k) => !!((bits >> k) & 1)) };
      if (s.on.some((v, k) => v && R.isPole(s, k)) || !R.connected(s)) continue;
      // Walk over the region and keep count: a cut runs up from each pole, along the left side of the square above
      // it, and a step across the cut changes the logarithm by the residue. Two walks to one square must agree.
      const at = new Map([[s.on.indexOf(true), 0]]), queue = [s.on.indexOf(true)]; let fits = true;
      for (const j of queue) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = (j % 5) + dx, y = Math.floor(j / 5) + dy, i = 5 * y + x;
        if (x < 0 || x > 4 || y < 0 || y > 2 || !s.on[i]) continue;
        let step = 0;
        for (const [p, r] of /** @type {const} */ ([[1, 1], [3, goal === 2 ? -1 : 0]])) if (y === 0 && dy === 0 && Math.max(x, j % 5) === p) step += dx * r;
        const v = /** @type {number} */ (at.get(j)) + step;
        if (!at.has(i)) { at.set(i, v); queue.push(i); } else if (at.get(i) !== v) fits = false;
      }
      assert.equal(R.primitive(s), fits, s.on.map(Number).join(''));
      if (goal === 0) { if (R.GOALS.region[0].check(s) === true) met[0]++; if (R.GOALS.region[1].check(s) === true) met[1]++; }
      else if (R.GOALS.region[2].check(s) === true) met[2]++;
    }
    if (goal === 0) { assert.ok(met[0] > 0); assert.equal(met[1], 7); } else assert.ok(met[2] > 0);
  }
  for (const g of [0, 1, 2]) assert.notEqual(R.GOALS.region[g].check(R.opening('region', g)), true);
});

test('the static forms in counterexamples.html are the opening states of the figures', () => {
  const html = readFileSync(PAGE, 'utf8');
  for (const w of WIDGETS) assert.ok(html.match(fence(w[0]))?.[0].includes(markup(w)), `${w[0]} is out of date: run node scripts/test-dropped-condition.mjs --write`);
});
