#!/usr/bin/env node
// ABOUTME: Independent mathematical QA regression suite (#632): verifies rendered SVG geometry,
// ABOUTME: executed widget code, and figure-scene math against independent closed-form checks.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import * as Bell from '../js/figures/bell-samples-scene.mjs';
import * as Dirichlet from '../js/figures/dirichlet-half-planes-scene.mjs';
import * as Extreme from '../js/figures/extreme-curves-scene.mjs';
import * as Functional from '../js/figures/functional-planes-scene.mjs';
import * as Linear from '../js/figures/linear-plane-scene.mjs';
import * as Logic from '../js/figures/logic-planes-scene.mjs';
import * as Payoff from '../js/figures/payoff-planes-scene.mjs';
import * as Projective from '../js/figures/projective-line.mjs';
import * as Quantum from '../js/figures/quantum-planes-scene.mjs';
import * as Spectral from '../js/figures/spectral-planes-scene.mjs';
import { record } from '../js/figures/plane-scene.mjs';
import { motion } from '../js/figures/plane-view.mjs';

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

// Shared independent composite Simpson quadrature helper (never imports production integrators).
function simpson(fn, a, b, n = 400) {
  const h = (b - a) / n;
  let sum = fn(a) + fn(b);
  for (let i = 1; i < n; i++) sum += (i % 2 ? 4 : 2) * fn(a + i * h);
  return (sum * h) / 3;
}

// 6. Geometry vs. readout (#632 family 1 & #554 finite barrier):
//    Verify schrodinger-equation `wall` closed-form tunneling/resonance, flux conservation,
//    C^1 boundary continuity, plotted wall geometry, readout numbers, and goal rejection/reset/solve.
test('geometry vs. readout: quantum finite barrier matches exact tunneling/resonance, C^1 continuity, and rendered wall', () => {
  const V0 = Quantum.WALL; // 4
  const exactT = (E, a) => {
    if (E < V0) {
      const kappa = Math.sqrt(V0 - E);
      const s = Math.sinh(kappa * a);
      return 1 / (1 + (V0 * V0 * s * s) / (4 * E * (V0 - E)));
    }
    const kp = Math.sqrt(E - V0);
    const s = Math.sin(kp * a);
    return 1 / (1 + (V0 * V0 * s * s) / (4 * E * (E - V0)));
  };

  // A. Tunneling (E < V0) and over-barrier (E > V0) vs. exact formula + flux conservation R + T = 1.
  for (const [E, a] of [[1, 1], [2, 0.5], [3.5, 1.2], [6, 1.0], [10, 0.8]]) {
    const res = Quantum.scatter(E, a, 0);
    near(res.T, exactT(E, a), 1e-10);
    near(res.R + res.T, 1, 1e-10);
  }

  // B. Ramsauer–Townsend resonance: for a = 1, k'*a = pi => E = V0 + pi^2 gives T = 1, R = 0.
  const resE = V0 + Math.PI * Math.PI;
  const resonance = Quantum.scatter(resE, 1, 0);
  near(resonance.T, 1, 1e-10);
  near(resonance.R, 0, 1e-10);

  // C. Step behind barrier (U = 2): E < U has total reflection R = 1, T = 0; E > U conserves R + T = 1.
  const blocked = Quantum.scatter(1.5, 0.8, 2);
  near(blocked.R, 1, 1e-10);
  near(blocked.T, 0, 1e-10);
  const stepOpen = Quantum.scatter(3.0, 0.6, 2);
  near(stepOpen.R + stepOpen.T, 1, 1e-10);

  // D. C^1 continuity of psi and psi' across both boundaries x = 0 and x = a.
  const eps = 1e-6;
  for (const [E, a, U] of [[2.5, 1.0, 0], [3.0, 0.7, 2], [5.5, 1.1, 0]]) {
    const { wave } = Quantum.scatter(E, a, U);
    for (const x0 of [0, a]) {
      const L = wave(x0 - eps), R = wave(x0 + eps);
      near(L[0], R[0], 1e-4);
      near(L[1], R[1], 1e-4);
      const dL0 = (wave(x0 - eps)[0] - wave(x0 - 2 * eps)[0]) / eps;
      const dR0 = (wave(x0 + 2 * eps)[0] - wave(x0 + eps)[0]) / eps;
      const dL1 = (wave(x0 - eps)[1] - wave(x0 - 2 * eps)[1]) / eps;
      const dR1 = (wave(x0 + 2 * eps)[1] - wave(x0 + eps)[1]) / eps;
      near(dL0, dR0, 5e-3);
      near(dL1, dR1, 5e-3);
    }
  }

  // E. Drive production FIGURES.wall.draw via record() and verify geometry + readout + goal interaction.
  const h = makePlaneHarness({ 'wa-u': ['zero', 'two'] }, { 'wa-e': 8, 'wa-a': 10 });
  const snap = record(Quantum.FIGURES.wall.draw, h.page);

  const readTexts = () => snap.items.filter((it) => it.kind === 'text' && it.plane === null).map((it) => String(it.s));
  const readRT = () => {
    const line = readTexts().find((t) => /back:\s*R\s*=.*through:\s*T\s*=/.test(t));
    assert.ok(line, `expected R/T readout, got ${JSON.stringify(readTexts())}`);
    const m = line.match(/R\s*=\s*([0-9.]+).*T\s*=\s*([0-9.]+)/);
    assert.ok(m, `could not parse R/T from ${line}`);
    return { R: Number(m[1]), T: Number(m[2]) };
  };
  // Default: E = 8/4 = 2, a = 10/10 = 1, U = 0.
  const expectedT0 = exactT(2, 1);
  const rt0 = readRT();
  near(rt0.T, expectedT0, 1e-3);
  near(rt0.R + rt0.T, 1, 2e-3);
  // Orange energy line and violet barrier outline are drawn in the lower chart plane (D).
  // Verify geometry independently of chart pixel mapping: compare y-positions against the
  // rendered y = 0 baseline and barrier top (V = WALL = 4), and barrier width against [-9, 9].
  const findWallGeom = () => {
    const energy = snap.items.find((it) => it.kind === 'path' && it.style?.stroke === 'var(--orange)');
    const pot = snap.items.find((it) => it.kind === 'path' && it.style?.stroke === 'var(--violet)' && !it.close);
    assert.ok(energy, 'orange energy line rendered');
    assert.ok(pot, 'violet potential outline rendered');
    const pts = pot.runs[0];
    // Potential polyline is [(-9,0), (0,0), (0,WALL), (a,WALL), (a,U), (9,U)] in chart coords.
    const yZero = pts[0][1];
    const yWallTop = pts[2][1];
    const xLeft = pts[0][0], xRight = pts[pts.length - 1][0];
    const xWallStart = pts[2][0], xWallEnd = pts[3][0];
    const yEnergy = energy.runs[0][0][1];
    assert.equal(energy.runs[0][0][1], energy.runs[0][1][1], 'energy line is horizontal');
    return {
      energyOverWall: (yEnergy - yZero) / (yWallTop - yZero),
      wallWidthFrac: (xWallEnd - xWallStart) / (xRight - xLeft),
      wallStartFrac: (xWallStart - xLeft) / (xRight - xLeft),
    };
  };
  const g0 = findWallGeom();
  near(g0.energyOverWall, 2 / Quantum.WALL, 1e-9);
  near(g0.wallWidthFrac, 1 / 18, 1e-9);
  near(g0.wallStartFrac, 9 / 18, 1e-9);

  // Interaction check (#632 family 9): default state (T ≈ 0.175 < 0.5) must be rejected by tunneling goal 0,
  // then narrowing the wall to a = 0.3 (exact T > 0.5) updates both geometry and readout and satisfies goal 0.
  const goal0 = h.getGoals().targets[0];
  assert.equal(typeof goal0.check(), 'string', 'default thick wall (T < 0.5) must fail tunneling goal');
  goal0.setup();
  h.controls.get('wa-a').set(3); // a = 0.3, E = 2 -> exact T ≈ 0.840 > 0.5
  const expectedT1 = exactT(2, 0.3);
  assert.ok(expectedT1 > 0.5);
  assert.equal(goal0.check(), true, 'thin wall (a = 0.3, E = 2) must pass tunneling goal');
  const rt1 = readRT();
  near(rt1.T, expectedT1, 1e-3);
  near(rt1.R + rt1.T, 1, 2e-3);
  const g1 = findWallGeom();
  near(g1.wallWidthFrac, 0.3 / 18, 1e-9);
  // Raising energy to E = WALL = 4 puts the orange energy line flush with the top of the violet barrier.
  h.controls.get('wa-e').set(16);
  const g2 = findWallGeom();
  near(g2.energyOverWall, 1, 1e-9);
});

// 7. Invariants (#632 family 2): Möbius cross-ratio invariance across finite points, ∞,
//    near-collisions, and singular / degenerate rejection.
test('invariants: Möbius cross-ratio is preserved under PGL_2(C), including ∞, near-collisions, and singular rejection', () => {
  const cSub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const cMul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const cDiv = (a, b) => {
    const d = b[0] * b[0] + b[1] * b[1];
    return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
  };
  const exactCR = (z1, z2, z3, z4) => cDiv(cMul(cSub(z1, z3), cSub(z2, z4)), cMul(cSub(z1, z4), cSub(z2, z3)));

  const z = [[0, 0], [1, 1], [-2, 0.5], [0.5, -1.5]];
  const pts = z.map(([re, im]) => Projective.finite(re, im));
  const cr0 = Projective.crossRatio(...pts);
  assert.ok(cr0, 'cross-ratio exists for four distinct points');
  const val0 = Projective.value(cr0);
  const want = exactCR(...z);
  near(val0[0], want[0], 1e-11);
  near(val0[1], want[1], 1e-11);

  // Two independent non-singular Möbius maps, including one that sends pts[2] -> ∞.
  const M1 = Projective.mapOfTriples([pts[0], pts[1], pts[2]], [Projective.finite(3, -1), Projective.finite(-1, 2), Projective.INFINITY]);
  const M2 = Projective.mapOfTriples([pts[0], pts[1], pts[3]], [Projective.INFINITY, Projective.finite(0, 0), Projective.finite(1, 0)]);
  assert.ok(M1 && M2, 'non-singular maps exist');
  for (const M of [M1, M2]) {
    const mapped = pts.map((p) => Projective.apply(M, p));
    const crM = Projective.crossRatio(...mapped);
    assert.ok(crM, 'mapped cross-ratio exists');
    near(Projective.distance(cr0, crM), 0, 1e-10);
  }

  // Near-collision points (|z1 - z2| = 1e-5) remain invariant under Möbius transform.
  const closePts = [Projective.finite(1, 0), Projective.finite(1 + 1e-5, 0), Projective.finite(0, 1), Projective.INFINITY];
  const crClose = Projective.crossRatio(...closePts);
  const crCloseMapped = Projective.crossRatio(...closePts.map((p) => Projective.apply(M1, p)));
  near(Projective.distance(crClose, crCloseMapped), 0, 1e-8);

  // Degenerate inputs: coinciding points yield null map; singular matrix has det 0.
  assert.equal(Projective.mapOfTriples([pts[0], pts[0], pts[1]], [pts[0], pts[1], pts[2]]), null);
  assert.equal(Projective.crossRatio(pts[0], pts[0], pts[0], pts[1]), null);
  const singular = [[[1, 0], [2, 0]], [[2, 0], [4, 0]]];
  near(Projective.abs(Projective.det(singular)), 0, 1e-12);
});

// 8. Symmetries (#632 family 3): Graph vertex relabeling leaves Laplacian spectra and
//    Cheeger cut ratio invariant, while Laplacian action is equivariant and lazy walks mix monotonically.
test('symmetries: graph vertex permutations preserve Laplacian spectra, Cheeger ratio, and Dirichlet energy', () => {
  const permuteEdges = (E, perm) => E.map(([u, v]) => [perm[u], perm[v]]);
  const permuteVec = (f, perm) => {
    const out = new Array(f.length);
    for (let i = 0; i < f.length; i++) out[perm[i]] = f[i];
    return out;
  };

  for (const [name, E, n, perm] of [
    ['CUBIC.neck', Spectral.CUBIC.neck, 8, [3, 6, 0, 7, 2, 4, 1, 5]],
    ['CUBIC.cross', Spectral.CUBIC.cross, 8, [7, 5, 3, 1, 6, 4, 2, 0]],
    ['TRIPLE', Spectral.TRIPLE, 9, [4, 8, 1, 6, 0, 7, 2, 5, 3]],
  ]) {
    const Ep = permuteEdges(E, perm);
    const spec1 = Spectral.fiedler(n, E).values;
    const spec2 = Spectral.fiedler(n, Ep).values;
    for (let i = 0; i < n; i++) near(spec1[i], spec2[i], 1e-7);

    const nspec1 = Spectral.embedding(n, E).values;
    const nspec2 = Spectral.embedding(n, Ep).values;
    for (let i = 0; i < n; i++) near(nspec1[i], nspec2[i], 1e-7);

    near(Spectral.best(n, E), Spectral.best(n, Ep), 1e-12);

    const f = Array.from({ length: n }, (_, i) => ((i * 3 + 1) % 5) - 2);
    const fp = permuteVec(f, perm);
    near(Spectral.energy(f, E), Spectral.energy(fp, Ep), 1e-12);
    const Lf = Spectral.applied(f, E);
    const Lfp = Spectral.applied(fp, Ep);
    assert.deepEqual(Lfp, permuteVec(Lf, perm), `${name}: L(f o pi^-1) must equal (Lf) o pi^-1`);
  }

  // Lazy random walk total variation distance is monotonically non-increasing in t.
  const { n, E } = Spectral.WALKS.bells;
  const pi = Spectral.steady(n, E);
  let prev = 1;
  for (let t = 0; t <= 20; t++) {
    const d = Spectral.apart(Spectral.walk(n, E, t, true), pi);
    assert.ok(d <= prev + 1e-12, `TV distance increased at t=${t}: ${d} > ${prev}`);
    prev = d;
  }
  assert.ok(prev < 0.25, `lazy walk on bells should mix toward stationary, got TV=${prev}`);
});

// 9. Limits (#632 family 4): Gaussian wavepacket normalization, exact moments, and large-t
//    dispersive limit, plus extreme-value 90% range converging monotonically to Gumbel limit.
test('limits: free Gaussian wavepacket conserves norm/moments and extreme range approaches Gumbel limit from below', () => {
  for (const [s, k, t] of [[0.75, 1.5, 0.05], [1.0, 1.0, 2.0], [0.5, 0.5, 4.0]]) {
    const mean = 2 * k * t;
    const w = Quantum.width(s, t);
    const lo = mean - 8 * w;
    const hi = mean + 8 * w;
    const density = (x) => {
      const [re, im] = Quantum.packet(s, k, t, x);
      return re * re + im * im;
    };
    const norm = simpson(density, lo, hi, 800);
    const ex = simpson((x) => x * density(x), lo, hi, 800);
    const varX = simpson((x) => (x - ex) ** 2 * density(x), lo, hi, 800);
    near(norm, 1, 1e-6);
    near(ex, mean, 1e-5);
    near(varX, w * w, 1e-4);
  }
  // Asymptotic large-t dispersion: width(s, t) / (t/s) -> 1.
  near(Quantum.width(0.5, 1000) / (1000 / 0.5), 1, 1e-6);

  // Extreme value range: quantile(n, 0.95) - quantile(n, 0.05) rises monotonically toward Gumbel limit.
  const gumbelSpan = -Math.log(-Math.log(0.95)) - (-Math.log(-Math.log(0.05))); // ≈ 4.0676
  let prev = 0;
  for (const n of [1, 4, 16, 64, 256, 1024, 1e5]) {
    const r = Extreme.range(n);
    assert.ok(r > prev && r < gumbelSpan, `range(${n})=${r} should rise strictly below ${gumbelSpan}`);
    prev = r;
  }
  near(Extreme.range(1e5), gumbelSpan, 1e-3);
});

// 10. Stochastic figures & quantile inversion (#632 family 5): CHSH deterministic vs. quantum bounds,
//     seed replay reproducibility, 1/sqrt(n) spread scaling, and extreme-tail CDF/quantile inversion.
test('stochastic figures: CHSH bounds, seed replay, 1/sqrt(n) spread, and extreme-tail quantile inversion hold', () => {
  // Exhaustively verify all 16 deterministic local-hidden-variable tables through production Bell.combine().
  let saturating = 0;
  for (let m = 0; m < 16; m++) {
    const [a0, a1, b0, b1] = [0, 1, 2, 3].map((k) => ((m >> k) & 1 ? -1 : 1));
    const S = Bell.combine([a0 * b0, a0 * b1, a1 * b0, a1 * b1]);
    assert.ok(Math.abs(S) <= 2, `deterministic table ${m} violated CHSH bound: S=${S}`);
    if (S === 2) saturating++;
  }
  assert.equal(Bell.TABLES.length, saturating, 'TABLES must enumerate all 8 S=+2 deterministic tables');
  // Exact Tsirelson bound 2*sqrt(2) at optimal singlet directions [0, 90, 225, 135].
  near(Bell.combine(Bell.SOURCES[0].means), 2, 1e-12);
  const optMeans = Bell.singlet([0, 90, 225, 135]);
  for (let k = 0; k < 4; k++) near(optMeans[k], (k === 3 ? -1 : 1) * Math.SQRT1_2, 1e-12);
  near(Bell.combine(Bell.SOURCES[2].means), 2 * Math.SQRT2, 1e-12);

  // Deterministic seed replay: same seed gives identical runs; different seed differs; spread scales as 1/sqrt(n).
  const runA = Bell.estimates(100, 42);
  const runB = Bell.estimates(100, 42);
  const runC = Bell.estimates(100, 43);
  assert.deepEqual(runA, runB, 'same seed must replay identical draws');
  assert.notDeepEqual(runA, runC, 'distinct seeds must produce distinct draws');
  near(Bell.spread(Bell.SOURCES[2], 400) * 2, Bell.spread(Bell.SOURCES[2], 100), 1e-12);

  // Quantile inversion in BOTH extreme tails against both production below() and independent (1 - e^-q)^n.
  for (const n of [1, 16, 1024]) {
    for (const p of [1e-4, 1e-2, 0.05, 0.5, 0.95, 0.99, 1 - 1e-4]) {
      const q = Extreme.quantile(n, p);
      near(Extreme.below(n, q), p, 1e-10);
      near((1 - Math.exp(-q)) ** n, p, 1e-10);
    }
  }

  // Independent quadrature of GEV density equals survival difference across all 3 regimes (Gumbel, Fréchet, Weibull).
  for (const [xi, a, b] of [[0, -1, 3], [0.5, -1, 4], [-0.25, -2, 3.5]]) {
    const area = simpson((x) => Extreme.density(xi, x), a, b, 600);
    const exact = Extreme.above(xi, a) - Extreme.above(xi, b);
    near(area, exact, 1e-6);
  }
});

// 11. Solvers (#632 family 6): RK4 harmonic-oscillator shooting solver matches independent closed-form
//     Hermite eigenfunctions, exhibits exact node counts, blows up off-eigenvalue, and production
//     plane-view.motion() RK4 solver converges at O(h^4) under step halving.
test('solvers: RK4 harmonic-oscillator shoot(E) matches Hermite eigenfunctions, diverges off-eigenvalue, and shows O(h^4) convergence', () => {
  // Independent closed-form physicist's Hermite polynomials H_0..H_3 (not calling Quantum.hermite).
  const H = [
    () => 1,
    (x) => 2 * x,
    (x) => 4 * x * x - 2,
    (x) => 8 * x * x * x - 12 * x,
  ];
  const exactPsi = (n, x) => H[n](x) * Math.exp((-x * x) / 2);

  for (let n = 0; n <= 3; n++) {
    const E = 2 * n + 1;
    const pts = Quantum.shoot(E);
    assert.equal(Quantum.zeros(pts), n, `eigenstate n=${n} (E=${E}) must have ${n} zeros`);

    // Compare normalized shoot(E) against independent closed-form Hermite eigenfunction on [-2.5, 2.5].
    const exact = pts.map(([x]) => exactPsi(n, x));
    const maxExact = Math.max(...pts.map(([x], i) => (Math.abs(x) <= 2 ? Math.abs(exact[i]) : 0)));
    const sign = Math.sign(pts.find(([x]) => Math.abs(x - 0.1) < 0.011)[1] * exactPsi(n, 0.1)) || 1;
    let maxErr = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x, y] = pts[i];
      if (Math.abs(x) > 2.5) continue;
      const err = Math.abs(y - sign * (exact[i] / maxExact));
      if (err > maxErr) maxErr = err;
    }
    assert.ok(maxErr < 2e-3, `shoot(${E}) diverged from exact Hermite_${n}: maxErr=${maxErr}`);
    // Independently check production Quantum.hermite(n, x) is unit-normalized in L^2(R).
    near(simpson((x) => Quantum.hermite(n, x) ** 2, -8, 8, 600), 1, 1e-6);
  }

  // Off-eigenvalue E = 1.15 must diverge strongly at the right boundary x = 5 (real ODE, not schematic).
  const onEig = Quantum.shoot(1);
  const offEig = Quantum.shoot(1.15);
  assert.ok(Math.abs(onEig[onEig.length - 1][1]) < 0.1, 'eigenvalue E=1 decays toward right boundary');
  assert.ok(Math.abs(offEig[offEig.length - 1][1]) > 10, 'off-eigenvalue E=1.15 must blow up at x=5');

  // Step-halving check on production plane-view.motion() RK4 solver:
  // (a) Harmonic oscillator q'' = -q, exact (cos t, -sin t) at t = 4; check O(h^4) error ratio ~16 and energy drift.
  const oscVec = ([q, p]) => [p, -q];
  const oscEndH = motion(oscVec, [1, 0], 4, 0.2).at(-1);
  const oscEndHalf = motion(oscVec, [1, 0], 4, 0.1).at(-1);
  const oscErrH = Math.hypot(oscEndH[0] - Math.cos(4), oscEndH[1] + Math.sin(4));
  const oscErrHalf = Math.hypot(oscEndHalf[0] - Math.cos(4), oscEndHalf[1] + Math.sin(4));
  assert.ok(oscErrH / oscErrHalf > 14 && oscErrH / oscErrHalf < 18,
    `motion() harmonic oscillator RK4 step-halving ratio should be ~16, got ${oscErrH / oscErrHalf}`);
  const driftH = Math.abs(oscEndH[0] ** 2 + oscEndH[1] ** 2 - 1);
  const driftHalf = Math.abs(oscEndHalf[0] ** 2 + oscEndHalf[1] ** 2 - 1);
  assert.ok(driftHalf < driftH / 20, `RK4 energy drift must shrink rapidly under step halving: ${driftH} -> ${driftHalf}`);

  // (b) Autonomous Schrödinger ODE -phi'' + x^2 phi = phi, exact phi(2) = exp(-2) from phi(0)=1, phi'(0)=0.
  const schrVec = ([y, dy, x]) => [dy, (x * x - 1) * y, 1];
  const schrErrH = Math.abs(motion(schrVec, [1, 0, 0], 2, 0.2).at(-1)[0] - Math.exp(-2));
  const schrErrHalf = Math.abs(motion(schrVec, [1, 0, 0], 2, 0.1).at(-1)[0] - Math.exp(-2));
  assert.ok(schrErrH / schrErrHalf > 14 && schrErrH / schrErrHalf < 18,
    `motion() Schrödinger ODE RK4 step-halving ratio should be ~16, got ${schrErrH / schrErrHalf}`);
});

// 12. Logic direction & interaction (#632 families 7 & 9): exhaustive quantifier implication,
//     modus ponens rejects affirming the consequent, and wrong-answer -> reset -> independent solve.
test('logic & interaction: ∃y∀x => ∀x∃y holds on all 512 relations, converse fails, ponens rejects reversed implication, and relation figure validates end-to-end', () => {
  let existsForallCount = 0;
  let strictSeparationWitnesses = 0;
  for (let mask = 0; mask < 512; mask++) {
    const R = [0, 1, 2].map((x) => [0, 1, 2].map((y) => !!((mask >> (3 * x + y)) & 1)));
    const q = Logic.quantifiers(R);
    if (q.one) {
      existsForallCount++;
      assert.equal(q.each, true, `relation mask=${mask}: ∃y∀x must imply ∀x∃y`);
    }
    if (q.each && !q.one) strictSeparationWitnesses++;
  }
  assert.ok(existsForallCount > 0 && strictSeparationWitnesses > 0, 'both quantifier regimes occur');

  // Modus ponens respects arrow direction: (p, p -> q) => q, but (q, p -> q) => null.
  assert.equal(Logic.ponens('p', ['→', 'p', 'q']), 'q');
  assert.equal(Logic.ponens('q', ['→', 'p', 'q']), null, 'affirming the consequent must fail');

  // Drive production FIGURES.relation.draw via record():
  // Opening relation has R(a,b) and R(c,b) only -> row b has no arrow, so goal 0 (∀x∃y ∧ ¬∃y∀x) must fail.
  const h = makePlaneHarness({}, {});
  const snap = record(Logic.FIGURES.relation.draw, h.page);
  const goal0 = h.getGoals().targets[0];
  assert.equal(typeof goal0.check(), 'string', 'opening state must fail goal 0');

  // Intentionally wrong move: also set R(b,b) -> column b is full, so ∃y∀x becomes true (still fails goal 0!).
  snap.taps.find((t) => t.key === 'r11').onTap();
  assert.equal(typeof goal0.check(), 'string', 'full-column witness (∃y∀x true) must fail goal 0');

  // Reset via setup(), then build a 3-cycle a->b, b->c, c->a (r01 already true; toggle r12 on, r21 off, r20 on).
  goal0.setup();
  snap.taps.find((t) => t.key === 'r12').onTap();
  snap.taps.find((t) => t.key === 'r21').onTap();
  snap.taps.find((t) => t.key === 'r20').onTap();
  const texts = snap.items.filter((it) => it.kind === 'text' && it.plane === null).map((it) => String(it.s));
  assert.ok(texts.includes('∀x ∃y R(x, y): true'), `expected ∀x∃y true in ${JSON.stringify(texts)}`);
  assert.ok(texts.includes('∃y ∀x R(x, y): false'), `expected ∃y∀x false in ${JSON.stringify(texts)}`);
  assert.equal(goal0.check(), true, '3-cycle permutation must pass goal 0');
});
