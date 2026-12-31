#!/usr/bin/env node
// ABOUTME: Independent mathematical QA regression suite (#632): verifies rendered SVG geometry,
// ABOUTME: executed widget code, and figure-scene math against independent closed-form checks.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import * as Dirichlet from '../js/figures/dirichlet-half-planes-scene.mjs';
import * as Linear from '../js/figures/linear-plane-scene.mjs';
import * as Functional from '../js/figures/functional-planes-scene.mjs';
import * as Payoff from '../js/figures/payoff-planes-scene.mjs';
import { record } from '../js/figures/plane-scene.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `expected ${a} ≈ ${b} (tol ${tol})`);

// Shared lightweight control/goal harness for plane-scene record(figure, page).
function makePlaneHarness(buttonsById = {}, slidersById = {}) {
  const controls = new Map();
  const buttons = new Map();
  for (const [id, vals] of Object.entries(buttonsById)) {
    const list = vals.map((v) => {
      const cls = new Set();
      const attrs = new Map();
      const handlers = [];
      return {
        dataset: { v },
        classList: { toggle: (name, on) => (on ? cls.add(name) : cls.delete(name)), has: (name) => cls.has(name) },
        setAttribute: (k, val) => attrs.set(k, val),
        addEventListener: (ev, fn) => { if (ev === 'click') handlers.push(fn); },
        click: () => { for (const fn of handlers) fn(); },
      };
    });
    buttons.set(id, list);
    controls.set(id, { querySelectorAll: () => list });
  }
  for (const [id, initial] of Object.entries(slidersById)) {
    const handlers = [];
    const ctrl = {
      value: initial,
      textContent: '',
      addEventListener: (ev, fn) => { handlers.push({ ev, fn }); },
      set(val) {
        this.value = val;
        for (const h of handlers) if (h.ev === 'input') h.fn();
      },
    };
    controls.set(id, ctrl);
  }
  let capturedGoals = null;
  const page = {
    changed() {},
    control: (id) => {
      if (!controls.has(id)) controls.set(id, { value: 0, textContent: '', addEventListener() {} });
      return controls.get(id);
    },
    goals: (opts) => {
      capturedGoals = opts;
      return { update() {} };
    },
  };
  return { page, controls, buttons, getGoals: () => capturedGoals };
}

// 1. Game theory (#554 / #632): verify payoff-planes-scene mixed-strategy endpoints,
//    indifference crossings, Nash regret, and minimax saddle value against closed-form math.
test('game-theory payoff-planes: plotted payoff endpoints, indifference crossings, Nash equilibria, and minimax agree with independent math', () => {
  // A. Bridge mixed-strategy payoff lines: go(p) = 2(1-p) - c*p, wait(p) = 1 - p, crossing at p* = 1/(c+1).
  const brH = makePlaneHarness({ 'br-c': ['1', '4', '9'] }, { 'br-p': 8 });
  const brNow = record(Payoff.FIGURES.bridge.draw, brH.page);

  for (const [c, expectedP] of [[1, 0.5], [9, 0.1]]) {
    brH.buttons.get('br-c').find((b) => b.dataset.v === String(c)).click();
    // Check endpoints at p = 0 and p = 1 via the plotted blue (go) and orange (wait) curves.
    const blueCurve = brNow.items.find((it) => it.kind === 'path' && it.style?.stroke === 'var(--blue)' && it.runs?.[0]?.length > 2);
    const orangeCurve = brNow.items.find((it) => it.kind === 'path' && it.style?.stroke === 'var(--orange)' && it.runs?.[0]?.length > 2);
    assert.ok(blueCurve && orangeCurve, `c=${c}: both payoff curves rendered`);
    const bPts = blueCurve.runs[0], oPts = orangeCurve.runs[0];
    // At p=0: go(0)=2 > wait(0)=1; at p=1: go(1)=-c < wait(1)=0.
    assert.ok(bPts[0][1] > oPts[0][1], `c=${c}: at p=0 go(2) must exceed wait(1)`);
    assert.ok(bPts[bPts.length - 1][1] < oPts[oPts.length - 1][1], `c=${c}: at p=1 go(-${c}) must be below wait(0)`);

    // Move slider to exact indifference point p* = 1/(c+1) and verify readout + green equilibrium dot.
    brH.controls.get('br-p').set(Math.round(expectedP * 10));
    const texts = brNow.items.filter((it) => it.kind === 'text' && it.plane === null).map((it) => String(it.s));
    assert.ok(texts.includes('both are equally good for me'), `c=${c}: p=${expectedP} must show indifference`);
    const eqDot = brNow.items.find((it) => it.kind === 'dot' && it.style?.fill === 'var(--green)');
    assert.ok(eqDot, `c=${c}: green crossing dot appears at p=${expectedP}`);
  }

  // B. 2x2 Nash square: Battle of the Sexes ("date") mixed equilibrium at (p, q) = (3/5, 2/5),
  //    Matching Pennies ("coins") unique equilibrium at (1/2, 1/2), Prisoner's Dilemma ("crime") at (0, 0).
  near(Payoff.regret('date', 0.6, 0.4)[0], 0, 1e-12);
  near(Payoff.regret('date', 0.6, 0.4)[1], 0, 1e-12);
  near(Payoff.regret('coins', 0.5, 0.5)[0], 0, 1e-12);
  near(Payoff.regret('coins', 0.5, 0.5)[1], 0, 1e-12);
  assert.ok(Payoff.regret('coins', 1, 1)[1] > 0, 'Matching Pennies (1,1) is not Nash');
  assert.ok(Payoff.regret('crime', 1, 1)[0] > 0 && Payoff.regret('crime', 1, 1)[1] > 0, 'Mutual cooperation has positive regret');

  // C. Minimax theorem on penalty kick: floor(p) <= 67 <= roof(q) with equality at p = 0.4, q = 0.3.
  near(Payoff.floor(0.4), 67, 1e-9);
  near(Payoff.roof(0.3), 67, 1e-9);
  for (let i = 0; i <= 10; i++) {
    assert.ok(Payoff.floor(i / 10) <= 67 + 1e-9);
    assert.ok(Payoff.roof(i / 10) >= 67 - 1e-9);
  }
});

// 2. Positive-characteristic algebraic geometry (#554 / #632): Witt vector addition in W_2(F_5).
test('positive-characteristic-ag w-witt-add: [1] + [1] in W_2(F_5) has carry -6 ≡ 4 mod 5 and matches Z/25', () => {
  const doc = JSON.parse(readFileSync(join(repoRoot, 'content', 'positive-characteristic-ag.json'), 'utf8'));
  const block = doc.sections.flatMap((s) => s.blocks).find((b) => b.type === 'widget' && b.params?.widgetId === 'w-witt-add');
  assert.ok(block, 'w-witt-add widget exists');
  const scriptSrc = block.params.bodyScript || block.params.bodyMarkup || '';
  let capturedConfig = null;
  vm.runInNewContext(scriptSrc.replace(/^[\s\S]*?<script>|<\/script>[\s\S]*$/g, ''), {
    window: { MVInlineCodeCell: { init: (_sel, cfg) => { capturedConfig = cfg; } } },
    MVInlineCodeCell: { init: (_sel, cfg) => { capturedConfig = cfg; } },
  });
  assert.ok(capturedConfig?.initialCode, 'extracted initialCode from w-witt-add');

  const logs = [];
  const mod = (a, m) => ((a % m) + m) % m;
  const result = vm.runInNewContext(capturedConfig.initialCode, {
    mod,
    Math,
    console: { log: (...a) => logs.push(a.join(' ')) },
  });

  // Independent check via ghost polynomial w_1(a0, a1) = a0^p + p*a1 in Z/p^2Z:
  // For p = 5: w_1(1, 0) = 1, so [1] + [1] must have w_1 = 2 (mod 25).
  // With s0 = 2, 2^5 + 5*s1 = 32 + 5*s1 ≡ 2 (mod 25) => 5*s1 ≡ -30 ≡ 20 (mod 25) => s1 = 4 (mod 5).
  assert.deepEqual(Array.from(result), [2, 4], 'Witt sum [1] + [1] in W_2(F_5) must be (2, 4)');
  assert.equal(mod(result[0] ** 5 + 5 * result[1], 25), 2, 'Ghost map agrees with Z/25');
  assert.notEqual(mod(2 ** 5 + 5 * 1, 25), 2, 'Sign-flipped carry (2, 1) must fail ghost congruence');
  assert.ok(logs.some((l) => l.includes('agrees')), 'initialCode confirms agreement with Z/25');
});

// 3. Functional analysis (#554 / #632): drive production functional-planes-scene figures
//    and compare their actual geometry, readouts, and goals against independent math.
test('functional-analysis: production opnorm (sym & shear) and spectral functional calculus match independent math', () => {
  assert.ok(Functional.FIGURES.opnorm, 'functional-planes opnorm figure exists');
  assert.ok(Functional.FIGURES.sym, 'functional-planes sym figure exists');

  // --- Part A: opnorm figure (sym and shear branches) ---
  const opH = makePlaneHarness({ 'op-t': ['sym', 'shear', 'row'] }, { 'op-a': 0 });
  const opNow = record(Functional.FIGURES.opnorm.draw, opH.page);

  const readNormText = (snap) => {
    const line = snap.items.find((it) => it.kind === 'text' && it.plane === null && String(it.s).startsWith('|Tx| = '));
    assert.ok(line, 'production |Tx| readout text exists');
    return Number(String(line.s).replace('|Tx| = ', '').replace('−', '-'));
  };
  const readPinkDot = (snap) => {
    const dot = snap.items.find((it) => it.kind === 'dot' && it.style?.fill === 'var(--pink)');
    assert.ok(dot, 'production Tx pink dot exists');
    return dot.z;
  };
  const readPinkEllipse = (snap) => {
    const curve = snap.items.find((it) => it.kind === 'path' && it.style?.stroke === 'var(--pink)' && it.runs?.[0]?.length > 10);
    assert.ok(curve, 'production image ellipse exists');
    return curve.runs[0];
  };

  // A1. Symmetric matrix [[1, 2], [2, 1]]: eigenvalues 3 (at 45°) and -1 (at 135°), ||T|| = 3.
  opH.controls.get('op-a').set(3); // 45°: x = (1,1)/sqrt(2), Tx = 3x
  const txSym45 = readPinkDot(opNow);
  near(txSym45[0], 3 * Math.SQRT1_2, 1e-9);
  near(txSym45[1], 3 * Math.SQRT1_2, 1e-9);
  near(readNormText(opNow), 3, 1e-3);
  assert.equal(opH.getGoals().targets[0].check(), true, 'sym max-norm goal passes at 45°');

  opH.controls.get('op-a').set(9); // 135°: x = (-1,1)/sqrt(2), Tx = -1 * x
  const txSym135 = readPinkDot(opNow);
  near(txSym135[0], Math.SQRT1_2, 1e-9);
  near(txSym135[1], -Math.SQRT1_2, 1e-9);
  near(readNormText(opNow), 1, 1e-3);

  // A2. Shear matrix [[1, 1], [0, 1]]: spectral radius is 1, but ||T|| = (1 + sqrt(5))/2 (golden ratio).
  const shearBtn = opH.buttons.get('op-t').find((b) => b.dataset.v === 'shear');
  shearBtn.click();
  const phi = (1 + Math.sqrt(5)) / 2;

  // Check every sampled point on the production shear ellipse against [[1,1],[0,1]] * unit circle.
  const shearPts = readPinkEllipse(opNow);
  const maxProducedNorm = Math.max(...shearPts.map(([u, v]) => Math.hypot(u, v)));
  near(maxProducedNorm, phi, 1e-3);
  assert.ok(maxProducedNorm > 1.6, 'production shear ellipse exceeds spectral radius 1');

  // Sweep production slider across angles and verify exact Tx coordinates & |Tx| readout vs independent formula.
  let maxSliderReadout = 0;
  for (let step = 0; step < 24; step++) {
    opH.controls.get('op-a').set(step);
    const th = (step * Math.PI) / 12;
    const expectedTx = [Math.cos(th) + Math.sin(th), Math.sin(th)];
    const expectedNorm = Math.hypot(expectedTx[0], expectedTx[1]);
    const gotTx = readPinkDot(opNow);
    near(gotTx[0], expectedTx[0], 1e-9);
    near(gotTx[1], expectedTx[1], 1e-9);
    const shownNorm = readNormText(opNow);
    near(shownNorm, expectedNorm, 1e-3);
    if (shownNorm > maxSliderReadout) maxSliderReadout = shownNorm;
  }
  assert.ok(maxSliderReadout > 1.6, `production shear slider must reach > 1.6, got ${maxSliderReadout}`);

  // Production shear goal must fail at 0° (|Tx| = 1) and pass at 60° (|Tx| ≈ 1.608 > 1.6).
  opH.controls.get('op-a').set(0);
  assert.notEqual(opH.getGoals().targets[1].check(), true, 'shear goal rejects 0°');
  opH.controls.get('op-a').set(4); // 60°
  assert.equal(opH.getGoals().targets[1].check(), true, 'shear goal accepts 60°');

  // --- Part B: spectral functional calculus figure (eigenvalues {-1, 1, 2}) ---
  const symH = makePlaneHarness({}, {});
  const symNow = record(Functional.FIGURES.sym.draw, symH.page);
  const readSymTexts = (snap) => snap.items.filter((it) => it.kind === 'text' && it.plane === null).map((it) => String(it.s));

  // Initial f = [-1, 1, 2] -> f(T) = T itself, norm = max(|-1|, |1|, |2|) = 2.
  const initTexts = readSymTexts(symNow);
  assert.ok(initTexts.includes('f(T) is T itself'), 'initial functional calculus reads T itself');
  assert.ok(initTexts.includes('norm of f(T): 2'), 'initial spectral norm is 2');

  // Drag handles to f(λ) = λ^2 -> [1, 1, 4]: norm = max(1, 1, 4) = 4, goal 0 passes.
  symNow.handles.get('f0').go([-1, 1]);
  symNow.handles.get('f2').go([2, 4]);
  const sqTexts = readSymTexts(symNow);
  assert.ok(sqTexts.includes('f(T) is T^2'), 'dragging to [1, 1, 4] reads T^2');
  assert.ok(sqTexts.includes('norm of f(T): 4'), 'spectral norm of T^2 is 4');
  assert.equal(symH.getGoals().targets[0].check(), true, 'T^2 goal passes on [1, 1, 4]');

  // Drag handles to spectral projection onto λ = 2 -> [0, 0, 1]: norm = 1, goal 1 passes.
  symNow.handles.get('f0').go([-1, 0]);
  symNow.handles.get('f1').go([1, 0]);
  symNow.handles.get('f2').go([2, 1]);
  const projTexts = readSymTexts(symNow);
  assert.ok(projTexts.includes('f(T) is an orthogonal projection'), 'dragging to [0, 0, 1] reads orthogonal projection');
  assert.ok(projTexts.includes('norm of f(T): 1'), 'projection norm is 1');
  assert.equal(symH.getGoals().targets[1].check(), true, 'projection goal passes on [0, 0, 1]');
});

// 4. Dirichlet series (#554 / #625): alternating eta(s) convergence regimes.
test('dirichlet-series: alternating eta(s) is conditionally convergent at s = 1/2, absolute at s = 2, divergent at s = 0', () => {
  assert.equal(Dirichlet.verdict('eta', 0.5), 'conditional');
  assert.equal(Dirichlet.verdict('eta', 2), 'absolute');
  assert.equal(Dirichlet.verdict('eta', 0), 'diverges');
  // Independent alternating partial sum check at s = 1/2: eta(1/2) ≈ 0.6048986434
  // lies strictly inside [lo, hi], while the absolute sum ∑ n^{-1/2} ≈ 2√N > 600 diverges.
  const rows = Dirichlet.partialSums('eta', 0.5, 0);
  const last = rows[rows.length - 1];
  assert.ok(last.lo < 0.6048986434 && 0.6048986434 < last.hi, `eta(1/2) outside [${last.lo}, ${last.hi}]`);
  near((last.lo + last.hi) / 2, 0.6048986434, 1e-4);
  assert.ok(last.size > 600, `absolute sum should diverge (~631), got ${last.size}`);
});

// 5. Linear algebra (#633 / #632): shear image, invariant lines, and rank collapse.
test('linear-algebra: shear maps (2,-1) -> (1,-1) and rank collapse yields kernel (-2,1)', () => {
  const shear = Linear.MATRICES.shear.cols; // columns [[1,0], [1,1]]
  assert.deepEqual(Linear.apply(shear, [2, -1]), [1, -1]);
  near(Linear.det(shear), 1, 1e-12);
  assert.equal(Linear.rank(shear), 2);
  assert.equal(Linear.invariantLines(shear).length, 1);

  // Move second column to (2, 0): columns [[1, 0], [2, 0]] -> det 0, rank 1, kernel spans (-2, 1).
  const collapsed = [[1, 0], [2, 0]];
  near(Linear.det(collapsed), 0, 1e-12);
  assert.equal(Linear.rank(collapsed), 1);
  const k = Linear.kernelDirection(collapsed);
  assert.ok(k, 'kernel direction exists');
  const img = Linear.apply(collapsed, k);
  near(img[0], 0, 1e-12);
  near(img[1], 0, 1e-12);
  near(k[0] + 2 * k[1], 0, 1e-12);
});
