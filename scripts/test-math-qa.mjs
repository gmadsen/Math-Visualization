#!/usr/bin/env node
// ABOUTME: Independent mathematical QA regression suite (#632): verifies rendered SVG geometry,
// ABOUTME: executed widget code, and figure-scene math against independent closed-form checks.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
import { renderDoc } from './lib/render-doc.mjs';
import * as Dirichlet from '../js/figures/dirichlet-half-planes-scene.mjs';
import * as Linear from '../js/figures/linear-plane-scene.mjs';
import * as Functional from '../js/figures/functional-planes-scene.mjs';
import { record } from '../js/figures/plane-scene.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `expected ${a} ≈ ${b} (tol ${tol})`);

// 1. Game theory (#554 / #632): verify actual plotted SVG line endpoints at p = 0 and p = 1,
//    not merely the crossing point (which survives mirrored payoff lines).
test('game-theory w-mixed: plotted payoff line endpoints match pure payoff cells at p = 0 and p = 1', async () => {
  const doc = JSON.parse(readFileSync(join(repoRoot, 'content', 'game-theory.json'), 'utf8'));
  const html = await renderDoc(doc);
  const pageHelpers = readFileSync(join(repoRoot, 'js', 'page-helpers.js'), 'utf8');

  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'https://example.test/game-theory.html' });
  const { window } = dom;
  const ctx = dom.getInternalVMContext();
  vm.runInContext(pageHelpers, ctx);

  // Execute only w-mixed's driving script (from the rendered widget section).
  const widget = window.document.getElementById('w-mixed');
  assert.ok(widget, 'w-mixed widget exists');
  const scriptEl = widget.nextElementSibling?.tagName === 'SCRIPT'
    ? widget.nextElementSibling
    : widget.querySelector('script');
  assert.ok(scriptEl?.textContent, 'w-mixed script found');
  vm.runInContext(scriptEl.textContent, ctx);

  const svg = window.document.getElementById('mx-svg');
  const sel = window.document.getElementById('mx-game');
  assert.ok(svg && sel);

  // Switch to Battle of the Sexes: R = [[2, 0], [0, 1]].
  // Independent math:
  //   At p = 0 (Col plays Football, col 1): Opera pays 0, Football pays 1 -> Football is higher (smaller SVG y).
  //   At p = 1 (Col plays Opera, col 0): Opera pays 2, Football pays 0 -> Opera is higher (smaller SVG y).
  //   Crossing at p* = 1/3 with payoff 2/3.
  sel.value = 'bos';
  sel.dispatchEvent(new window.Event('change'));

  const payoffLines = [...svg.querySelectorAll('line')].filter((l) =>
    l.getAttribute('stroke') === 'var(--cyan)' || l.getAttribute('stroke') === 'var(--pink)');
  assert.equal(payoffLines.length, 2, 'two payoff lines drawn');
  const opera = payoffLines.find((l) => l.getAttribute('stroke') === 'var(--cyan)');
  const football = payoffLines.find((l) => l.getAttribute('stroke') === 'var(--pink)');

  const yOperaAt0 = Number(opera.getAttribute('y1'));
  const yOperaAt1 = Number(opera.getAttribute('y2'));
  const yFootAt0 = Number(football.getAttribute('y1'));
  const yFootAt1 = Number(football.getAttribute('y2'));

  // SVG y increases downward: higher payoff = smaller y.
  assert.ok(yFootAt0 < yOperaAt0, `At p=0 Football(1) must be above Opera(0): ${yFootAt0} vs ${yOperaAt0}`);
  assert.ok(yOperaAt1 < yFootAt1, `At p=1 Opera(2) must be above Football(0): ${yOperaAt1} vs ${yFootAt1}`);
  // Opera rises twice as far from p=0 to p=1 (0 -> 2) as Football falls (1 -> 0).
  near((yOperaAt0 - yOperaAt1) / (yFootAt1 - yFootAt0), 2, 1e-3);

  // Indifference label must report p* = 0.333 (1/3).
  const indiffText = [...svg.querySelectorAll('text')].map((t) => t.textContent).find((s) => s.includes('p*'));
  assert.ok(indiffText && indiffText.includes('0.333'), `expected p* = 0.333, got "${indiffText}"`);

  // Verify Matching Pennies symmetry: R = [[1, -1], [-1, 1]], crossing at p* = 0.500.
  sel.value = 'mp';
  sel.dispatchEvent(new window.Event('change'));
  const mpLines = [...svg.querySelectorAll('line')].filter((l) =>
    l.getAttribute('stroke') === 'var(--cyan)' || l.getAttribute('stroke') === 'var(--pink)');
  const heads = mpLines.find((l) => l.getAttribute('stroke') === 'var(--cyan)');
  const tails = mpLines.find((l) => l.getAttribute('stroke') === 'var(--pink)');
  near(Number(heads.getAttribute('y1')), Number(tails.getAttribute('y2')), 1e-3);
  near(Number(heads.getAttribute('y2')), Number(tails.getAttribute('y1')), 1e-3);
  assert.ok(Number(heads.getAttribute('y2')) < Number(heads.getAttribute('y1')), 'Heads rises with p');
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

  // Lightweight control/goal harness for plane-scene record(figure, page).
  function makeHarness(buttonsById, slidersById) {
    const listeners = new Map();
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
      listeners.set(id, handlers);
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

  // --- Part A: opnorm figure (sym and shear branches) ---
  const opH = makeHarness({ 'op-t': ['sym', 'shear', 'row'] }, { 'op-a': 0 });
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
  const symH = makeHarness({}, {});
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
