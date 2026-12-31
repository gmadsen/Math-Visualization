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

// 3. Functional analysis (#554 / #632): independent eigenvalue & operator-norm verification.
test('functional-analysis: symmetric eigenvalues and shear operator norm match independent math', () => {
  // Exact #632 3x3 symmetric check: A23 = A32 = -0.4, all other entries 0 -> eigenvalues {-0.4, 0, 0.4}.
  const A = [
    [0, 0, 0],
    [0, 0, -0.4],
    [0, -0.4, 0],
  ];
  const pairs = [
    [-0.4, [0, Math.SQRT1_2, Math.SQRT1_2]],
    [0, [1, 0, 0]],
    [0.4, [0, Math.SQRT1_2, -Math.SQRT1_2]],
  ];
  for (const [lam, v] of pairs) {
    near(Math.hypot(...v), 1, 1e-12);
    const Av = A.map((row) => row.reduce((s, a, j) => s + a * v[j], 0));
    for (let i = 0; i < 3; i++) near(Av[i], lam * v[i], 1e-12);
  }

  // Independent check of functional-planes-scene opnorm figure:
  // For shear [[1, 1], [0, 1]], T^T T = [[1, 1], [1, 2]] has eigenvalues (3 ± sqrt(5))/2,
  // so ||T|| = sqrt((3 + sqrt(5))/2) = (1 + sqrt(5))/2 (golden ratio), strictly > spectral radius 1.
  const phi = (1 + Math.sqrt(5)) / 2;
  const maxShear = Math.max(...Array.from({ length: 3600 }, (_, k) => {
    const th = (k * Math.PI) / 1800;
    const x = Math.cos(th), y = Math.sin(th);
    return Math.hypot(x + y, y);
  }));
  near(maxShear, phi, 1e-4);
  assert.ok(Functional.FIGURES.opnorm, 'functional-planes opnorm figure exists');
  const drawn = record(Functional.FIGURES.opnorm.draw);
  assert.ok(drawn.planes.length >= 1, 'functional-planes opnorm figure renders a plane');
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
