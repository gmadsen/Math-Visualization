#!/usr/bin/env node
// ABOUTME: Real-browser (Playwright: Firefox by default, or Chromium) smoke test over a curated sample of topic + meta pages.
// ABOUTME: Asserts no JS/console/network errors, KaTeX + sidetoc rendered, widgets react to real input, quizzes persist mastery,
// ABOUTME: and no text is unreadable in the dark, light or high-contrast theme (sampled pages: in every colour scheme too).
//
// Why this exists: every other gate in the rebuild chain is static or jsdom,
// which cannot see CSS, layout, or real pointer/keyboard interaction. This
// script loads pages in a headless browser from a local static server and
// drives widgets through their actual controls (mouse on range tracks, mouse
// drags on SVG handles, clicks on buttons and custom KaTeX dropdowns).
//
// It is a deliberately chosen sample (see PAGES / META_PAGES below), not the
// whole corpus — the whole-corpus before/after tool is visual-snapshot.mjs.
// `--all-pages` adds every other served page (at the root, and the redirects in sections/): each
// fails if it throws, logs a console error, or has a failed/external request
// at load, and each topic page must also pass the checks every topic page
// passes (KaTeX rendered, no raw TeX, sidetoc and changelog populated), and
// each hand-written page the frame check (frameChecks below); CI runs with it. `--only` picks from all served pages, so any page can be
// checked on its own.
//
// Every page also gets the theme check (themeChecks below): text that
// scripts/lib/contrast-check.mjs finds unreadable fails the page in the dark
// theme as loaded, and again after the page is switched in place to the light
// and the high-contrast theme. There is no exemption list: text that should
// not be measured (hidden, screen-reader-only, separator glyphs) is excluded
// by the check's own documented rules. Sampled pages are checked at load and
// again after their widget interactions, because widgets redraw. Sampled pages
// are also checked at load in each colour scheme (css/colour-schemes.css),
// dark and light; high contrast ignores the scheme, so it is checked once.
//
// The reader's browser is desktop Firefox, so Firefox is the default and the
// browser a reader-visible change is checked in. `--browser chromium` runs the
// same checks in Chromium plus the phone check (PHONE_PAGES), which only
// Chromium can do: Playwright's Firefox has no phone emulation.
//
// Prerequisites:
//   - `npm ci --prefix scripts` (Playwright is a devDependency there) and
//     `npx playwright install firefox chromium` (run from scripts/) once per machine.
//   - The data bundles (concepts/bundle.js, quizzes/<topic>.js, …) must exist
//     on disk: run `node scripts/rebuild.mjs` (or the build-* scripts) first.
//   - No network: the site ships everything it loads (KaTeX in vendor/katex/,
//     a build output), and any non-local request fails the page
//     (scripts/lib/block-external.mjs).
//
// Usage:
//   node scripts/test-browser-smoke.mjs                 run everything
//   node scripts/test-browser-smoke.mjs --only a,b      only these pages (file names or slugs; any served page)
//   node scripts/test-browser-smoke.mjs --all-pages     also every other served page (topic checks / errors only)
//   node scripts/test-browser-smoke.mjs --root <dir>    serve <dir> (a build-site.mjs output) instead of the repo
//   node scripts/test-browser-smoke.mjs --browser chromium   Chromium instead of Firefox, with the phone check
//   node scripts/test-browser-smoke.mjs --all-pages --shard 2/4   the second quarter of those pages; shards 1/4 to 4/4
//                                                       together test every page once (CI runs them on separate machines)
//   node scripts/test-browser-smoke.mjs --headed        show the browser (debugging)
//
// Deliberately NOT part of scripts/rebuild.mjs: the rebuild chain stays
// browser-free. CI runs it on the built site (.github/workflows/site.yml).

import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, firefox } from 'playwright';
import { readabilityReport } from './lib/contrast-check.mjs';
import { canvasRecorderInitScript } from './lib/canvas-recorder.mjs';
import { blockExternalRequests } from './lib/block-external.mjs';
import { RANDOM_SEED, seedRandomInitScript } from './lib/seeded-random.mjs';
import { storyPages } from './lib/site-files.mjs';
import { storyIndex, storyNeighbours } from './lib/story-index.mjs';
import { servedPages, startStaticServer } from './lib/static-server.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// ---------------------------------------------------------------------------
// Page sample. Each topic entry lists one or more widget interactions; every
// interaction must visibly change its widget (readout text or SVG DOM).
//
// Interaction kinds (all scoped to `widget`, the .widget container id):
//   range: sel          mouse-click the range track far from the thumb
//   click: sel          mouse-click a button / element
//   kselect: true       open the widget's first katex-select (.ks-button)
//                       dropdown and pick a different option with the mouse
//   select: sel, value  pick the option `value` of a native <select>
//   drag: sel, by       mouse-drag from the centre of `sel` (or from the
//                       fractional point `at` of its box) by [dx, dy] px, or
//                       with `to` onto the centre of another element
//   type: sel, text     type `text` into a field and leave it
//   clickAt: sel, at    mouse-click at fractional point `at` of sel's box
//   keys: sel, press    focus `sel` and press each key in `press` in turn
//   code: str           type `str` into the inline-code-cell textarea, Run
// Optional `expect`: substring the widget's text must contain afterwards.
// Optional `capture(widget)` / `verify(widget, captured)`: read some state
// before the action, then assert on it afterwards (throw AssertionFailure).
//
// Optional `outcomes`: the `mv:outcome` events (widgets/README.md § "Outcome
// events") the interactions must publish, in order, as "<kind> <item> <outcome>".
//
// `quiz`: concept id whose v1 tier is answered correctly end-to-end, checking
// that each answer and then the mastery are published as `mv:outcome` events;
// then the page is reloaded to check mastery persisted. Only concepts whose v1
// questions are mcq / numeric / multi-select / complex / proof-completion
// are supported by answerQuiz().
// ---------------------------------------------------------------------------
const PAGES = [
  {
    // Bézout's theorem, on the teaching patterns.
    page: 'bezout.html',
    interact: [
      { widget: 'w-bz-line', drag: '#w-bz-line-board [data-key="t"]', by: [0, -40] },
      { widget: 'w-bz-escape', range: '#bb-s' },
      { widget: 'w-bz-contact', click: '#bc-c [data-v="n"]' },
      { widget: 'w-bz-shadow', range: '#bd-c' },
      { widget: 'w-bz-conics', drag: '#w-bz-conics-board [data-key="c"]', by: [-40, 0] },
      { widget: 'w-bz-hexagon', drag: '#w-bz-hexagon-board [data-key="p3"]', by: [0, 50] },
      { widget: 'w-bz-pencil', drag: '#w-bz-pencil-board [data-key="q"]', by: [-60, 0] },
      { widget: 'w-bz-twist', range: '#bh-b' },
    ],
    quiz: 'bezout-theorem-core',
  },
  {
    // Cohomology and duality, on the teaching patterns.
    page: 'cohomology-and-duality.html',
    interact: [
      { widget: 'w-du-cuts', range: '#du-w' },
      { widget: 'w-du-numbers', click: '#du-s [data-v="K"]' },
      { widget: 'w-du-pair', drag: '#w-du-pair-board [data-key="w"]', by: [0, 31] },
      { widget: 'w-du-product', click: '#du-y [data-v="T2"]' },
      { widget: 'w-du-dual', click: '#w-du-dual-board [data-key="v20"]' },
      { widget: 'w-du-strip', drag: '#w-du-strip-board [data-key="b"]', by: [33, 0] },
      { widget: 'w-du-pages', range: '#du-m' },
      { widget: 'w-du-push', drag: '#w-du-push-board [data-key="h2"]', by: [0, 60] },
    ],
    quiz: 'cd-poincare-duality',
  },
  {
    // Morse theory, on the teaching patterns.
    page: 'morse-theory.html',
    interact: [
      { widget: 'w-mo-lakes', range: '#mo-c' },
      { widget: 'w-mo-form', range: '#mo-fb' },
      { widget: 'w-mo-torus', range: '#mo-h' },
      { widget: 'w-mo-bands', click: '#mo-t1 [data-v="1"]' },
      { widget: 'w-mo-circle', drag: '#w-mo-circle-board [data-key="x3"]', by: [0, 64] },
      { widget: 'w-mo-descent', range: '#mo-y' },
      { widget: 'w-mo-tilt', range: '#mo-i' },
      { widget: 'w-mo-axes', range: '#mo-ac' },
      { widget: 'w-mo-family', range: '#mo-s' },
    ],
    quiz: 'mt-morse-inequalities',
  },
  {
    // Calabi–Yau manifolds, on the teaching patterns.
    page: 'calabi-yau-manifolds.html',
    interact: [
      { widget: 'w-cy-poles', range: '#cy-a' },
      { widget: 'w-cy-degree', range: '#cy-d' },
      { widget: 'w-cy-diamond', range: '#cy-hb' },
      { widget: 'w-cy-chern', range: '#cy-cd' },
      { widget: 'w-cy-kummer', click: '#cy-all [data-v="all"]' },
      { widget: 'w-cy-period', range: '#cy-w' },
      { widget: 'w-cy-mirror', click: '#cy-m [data-v="1"]' },
      { widget: 'w-cy-torus', range: '#cy-tb' },
    ],
    quiz: 'cy-hodge-numbers',
  },
  {
    // Birch and Swinnerton-Dyer, on the teaching patterns.
    page: 'bsd.html',
    interact: [
      { widget: 'w-bs-points', range: '#bs-n' },
      { widget: 'w-bs-counts', range: '#bs-p' },
      { widget: 'w-bs-product', range: '#bs-k' },
      { widget: 'w-bs-order', range: '#bs-o' },
      { widget: 'w-bs-lattice', drag: '#w-bs-lattice-board [data-key="v"]', by: [60, 0] },
      { widget: 'w-bs-local', range: '#bs-q' },
      { widget: 'w-bs-formula', range: '#bs-m' },
    ],
    quiz: 'regulator',
  },
  {
    // K-theory, on the teaching patterns.
    page: 'k-theory.html',
    interact: [
      { widget: 'w-kt-glue', drag: '#w-kt-glue-board [data-key="w"]', by: [0, -80] },
      { widget: 'w-kt-pairs', drag: '#w-kt-pairs-board [data-key="E"]', by: [30, 0] },
      { widget: 'w-kt-twist', range: '#kt-r' },
      { widget: 'w-kt-chern', range: '#kt-h' },
      { widget: 'w-kt-winding', range: '#kt-m' },
    ],
    quiz: 'k-vector-bundles',
  },
  {
    // Fixed-point theorems, on the teaching patterns.
    page: 'fixed-point-theorems.html',
    interact: [
      { widget: 'w-fp-cobweb', drag: '#w-fp-cobweb-board [data-key="x"]', by: [60, 0] },
      { widget: 'w-fp-disk', range: '#fp-a' },
      { widget: 'w-fp-circle', range: '#fp-d' },
      { widget: 'w-fp-jump', range: '#fp-l' },
      { widget: 'w-fp-picard', range: '#fp-n' },
    ],
    quiz: 'fpt-banach',
  },
  {
    // The canonical style example (content/category-theory.json) and the
    // pilot for the teaching patterns: one widget per pattern is driven
    // through its real path, and the figure's state is checked, not just
    // that something changed.
    page: 'category-theory.html',
    interact: [
      // build to a target: the chain A→B→C→D needs A→C, B→D and A→D.
      { widget: 'w-cat', click: '.cat-ob >> nth=0' },
      { widget: 'w-cat', click: '.cat-ob >> nth=2', verify: catGoal('open', 1) },
      { widget: 'w-cat', click: '.cat-ob >> nth=1' },
      { widget: 'w-cat', click: '.cat-ob >> nth=3', verify: catGoal('open', 1) },
      { widget: 'w-cat', click: '.cat-ob >> nth=0' },
      { widget: 'w-cat', click: '.cat-ob >> nth=3', verify: catGoal('met', 0) },
      // commit, then reveal: the pullback's cells light only after the reveal.
      { widget: 'w-pb', click: '.mv-choice >> nth=1', verify: litCells(0) },
      { widget: 'w-pb', click: '.mv-commit-reveal', verify: litCells(4) },
      // contrasting cases: with K(1) = 0 every row differs in size.
      { widget: 'w-kan', click: '.kan-k >> nth=0', verify: diffMarks(6) },
      // find the boundary: pushing d(A,C) past d(A,B) + d(B,C) = 6.5 breaks it.
      { widget: 'w-enr', range: '#enr-d', verify: boundaryBroken },
      // faded worked example: step 3 is withheld until its question is answered.
      { widget: 'w-proof', click: '.ps-chip >> nth=1' },
      { widget: 'w-proof', click: '.ps-chip >> nth=2', verify: proofStep(false) },
      // answered by keyboard: focus moves to the feedback, Tab reaches "next step"
      // and Space takes it, leaving focus on step 4's title.
      { widget: 'w-proof', keys: '.ps-ask .mv-choice >> nth=1', press: ['Enter', 'Tab', 'Space'], verify: async (w) => { await proofStep(true)(w); await focusOn('.ps-step-title')(w); const at = await w.locator('.ps-counter').textContent(); assert(at.startsWith('4 '), `the proof is at ${at}, not step 4`); } },
    ],
    outcomes: ['goal w-cat#1 met', 'prediction w-pb correct', 'prediction w-proof#3 correct'],
    quiz: 'categories-morphisms',
  },
  {
    // Differential geometry, on the teaching patterns, with the sphere of js/figures/holonomy-sphere.mjs.
    page: 'differential-geometry.html',
    interact: [
      { widget: 'w-gu-curve', click: '#gu-c [data-v="w"]' },
      { widget: 'w-gu-turn', range: '#gu-s' },
      { widget: 'w-gu-patch', click: '#gu-f [data-v="t"]' },
      { widget: 'w-gu-chart', drag: '[data-key="z0"]', by: [30, -30] },
      { widget: 'w-gu-normal', range: '#gu-w' },
      { widget: 'w-gu-paper', range: '#gu-b' },
      { widget: 'w-gu-geodesic', click: '#gu-h [data-v="t"]' },
      { widget: 'w-gu-triangle', drag: '[data-key="z0"]', by: [30, 0] },
      // The sphere's sliders, by mouse and by keyboard; no angle before the end; 180° has one right answer; at 90° a full turn.
      { widget: 'w-hol', range: '#w-hol-t', verify: holonomy(/^Progress(?!.*(?:Δ|Ω))/) },
      { widget: 'w-hol', keys: '#w-hol-t', press: ['End'], verify: holonomy(/^Loop complete.*90/) },
      { widget: 'w-hol', select: '#w-hol-loop', value: 'latitude' },
      { widget: 'w-hol', click: '.mv-choice >> nth=2' },
      { widget: 'w-hol', click: '.mv-commit-reveal', expect: 'Your prediction holds' },
      { widget: 'w-hol', keys: '#w-hol-theta', press: ['End'], verify: async (w) => assert(await w.locator('#w-hol-theta').inputValue() === '90' && await w.locator('#w-hol-theta-v').textContent() === '90°', 'the angle slider did not move to 90°') },
      { widget: 'w-hol', click: '#w-hol-play', verify: async (w) => { await w.locator('#w-hol-play').click(); await w.locator('#w-hol-t').press('End'); await holonomy(/points the same way as.*one full turn/)(w); } },
      { widget: 'w-gu-profile', drag: '[data-key="r2"]', by: [0, 30] },
      { widget: 'w-gu-half', drag: '[data-key="z0"]', by: [-30, 0] },
    ],
    outcomes: ['prediction w-hol correct', 'goal w-gu-profile#1 met'],
  },
  {
    // Analysis. Points moved in the plane by keys and by the mouse, a goal
    // whose correct answer is that it cannot be done, and a figure module.
    page: 'complex-analysis.html',
    interact: [
      { widget: 'w-mobius-drag', drag: '#w-mobius-drag-board [data-key="z"]', by: [-60, 40] },
      { widget: 'w-arithmetic', keys: '#w-arithmetic-board [data-key="w"]', press: ['ArrowLeft', 'ArrowLeft', 'ArrowUp'], verify: goalState('met') },
      { widget: 'w-contour', click: '#w-contour-teach .mv-targets-acts button >> nth=0', verify: goalState('conceded') },
      { widget: 'w-liouville', range: '#w-liouville-k' },
      { widget: 'w-singularity', click: '#w-singularity-board [data-key="d4"]', verify: goalState('met') },
    ],
  },
  {
    // Riemann surfaces. Plane figures of js/figures/riemann-planes.mjs: points to drag, tapped sides and cells, buttons, a slider.
    page: 'riemann-surfaces.html',
    interact: [
      { widget: 'w-rs-charts', click: '#ch-m [data-v="conj"]' },
      { widget: 'w-sphere', drag: '#w-sphere-board [data-key="B"]', by: [-30, 0] },
      { widget: 'w-branch', drag: '#w-branch-board [data-key="z"]', by: [0, -28] },
      { widget: 'w-fold', click: '#w-fold-board [data-key="s2"]' },
      { widget: 'w-rh', click: '#w-rh-board [data-key="c2"]' },
      { widget: 'w-uniform', range: '#di-r' },
      { widget: 'w-div', drag: '#w-div-board [data-key="A"]', by: [30, 0] },
      { widget: 'w-gaps', click: '#w-gaps-board [data-key="n3"]' },
    ],
  },
  {
    // Lie groups. Plane figures of js/figures/lie-planes.mjs: points to drag, tapped entries, buttons, sliders.
    page: 'lie-groups.html',
    interact: [
      { widget: 'w-affine', drag: '#w-affine-board [data-key="h"]', by: [20, 0] },
      { widget: 'w-lie-tangent', click: '#w-lie-tangent-board [data-key="m0"]' },
      { widget: 'w-expso3', range: '#ba-t' },
      { widget: 'w-flows', range: '#fl-b' },
      { widget: 'w-comm', range: '#pa-t' },
      { widget: 'w-cover', range: '#li-t' },
      { widget: 'w-lie-killing', range: '#cn-q' },
      { widget: 'w-roots', click: '#ro-a [data-v="120"]', verify: goalState('open') },
    ],
  },
  {
    // Galois theory. Plane figures of js/figures/galois-planes.mjs: tapped tiles, buttons, sliders.
    page: 'galois.html',
    interact: [
      { widget: 'w-permute', click: '#w-permute-board [data-key="i0"]' },
      { widget: 'w-permute', click: '#pe-r button' },
      { widget: 'w-gal', click: '#ro-f [data-v="true"]', verify: goalState('met') },
      { widget: 'w-galois-normsep', click: '#ad-f [data-v="cube"]', verify: goalState('met') },
      { widget: 'w-galois-primitive', range: '#co-c' },
      { widget: 'w-solv', click: '#w-solv-board [data-key="st"]', verify: goalState('met') },
      { widget: 'w-quintic-branching', click: '#se-g [data-v="S4"]', verify: goalState('open') },
      { widget: 'w-a5', click: '#w-a5-board [data-key="c1"]', verify: goalState('met') },
      { widget: 'w-quintic-roots', range: '#qu-a' },
      { widget: 'w-cs', range: '#he-a' },
      { widget: 'w-ngon', range: '#ng-n' },
    ],
  },
  {
    // Commutative algebra. Plane figures of js/figures/ring-planes.mjs: tapped tiles, buttons, sliders, points to drag.
    page: 'commutative-algebra.html',
    interact: [
      { widget: 'w-lat', click: '#w-lat-board [data-key="d3"]' },
      { widget: 'w-pm', range: '#po-u' },
      { widget: 'w-zar', range: '#zc-f' },
      { widget: 'w-rad', click: '#w-rad-board [data-key="a6"]' },
      { widget: 'w-tens', range: '#te-m' },
      { widget: 'w-noeth', click: '#w-noeth-board [data-key="m11"]' },
      { widget: 'w-noeth', click: '#mo-r button' },
      { widget: 'w-loc', range: '#lo-s' },
      { widget: 'w-commutative-algebra-completion', click: '#w-commutative-algebra-completion-board [data-key="d02"]', verify: goalState('open') },
      { widget: 'w-flat', click: '#fa-f [data-v="extra"]' },
      { widget: 'w-tan', click: '#ta-c [data-v="cusp"]' },
      { widget: 'w-int', range: '#no-u' },
      { widget: 'w-dim', click: '#w-dim-board [data-key="xy"]' },
      { widget: 'w-commutative-algebra-dedekind', click: '#va-p [data-v="3"]' },
    ],
  },
  {
    // L-functions. Plane figures of js/figures/lfunction-planes.mjs: tapped factors, buttons, sliders.
    page: 'L-functions.html',
    interact: [
      { widget: 'w-schema', click: '#w-schema-board [data-key="p0"]', verify: goalState('open') },
      { widget: 'w-zeta', range: '#pr-k' },
      { widget: 'w-ap', click: '#ct-p [data-v="7"]' },
      { widget: 'w-hecke', range: '#ro-a' },
      { widget: 'w-fe', click: '#me-f [data-v="f37"]' },
      { widget: 'w-lfn-cont', click: '#se-w [data-v="corrected"]' },
      { widget: 'w-mod', click: '#ma-n [data-v="37"]', verify: goalState('met') },
      { widget: 'w-lfn-cnf', range: '#cl-d' },
    ],
  },
  {
    // Schemes. Plane figures of js/figures/scheme-planes.mjs: a point to drag, tapped points and ideals, buttons, sliders.
    page: 'schemes.html',
    interact: [
      { widget: 'w-schemes-spec', range: '#in-n' },
      { widget: 'w-speckx', drag: '#w-speckx-board [data-key="z"]', by: [-40, 0] },
      { widget: 'w-schemes-specialization', click: '#w-schemes-specialization-board [data-key="x5"]', verify: goalState('open') },
      { widget: 'w-speckxy', drag: '#w-speckxy-board [data-key="p"]', by: [40, 0] },
      { widget: 'w-specz', range: '#fr-b' },
      { widget: 'w-schemes-stalk', click: '#st-p [data-v="3"]' },
      { widget: 'w-closed-sub', range: '#cu-c' },
      { widget: 'w-glue', click: '#gl-g [data-v="same"]' },
      { widget: 'w-schemes-proj', range: '#co-t' },
      { widget: 'w-schemes-dimension', click: '#w-schemes-dimension-board [data-key="i2"]' },
      { widget: 'w-fiber', range: '#fi-d' },
    ],
  },
  {
    // Sheaf cohomology. Plane figures of js/figures/cohomology-planes.mjs: pieces of graphs to move, tapped arrows, buttons, sliders.
    page: 'sheaf-cohomology.html',
    interact: [
      { widget: 'w-branches', keys: '#w-branches-board [data-key="h1"]', press: ['ArrowDown'], verify: goalState('open') },
      { widget: 'w-cochain', click: '#co-g [data-v="hole"]' },
      { widget: 'w-cech-p1', range: '#la-d' },
      { widget: 'w-pic', click: '#w-pic-board [data-key="e1"]', verify: goalState('met') },
      { widget: 'w-sheaf-cohomology-acyclic', range: '#pr-a' },
      { widget: 'w-les', range: '#se-d' },
      { widget: 'w-cech-de-rham', drag: '#w-cech-de-rham-board [data-key="h1"]', by: [0, 40] },
      { widget: 'w-sheaf-cohomology-leray', range: '#ar-k' },
      { widget: 'w-table', drag: '#w-table-board [data-key="m"]', by: [30, 30] },
      { widget: 'w-sheaf-cohomology-serre-duality', range: '#cu-g' },
    ],
  },
  {
    // Representation theory. Plane figures of js/figures/representation-planes.mjs: points, tapped tables and diagrams, buttons, sliders.
    page: 'representation-theory.html',
    interact: [
      { widget: 'w-rep-homomorphism', range: '#re-t' },
      { widget: 'w-letters', drag: '#w-letters-board [data-key="x1"]', by: [0, 33] },
      { widget: 'w-maschke', click: '#ma-g [data-v="shear"]' },
      { widget: 'w-schur', drag: '#w-schur-board [data-key="a"]', by: [24, 24] },
      { widget: 'w-rep-orthogonality', keys: '#w-rep-orthogonality-board [data-key="x1"]', press: ['ArrowUp'], verify: goalState('open') },
      { widget: 'w-tensor', keys: '#w-tensor-board [data-key="a"]', press: ['ArrowUp'], verify: goalState('open') },
      { widget: 'w-chartbl', click: '#w-chartbl-board [data-key="c0"]', verify: goalState('open') },
      { widget: 'w-decomp', keys: '#w-decomp-board [data-key="x2"]', press: ['ArrowDown'], verify: goalState('open') },
      { widget: 'w-orbit', click: '#w-orbit-board [data-key="k2"]', verify: goalState('met') },
      { widget: 'w-reg', range: '#sq-1' },
      { widget: 'w-ind', click: '#in-h [data-v="three"]' },
      { widget: 'w-young', click: '#w-young-board [data-key="1,1"]', verify: goalState('met') },
      { widget: 'w-hw', range: '#hw-l' },
      { widget: 'w-sl2t', range: '#cg-n' },
      { widget: 'w-pw', range: '#pw-k' },
    ],
  },
  {
    // Elliptic curves. Plane figures of js/figures/elliptic-planes.mjs: points that run along a curve, buttons, sliders.
    page: 'elliptic-curves.html',
    interact: [
      { widget: 'disc', drag: '#disc-board [data-key="c"]', by: [-72, 0] },
      { widget: 'w-ec-infinity', range: '#in-s' },
      { widget: 'w-gl-drag', drag: '#w-gl-drag-board [data-key="p"]', by: [20, -30] },
      { widget: 'gl', keys: '#gl-board [data-key="q"]', press: ['ArrowRight'], verify: goalState('open') },
      { widget: 'rep', keys: '#rep-board [data-key="p"]', press: ['ArrowRight'], verify: goalState('open') },
      { widget: 'tf', click: '#fi-p [data-v="11"]' },
      { widget: 'ec-j', drag: '#ec-j-board [data-key="c"]', by: [-42, 23] },
      { widget: 'lat', keys: '#lat-board [data-key="z"]', press: ['ArrowRight'], verify: goalState('open') },
      { widget: 'w-ec-lattice', click: '#cm-l [data-v="triangles"]' },
      { widget: 'ec-mw', range: '#di-n' },
    ],
  },
  {
    // Modular forms. Plane figures of js/figures/modular-planes.mjs: the upper half-plane, lattices, buttons, sliders.
    page: 'modular-forms.html',
    interact: [
      { widget: 'w-modular-lattice', keys: '#w-modular-lattice-board [data-key="b"]', press: ['ArrowRight'], verify: goalState('met') },
      { widget: 'w-gen', click: '#wo-m [data-v="T"]', verify: goalState('open') },
      { widget: 'w-tile', drag: '#w-tile-board [data-key="z"]', by: [-50, 20] },
      { widget: 'w-wk', range: '#wt-k' },
      { widget: 'w-qbar', click: '#or-l [data-v="rho"]' },
      { widget: 'w-j', drag: '#w-j-board [data-key="w"]', by: [-29, 29] },
      { widget: 'w-dim', keys: '#w-dim-board [data-key="c"]', press: ['ArrowLeft'], verify: goalState('open') },
      { widget: 'w-id', keys: '#w-id-board [data-key="c"]', press: ['ArrowUp'], verify: goalState('met') },
      { widget: 'w-petersson', range: '#ta-y' },
    ],
  },
  {
    // Number theory. Plane figures of js/figures/integer-planes.mjs: numbers of quadratic rings as points, buttons, a slider.
    page: 'algebraic-number-theory.html',
    interact: [
      { widget: 'w-factor', drag: '#w-factor-board [data-key="z"]', by: [-22, -48] },
      { widget: 'w-integers', keys: '#w-integers-board [data-key="z"]', press: ['ArrowUp'], verify: goalState('open') },
      { widget: 'w-basis', keys: '#w-basis-board [data-key="w"]', press: ['ArrowDown'], verify: goalState('met') },
      { widget: 'w-ideal', drag: '#w-ideal-board [data-key="b"]', by: [-22, 0] },
      { widget: 'w-split', range: '#sp-p' },
      { widget: 'w-class', click: '#pr-i [data-v="two"]', verify: goalState('open') },
      { widget: 'w-mink', drag: '#w-mink-board [data-key="u"]', by: [22, 0] },
      { widget: 'w-units', click: '#un-d [data-v="3"]' },
    ],
  },
  {
    // Geometry. Plane and chart figures of js/figures/form-planes.mjs: dragged points, tapped triangles and squares, buttons.
    page: 'differential-forms.html',
    interact: [
      { widget: 'w-path', drag: '#w-path-board [data-key="c0"]', by: [50, 50] },
      { widget: 'w-covector', drag: '#w-covector-board [data-key="v"]', by: [-60, 60] },
      { widget: 'w-shadows', keys: '#w-shadows-board [data-key="wy"]', press: ['ArrowDown'], verify: goalState('open') },
      { widget: 'w-square', range: '#sq-h' },
      { widget: 'w-clock', keys: '#w-clock-board [data-key="h"]', press: ['ArrowUp'], verify: goalState('open') },
      { widget: 'w-triangles', click: '#w-triangles-board [data-key="t1"]', verify: goalState('open') },
      { widget: 'w-cells', click: '#w-cells-board [data-key="0,0.5"]', verify: goalState('open') },
      { widget: 'w-stairs', click: '#st-d [data-v="1"]', verify: goalState('open') },
      { widget: 'w-holes', range: '#ho-a' },
    ],
  },
  {
    // Geometry. Plane and chart figures of js/figures/manifold-planes.mjs: points on curves, sliders, buttons.
    page: 'smooth-manifolds.html',
    interact: [
      { widget: 'w-charts', drag: '#w-charts-board [data-key="p"]', by: [40, -60] },
      { widget: 'w-sm-local', click: '#lc-s [data-v="tee"]' },
      { widget: 'w-tangent', keys: '#w-tangent-board [data-key="v"]', press: ['ArrowUp'], verify: goalState('met') },
      { widget: 'w-vf', keys: '#w-vf-board [data-key="v1"]', press: ['ArrowDown'], verify: goalState('open') },
      { widget: 'w-flow', drag: '#w-flow-board [data-key="p"]', by: [0, 60] },
      { widget: 'w-pou', range: '#pu-x' },
      { widget: 'w-or', range: '#bd-s' },
    ],
  },
  {
    // Analysis. Plane and chart figures of js/figures/pde-planes.mjs: a slider, a dragged point, tapped cells.
    page: 'partial-differential-equations.html',
    interact: [
      { widget: 'w-pde-transport', range: '#tr-x' },
      { widget: 'w-classify', keys: '#w-classify-board [data-key="q"]', press: ['ArrowRight', 'ArrowDown'], verify: goalState('met') },
      { widget: 'w-heat', range: '#ht-t' },
      { widget: 'w-wave', drag: '#w-wave-board [data-key="z"]', by: [-60, -60] },
      { widget: 'w-laplace', click: '#w-laplace-board [data-key="u1"]', verify: goalState('open') },
      { widget: 'w-pde-resonance', range: '#rs-l' },
    ],
  },
  {
    // Analysis. The first figure module (js/figures/mean-value-theorem.mjs, on
    // JSXGraph): the reader moves x until its slope equals the average slope.
    // c stays unmarked until then; on the second function there are two.
    // After each step the readout follows x and no label leaves the board or
    // meets another.
    page: 'real-analysis.html',
    check: mvtLive,
    interact: [
      { widget: 'w-mvt', drag: '#w-mvt-board [role=slider]', by: [120, 0], capture: mvtX, verify: mvtDragThenKey },
      { widget: 'w-mvt', drag: '#w-mvt-board', at: [0.3, 0.12], by: [200, 30], verify: mvtDragAnywhere },
      { widget: 'w-mvt', range: '#w-mvt-x', capture: mvtX, verify: mvtState({ from: 'changed' }) },
      { widget: 'w-mvt', keys: '#w-mvt-board [role=slider]', press: ['Home', 'ArrowRight', 'ArrowRight', 'PageUp'], verify: mvtState({ x: 0.45 }) },
      { widget: 'w-mvt', keys: '#w-mvt-board [role=slider]', press: ['End', ...Array(24).fill('ArrowLeft')], verify: mvtState({ x: 1.732, found: 1, says: 'Equal' }) },
      { widget: 'w-mvt', keys: '#w-mvt-board [role=slider]', press: ['ArrowLeft'], verify: mvtState({ x: 1.68, found: 1, says: 'Not equal' }) },
      { widget: 'w-mvt', kselect: true, verify: mvtState({ fn: 'cubic', found: 0, themes: true }) },
      { widget: 'w-mvt', click: '#w-mvt-show', verify: mvtState({ x: 0.634, found: 1, says: 'has another' }) },
      { widget: 'w-mvt', click: '#w-mvt-show', verify: mvtState({ x: 2.366, found: 2, says: 'found both' }) },
      { widget: 'w-mvt', click: '[data-zoom=in]', verify: mvtZoomed },
      // Plane and chart figures of js/figures/analysis-planes.mjs: sliders, buttons, points on a curve, tapped intervals.
      { widget: 'w-cband', range: '#bn-d' },
      { widget: 'w-corner', click: '#cn-f [data-v="abs"]' },
      { widget: 'w-implicit', keys: '#w-implicit-board [data-key="p"]', press: ['ArrowDown', 'ArrowDown'], verify: goalState('met') },
      { widget: 'w-rearrange', click: '#re-b [data-v="plus"]', verify: goalState('open') },
      { widget: 'w-variation', drag: '#w-variation-board [data-key="p1"]', by: [60, 0] },
      { widget: 'w-covering', click: '#w-covering-board [data-key="A"]', verify: goalState('open') },
    ],
    outcomes: ['goal w-mvt#1 met', 'goal w-implicit#1 met'],
  },
  {
    // Probabilistic method. Plane figures of js/figures/chance-planes.mjs: arrows, vertices and points to tap, buttons, sliders.
    page: 'probabilistic-method.html',
    interact: [
      { widget: 'w-pm-tournament', click: '#w-pm-tournament-board [data-key="g1"]' },
      { widget: 'w-pm-ramsey', click: '#ra-k [data-v="4"]' },
      { widget: 'w-pm-cut', click: '#w-pm-cut-board [data-key="v0"]' },
      { widget: 'w-pm-remove', click: '#w-pm-remove-board [data-key="v3"]' },
      { widget: 'w-pm-local', click: '#lo-r [data-v="r"]' },
      { widget: 'w-pm-random', click: '#rg-s [data-v="2"]' },
      { widget: 'w-pm-coins', click: '#co-n [data-v="50"]' },
    ],
    quiz: 'linearity-of-expectation',
  },
  {
    // Number theory. Plane figures of js/figures/dirichlet-planes.mjs, and s moved by keys: from 1.5 to 0.5 the alternating series still converges, and a_n = 1 does not.
    page: 'dirichlet-series-euler-products.html',
    interact: [
      { widget: 'w-halfplane', keys: '#w-halfplane-handle', press: Array(20).fill('ArrowLeft'), verify: chartSays('converges, but not absolutely', 2) },
      { widget: 'w-halfplane', click: '[data-series=zeta]', verify: chartSays('diverges', 2) },
      { widget: 'w-dz-inverse', click: '#w-dz-inverse-board [data-key="b2"]' },
      { widget: 'w-dz-mult', click: '#w-dz-mult-board [data-key="a4"]' },
      { widget: 'w-dz-char', drag: '#w-dz-char-board [data-key="z"]', by: [-100, 0] },
      { widget: 'w-dz-mellin', click: '#w-dz-mellin-board [data-key="c2"]' },
      { widget: 'w-dz-perron', drag: '#w-dz-perron-board [data-key="y"]', by: [-70, 0] },
      { widget: 'w-dz-filter', click: '#w-dz-filter-board [data-key="k1"]' },
    ],
    outcomes: ['goal w-halfplane#1 met', 'goal w-dz-char#1 met'],
    quiz: 'euler-product-structure',
  },
  {
    // Quantum information. Plane figures of js/figures/qubit-planes.mjs: sliders, gates to press, numbers and qubits to change.
    page: 'quantum-information.html',
    interact: [
      { widget: 'w-qi-sphere', range: '#sp-p' },
      { widget: 'w-qi-gates', click: '#ga-g [data-v="H"]' },
      { widget: 'w-qi-pair', click: '#w-qi-pair-board [data-key="m1"]' },
      { widget: 'w-qi-boxes', range: '#bo-f' },
      { widget: 'w-qi-joint', range: '#jo-b' },
      { widget: 'w-qi-table', click: '#w-qi-table-board [data-key="t1"]' },
      { widget: 'w-qi-angles', range: '#an-c' },
      { widget: 'w-qi-search', range: '#se-h' },
      { widget: 'w-qi-code', click: '#w-qi-code-board [data-key="q2"]' },
      { widget: 'w-bell-samples', click: '.mv-choice >> nth=0', verify: async (w) => assert(!(await w.locator('#w-bell-samples-n').isVisible()), 'the samples move before a prediction') },
      { widget: 'w-bell-samples', click: '.mv-commit-reveal', verify: chartSays('17 from tables', 1) },
      { widget: 'w-bell-samples', range: '#w-bell-samples-n', verify: chartSays('Estimates above', 1) },
    ],
    outcomes: ['goal w-qi-search#1 met', 'goal w-qi-code#1 met', 'prediction w-bell-samples wrong'],
    quiz: 'qi-qubits',
  },
  {
    // Analysis. The two-chart figure module (js/figures/mobius-three-points.mjs):
    // a wrong guess, its correction, moved anchors, a collision, infinity, the keyboard.
    page: 'mobius-transformations.html',
    check: rigidLive,
    interact: [
      // The matrix on lines: a wrong guess, its correction, scaling, the pole, a complex entry.
      { widget: 'w-lines', keys: '#w-lines-board [data-mark=G]', press: ['ArrowRight'], verify: figureSays('G is your guess', { image: false }) },
      { widget: 'w-lines', click: '#w-lines-check', verify: figureSays('from G', { image: true }) },
      { widget: 'w-lines', drag: '#w-lines-board [data-mark=G]', to: '#w-lines-board [data-mark=image]', verify: figureSays('T(x)=2: your G') },
      { widget: 'w-lines', click: '#w-lines-scale', verify: figureSays('T(x)=2: your G') },
      { widget: 'w-lines', drag: '#w-lines-board [data-mark=v]', by: [-57, 0], verify: figureSays('T(x)=∞') },
      // G at infinity has no dot; the button brings it back. A typed entry keeps its digits.
      { widget: 'w-lines', click: '#w-lines-ginf', verify: lineFields({ button: 'Guess a number' }) },
      { widget: 'w-lines', click: '#w-lines-ginf', verify: lineFields({ button: 'Guess ∞', G: true }) },
      { widget: 'w-lines', type: '#w-lines-b', text: '1/1000', verify: lineFields({ b: '1/1000' }) },
      { widget: 'w-lines', click: '#w-lines-scale', verify: lineFields({ b: '−0.003' }) },
      { widget: 'w-lines', type: '#w-lines-a', text: '1+i', verify: figureSays('T(z)=') },
      { widget: 'w-lines', click: '#w-lines-reset', verify: figureSays('is your guess', { image: false }) },
      // Order: 2 ends at 1/3 the other way round; the keyboard reaches infinity.
      { widget: 'w-order', keys: '#w-order-board [data-mark=G]', press: Array(23).fill('ArrowRight'), verify: figureSays('is your guess') },
      { widget: 'w-order', click: '#w-order-check', verify: figureSays('0.33: your G') },
      { widget: 'w-order', keys: '#w-order-board [data-mark=a0]', press: ['End'], verify: figureSays('sends ∞ to 1') },
      { widget: 'w-order', click: '#w-order-reset', verify: figureSays('is your guess') },
      // Tangent: one vector by dragging, the other by keys across 90 degrees.
      { widget: 'w-tangent', drag: '#w-tangent-board [data-mark=v]', by: [-17, -27], verify: figureSays('there is another') },
      { widget: 'w-tangent', keys: '#w-tangent-board [data-mark=v]', press: Array(9).fill('ArrowUp'), verify: figureSays('slope ∞') },
      { widget: 'w-tangent', keys: '#w-tangent-board [data-mark=v]', press: Array(27).fill('ArrowUp'), verify: figureSays('That is all', { themes: true }) },
      { widget: 'w-tangent', click: '#w-tangent-reset', verify: figureSays('found: 0') },
      // Sphere: the cut moved by the keys and by a drag to N, where the shadow is a line; the camera leaves the readout alone.
      { widget: 'w-sphere', keys: '#w-sphere-board [data-mark=B]', press: ['ArrowUp'], verify: stageShows('misses N', { names: ['A', 'B', 'C', 'N'] }) },
      { widget: 'w-sphere', drag: '#w-sphere-board [data-mark=B]', to: '#w-sphere-board [data-mark=N]', verify: stageShows('goes through N. Its shadow is the line Rez=-0.7', { themes: true, names: ['A', 'N'] }) },
      { widget: 'w-sphere', click: '#w-sphere-reset', verify: stageShows('centre 0.52 and radius 1.22') },
      { widget: 'w-sphere', range: '#w-sphere-follow', verify: stageShows('The point C casts') },
      { widget: 'w-sphere', keys: '#w-sphere-board [data-mark=A]', press: Array(21).fill('ArrowRight'), verify: stageShows('misses N') },
      { widget: 'w-sphere', click: '#w-sphere-pole', verify: stageShows('goes through N') },
      { widget: 'w-sphere', click: '#w-sphere-reset', verify: stageShows('centre 0.52 and radius 1.22') },
      { widget: 'w-sphere', turn: '#w-sphere-stage canvas', verify: stageShows('centre 0.52 and radius 1.22') },
      // 1/z: a wrong guess about the circle through 0, then the radius on either side of the change.
      { widget: 'w-invert', select: '#w-invert-guess', value: 'beside', verify: figureSays('What is the image') },
      { widget: 'w-invert', click: '#w-invert-check', verify: figureSays('the line Rew=0.5. Not what you said', { themes: true }) },
      { widget: 'w-invert', keys: '#w-invert-board [data-mark=r]', press: ['ArrowRight', 'ArrowRight'], verify: figureSays('0 is inside the circle, 0.1') },
      { widget: 'w-invert', keys: '#w-invert-board [data-mark=r]', press: Array(4).fill('ArrowLeft'), verify: figureSays('0 is outside the circle, 0.1') },
      { widget: 'w-invert', drag: '#w-invert-board [data-mark=c]', to: '#w-invert-board [data-mark=o]', verify: figureSays('0 is inside the circle, 0.9 from') },
      { widget: 'w-invert', click: '#w-invert-reset', verify: figureSays('What is the image') },
      { widget: 'w-invert', select: '#w-invert-guess', value: 'line', verify: figureSays('What is the image') },
      { widget: 'w-invert', click: '#w-invert-check', verify: figureSays('As you said') },
      { widget: 'w-rigid', drag: '#w-rigid-board [aria-label^="G ="]', by: [60, -60], verify: rigidState({ shown: false, says: 'your guess' }) },
      { widget: 'w-rigid', click: '#w-rigid-check', verify: rigidState({ shown: true, says: 'Not equal' }) },
      { widget: 'w-rigid', drag: '#w-rigid-board [aria-label^="G ="]', to: '#w-rigid-board [data-mark=D2]', verify: rigidState({ shown: true, says: 'Equal: ' }) },
      { widget: 'w-rigid', drag: '#w-rigid-board [aria-label^="A′ ="]', by: [30, 40], verify: rigidState({ shown: true, says: 'Not equal' }) },
      { widget: 'w-rigid', drag: '#w-rigid-board [aria-label^="B′ ="]', to: '#w-rigid-board [aria-label^="A′ ="]', verify: rigidState({ shown: false, map: false, says: 'same point' }) },
      { widget: 'w-rigid', keys: '#w-rigid-board [aria-label^="B′ ="]', press: Array(8).fill('ArrowRight'), verify: rigidState({ shown: true, says: 'Not equal' }) },
      { widget: 'w-rigid', click: '#w-rigid-reset', verify: rigidState({ shown: false, G: '−1 − 2i', says: 'your guess' }) },
      { widget: 'w-rigid', keys: '#w-rigid-board [aria-label^="G ="]', press: [...Array(20).fill('ArrowRight'), ...Array(28).fill('ArrowUp')], verify: rigidState({ shown: false, G: '1 + 0.8i' }) },
      { widget: 'w-rigid', click: '#w-rigid-check', verify: rigidState({ shown: true, says: 'Equal: ', themes: true }) },
      { widget: 'w-rigid', click: '#w-rigid-inf', verify: rigidState({ shown: true, G: '∞', says: 'Not equal' }) },
      // Orbit: a wrong guess about the quarter turn, four steps home, the fixed points moved, z on a
      // fixed point through the chart at infinity, another map guessed right, the start over.
      { widget: 'w-orbit', select: '#w-orbit-guess', value: 'Q', verify: figureSays('What will the orbit', { now0: false }) },
      { widget: 'w-orbit', click: '#w-orbit-check', verify: figureSays('comes back after 4 steps, not what you said') },
      { widget: 'w-orbit', click: '#w-orbit-step', verify: figureSays('T1(z)=-0.5+1.5i', { now0: true, now1: true }) },
      { widget: 'w-orbit', turn: '#w-orbit-stage canvas', verify: stageShows('T1(z)=-0.5+1.5i', { names: ['P', 'Q', 'z', 'T(z)'] }) },
      { widget: 'w-orbit', click: '#w-orbit-back', verify: figureSays('Step to watch', { now0: false }) },
      { widget: 'w-orbit', click: '#w-orbit-play', verify: async (w) => { await w.locator('#w-orbit-play', { hasText: 'Pause' }).waitFor({ timeout: 2000 }); await w.locator('#w-orbit-out', { hasText: 'T4' }).waitFor({ timeout: 6000 }).catch(() => {}); await w.locator('#w-orbit-play').click(); await w.locator('#w-orbit-play', { hasText: 'Play' }).waitFor({ timeout: 2000 }); } },
      { widget: 'w-orbit', click: '#w-orbit-move', verify: stageShows('P=-1, Q=1', { themes: true, names: ['P', 'Q', 'z', '0', '∞'] }) },
      { widget: 'w-orbit', click: '#w-orbit-cloud', verify: figureSays('comes back after 4 steps') },
      { widget: 'w-orbit', drag: '#w-orbit-board [data-mark=z1]', to: '#w-orbit-board [data-mark=Q1]', verify: figureSays('never leaves z') },
      { widget: 'w-orbit', kselect: true, verify: figureSays('What will the orbit', { now0: false }) },
      { widget: 'w-orbit', click: '#w-orbit-reset', verify: figureSays('z=1.5+0.5i') },
      { widget: 'w-orbit', select: '#w-orbit-guess', value: 'round', verify: figureSays('What will the orbit') },
      { widget: 'w-orbit', click: '#w-orbit-check', verify: figureSays('has not closed after 24 steps, as you said') },
      { widget: 'w-orbit', keys: '#w-orbit-board [data-mark=z0]', press: ['ArrowRight', 'Shift+ArrowUp'], verify: figureSays('z=1.6+0.51i', { themes: true }) },
      // One period: a wrong guess, its correction, a step of 1 (q stays) and of i (q shrinks), the keyboard.
      { widget: 'w-period', keys: '#w-period-board [data-mark=G]', press: ['ArrowRight'], verify: figureSays('is your guess', { t1: false }) },
      { widget: 'w-period', click: '#w-period-check', verify: figureSays('another size', { t1: true }) },
      { widget: 'w-period', drag: '#w-period-board [data-mark=G]', to: '#w-period-board [data-mark=t1]', verify: figureSays('G=z+1') },
      { widget: 'w-period', click: '#w-period-one', verify: figureSays('z=1.3+0.15i') },
      { widget: 'w-period', click: '#w-period-i', verify: figureSays('q=7.3⋅10') },
      { widget: 'w-period', click: '#w-period-reset', verify: figureSays('is your guess', { t1: false }) },
      { widget: 'w-period', keys: '#w-period-board [data-mark=G]', press: [...Array(3).fill('ArrowLeft'), ...Array(11).fill('ArrowDown')], verify: figureSays('is your guess') },
      { widget: 'w-period', click: '#w-period-check', verify: figureSays('G=z-1', { themes: true }) },
      // Two periods: a wrong guess, its correction, z over a seam, a skew lattice, the gluing, the next point by keys.
      { widget: 'w-torus', keys: '#w-torus-board [data-mark=G]', press: ['ArrowRight'], verify: figureSays('is your guess', { r: false }) },
      { widget: 'w-torus', click: '#w-torus-check', verify: figureSays('another point', { r: true }) },
      { widget: 'w-torus', drag: '#w-torus-board [data-mark=G]', to: '#w-torus-board [data-mark=r]', verify: figureSays('is the same point') },
      { widget: 'w-torus', drag: '#w-torus-board [data-mark=tau]', by: [-60, 20], verify: figureSays('is the same point') },
      { widget: 'w-torus', range: '#w-torus-glue', verify: figureSays('is the same point') },
      { widget: 'w-torus', click: '#w-torus-next', verify: figureSays('z=−0.3+1.6τ') },
      { widget: 'w-torus', keys: '#w-torus-board [data-mark=G]', press: [...Array(4).fill('ArrowRight'), ...Array(4).fill('ArrowUp')], verify: figureSays('is your guess') },
      { widget: 'w-torus', click: '#w-torus-check', verify: figureSays('is the same point', { themes: true }) },
      { widget: 'w-torus', click: '#w-torus-reset', verify: figureSays('z=1.6+0.7τ') },
      // Modular invariance: a wrong move and its undoing, the way in, the fixed point i, the keyboard.
      { widget: 'w-modular', click: '#w-modular-T', verify: figureSays('not yet', { w: true }) },
      { widget: 'w-modular', click: '#w-modular-undo', verify: figureSays('z=0.45+0.2i', { w: false }) },
      { widget: 'w-modular', click: '#w-modular-S', verify: figureSays('not yet') },
      { widget: 'w-modular', click: '#w-modular-T', verify: figureSays('not yet') },
      { widget: 'w-modular', click: '#w-modular-T', verify: figureSays('T2S') },
      { widget: 'w-modular', click: '#w-modular-S', verify: figureSays('in the shaded region', { themes: true }) },
      { widget: 'w-modular', range: '#w-modular-letters', verify: figureSays('in the shaded region') },
      { widget: 'w-modular', click: '#w-modular-i', verify: figureSays('j=1728') },
      { widget: 'w-modular', click: '#w-modular-S', verify: figureSays('=i, in the shaded region') },
      { widget: 'w-modular', keys: '#w-modular-board [data-mark=z]', press: ['ArrowDown'], verify: figureSays('=1.05i') },
      { widget: 'w-modular', click: '#w-modular-reset', verify: figureSays('z=0.45+0.2i') },
      // Covariance: a wrong guess, its correction, the keyboard, a zero.
      { widget: 'w-weight', keys: '#w-weight-board [data-mark=G]', press: ['ArrowRight'], verify: figureSays('is your guess', { there: false }) },
      { widget: 'w-weight', click: '#w-weight-check', verify: figureSays('Summed at', { there: true, G: true }) },
      { widget: 'w-weight', drag: '#w-weight-board [data-mark=G]', to: '#w-weight-board [data-mark=there]', verify: figureSays('-5.823', { themes: true }) },
      { widget: 'w-weight', keys: '#w-weight-board [data-mark=z]', press: ['ArrowUp', 'ArrowLeft'], verify: figureSays('cz+d=0.95+1.05i') },
      { widget: 'w-weight', click: '#w-weight-carry', verify: figureSays('cz+d=-0.21+1.18i') },
      { widget: 'w-weight', click: '#w-weight-rho', verify: figureSays('zero stays zero') },
      { widget: 'w-weight', keys: '#w-weight-board [data-mark=z]', press: ['Shift+ArrowUp'], verify: async (w) => { await figureSays('Summed at')(w); assert((await w.locator('.mv-tick', { hasText: /^10$/ }).count()) === 0, 'w-weight: the tick numbers kept the old scale'); } },
      { widget: 'w-weight', click: '#w-weight-reset', verify: figureSays('is your guess', { there: false }) },
      { widget: 'w-sky', select: '#w-sky-guess', value: 'behind', verify: stageShows('Where do you see it', { names: ['ahead', 'behind', 'S', 'you'] }) },
      { widget: 'w-sky', click: '#w-sky-check', verify: stageShows('nearer to the heading, not what you said', { themes: true, names: ['S′'] }) },
      { widget: 'w-sky', range: '#w-sky-eta', verify: stageShows('from the heading: ') },
      { widget: 'w-sky', click: '#w-sky-reset', verify: stageShows('Where do you see it') },
      { widget: 'w-sky', select: '#w-sky-guess', value: 'ahead', verify: figureSays('Where do you see it') },
      { widget: 'w-sky', click: '#w-sky-check', verify: stageShows('53∘ from the heading: nearer to the heading, as you said', { names: ['S′'] }) },
      { widget: 'w-sky', turn: '#w-sky-stage canvas', verify: stageShows('as you said', { names: ['S′'] }) },
      { widget: 'w-sky', click: '#w-sky-turn', verify: stageShows('further from the heading.') },
      { widget: 'w-sky', keys: '#w-sky-board [data-mark=S]', press: ['ArrowRight', 'Shift+ArrowUp'], verify: figureSays('z=0.7+0.81i', { themes: true }) },
      { widget: 'w-sky', drag: '#w-sky-board [data-mark=S]', to: '#w-sky-board [data-mark=R]', verify: figureSays('where it was') },
    ],
    quiz: 'mobius-three-point-rigidity',
    outcomes: ['prediction w-lines wrong', 'prediction w-order correct', 'goal w-tangent#1 met', 'goal w-sphere#1 met', 'prediction w-invert wrong', 'prediction w-invert correct', 'prediction w-rigid wrong', 'prediction w-rigid correct', 'prediction w-orbit wrong', 'prediction w-orbit correct', 'prediction w-period wrong', 'prediction w-period correct', 'prediction w-torus wrong', 'prediction w-torus correct', 'goal w-modular#1 met', 'prediction w-weight wrong', 'prediction w-sky wrong', 'prediction w-sky correct'],
  },
  {
    // Graph theory. Plane figures of js/figures/network-planes.mjs: vertices and edges to tap, vertices to drag, buttons.
    page: 'graph-theory-fundamentals.html',
    interact: [
      { widget: 'w-gt-degrees', click: '#w-gt-degrees-board [data-key="v0"]' },
      { widget: 'w-gt-roads', click: '#w-gt-roads-board [data-key="r0"]' },
      { widget: 'w-gt-code', click: '#w-gt-code-board [data-key="c0"]' },
      { widget: 'w-gt-walk', click: '#w-gt-walk-board [data-key="v0"]' },
      { widget: 'w-gt-crossing', click: '#pl-g [data-v="five"]' },
      { widget: 'w-gt-greedy', click: '#w-gt-greedy-board [data-key="v0"]' },
      { widget: 'w-gt-jobs', click: '#ma-t [data-v="second"]' },
      { widget: 'w-gt-same', click: '#is-p [data-v="three"]' },
    ],
    quiz: 'gtf-basics',
  },
  {
    // Sheaves. Plane figures of js/figures/sheaf-planes.mjs: points to drag, tapped cells, buttons.
    page: 'sheaves.html',
    interact: [
      { widget: 'w-sv-glue', drag: '#w-sv-glue-board [data-key="s2"]', by: [0, 60] },
      { widget: 'w-sv-two', click: '#w-sv-two-board [data-key="m10"]' },
      { widget: 'w-sv-germs', drag: '#w-sv-germs-board [data-key="x"]', by: [70, 0] },
      { widget: 'w-sv-lift', click: '#li-c [data-v="true"]' },
      { widget: 'w-sv-parts', click: '#w-sv-parts-board [data-key="u5"]' },
      { widget: 'w-sv-units', click: '#un-r [data-v="0.25"]' },
      { widget: 'w-sv-tilde', click: '#w-sv-tilde-board [data-key="k3"]' },
    ],
    quiz: 'presheaf-sheaf-axioms',
  },
  {
    // Moduli spaces, on the teaching patterns.
    page: 'moduli-spaces.html',
    interact: [
      { widget: 'w-ms-cross', drag: '#w-ms-cross-board [data-key="d"]', by: [-42, 0] },
      { widget: 'w-ms-weights', drag: '#w-ms-weights-board [data-key="z"]', by: [27, 27] },
      { widget: 'w-ms-map', range: '#ma-t' },
      { widget: 'w-ms-glue', click: '#gl-s [data-v="r"]' },
      { widget: 'w-ms-six', drag: '#w-ms-six-board [data-key="z"]', by: [-22, 0] },
      { widget: 'w-ms-parts', click: '#pa-m [data-v="3"]' },
    ],
    quiz: 'fine-vs-coarse-moduli',
  },
  {
    // Intersection theory, on the teaching patterns.
    page: 'intersection-theory-chow.html',
    interact: [
      { widget: 'w-ch-level', drag: '#w-ch-level-board [data-key="t"]', by: [0, 40] },
      { widget: 'w-ch-remove', range: '#re-e' },
      { widget: 'w-ch-proper', drag: '#w-ch-proper-board [data-key="A"]', by: [38, 38] },
      { widget: 'w-ch-quadric', range: '#qu-a' },
      { widget: 'w-ch-blowup', range: '#bl-m' },
      { widget: 'w-ch-bundle', range: '#bu-a' },
      { widget: 'w-ch-euler', range: '#eu-d' },
    ],
    quiz: 'cycles-and-equivalence',
  },
  {
    // Étale cohomology. Plane figures of js/figures/etale-planes.mjs: points to drag, tapped cells, sliders, buttons.
    page: 'etale-cohomology.html',
    interact: [
      { widget: 'w-et-cover', drag: '#w-et-cover-board [data-key="t"]', by: [-60, 0] },
      { widget: 'w-et-roots', click: '#ro-p [data-v="7"]' },
      { widget: 'w-et-circle', click: '#ci-m [data-v="-1"]' },
      { widget: 'w-et-counts', drag: '#w-et-counts-board [data-key="α"]', by: [-70, 0] },
      { widget: 'w-et-surface', click: '#w-et-surface-board [data-key="minus"]' },
      { widget: 'w-et-torsion', click: '#to-o [data-v="false"]' },
    ],
    quiz: 'etale-morphism',
  },
  {
    // Information theory, on the teaching patterns.
    page: 'information-theory.html',
    interact: [
      { widget: 'w-it-lengths', click: '#w-it-lengths-board [data-key="A"]' },
      { widget: 'w-it-simplex', drag: '#w-it-simplex-board [data-key="q"]', by: [40, 0] },
      { widget: 'w-it-merge', click: '#w-it-merge-board [data-key="n3"]' },
      { widget: 'w-it-repeat', click: '#re-n [data-v="5"]' },
      { widget: 'w-it-distortion', drag: '#w-it-distortion-board [data-key="z"]', by: [-40, 0] },
      { widget: 'w-it-typical', click: '#ty-n [data-v="200"]' },
      { widget: 'w-it-fisher', click: '#fi-n [data-v="100"]' },
    ],
    quiz: 'it-shannon-entropy',
  },
  {
    // The projective plane, on the teaching patterns.
    page: 'projective-plane.html',
    interact: [
      { widget: 'w-pp-charts', click: '#cx-c [data-v="X"]' },
      { widget: 'w-pp-seven', click: '#w-pp-seven-board [data-key="p3"]' },
      { widget: 'w-pp-infinity', click: '#in-c [data-v="parabola"]' },
      { widget: 'w-pp-conic', range: '#cn-c' },
      { widget: 'w-pp-polar', drag: '#w-pp-polar-board [data-key="P"]', by: [-47, 47] },
      { widget: 'w-pp-ratio', range: '#cr-s' },
    ],
    quiz: 'projective-points-lines',
  },
  {
    // The upper half-plane, on the teaching patterns.
    page: 'upper-half-plane-hyperbolic.html',
    interact: [
      { widget: 'w-uhp-parallel', range: '#pa-c' },
      { widget: 'w-uhp-ruler', range: '#ru-h' },
      { widget: 'w-uhp-inversion', drag: '#w-uhp-inversion-board [data-key="P"]', by: [40, 0] },
      { widget: 'w-uhp-types', range: '#ty-t' },
      { widget: 'w-uhp-triangle', drag: '#w-uhp-triangle-board [data-key="A"]', by: [-40, 0] },
      { widget: 'w-uhp-tile', click: '#ti-m [data-v="S"]' },
      { widget: 'w-uhp-tile', click: '#ti-m [data-v="R"]' },
    ],
    quiz: 'upper-half-plane-model',
  },
  {
    // Symplectic manifolds, on the teaching patterns.
    page: 'symplectic-manifolds.html',
    interact: [
      { widget: 'w-sy-area', drag: '#w-sy-area-board [data-key="v"]', by: [-40, 0] },
      { widget: 'w-sy-fourmap', range: '#fm-b' },
      { widget: 'w-sy-band', drag: '#w-sy-band-board [data-key="a"]', by: [0, -25] },
      { widget: 'w-sy-flow', click: '#fl-h [data-v="hill"]' },
      { widget: 'w-sy-blob', range: '#bl-t' },
      { widget: 'w-sy-bracket', drag: '#w-sy-bracket-board [data-key="z"]', by: [-40, 0] },
      { widget: 'w-sy-noether', click: '#no-f [data-v="narrow"]' },
      { widget: 'w-sy-graph', range: '#gr-b' },
      { widget: 'w-sy-shadow', range: '#sh-s' },
      { widget: 'w-sy-section', range: '#se-b' },
    ],
    quiz: 'sm-symplectic-form',
  },
  {
    // Algebraic curves of higher genus, on the teaching patterns.
    page: 'algebraic-curves-higher-genus.html',
    interact: [
      { widget: 'w-ac-roots', drag: '#w-ac-roots-board [data-key="a"]', by: [30, 0] },
      { widget: 'w-ac-triangle', range: '#tr-d' },
      { widget: 'w-ac-divisor', range: '#di-m' },
      { widget: 'w-ac-poles', range: '#po-n' },
      { widget: 'w-ac-ladder', drag: '#w-ac-ladder-board [data-key="D"]', by: [34, -34] },
      { widget: 'w-ac-quartic', click: '#qu-w [data-v="slope"]' },
      { widget: 'w-ac-infinity', range: '#in-n' },
      { widget: 'w-ac-forms', drag: '#w-ac-forms-board [data-key="r"]', by: [36, 0] },
      { widget: 'w-ac-pinch', click: '#w-ac-pinch-board [data-key="c1"]' },
    ],
    quiz: 'smooth-projective-curve',
  },
  {
    // Morphisms and fiber products, on the teaching patterns.
    page: 'morphisms-fiber-products.html',
    interact: [
      { widget: 'w-mo-back', range: '#ba-m' },
      { widget: 'w-mo-closed', range: '#cl-a' },
      { widget: 'w-mo-pairs', click: '#w-mo-pairs-board [data-key="x0"]' },
      { widget: 'w-mo-product', range: '#pr-c' },
      { widget: 'w-mo-fiber', click: '#fi-k [data-v="double"]' },
      { widget: 'w-mo-family', drag: '#w-mo-family-board [data-key="z"]', by: [34, 0] },
      { widget: 'w-mo-arc', click: '#ar-k [data-v="two"]' },
    ],
    quiz: 'scheme-morphisms',
  },
  {
    // Sobolev spaces and distributions, on the teaching patterns.
    page: 'sobolev-spaces-distributions.html',
    interact: [
      { widget: 'w-so-pair', click: '#pa-k [data-v="point"]' },
      { widget: 'w-so-weak', click: '#we-k [data-v="step"]' },
      { widget: 'w-so-power', range: '#po-a' },
      { widget: 'w-so-embed', drag: '#w-so-embed-board [data-key="t"]', by: [-34, 0] },
      { widget: 'w-so-trace', drag: '#w-so-trace-board [data-key="v0"]', by: [0, 60] },
      { widget: 'w-so-charge', range: '#ch-r' },
      { widget: 'w-so-energy', click: '#en-k [data-v="point"]' },
    ],
    quiz: 'test-functions-distributions',
  },
  {
    // Frobenius and reciprocity, on the teaching patterns.
    page: 'frobenius-and-reciprocity.html',
    interact: [
      { widget: 'w-fr-factor', click: '#fa-k [data-v="five"]' },
      { widget: 'w-fr-above', range: '#ab-p' },
      { widget: 'w-fr-orbit', click: '#w-fr-orbit-board [data-key="g5"]' },
      { widget: 'w-fr-move', click: '#mo-s [data-v="r"]' },
      { widget: 'w-fr-count', range: '#co-n' },
      { widget: 'w-fr-wheel', range: '#wh-m' },
      { widget: 'w-fr-form', drag: '#w-fr-form-board [data-key="z"]', by: [24, -24] },
    ],
    quiz: 'frobenius-element',
  },
  {
    // Lie algebras, on the teaching patterns.
    page: 'lie-algebras.html',
    interact: [
      { widget: 'w-la-loop', drag: '#w-la-loop-board [data-key="p"]', by: [-40, 40] },
      { widget: 'w-la-adjoint', range: '#ad-a' },
      { widget: 'w-la-series', click: '#w-la-series-board [data-key="n2"]' },
      { widget: 'w-la-roots', click: '#w-la-roots-board [data-key="h1_1_m2"]' },
      { widget: 'w-la-weights', click: '#w-la-weights-board [data-key="w4"]' },
      { widget: 'w-la-pair', click: '#pr-k [data-v="g"]' },
      { widget: 'w-la-arms', range: '#ar-q' },
    ],
    quiz: 'la-axioms',
  },
  {
    // Harmonic analysis, on the teaching patterns.
    page: 'harmonic-analysis-fourier.html',
    interact: [
      { widget: 'w-ha-series', click: '#w-ha-series-expr button[data-k="3"]' },
      { widget: 'w-ha-series', click: '#w-ha-series-mute' },
      { widget: 'w-ha-series', range: '#w-ha-series-phase' },
      { widget: 'w-ha-series', range: '#w-ha-series-n' },
      { widget: 'w-ha-peak', range: '#se-m' },
      { widget: 'w-ha-transform', drag: '#w-ha-transform-board [data-key="s"]', by: [42, 0] },
      { widget: 'w-ha-convolution', drag: '#w-ha-convolution-board [data-key="x"]', by: [32, 0] },
      { widget: 'w-ha-decay', range: '#de-k' },
      { widget: 'w-ha-spread', click: '#sp-k [data-v="wave"]' },
      { widget: 'w-ha-poisson', range: '#po-t' },
      { widget: 'w-ha-heat', range: '#he-t' },
      { widget: 'w-ha-characters', range: '#ch-k' },
    ],
    quiz: 'fourier-series-circle',
  },
  {
    // Combinatorial optimization. Plane figures of js/figures/optimum-planes.mjs: points to drag, vertices and edges to tap, sliders, buttons.
    page: 'combinatorial-optimization.html',
    interact: [
      { widget: 'w-co-corner', drag: '#w-co-corner-board [data-key="x"]', by: [52, 0] },
      { widget: 'w-co-prices', drag: '#w-co-prices-board [data-key="x"]', by: [46, 0] },
      { widget: 'w-co-flow', click: '#fl-p [data-v="sbat"]' },
      { widget: 'w-co-match', click: '#w-co-match-board [data-key="L4R2"]' },
      { widget: 'w-co-whole', click: '#wh-k [data-v="good"]' },
      { widget: 'w-co-cycle', click: '#w-co-cycle-board [data-key="e3"]' },
      { widget: 'w-co-cover', click: '#w-co-cover-board [data-key="A"]' },
      { widget: 'w-co-angle', range: '#an-t' },
    ],
    quiz: 'lp-simplex',
  },
  {
    // Special relativity. Plane figures of js/figures/spacetime-planes.mjs: events and velocities to drag, sliders, buttons.
    page: 'special-relativity.html',
    interact: [
      { widget: 'w-sr-flash', range: '#fl-v' },
      { widget: 'w-sr-boost', drag: '#w-sr-boost-board [data-key="P"]', by: [0, -40] },
      { widget: 'w-sr-speeds', range: '#sp-u' },
      { widget: 'w-sr-interval', range: '#in-v' },
      { widget: 'w-sr-turn', drag: '#w-sr-turn-board [data-key="v"]', by: [0, -38] },
      { widget: 'w-sr-twins', drag: '#w-sr-twins-board [data-key="z"]', by: [24, 0] },
      { widget: 'w-sr-rod', click: '#ro-k [data-v="rod"]' },
      { widget: 'w-sr-mass', drag: '#w-sr-mass-board [data-key="p"]', by: [-32, 0] },
      { widget: 'w-sr-order', range: '#or-v' },
      { widget: 'w-sr-message', range: '#me-v' },
    ],
    quiz: 'sr-postulates',
  },
  {
    // Schrödinger equation. Plane figures of js/figures/quantum-planes.mjs: sliders and buttons.
    page: 'schrodinger-equation.html',
    interact: [
      { widget: 'w-sch-packet', range: '#pa-t' },
      { widget: 'w-sch-box', click: '#bx-k [data-v="both"]' },
      { widget: 'w-sch-shoot', range: '#so-e' },
      { widget: 'w-sch-ladder', click: '#la-p [data-v="up"]' },
      { widget: 'w-sch-atom', click: '#at-n [data-v="2"]' },
      { widget: 'w-sch-wall', range: '#wa-e' },
      { widget: 'w-sch-paths', click: '#pt-h [data-v="half"]' },
    ],
    quiz: 'se-time-dependent',
  },
  {
    // Markov decision processes. Plane figures of js/figures/decision-planes.mjs: buttons and sliders.
    page: 'markov-decision-processes.html',
    interact: [
      { widget: 'w-mdp-machine', click: '#ma-a [data-v="run"]' },
      { widget: 'w-mdp-value', range: '#va-y' },
      { widget: 'w-mdp-change', range: '#ch-y' },
      { widget: 'w-mdp-steps', range: '#st-k' },
      { widget: 'w-mdp-improve', click: '#im-go [data-v="go"]' },
      { widget: 'w-mdp-late', range: '#la-y' },
    ],
    quiz: 'mdp-formulation',
  },
  {
    // Klein-Gordon equation. Plane figures of js/figures/field-planes.mjs: sliders and buttons.
    page: 'klein-gordon-equation.html',
    interact: [
      { widget: 'w-kg-wave', click: '#wv-m [data-v="3"]' },
      { widget: 'w-kg-frames', range: '#fr-v' },
      { widget: 'w-kg-packet', range: '#gr-t' },
      { widget: 'w-kg-turn', range: '#tu-r' },
      { widget: 'w-kg-charge', click: '#ch-w [data-v="-4"]' },
      { widget: 'w-kg-slow', range: '#sl-k' },
    ],
    quiz: 'kg-derivation',
  },
  {
    // Statistical mechanics. Plane figures of js/figures/ensemble-planes.mjs: a draggable distribution, sliders and buttons.
    page: 'statistical-mechanics.html',
    interact: [
      { widget: 'w-sm-share', click: '#sh-s [data-v="100"]' },
      { widget: 'w-sm-levels', range: '#lv-t' },
      { widget: 'w-sm-mix', drag: '#w-sm-mix-board [data-key="p"]', by: [0, -57] },
      { widget: 'w-sm-fill', click: '#fi-k [data-v="bose"]' },
      { widget: 'w-sm-magnet', range: '#mg-t' },
      { widget: 'w-sm-mean', range: '#mf-t' },
      { widget: 'w-sm-flow', click: '#fl-d [data-v="1"]' },
      { widget: 'w-sm-wells', click: '#we-n [data-v="500"]' },
    ],
    quiz: 'microstates-ensembles',
  },
  {
    // Three-body problem. Plane figures of js/figures/gravity-planes.mjs: two draggable starts, sliders and buttons.
    page: 'three-body-problem.html',
    interact: [
      { widget: 'w-tb-trio', drag: '#w-tb-trio-board [data-key="C"]', by: [24, -24] },
      { widget: 'w-tb-frame', drag: '#w-tb-frame-board [data-key="P"]', by: [0, -24] },
      { widget: 'w-tb-dance', click: '#da-k [data-v="triangle"]' },
      { widget: 'w-tb-tangle', range: '#ta-n' },
      { widget: 'w-tb-gaps', range: '#ga-g' },
      { widget: 'w-tb-craft', range: '#cr-v' },
    ],
    quiz: 'tbp-newton-equations',
  },
  {
    // Dirac equation. Plane figures of js/figures/spinor-planes.mjs: a draggable arrow, matrices to press, sliders and buttons.
    page: 'dirac-equation.html',
    interact: [
      { widget: 'w-dir-wave', drag: '#w-dir-wave-board [data-key="u"]', by: [18, 0] },
      { widget: 'w-dir-pairs', click: '#w-dir-pairs-board [data-key="XX"]' },
      { widget: 'w-dir-turn', range: '#tu-a' },
      { widget: 'w-dir-current', click: '#cu-w [data-v="-5"]' },
      { widget: 'w-dir-sea', range: '#se-h' },
      { widget: 'w-dir-levels', range: '#le-g' },
    ],
    quiz: 'dirac-derivation',
  },
  {
    // General relativity. Plane figures of js/figures/falling-planes.mjs: a ball to drag, buttons and sliders.
    page: 'general-relativity.html',
    interact: [
      { widget: 'w-gr-fall', drag: '#w-gr-fall-board [data-key="B"]', by: [40, 0] },
      { widget: 'w-gr-cloud', range: '#cl-x' },
      { widget: 'w-gr-hole', range: '#ho-r' },
      { widget: 'w-gr-spin', range: '#sp-w' },
      { widget: 'w-gr-cosmos', range: '#co-m' },
      { widget: 'w-gr-wave', range: '#wv-c' },
    ],
    quiz: 'gr-spacetime',
  },
  {
    // Optimal control. Plane figures of js/figures/steering-planes.mjs: starts to drag, cells to press, buttons and sliders.
    page: 'optimal-control-and-dynamic-programming.html',
    interact: [
      { widget: 'w-oc-push', drag: '#w-oc-push-board [data-key="z"]', by: [30, 0] },
      { widget: 'w-oc-path', range: '#pa-e' },
      { widget: 'w-oc-switch', range: '#sw-t' },
      { widget: 'w-oc-value', range: '#va-x' },
      { widget: 'w-oc-gain', click: '#ga-r [data-v="0.2"]' },
      { widget: 'w-oc-road', click: '#w-oc-road-board [data-key="c01"]' },
      { widget: 'w-oc-dice', range: '#di-a' },
    ],
    quiz: 'oc-problem',
  },
  {
    // Game theory. Plane figures of js/figures/payoff-planes.mjs: rows to press, a point to drag, buttons and sliders.
    page: 'game-theory.html',
    interact: [
      { widget: 'w-gt-strike', click: '#w-gt-strike-board [data-key="3"]' },
      { widget: 'w-gt-square', drag: '#w-gt-square-board [data-key="z"]', by: [50, 0] },
      { widget: 'w-gt-kick', range: '#ki-p' },
      { widget: 'w-gt-bridge', range: '#br-p' },
      { widget: 'w-gt-share', click: '#sh-g [data-v="vote"]' },
      { widget: 'w-gt-bid', range: '#bi-b' },
    ],
    quiz: 'gt-normal-form',
  },
  {
    // Hecke operators, on the teaching patterns.
    page: 'hecke-operators.html',
    interact: [
      { widget: 'w-he-mix', range: '#mi-t' },
      { widget: 'w-he-sub', drag: '#w-he-sub-board [data-key="v"]', by: [27, 0] },
      { widget: 'w-he-points', click: '#po-p [data-v="3"]' },
      { widget: 'w-he-coef', click: '#w-he-coef-board [data-key="c4"]' },
      { widget: 'w-he-order', click: '#w-he-order-board [data-key="a1"]' },
      { widget: 'w-he-chains', click: '#ch-a [data-v="2"]' },
      { widget: 'w-he-space', drag: '#w-he-space-board [data-key="z"]', by: [0, 46] },
      { widget: 'w-he-table', range: '#ta-2' },
      { widget: 'w-he-adjoint', range: '#ad-w' },
      { widget: 'w-he-roots', range: '#ro-p' },
    ],
    quiz: 'hecke-operator-tp',
  },
  {
    // Harmonic functions, on the teaching patterns.
    page: 'harmonic-functions.html',
    interact: [
      { widget: 'w-hf-bend', range: '#be-c' },
      { widget: 'w-hf-loop', drag: '#w-hf-loop-board [data-key="c"]', by: [-42, 0] },
      { widget: 'w-hf-mean', click: '#me-k [data-v="log"]' },
      { widget: 'w-hf-peak', drag: '#w-hf-peak-board [data-key="z"]', by: [-46, 0] },
      { widget: 'w-hf-kernel', range: '#ke-b' },
      { widget: 'w-hf-harnack', range: '#ha-a' },
      { widget: 'w-hf-lift', click: '#w-hf-lift-board [data-key="c7"]' },
      { widget: 'w-hf-hole', range: '#ho-k' },
    ],
    quiz: 'hf-laplace-equation',
  },
  {
    // Derived categories, on the teaching patterns.
    page: 'derived-categories.html',
    interact: [
      { widget: 'w-dv-homotopy', range: '#dh-s' },
      { widget: 'w-dv-pieces', click: '#w-dv-pieces-board [data-key="p2"]' },
      { widget: 'w-dv-roof', range: '#dr-c' },
      { widget: 'w-dv-cone', range: '#dc-a' },
      { widget: 'w-dv-tensor', range: '#dt-n' },
      { widget: 'w-dv-cut', click: '#w-dv-cut-board [data-key="h1"]' },
      { widget: 'w-dv-bundle', range: '#db-a' },
    ],
    quiz: 'homotopy-category-K',
  },
  {
    // Grothendieck topologies and sites, on the teaching patterns.
    page: 'grothendieck-topologies-sites.html',
    interact: [
      { widget: 'w-gt-sieve', click: '#w-gt-sieve-board [data-key="o3"]' },
      { widget: 'w-gt-pull', click: '#gp-v [data-v="5"]' },
      { widget: 'w-gt-roots', range: '#gr-d' },
      { widget: 'w-gt-glue', click: '#w-gt-glue-board [data-key="U2"]' },
      { widget: 'w-gt-closed', click: '#w-gt-closed-board [data-key="o4"]' },
      { widget: 'w-gt-image', click: '#w-gt-image-board [data-key="x0"]' },
    ],
    quiz: 'sieves',
  },
  {
    // Characteristic classes, on the teaching patterns.
    page: 'characteristic-classes.html',
    interact: [
      { widget: 'w-cc-strip', click: '#w-cc-strip-board [data-key="f1"]' },
      { widget: 'w-cc-pascal', range: '#cp-k' },
      { widget: 'w-cc-wind', click: '#cw-k [data-v="T"]' },
      { widget: 'w-cc-split', drag: '#w-cc-split-board [data-key="z"]', by: [40, 0] },
      { widget: 'w-cc-circle', drag: '#w-cc-circle-board [data-key="z"]', by: [40, 0] },
      { widget: 'w-cc-field', click: '#cf-b [data-v="1"]' },
      { widget: 'w-cc-surface', range: '#cs-s' },
      { widget: 'w-cc-lines', range: '#cl-k' },
      { widget: 'w-cc-form', range: '#cq-b' },
      { widget: 'w-cc-fixed', click: '#cx-m [data-v="3"]' },
    ],
    quiz: 'cc-vector-bundles',
  },
  {
    // Class field theory, on the teaching patterns.
    page: 'class-field-theory.html',
    interact: [
      { widget: 'w-cf-paths', click: '#cp-n [data-v="8"]' },
      { widget: 'w-cf-lattice', range: '#cl-d' },
      { widget: 'w-cf-tower', range: '#ct-p' },
      { widget: 'w-cf-artin', click: '#w-cf-artin-board [data-key="q13"]' },
      { widget: 'w-cf-ray', drag: '#w-cf-ray-board [data-key="z"]', by: [56, 0] },
      { widget: 'w-cf-field', click: '#w-cf-field-board [data-key="a11"]' },
      { widget: 'w-cf-conductor', click: '#cc-k [data-v="even"]' },
    ],
    quiz: 'idele-class-groups',
  },
  {
    // Quantum field theory. Plane figures of js/figures/vacuum-planes.mjs: sliders, columns and points to press, points to drag, and buttons.
    page: 'quantum-field-theory.html',
    interact: [
      { widget: 'w-qf-modes', range: '#mo-t' },
      { widget: 'w-qf-fock', click: '#w-qf-fock-board [data-key="c2"]' },
      { widget: 'w-qf-history', drag: '#w-qf-history-board [data-key="p1"]', by: [0, 40] },
      { widget: 'w-qf-pairs', click: '#w-qf-pairs-board [data-key="1"]' },
      { widget: 'w-qf-run', range: '#ru-g' },
      { widget: 'w-qf-mass', drag: '#w-qf-mass-board [data-key="z"]', by: [36, 0] },
    ],
    quiz: 'qft-canonical-quantization',
  },
  {
    // Gauge theory. Plane figures of js/figures/gauge-planes.mjs: corners, crossings and cells to press, sliders, buttons and a point to drag.
    page: 'gauge-theory.html',
    interact: [
      { widget: 'w-ga-carry', click: '#w-ga-carry-board [data-key="10"]' },
      { widget: 'w-ga-square', range: '#sq-a' },
      { widget: 'w-ga-regauge', click: '#w-ga-regauge-board [data-key="c2"]' },
      { widget: 'w-ga-knot', range: '#kn-p' },
      { widget: 'w-ga-rings', click: '#w-ga-rings-board [data-key="x1"]' },
      { widget: 'w-ga-cells', click: '#w-ga-cells-board [data-key="00"]' },
      { widget: 'w-ga-forms', drag: '#w-ga-forms-board [data-key="z"]', by: [32, 0] },
    ],
    quiz: 'principal-bundles-connections',
  },
  {
    // String theory. Plane figures of js/figures/string-planes.mjs: buttons, sliders, columns to press and points to drag.
    page: 'string-theory.html',
    interact: [
      { widget: 'w-st-rod', click: '#ro-k [data-v="round"]' },
      { widget: 'w-st-tones', click: '#w-st-tones-board [data-key="c1"]' },
      { widget: 'w-st-masses', range: '#ma-d' },
      { widget: 'w-st-match', click: '#mt-k [data-v="half"]' },
      { widget: 'w-st-hidden', range: '#hi-r' },
      { widget: 'w-st-dual', range: '#du-n' },
      { widget: 'w-st-branes', drag: '#w-st-branes-board [data-key="b1"]', by: [34, 0] },
    ],
    quiz: 'worldsheet-action',
  },
  {
    // Spectral theory, on the teaching patterns.
    page: 'spectral-theory.html',
    interact: [
      { widget: 'w-sp-almost', drag: '#w-sp-almost-board [data-key="c"]', by: [40, 0] },
      { widget: 'w-sp-disk', drag: '#w-sp-disk-board [data-key="z"]', by: [40, 0] },
      { widget: 'w-sp-terms', range: '#sc-n' },
      { widget: 'w-sp-share', drag: '#w-sp-share-board [data-key="e1"]', by: [22, 0] },
      { widget: 'w-sp-phase', range: '#se-t' },
      { widget: 'w-sp-index', drag: '#w-sp-index-board [data-key="z"]', by: [-50, 0] },
      { widget: 'w-sp-sums', range: '#sg-a' },
      { widget: 'w-sp-drum', click: '#sh-k [data-v="2"]' },
      { widget: 'w-sp-box', range: '#si-t' },
    ],
    quiz: 'st-self-adjoint-spectrum',
  },
  {
    // Heights in arithmetic geometry, on the teaching patterns.
    page: 'heights-arithmetic-geometry.html',
    interact: [
      { widget: 'w-ht-local', range: '#ha-i' },
      { widget: 'w-ht-list', click: '#hb-d [data-v="1"]' },
      { widget: 'w-ht-map', range: '#hc-a' },
      { widget: 'w-ht-tate', click: '#hd-p [data-v="t"]' },
      { widget: 'w-ht-roots', range: '#he-b' },
      { widget: 'w-ht-count', click: '#hf-c [data-v="e"]' },
      { widget: 'w-ht-metric', drag: '#w-ht-metric-board [data-key="s"]', by: [40, 0] },
      { widget: 'w-ht-descent', click: '#hh-q [data-v="10"]' },
      { widget: 'w-ht-abc', range: '#hi-c' },
      { widget: 'w-ht-orbit', range: '#hj-n' },
    ],
    quiz: 'logarithmic-height-northcott',
  },
  {
    // Quadratic reciprocity, on the teaching patterns.
    page: 'quadratic-reciprocity.html',
    interact: [
      { widget: 'w-qr-rows', click: '#qa-m [data-v="20"]' },
      { widget: 'w-qr-wheel', range: '#qb-g' },
      { widget: 'w-qr-squares', drag: '#w-qr-squares-board [data-key="a"]', by: [0, -40] },
      { widget: 'w-qr-roots', range: '#qd-x' },
      { widget: 'w-qr-half', click: '#qe-p [data-v="17"]' },
      { widget: 'w-qr-rect', range: '#qf-p' },
      { widget: 'w-qr-circle', click: '#qg-a [data-v="-3"]' },
      { widget: 'w-qr-grid', drag: '#w-qr-grid-board [data-key="a"]', by: [40, 0] },
      { widget: 'w-qr-machine', click: '#qi-r [data-v="flip"]' },
      { widget: 'w-qr-sum', range: '#qj-p' },
    ],
    quiz: 'legendre-symbol',
  },
  {
    // Infinity-categories, on the teaching patterns.
    page: 'infinity-categories.html',
    interact: [
      { widget: 'w-ic-brackets', drag: '#w-ic-brackets-board [data-key="p"]', by: [0, -21] },
      { widget: 'w-ic-arrows', click: '[data-key="e1"]' },
      { widget: 'w-ic-tetra', click: '[data-key="t1"]' },
      { widget: 'w-ic-between', range: '#ic-n' },
      { widget: 'w-ic-cones', click: '[data-key="j1"]' },
      { widget: 'w-ic-colours', click: '[data-key="k1"]' },
      { widget: 'w-ic-extend', click: '[data-key="q1"]' },
    ],
    quiz: 'quasi-category',
  },
  {
    // Theta functions, on the teaching patterns.
    page: 'theta-functions.html',
    interact: [
      { widget: 'w-th-path', range: '#th-x' },
      { widget: 'w-th-period', range: '#th-s' },
      { widget: 'w-th-cut', click: '#th-f [data-v="0"]' },
      { widget: 'w-th-circle', range: '#th-m' },
      { widget: 'w-th-beads', click: '[data-key="b4"]' },
      { widget: 'w-th-powers', range: '#th-k' },
      { widget: 'w-th-lattice', click: '#th-g [data-v="h"]' },
    ],
    quiz: 'theta-series-lattice',
  },
  {
    // Simplicial sets and the nerve, on the teaching patterns.
    page: 'simplicial-sets-and-nerve.html',
    interact: [
      { widget: 'w-ss-maps', click: '[data-key="p1"]' },
      { widget: 'w-ss-faces', click: '#ss-d [data-v="0"]' },
      { widget: 'w-ss-glue', click: '#ss-e0 [data-v="a"]' },
      { widget: 'w-ss-build', click: '[data-key="f"]' },
      { widget: 'w-ss-horn', range: '#ss-p' },
      { widget: 'w-ss-paths', drag: '#w-ss-paths-board [data-key="h"]', by: [30, 0] },
    ],
    quiz: 'simplex-category',
  },
  {
    // Integrable systems. Plane figures of js/figures/soliton-planes.mjs: buttons and sliders.
    page: 'integrable-systems.html',
    interact: [
      { widget: 'w-is-torus', click: '#to-w [data-v="c"]' },
      { widget: 'w-is-waves', range: '#wa-t' },
      { widget: 'w-is-lax', click: '#la-h [data-v="0.1"]' },
      { widget: 'w-is-hump', range: '#hu-v' },
      { widget: 'w-is-toda', range: '#td-1' },
      { widget: 'w-is-chain', click: '#ch-k [data-v="two"]' },
    ],
    quiz: 'is-integrability',
  },
  {
    // Mathematical finance. Plane figures of js/figures/finance-planes.mjs: buttons, sliders and a tree to press.
    page: 'mathematical-finance.html',
    interact: [
      { widget: 'w-mf-copy', range: '#cp-s' },
      { widget: 'w-mf-price', range: '#pr-v' },
      { widget: 'w-mf-hedge', click: '#he-m [data-v="20"]' },
      { widget: 'w-mf-fair', click: '#fa-k [data-v="put"]' },
      { widget: 'w-mf-share', range: '#sh-p' },
      { widget: 'w-mf-tree', click: '#w-mf-tree-board [data-key="n2"]' },
      { widget: 'w-mf-rough', click: '#ro-k [data-v="smooth"]' },
      { widget: 'w-mf-smile', range: '#sm-s' },
    ],
    quiz: 'mf-black-scholes-model',
  },
  {
    // Reinforcement learning. Plane figures of js/figures/reward-planes.mjs: buttons and sliders, and the grid world.
    page: 'reinforcement-learning.html',
    interact: [
      { widget: 'w-rl-tries', range: '#ex-e' },
      { widget: 'w-rl-whole', range: '#mc-n' },
      { widget: 'w-rl-ride', range: '#ri-t' },
      { widget: 'w-rl-eight', range: '#ei-a' },
      { widget: 'w-rl-edge', click: '#ed-k [data-v="s"]' },
      { widget: 'w-rl-blow', range: '#bl-d' },
      { widget: 'w-rl-base', range: '#ba-b' },
    ],
    quiz: 'rl-setup',
  },
  {
    // POMDPs. Plane figures of js/figures/belief-planes.mjs: buttons and sliders, and the robot on a grid.
    page: 'pomdps-and-belief-states.html',
    interact: [
      { widget: 'w-pom-same', range: '#sa-p' },
      { widget: 'w-pom-growl', click: '#gr-g [data-v="l"]' },
      { widget: 'w-pom-listen', range: '#li-c' },
      { widget: 'w-pom-plans', range: '#pl-b' },
      { widget: 'w-pom-many', range: '#ma-t' },
      { widget: 'w-pom-few', range: '#fe-m' },
    ],
    quiz: 'pomdp-model',
  },
  {
    // Additive number theory, on the teaching patterns.
    page: 'additive-number-theory.html',
    interact: [
      { widget: 'w-an-sums', click: '[data-key="a4"]' },
      { widget: 'w-an-lattice', drag: '#w-an-lattice-board [data-key="z"]', by: [40, 0] },
      { widget: 'w-an-circle', range: '#an-n' },
      { widget: 'w-an-table', range: '#an-t' },
      { widget: 'w-an-meet', range: '#an-a' },
      { widget: 'w-an-coins', range: '#an-e' },
      { widget: 'w-an-remainders', range: '#an-s' },
      { widget: 'w-an-shadows', click: '#an-m [data-v="3"]' },
      { widget: 'w-an-walk', range: '#an-al' },
      { widget: 'w-an-peaks', range: '#an-f' },
      { widget: 'w-an-stairs', range: '#an-h' },
      { widget: 'w-an-series', range: '#an-d' },
      { widget: 'w-an-poles', range: '#an-l' },
      { widget: 'w-an-errors', range: '#an-v' },
    ],
    quiz: 'two-squares-theorem',
  },
  {
    // Mirror symmetry, on the teaching patterns.
    page: 'mirror-symmetry.html',
    interact: [
      { widget: 'w-mi-flip', range: '#mi-b' },
      { widget: 'w-mi-polygon', click: '[data-key="p33"]' },
      { widget: 'w-mi-balance', range: '#mi-h' },
      { widget: 'w-mi-ratio', range: '#mi-l' },
      { widget: 'w-mi-peel', range: '#mi-d' },
      { widget: 'w-mi-crossing', range: '#mi-f' },
      { widget: 'w-mi-shears', click: '[data-key="sA"]' },
    ],
    quiz: 'ms-syz',
  },
  {
    // Stacks, on the teaching patterns.
    page: 'stacks.html',
    interact: [
      { widget: 'w-sk-orbits', click: '[data-key="c2"]' },
      { widget: 'w-sk-twist', range: '#sk-g' },
      { widget: 'w-sk-cocycle', click: '[data-key="g2"]' },
      { widget: 'w-sk-squares', range: '#sk-b' },
      { widget: 'w-sk-turns', range: '#sk-t' },
      { widget: 'w-sk-weights', range: '#sk-v' },
      { widget: 'w-sk-curves', click: '[data-key="z03"]' },
      { widget: 'w-sk-forget', click: '[data-key="x1"]' },
    ],
    quiz: 'quotient-stack',
  },
  {
    // Hodge theory, on the teaching patterns.
    page: 'hodge-theory.html',
    interact: [
      { widget: 'w-ho-split', range: '#ho-n' },
      { widget: 'w-ho-harmonic', range: '#ho-s' },
      { widget: 'w-ho-diamond', click: '[data-key="h20"]' },
      { widget: 'w-ho-filtration', range: '#ho-q' },
      { widget: 'w-ho-types', range: '#ho-k' },
      { widget: 'w-ho-weights', range: '#ho-r' },
      { widget: 'w-ho-lift', click: '#ho-x [data-v="g"]' },
      { widget: 'w-ho-family', range: '#ho-a' },
      { widget: 'w-ho-loop', drag: '[data-key="c0"]', by: [40, 0] },
    ],
    quiz: 'pure-hodge-structure',
  },
  {
    // Modularity and Fermat's last theorem, on the teaching patterns.
    page: 'modularity-and-flt.html',
    interact: [
      { widget: 'w-mf-abc', range: '#mf-a' },
      { widget: 'w-mf-count', range: '#mf-p' },
      { widget: 'w-mf-roots', range: '#mf-v' },
      { widget: 'w-mf-level', click: '[data-key="p3"]' },
      { widget: 'w-mf-chain', click: '[data-key="W"]' },
      { widget: 'w-mf-lifts', range: '#mf-q' },
      { widget: 'w-mf-bars', range: '#mf-g' },
    ],
    quiz: 'frey-curve',
  },
  {
    // Continued fractions, on the teaching patterns.
    page: 'continued-fractions.html',
    interact: [
      { widget: 'w-kf-squares', range: '#kf-a' },
      { widget: 'w-kf-slope', drag: '[data-key="s"]', by: [0, 30] },
      { widget: 'w-kf-quality', range: '#kf-c' },
      { widget: 'w-kf-period', range: '#kf-r' },
      { widget: 'w-kf-gap', range: '#kf-m' },
      { widget: 'w-kf-bounds', click: '#kf-t [data-v="R"]' },
      { widget: 'w-kf-tree', click: '[data-key="x"]' },
      { widget: 'w-kf-powers', range: '#kf-i' },
    ],
    quiz: 'cf-convergents',
  },
  {
    // Operator algebras, on the teaching patterns.
    page: 'operator-algebras.html',
    interact: [
      { widget: 'w-oa-ellipse', drag: '[data-key="c0"]', by: [-30, 30] },
      { widget: 'w-oa-radius', range: '#oa-c' },
      { widget: 'w-oa-calculus', click: '#oa-f [data-v="q"]' },
      { widget: 'w-oa-maps', click: '[data-key="x1"]' },
      { widget: 'w-oa-cone', drag: '[data-key="z"]', by: [30, 30] },
      { widget: 'w-oa-states', drag: '[data-key="z"]', by: [-40, 30] },
      { widget: 'w-oa-gns', click: '[data-key="w3"]' },
      { widget: 'w-oa-lines', range: '#oa-w' },
      { widget: 'w-oa-commute', click: '[data-key="d0"]' },
      { widget: 'w-oa-hotel', range: '#oa-d' },
      { widget: 'w-oa-halving', range: '#oa-n' },
      { widget: 'w-oa-folner', click: '#oa-g [data-v="F"]' },
    ],
    quiz: 'cstar-basics',
  },
  {
    // The functor of points, on the teaching patterns.
    page: 'functor-of-points.html',
    interact: [
      { widget: 'w-xp-rings', range: '#xp-n' },
      { widget: 'w-xp-double', click: '#xp-m [data-v="2"]' },
      { widget: 'w-xp-tangent', drag: '[data-key="v"]', by: [-30, 30] },
      { widget: 'w-xp-matrix', click: '[data-key="m0"]' },
      { widget: 'w-xp-natural', click: '#xp-k [data-v="z"]' },
      { widget: 'w-xp-proj', click: '#xp-j [data-v="j"]' },
      { widget: 'w-xp-fibre', click: '#xp-b [data-v="q"]' },
      { widget: 'w-xp-twist', range: '#xp-f' },
      { widget: 'w-xp-circle', range: '#xp-w' },
    ],
    quiz: 'yoneda-functor-points',
  },
  {
    // Heyting algebras and toposes, on the teaching patterns.
    page: 'heyting-algebras-toposes.html',
    interact: [
      { widget: 'w-hy-line', click: '#hy-m [data-v="s"]' },
      { widget: 'w-hy-arrow', drag: '[data-key="V0"]', by: [-40, 0] },
      { widget: 'w-hy-worlds', click: '[data-key="p1"]' },
      { widget: 'w-hy-time', range: '#hy-p' },
      { widget: 'w-hy-function', drag: '[data-key="h2"]', by: [0, -30] },
      { widget: 'w-hy-root', range: '#hy-l' },
      { widget: 'w-hy-rooms', click: '[data-key="r1"]' },
      { widget: 'w-hy-pull', drag: '[data-key="h2"]', by: [0, -30] },
      { widget: 'w-hy-choice', click: '#hy-c [data-v="1"]' },
    ],
    quiz: 'heyting-algebra',
  },
  {
    // Knot polynomials, on the teaching patterns.
    page: 'knot-polynomials.html',
    interact: [
      { widget: 'w-kn-cross', click: '[data-key="x0"]' },
      { widget: 'w-kn-moves', click: '#kn-m [data-v="three"]' },
      { widget: 'w-kn-colors', click: '[data-key="s1"]' },
      { widget: 'w-kn-states', click: '[data-key="x1"]' },
      { widget: 'w-kn-flip', click: '[data-key="x0"]' },
      { widget: 'w-kn-bands', range: '#kn-p' },
      { widget: 'w-kn-skein', range: '#kn-n' },
      { widget: 'w-kn-spin', click: '[data-key="t0"]' },
      { widget: 'w-kn-double', click: '[data-key="x1"]' },
      { widget: 'w-kn-table', click: '[data-key="x0"]' },
    ],
    quiz: 'kp-knots-and-links',
  },
  {
    // Homotopy theory, on the teaching patterns.
    page: 'homotopy-theory.html',
    interact: [
      { widget: 'w-hm-slide', keys: '[data-key="z0"]', press: ['ArrowRight'] },
      { widget: 'w-hm-degree', click: '#hm-c [data-v="3"]' },
      { widget: 'w-hm-hopf', range: '#hm-e' },
      { widget: 'w-hm-exact', click: '#hm-b [data-v="c"]' },
      { widget: 'w-hm-balloons', click: '[data-key="b1"]' },
      { widget: 'w-hm-extend', click: '[data-key="e2"]' },
      { widget: 'w-hm-stable', range: '#hm-k' },
      { widget: 'w-hm-kill', range: '#hm-y' },
      { widget: 'w-hm-sweep', range: '#hm-t' },
    ],
    quiz: 'ht-pi-n',
  },
  {
    // Convex geometry, on the teaching patterns.
    page: 'convex-geometry.html',
    interact: [
      { widget: 'w-cv-line', range: '#cv-t' },
      { widget: 'w-cv-support', click: '#cv-n [data-v="8"]' },
      { widget: 'w-cv-sum', click: '#cv-b [data-v="rod"]' },
      { widget: 'w-cv-mean', range: '#cv-m' },
      { widget: 'w-cv-count', keys: '[data-key="z"]', press: ['ArrowRight'] },
      { widget: 'w-cv-john', range: '#cv-l' },
      { widget: 'w-cv-polar', keys: '[data-key="z0"]', press: ['ArrowUp'] },
      { widget: 'w-cv-section', range: '#cv-d' },
    ],
    quiz: 'cg-convex-bodies',
  },
  {
    // Variational methods, on the teaching patterns.
    page: 'variational-methods.html',
    interact: [
      { widget: 'w-vm-string', keys: '[data-key="u2"]', press: ['ArrowDown'] },
      { widget: 'w-vm-fall', keys: '[data-key="k0"]', press: ['ArrowDown'] },
      { widget: 'w-vm-wave', range: '#vm-l' },
      { widget: 'w-vm-teeth', range: '#vm-n' },
      { widget: 'w-vm-wall', range: '#vm-w' },
      { widget: 'w-vm-pass', keys: '[data-key="z1"]', press: ['ArrowUp'] },
      { widget: 'w-vm-hinge', range: '#vm-a' },
      { widget: 'w-vm-film', click: '#vm-f [data-v="n"]' },
    ],
    quiz: 'vm-functional-derivative',
  },
  {
    // Analytic continuation, on the teaching patterns.
    page: 'analytic-continuation.html',
    interact: [
      { widget: 'w-ct-disk', keys: '[data-key="c"]', press: ['ArrowRight'] },
      { widget: 'w-ct-chain', keys: '[data-key="p"]', press: ['ArrowUp'] },
      { widget: 'w-ct-loop', keys: '[data-key="z0"]', press: ['ArrowUp'] },
      { widget: 'w-ct-mirror', keys: '[data-key="z"]', press: ['ArrowUp'] },
      { widget: 'w-ct-ray', range: '#ct-m' },
      { widget: 'w-ct-strip', range: '#ct-t' },
      { widget: 'w-ct-zeta', keys: '[data-key="s"]', press: ['ArrowUp'] },
    ],
    quiz: 'power-series-radius-analytic',
  },
  {
    // Adèles and idèles, on the teaching patterns.
    page: 'adeles-and-ideles.html',
    interact: [
      { widget: 'w-ae-product', range: '#ae-b' },
      { widget: 'w-ae-tuple', click: '#ae-t [data-v="i"]' },
      { widget: 'w-ae-lattice', range: '#ae-la' },
      { widget: 'w-ae-idele', range: '#ae-m0' },
      { widget: 'w-ae-near', range: '#ae-n' },
      { widget: 'w-ae-shell', range: '#ae-k' },
    ],
    quiz: 'places-and-local-fields',
  },
  {
    // The Sato–Tate law, on the teaching patterns.
    page: 'sato-tate.html',
    interact: [
      { widget: 'w-sx-count', range: '#sx-p' },
      { widget: 'w-sx-spread', range: '#sx-n' },
      { widget: 'w-sx-globe', range: '#sx-j' },
      { widget: 'w-sx-bars', range: '#sx-x' },
      { widget: 'w-sx-half', click: '#sx-r [data-v="f3"]' },
      { widget: 'w-sx-test', range: '#sx-y' },
    ],
    quiz: 'hasse-bound-angle',
  },
  {
    // Mapping class groups, on the teaching patterns.
    page: 'mapping-class-groups.html',
    interact: [
      { widget: 'w-mg-curve', drag: '#w-mg-curve-board [data-key="v"]', by: [0, -36] },
      { widget: 'w-mg-twist', click: '#mg-t [data-v="a"]' },
      { widget: 'w-mg-steps', range: '#mg-n' },
      { widget: 'w-mg-shape', click: '#mg-g [data-v="s"]' },
      { widget: 'w-mg-values', click: '#mg-q [data-v="h"]' },
      { widget: 'w-mg-blocks', range: '#mg-e' },
      { widget: 'w-mg-casson', range: '#mg-c' },
    ],
    quiz: 'mcg-dehn',
  },
  {
    // Geometric group theory, on the teaching patterns.
    page: 'geometric-and-combinatorial-group-theory.html',
    interact: [
      { widget: 'w-gg-word', click: '#gg-w [data-v="a"]' },
      { widget: 'w-gg-length', range: '#gg-n' },
      { widget: 'w-gg-quasi', range: '#gg-k' },
      { widget: 'w-gg-growth', range: '#gg-r' },
      { widget: 'w-gg-ends', range: '#gg-b' },
      { widget: 'w-gg-thin', drag: '#w-gg-thin-board [data-key="t0"]', by: [20, -20] },
      { widget: 'w-gg-dehn', range: '#gg-s' },
    ],
    quiz: 'gcgt-cayley-graph',
  },
  {
    // Deformation theory, on the teaching patterns.
    page: 'deformation-theory.html',
    interact: [
      { widget: 'w-dn-dual', drag: '#w-dn-dual-board [data-key="v"]', by: [20, 20] },
      { widget: 'w-dn-mono', click: '#dn-s [data-v="c"]' },
      { widget: 'w-dn-glue', range: '#dn-k' },
      { widget: 'w-dn-lift', range: '#dn-b' },
      { widget: 'w-dn-count', range: '#dn-n' },
      { widget: 'w-dn-two', range: '#dn-t' },
      { widget: 'w-dn-genus', range: '#dn-g' },
    ],
    quiz: 'first-order-deformation',
  },
  {
    // The index theorem, on the teaching patterns.
    page: 'atiyah-singer-index-theorem.html',
    interact: [
      { widget: 'w-ix-jump', range: '#ix-a' },
      { widget: 'w-ix-symbol', drag: '#w-ix-symbol-board [data-key="v"]', by: [20, 20] },
      { widget: 'w-ix-turn', range: '#ix-t' },
      { widget: 'w-ix-both', range: '#ix-d' },
      { widget: 'w-ix-count', range: '#ix-h' },
      { widget: 'w-ix-spin', range: '#ix-k' },
      { widget: 'w-ix-heat', range: '#ix-u' },
    ],
    quiz: 'as-index',
  },
  {
    // Automorphic forms, on the teaching patterns.
    page: 'automorphic-forms-adelic.html',
    interact: [
      { widget: 'w-au-place', click: '#au-m [data-v="h"]' },
      { widget: 'w-au-lift', click: '#au-n [data-v="5"]' },
      { widget: 'w-au-track', range: '#au-r' },
      { widget: 'w-au-mean', range: '#au-y' },
      { widget: 'w-au-par', range: '#au-l' },
      { widget: 'w-au-level', range: '#au-v' },
      { widget: 'w-au-euler', range: '#au-k' },
      { widget: 'w-au-const', range: '#au-w' },
      { widget: 'w-au-sym', range: '#au-h' },
    ],
    quiz: 'gl2-adelic-group',
  },
  {
    // Advanced complex analysis, on the teaching patterns.
    page: 'advanced-complex-analysis.html',
    interact: [
      { widget: 'w-cx-growth', range: '#cx-r' },
      { widget: 'w-cx-near', range: '#cx-e' },
      { widget: 'w-cx-bloch', range: '#cx-n' },
      { widget: 'w-cx-zeros', range: '#cx-k' },
      { widget: 'w-cx-poles', range: '#cx-p' },
      { widget: 'w-cx-sector', range: '#cx-a' },
      { widget: 'w-cx-circles', range: '#cx-s' },
      { widget: 'w-cx-count', range: '#cx-c' },
      { widget: 'w-cx-edge', range: '#cx-t' },
      { widget: 'w-cx-kernel', range: '#cx-u' },
      { widget: 'w-cx-ellipse', range: '#cx-m' },
      { widget: 'w-cx-shell', range: '#cx-j' },
    ],
    quiz: 'aca-overview',
  },
  {
    // Group cohomology, on the teaching patterns.
    page: 'group-cohomology.html',
    interact: [
      { widget: 'w-gc-fixed', range: '#gc-n' },
      { widget: 'w-gc-derive', range: '#gc-f1' },
      { widget: 'w-gc-period', range: '#gc-g' },
      { widget: 'w-gc-kummer', range: '#gc-r' },
    ],
    quiz: 'h0-fixed-points',
  },
  {
    // Group schemes, on the teaching patterns.
    page: 'group-schemes.html',
    interact: [
      { widget: 'w-gh-points', range: '#gh-m' },
      { widget: 'w-gh-clock', range: '#gh-n' },
      { widget: 'w-gh-hopf', range: '#gh-d' },
      { widget: 'w-gh-torsor', range: '#gh-r' },
    ],
    quiz: 'group-scheme-definition',
  },
  {
    // Singular cubics, on the teaching patterns.
    page: 'singular-cubics-reduction.html',
    interact: [
      { widget: 'w-nd-family', range: '#nd-a' },
      { widget: 'w-nd-lines', range: '#nd-t' },
      { widget: 'w-nd-law', range: '#nd-p' },
      { widget: 'w-nd-kinds', range: '#nd-x' },
      { widget: 'w-nd-census', range: '#nd-g' },
      { widget: 'w-nd-scale', range: '#nd-i' },
    ],
    quiz: 'singular-cubic-types',
  },
  {
    // Quadratic forms, on the teaching patterns.
    page: 'quadratic-forms-genus-theory.html',
    interact: [
      { widget: 'w-gn-table', range: '#gn-d' },
      { widget: 'w-gn-genus', range: '#gn-g' },
    ],
    quiz: 'binary-forms-basics',
  },
  {
    // Abelian varieties, on the teaching patterns.
    page: 'abelian-varieties.html',
    interact: [
      { widget: 'w-av-theta', range: '#av-b' },
      { widget: 'w-av-kernel', range: '#av-n' },
    ],
    quiz: 'av-definition',
  },
  {
    // Analytic number theory, on the teaching patterns.
    page: 'analytic-number-theory.html',
    interact: [
      { widget: 'w-nt-waves', range: '#nt-k' },
      { widget: 'w-nt-comet', range: '#nt-n' },
    ],
    quiz: 'ant-prime-counting',
  },
  {
    // Mathematics and cryptography, on the teaching patterns.
    page: 'mathematics-and-cryptography.html',
    interact: [
      { widget: 'w-kc-powers', range: '#kc-n' },
      { widget: 'w-kc-curve', range: '#kc-j' },
    ],
    quiz: 'crypto-rsa',
  },
  {
    // Cobordism, on the teaching patterns.
    page: 'cobordism.html',
    interact: [
      { widget: 'w-cb-levels', range: '#cb-a' },
      { widget: 'w-cb-saddle', range: '#cb-l' },
    ],
    quiz: 'cob-equivalence',
  },
  {
    // Resolution of singularities, on the teaching patterns.
    page: 'resolution-of-singularities.html',
    interact: [
      { widget: 'w-rz-blowup', range: '#rz-t' },
      { widget: 'w-rz-euclid', range: '#rz-a' },
    ],
    quiz: 'ros-singular-vs-smooth',
  },
  {
    // Surgery theory, on the teaching patterns.
    page: 'surgery-theory.html',
    interact: [
      { widget: 'w-su-framing', range: '#su-n' },
      { widget: 'w-su-clock', range: '#su-s' },
    ],
    quiz: 'surg-handles',
  },
  {
    // Positivity and ample line bundles, on the teaching patterns.
    page: 'positivity-and-ample-line-bundles.html',
    interact: [
      { widget: 'w-pl-poles', range: '#pl-a' },
      { widget: 'w-pl-cone', range: '#pl-x' },
    ],
    quiz: 'pal-picard',
  },
  {
    // Positive-characteristic algebraic geometry, on the teaching patterns.
    page: 'positive-characteristic-ag.html',
    interact: [
      { widget: 'w-pq-powers', range: '#pq-i' },
      { widget: 'w-pq-witt', range: '#pq-s' },
    ],
    quiz: 'pchar-absolute-frobenius',
  },
  {
    // The etale fundamental group, on the teaching patterns.
    page: 'etale-fundamental-group.html',
    interact: [
      { widget: 'w-fg-roots', range: '#fg-w' },
      { widget: 'w-fg-frob', range: '#fg-p' },
    ],
    quiz: 'finite-etale-covers',
  },
  {
    // Moonshine, on the teaching patterns.
    page: 'moonshine.html',
    interact: [
      { widget: 'w-mn-grow', range: '#mn-n' },
      { widget: 'w-mn-ogg', range: '#mn-o' },
    ],
    quiz: 'j-invariant-q-expansion',
  },
  {
    // Galois cohomology, on the teaching patterns.
    page: 'galois-cohomology-and-brauer.html',
    interact: [
      { widget: 'w-bu-norm', range: '#bu-a' },
      { widget: 'w-bu-places', range: '#bu-g' },
    ],
    quiz: 'gcb-cocycle-cohomology',
  },
  {
    // Vertex operator algebras, on the teaching patterns.
    page: 'vertex-operator-algebras.html',
    interact: [
      { widget: 'w-vx-expand', range: '#vx-n' },
      { widget: 'w-vx-kac', range: '#vx-c' },
    ],
    quiz: 'voa-vertex-operators',
  },
  {
    // MMP and birational geometry, on the teaching patterns.
    page: 'mmp-and-birational-geometry.html',
    interact: [
      { widget: 'w-nm-genera', range: '#nm-d' },
      { widget: 'w-nm-flip', range: '#nm-u' },
    ],
    quiz: 'mmp-kodaira-dimension',
  },
  {
    // Geometric invariant theory, on the teaching patterns.
    page: 'geometric-invariant-theory.html',
    interact: [
      { widget: 'w-gv-orbits', range: '#gv-x' },
      { widget: 'w-gv-hull', range: '#gv-t' },
    ],
    quiz: 'git-invariants',
  },
  {
    // Ergodic theory, on the teaching patterns.
    page: 'ergodic-theory.html',
    interact: [
      { widget: 'w-ey-before', range: '#ey-a' },
      { widget: 'w-ey-shares', range: '#ey-n' },
    ],
    quiz: 'et-measure-preserving',
  },
  {
    // Arithmetic statistics, on the teaching patterns.
    page: 'arithmetic-statistics.html',
    interact: [
      { widget: 'w-ap-cubic', range: '#ap-x' },
      { widget: 'w-ap-ranks', range: '#ap-r' },
    ],
    quiz: 'as-counting-fields',
  },
  {
    // Zeta values, on the teaching patterns.
    page: 'zeta-values.html',
    interact: [
      { widget: 'w-zv-product', range: '#zv-n' },
      { widget: 'w-zv-mirror', range: '#zv-m' },
    ],
    quiz: 'basel-problem',
  },
  {
    // Motives, on the teaching patterns.
    page: 'motives.html',
    interact: [
      { widget: 'w-mv-fix', range: '#mv-n' },
      { widget: 'w-mv-periods', range: '#mv-m' },
    ],
    quiz: 'cohomology-zoo',
  },
  {
    // Several complex variables, on the teaching patterns.
    page: 'several-complex-variables.html',
    interact: [
      { widget: 'w-hv-slice', range: '#hv-x' },
      { widget: 'w-hv-hull', range: '#hv-s' },
    ],
    quiz: 'scv-hartogs',
  },
  {
    // Complex multiplication, on the teaching patterns.
    page: 'complex-multiplication.html',
    interact: [
      { widget: 'w-cw-lattice', range: '#cw-n' },
      { widget: 'w-cw-split', range: '#cw-p' },
    ],
    quiz: 'cm-elliptic-c',
  },
  {
    // Algebraic K-theory, on the teaching patterns.
    page: 'algebraic-k-theory-foundations.html',
    interact: [
      { widget: 'w-qk-sum', range: '#qk-n1' },
      { widget: 'w-qk-divisor', range: '#qk-p' },
    ],
    quiz: 'ak-k0-projective',
  },
  {
    // The Langlands program, on the teaching patterns.
    page: 'langlands-program.html',
    interact: [
      { widget: 'w-lp-zeros', range: '#lp-p' },
      { widget: 'w-lp-curve', range: '#lp-c' },
    ],
    quiz: 'langlands-philosophy',
  },
  {
    // Toric varieties, on the teaching patterns.
    page: 'toric-varieties.html',
    interact: [
      { widget: 'w-tv-limit', range: '#tv-a' },
      { widget: 'w-tv-dual', range: '#tv-q' },
    ],
    quiz: 'tv-fans',
  },
  {
    // Quantum groups, on the teaching patterns.
    page: 'quantum-groups.html',
    interact: [
      { widget: 'w-uq-copy', range: '#uq-a' },
      { widget: 'w-uq-twist', range: '#uq-t' },
    ],
    quiz: 'qg-hopf-algebras',
  },
  {
    // Microlocal analysis, on the teaching patterns.
    page: 'microlocal-analysis.html',
    interact: [
      { widget: 'w-wv-probe', range: '#wv-t' },
      { widget: 'w-wv-front', range: '#wv-f' },
    ],
    quiz: 'ml-wavefront',
  },
  {
    // Cluster algebras, on the teaching patterns.
    page: 'cluster-algebras.html',
    interact: [
      { widget: 'w-zc-newton', range: '#zc-n' },
      { widget: 'w-zc-minors', range: '#zc-a' },
    ],
    quiz: 'ca-quivers-and-seeds',
  },
  {
    // Optimal transport, on the teaching patterns.
    page: 'optimal-transport.html',
    interact: [
      { widget: 'w-ox-prices', range: '#ox-p' },
      { widget: 'w-ox-turn', range: '#ox-t' },
    ],
    quiz: 'ot-monge-kantorovich',
  },
  {
    // Computational number theory, on the teaching patterns.
    page: 'computational-number-theory.html',
    interact: [
      { widget: 'w-cq-chain', range: '#cq-n' },
      { widget: 'w-cq-chain', range: '#cq-a' },
    ],
    quiz: 'cnt-modular-arithmetic-algorithms',
  },
  {
    // Shimura varieties, on the teaching patterns.
    page: 'shimura-varieties.html',
    interact: [
      { widget: 'w-sj-quarter', range: '#sj-p' },
      { widget: 'w-sj-gram', range: '#sj-o' },
    ],
    quiz: 'shim-datum',
  },
  {
    // D-modules, on the teaching patterns.
    page: 'd-modules.html',
    interact: [
      { widget: 'w-dw-circuit', range: '#dw-p' },
      { widget: 'w-dw-roots', range: '#dw-r' },
    ],
    quiz: 'dm-weyl',
  },
  {
    // Iwasawa theory, on the teaching patterns.
    page: 'iwasawa-theory.html',
    interact: [
      { widget: 'w-iw-limit', range: '#iw-c' },
      { widget: 'w-iw-polygon', range: '#iw-v1' },
      { widget: 'w-iw-irregular', range: '#iw-p' },
    ],
    quiz: 'iw-cyclotomic',
  },
  {
    // Donaldson–Thomas and Gromov–Witten invariants, on the teaching patterns.
    page: 'donaldson-thomas-and-gw-invariants.html',
    interact: [
      { widget: 'w-qv-signs', range: '#qv-a' },
      { widget: 'w-qv-covers', range: '#qv-n' },
      { widget: 'w-qv-series', range: '#qv-v' },
    ],
    quiz: 'dtgw-moduli-ideal-sheaves',
  },
  {
    // Tropical geometry, on the teaching patterns.
    page: 'tropical-geometry.html',
    interact: [
      { widget: 'w-tq-bends', range: '#tq-a' },
      { widget: 'w-tq-conic', range: '#tq-r' },
      { widget: 'w-tq-meet', range: '#tq-s' },
    ],
    quiz: 'trop-semiring',
  },
  {
    // Numerical analysis, on the teaching patterns.
    page: 'numerical-analysis.html',
    interact: [
      { widget: 'w-nq-newton', range: '#nq-x' },
      { widget: 'w-nq-lines', range: '#nq-a' },
      { widget: 'w-nq-energy', range: '#nq-v' },
      { widget: 'w-runge-nodes', keys: '.drag-handle >> nth=0', press: ['ArrowRight', 'ArrowUp', 'Shift+ArrowLeft'], verify: handleAt({ x: 130.5, y: 200.6, says: 'x = -0.72' }) },
      { widget: 'w-runge-nodes', keys: '.drag-handle >> nth=0', press: ['Home', 'ArrowLeft'], verify: handleAt({ x: 54, y: 200.6, says: 'x = -0.99' }) },
      { widget: 'w-runge-nodes', keys: '.drag-handle >> nth=0', press: ['ArrowRight'], verify: tabsThrough(7) },
    ],
    quiz: 'na-floating-point',
  },
  {
    // Geometric measure theory, on the teaching patterns.
    page: 'geometric-measure-theory.html',
    interact: [
      { widget: 'w-gq-stairs', range: '#gq-n' },
      { widget: 'w-gq-shadow', range: '#gq-s' },
      { widget: 'w-gq-film', range: '#gq-x' },
    ],
    quiz: 'gmt-bv-functions',
  },
  {
    // Ricci flow, on the teaching patterns.
    page: 'ricci-flow.html',
    interact: [
      { widget: 'w-rk-neck', range: '#rk-u' },
      { widget: 'w-rk-cigar', range: '#rk-x' },
      { widget: 'w-rk-squash', range: '#rk-h' },
    ],
    quiz: 'rf-equation',
  },
  {
    // Infinity-topoi, on the teaching patterns.
    page: 'infinity-topoi.html',
    interact: [
      { widget: 'w-jt-caps', range: '#jt-m' },
      { widget: 'w-jt-pull', range: '#jt-r' },
      { widget: 'w-jt-roots', range: '#jt-i' },
    ],
    quiz: 'presheaf-infty-topos',
  },
  {
    // Quaternions and octonions, on the teaching patterns.
    page: 'quaternions-octonions-and-division-algebras.html',
    interact: [
      { widget: 'w-hq-turn', range: '#hq-t' },
      { widget: 'w-hq-fano', range: '#hq-o' },
      { widget: 'w-hq-roots', range: '#hq-w' },
    ],
    quiz: 'qoda-quaternions',
  },
  {
    // Mostow rigidity, on the teaching patterns.
    page: 'mostow-rigidity.html',
    interact: [
      { widget: 'w-mw-solid', range: '#mw-w' },
      { widget: 'w-mw-walk', range: '#mw-a' },
      { widget: 'w-mw-volume', range: '#mw-x' },
    ],
    quiz: 'mr-statement',
  },
  {
    // Model categories, on the teaching patterns.
    page: 'model-categories.html',
    interact: [
      { widget: 'w-mq-lift', range: '#mq-v' },
      { widget: 'w-mq-path', range: '#mq-e' },
      { widget: 'w-mq-glue', range: '#mq-s' },
    ],
    quiz: 'mc-axioms',
  },
  {
    // Mathematical chaos, on the teaching patterns.
    page: 'mathematical-chaos.html',
    interact: [
      { widget: 'w-mh-forecast', range: '#mh-k' },
      { widget: 'w-mh-strips', range: '#mh-n' },
      { widget: 'w-mh-visits', range: '#mh-m' },
    ],
    quiz: 'mchaos-lyapunov',
  },
  {
    // Maass forms, on the teaching patterns.
    page: 'maass-forms.html',
    interact: [
      { widget: 'w-mz-match', range: '#mz-r' },
      { widget: 'w-mz-wave', range: '#mz-q' },
      { widget: 'w-mz-sum', range: '#mz-t' },
    ],
    quiz: 'maa-definition',
  },
  {
    // Kähler geometry, on the teaching patterns.
    page: 'kahler-geometry.html',
    interact: [
      { widget: 'w-kg-quarter', range: '#kg-a' },
      { widget: 'w-kg-diamond', range: '#kg-h' },
      { widget: 'w-kg-volume', range: '#kg-s' },
    ],
    quiz: 'kg-complex-structure',
  },
  {
    // Heegaard Floer homology, on the teaching patterns.
    page: 'heegaard-floer.html',
    interact: [
      { widget: 'w-fh-lens', range: '#fh-p' },
      { widget: 'w-fh-disks', click: '#fh-z [data-v="o"]' },
      { widget: 'w-fh-torus', range: '#fh-b' },
    ],
    quiz: 'hf-splittings',
  },
  {
    // Half-integral weight, on the teaching patterns.
    page: 'half-integral-weight-forms.html',
    interact: [
      { widget: 'w-hw-branch', range: '#hw-x' },
      { widget: 'w-hw-lift', range: '#hw-m' },
      { widget: 'w-hw-area', range: '#hw-t' },
    ],
    quiz: 'hiw-metaplectic-cocycle',
  },
  {
    // The unit theorem, on the teaching patterns.
    page: 'dirichlet-unit-theorem.html',
    interact: [
      { widget: 'w-ud-line', range: '#ud-a' },
      { widget: 'w-ud-mesh', range: '#ud-f' },
      { widget: 'w-ud-steps', range: '#ud-s' },
    ],
    quiz: 'du-log-embedding',
  },
  {
    // Crystalline cohomology, on the teaching patterns.
    page: 'crystalline-cohomology.html',
    interact: [
      { widget: 'w-cs-torsion', range: '#cs-a' },
      { widget: 'w-cs-divide', range: '#cs-n' },
      { widget: 'w-cs-slopes', range: '#cs-g' },
    ],
    quiz: 'cc-motivation',
  },
  {
    // Algebraic spaces, on the teaching patterns.
    page: 'algebraic-spaces.html',
    interact: [
      { widget: 'w-as-periodic', range: '#as-a' },
      { widget: 'w-as-relation', range: '#as-x' },
      { widget: 'w-as-hironaka', range: '#as-l' },
    ],
    quiz: 'why-algebraic-spaces',
  },
  {
    // Condensed mathematics, on the teaching patterns.
    page: 'condensed-mathematics.html',
    interact: [
      { widget: 'w-cm-probe', range: '#cm-m' },
      { widget: 'w-cm-steps', range: '#cm-n' },
      { widget: 'w-cm-balls', range: '#cm-p' },
    ],
    quiz: 'cm-condensed-sets',
  },
  {
    // Conformal and CR geometry, on the teaching patterns.
    page: 'conformal-and-cr-geometry.html',
    interact: [
      { widget: 'w-cn-angles', range: '#cn-s' },
      { widget: 'w-cn-euler', range: '#cn-t' },
      { widget: 'w-cn-climb', range: '#cn-r' },
    ],
    quiz: 'ccr-conformal-class',
  },
  {
    // Brill–Noether theory, on the teaching patterns.
    page: 'brill-noether.html',
    interact: [
      { widget: 'w-cz-pairs', range: '#cz-a' },
      { widget: 'w-cz-mirror', range: '#cz-d' },
      { widget: 'w-cz-boxes', range: '#cz-h' },
    ],
    quiz: 'special-divisors-linear-series',
  },
  {
    // Wavelets, on the teaching patterns.
    page: 'wavelets.html',
    interact: [
      { widget: 'w-wt-coarse', range: '#wt-j' },
      { widget: 'w-wt-jump', range: '#wt-a' },
      { widget: 'w-wt-filter', range: '#wt-t' },
    ],
    quiz: 'w-multiresolution',
  },
  {
    // Cocartesian fibrations, on the teaching patterns.
    page: 'cocartesian-fibrations.html',
    interact: [
      { widget: 'w-gf-back', range: '#gf-f' },
      { widget: 'w-gf-least', range: '#gf-x' },
      { widget: 'w-gf-images', range: '#gf-i' },
    ],
    quiz: 'left-right-fibrations',
  },
  {
    // Gröbner bases, on the teaching patterns.
    page: 'groebner-bases.html',
    interact: [
      { widget: 'w-gb-order', range: '#gb-a' },
      { widget: 'w-gb-stairs', range: '#gb-p' },
      { widget: 'w-gb-shadow', range: '#gb-x' },
    ],
    quiz: 'monomial-orders',
  },
  {
    // Khovanov homology, on the teaching patterns.
    page: 'khovanov-homology.html',
    interact: [
      { widget: 'w-kh-smooth', click: '#kh-a [data-v="1"]' },
      { widget: 'w-kh-table', range: '#kh-i' },
      { widget: 'w-kh-halves', range: '#kh-t' },
    ],
    quiz: 'khov-cube',
  },
  {
    // Semigroups of operators, on the teaching patterns.
    page: 'semigroup-theory-evolution-equations.html',
    interact: [
      { widget: 'w-ev-twice', range: '#ev-s' },
      { widget: 'w-ev-steps', range: '#ev-n' },
      { widget: 'w-ev-burst', range: '#ev-y' },
    ],
    quiz: 'sg-c0-semigroups',
  },
  {
    // Algebraic de Rham cohomology. Plane figures of js/figures/derham-planes.mjs: points to drag, tapped cells, buttons.
    page: 'algebraic-de-rham-cohomology.html',
    interact: [
      { widget: 'w-dr-fibre', click: '#ka-c [data-v="cusp"]' },
      { widget: 'w-dr-powers', click: '#w-dr-powers-board [data-key="n-1"]' },
      { widget: 'w-dr-overlap', click: '#w-dr-overlap-board [data-key="m0"]' },
      { widget: 'w-dr-periods', drag: '#w-dr-periods-board [data-key="c"]', by: [0, -54] },
      { widget: 'w-dr-line', drag: '#w-dr-line-board [data-key="v"]', by: [54, 0] },
      { widget: 'w-dr-diamond', click: '#w-dr-diamond-board [data-key="h11"]' },
      { widget: 'w-dr-reduce', click: '#re-d [data-v="1"]' },
    ],
    quiz: 'de-rham-complex',
  },
  {
    // Stochastic calculus. Plane figures of js/figures/stochastic-planes.mjs.
    page: 'stochastic-calculus.html',
    interact: [
      { widget: 'w-sc-stakes', click: '#w-sc-stakes-board [data-key="h0"]' },
      { widget: 'w-sc-rough', click: '#ro-f [data-v="smooth"]' },
      { widget: 'w-sc-sums', click: '#su-w [data-v="0.5"]' },
      { widget: 'w-sc-bend', drag: '#w-sc-bend-board [data-key="x"]', by: [-50, 0] },
      { widget: 'w-sc-growth', range: '#gr-s' },
      { widget: 'w-sc-pull', drag: '#w-sc-pull-board [data-key="x"]', by: [0, 40] },
      { widget: 'w-sc-tilt', range: '#ti-t' },
      { widget: 'w-sc-reward', drag: '#w-sc-reward-board [data-key="x"]', by: [-60, 0] },
      { widget: 'w-sc-copy', drag: '#w-sc-copy-board [data-key="lo"]', by: [0, 40] },
      { widget: 'w-sc-call', click: '#ca-t [data-v="1"]' },
    ],
    quiz: 'sc-ito-integral',
  },
  {
    // Statistical learning theory. Plane figures of js/figures/learning-planes.mjs.
    page: 'statistical-learning-theory.html',
    interact: [
      { widget: 'w-sl-gap', drag: '#w-sl-gap-board [data-key="a"]', by: [40, 0] },
      { widget: 'w-sl-luck', click: '#lu-k [data-v="1000"]' },
      { widget: 'w-sl-split', drag: '#w-sl-split-board [data-key="d"]', by: [0, 50] },
      { widget: 'w-sl-grow', click: '#gr-k [data-v="half"]' },
      { widget: 'w-sl-band', drag: '#w-sl-band-board [data-key="e"]', by: [0, -40] },
      { widget: 'w-sl-noise', click: '#w-sl-noise-board [data-key="s2"]' },
      { widget: 'w-sl-wiggle', click: '#wi-go [data-v="new"]' },
      { widget: 'w-sl-shrink', drag: '#w-sl-shrink-board [data-key="z"]', by: [-40, 0] },
    ],
    quiz: 'slt-erm',
  },
  {
    // Mathematical statistics. Plane figures of js/figures/statistics-planes.mjs.
    page: 'mathematical-statistics.html',
    interact: [
      { widget: 'w-ms-aim', drag: '#w-ms-aim-board [data-key="t"]', by: [-60, 0] },
      { widget: 'w-ms-fit', drag: '#w-ms-fit-board [data-key="m"]', by: [40, 0] },
      { widget: 'w-ms-curve', click: '#cu-n [data-v="160"]' },
      { widget: 'w-ms-floor', click: '#fl-k [data-v="peak"]' },
      { widget: 'w-ms-choose', click: '#w-ms-choose-board [data-key="o5"]' },
      { widget: 'w-ms-test', drag: '#w-ms-test-board [data-key="c"]', by: [40, 0] },
      { widget: 'w-ms-cover', click: '#co-go [data-v="new"]' },
      { widget: 'w-ms-agree', click: '#ag-go [data-v="t10"]' },
      { widget: 'w-ms-delta', drag: '#w-ms-delta-board [data-key="p"]', by: [40, 0] },
    ],
    quiz: 'ms-estimators',
  },
  {
    // Random walks. Plane figures of js/figures/walk-planes.mjs.
    page: 'random-walks-and-mixing.html',
    interact: [
      { widget: 'w-rw-spread', click: '#sp-go [data-v="step"]' },
      { widget: 'w-rw-balance', click: '#w-rw-balance-board [data-key="w2"]' },
      { widget: 'w-rw-tell', click: '#w-rw-tell-board [data-key="n0"]' },
      { widget: 'w-rw-lazy', range: '#la-p' },
      { widget: 'w-rw-modes', click: '#mo-go [data-v="step"]' },
      { widget: 'w-rw-bridge', click: '#w-rw-bridge-board [data-key="e13"]' },
      { widget: 'w-rw-meet', click: '#me-r [data-v="turns"]' },
      { widget: 'w-rw-cards', click: '#w-rw-cards-board [data-key="l4"]' },
      { widget: 'w-rw-accept', range: '#ac-r' },
    ],
    quiz: 'rw-markov-chains',
  },
  {
    // Large deviations. Plane figures of js/figures/rare-planes.mjs.
    page: 'large-deviations.html',
    interact: [
      { widget: 'w-ld-tail', click: '#ta-x [data-v="0.8"]' },
      { widget: 'w-ld-touch', drag: '#w-ld-touch-board [data-key="t"]', by: [40, 0] },
      { widget: 'w-ld-shapes', drag: '#w-ld-shapes-board [data-key="x"]', by: [40, 0] },
      { widget: 'w-ld-triangle', drag: '#w-ld-triangle-board [data-key="v"]', by: [-20, -40] },
      { widget: 'w-ld-sticky', drag: '#w-ld-sticky-board [data-key="x"]', by: [-40, 0] },
      { widget: 'w-ld-path', drag: '#w-ld-path-board [data-key="b"]', by: [0, -40] },
      { widget: 'w-ld-escape', click: '#es-go [data-v="new"]' },
    ],
    quiz: 'ld-cramer-theorem',
  },
  {
    // High-dimensional geometry. Plane figures of js/figures/highdim-planes.mjs.
    page: 'high-dimensional-geometry.html',
    interact: [
      { widget: 'w-hd-corner', range: '#co-n' },
      { widget: 'w-hd-shell', drag: '#w-hd-shell-board [data-key="r"]', by: [30, 0] },
      { widget: 'w-hd-strip', drag: '#w-hd-strip-board [data-key="t"]', by: [-20, 0] },
      { widget: 'w-hd-slice', click: '#sl-n [data-v="100"]' },
      { widget: 'w-hd-squash', click: '#sq-n [data-v="30"]' },
      { widget: 'w-hd-steady', click: '#sd-f [data-v="length"]' },
      { widget: 'w-hd-grow', drag: '#w-hd-grow-board [data-key="t"]', by: [20, 0] },
      { widget: 'w-hd-nearest', click: '#ne-n [data-v="100"]' },
    ],
    quiz: 'hdg-sphere-concentration',
  },
  {
    // Stochastic processes and martingales. Plane figures of js/figures/martingale-planes.mjs.
    page: 'stochastic-processes-and-martingales.html',
    interact: [
      { widget: 'w-sp-known', click: '#w-sp-known-board [data-key="o1"]' },
      { widget: 'w-sp-fair', drag: '#w-sp-fair-board [data-key="HH"]', by: [0, -20] },
      { widget: 'w-sp-rule', click: '#ru-k [data-v="first"]' },
      { widget: 'w-sp-walls', drag: '#w-sp-walls-board [data-key="b"]', by: [0, 26] },
      { widget: 'w-sp-drift', click: '#dr-go [data-v="up"]' },
      { widget: 'w-sp-settle', click: '#se-k [data-v="urn"]' },
      { widget: 'w-sp-cloud', click: '#cl-k [data-v="square"]' },
    ],
    quiz: 'sp-filtrations',
  },
  {
    // Random matrix theory. Plane figures of js/figures/eigen-planes.mjs.
    page: 'random-matrix-theory.html',
    interact: [
      { widget: 'w-rm-pair', drag: '#w-rm-pair-board [data-key="z"]', by: [30, 0] },
      { widget: 'w-rm-surmise', click: '#su-b [data-v="2"]' },
      { widget: 'w-rm-semi', click: '#se-k [data-v="sign"]' },
      { widget: 'w-rm-data', range: '#da-n' },
      { widget: 'w-rm-edge', drag: '#w-rm-edge-board [data-key="s"]', by: [-40, 0] },
      { widget: 'w-rm-climb', click: '#w-rm-climb-board [data-key="p2"]' },
      { widget: 'w-rm-free', click: '#fr-k [data-v="turned"]' },
      { widget: 'w-rm-gaps', click: '#ga-k [data-v="sign"]' },
      { widget: 'w-rm-zeros', click: '#ze-k [data-v="zeta"]' },
    ],
    quiz: 'rmt-ensembles',
  },
  {
    // Mathematical biology. Plane figures of js/figures/life-planes.mjs.
    page: 'mathematical-biology.html',
    interact: [
      { widget: 'w-life-drift', range: '#dr-n' },
      { widget: 'w-life-moran', range: '#mo-r' },
      { widget: 'w-life-limit', range: '#li-n' },
      { widget: 'w-life-tree', click: '#tr-go [data-v="new"]' },
      { widget: 'w-life-web', click: '#we-go [data-v="go"]' },
      { widget: 'w-life-crowd', range: '#cr-e' },
      { widget: 'w-life-game', drag: '#w-life-game-board [data-key="p"]', by: [20, -10] },
      { widget: 'w-life-load', drag: '#w-life-load-board [data-key="q"]', by: [0, -40] },
    ],
    quiz: 'mb-wright-fisher',
  },
  {
    // Kernel methods. Plane figures of js/figures/kernel-planes.mjs.
    page: 'kernel-methods-and-rkhs.html',
    interact: [
      { widget: 'w-kern-lift', click: '#lf-u [data-v="yes"]' },
      { widget: 'w-kern-gram', drag: '#w-kern-gram-board [data-key="p0"]', by: [40, 0] },
      { widget: 'w-kern-extra', range: '#ex-t' },
      { widget: 'w-kern-ridge', range: '#ri-l' },
      { widget: 'w-kern-margin', drag: '#w-kern-margin-board [data-key="l"]', by: [0, 40] },
      { widget: 'w-kern-bend', click: '#be-k [data-v="bell"]' },
      { widget: 'w-kern-gauss', drag: '#w-kern-gauss-board [data-key="m0"]', by: [0, -20] },
      { widget: 'w-kern-waves', range: '#wa-d' },
    ],
    quiz: 'km-kernels',
  },
  {
    // Graphical models. Plane figures of js/figures/graph-planes.mjs.
    page: 'probabilistic-graphical-models.html',
    interact: [
      { widget: 'w-pgm-middle', click: '#mi-m [data-v="yes"]' },
      { widget: 'w-pgm-paths', click: '#w-pgm-paths-board [data-key="n2"]' },
      { widget: 'w-pgm-grid', range: '#gr-w' },
      { widget: 'w-pgm-order', click: '#w-pgm-order-board [data-key="n1"]' },
      { widget: 'w-pgm-messages', range: '#me-t' },
      { widget: 'w-pgm-bound', drag: '#w-pgm-bound-board [data-key="q"]', by: [-60, 0] },
      { widget: 'w-pgm-tilt', range: '#ti-r' },
      { widget: 'w-pgm-runs', click: '#ru-d [data-v="d"]' },
    ],
    quiz: 'pgm-bayes-nets',
  },
  {
    // Spectral methods for data. Plane figures of js/figures/data-planes.mjs.
    page: 'spectral-methods-data.html',
    interact: [
      { widget: 'w-spec-layers', click: '#w-spec-layers-board [data-key="l0"]' },
      { widget: 'w-spec-axis', range: '#ax-a' },
      { widget: 'w-spec-calm', drag: '#w-spec-calm-board [data-key="f1"]', by: [0, -60] },
      { widget: 'w-spec-groups', click: '#gp-m [data-v="net"]' },
      { widget: 'w-spec-surf', click: '#w-spec-surf-board [data-key="p3"]' },
      { widget: 'w-spec-sketch', range: '#sk-l' },
      { widget: 'w-spec-places', click: '#w-spec-places-board [data-key="s5"]' },
    ],
    quiz: 'svd-eckart-young',
  },
  {
    // Computational molecular biology. Plane figures of js/figures/gene-planes.mjs.
    page: 'computational-molecular-biology.html',
    interact: [
      { widget: 'w-mol-align', click: '#al-go [data-v="b"]' },
      { widget: 'w-mol-search', click: '#se-go [data-v="A"]' },
      { widget: 'w-mol-hidden', range: '#hi-a' },
      { widget: 'w-mol-tree', click: '#tr-k [data-v="ac"]' },
      { widget: 'w-mol-sample', click: '#w-mol-sample-board [data-key="b5"]' },
      { widget: 'w-mol-fold', click: '#w-mol-fold-board [data-key="r0"]' },
      { widget: 'w-mol-couple', range: '#co-c' },
    ],
    quiz: 'cmb-sequence-alignment',
  },
  {
    // Deep learning theory. Plane figures of js/figures/net-planes.mjs.
    page: 'deep-learning-theory.html',
    interact: [
      { widget: 'w-net-fit', drag: '#w-net-fit-board [data-key="p0"]', by: [0, -60] },
      { widget: 'w-net-regions', click: '#w-net-regions-board [data-key="r1"]' },
      { widget: 'w-net-fold', range: '#fo-n' },
      { widget: 'w-net-tangent', range: '#ta-m' },
      { widget: 'w-net-valley', click: '#va-s [data-v="0.2"]' },
      { widget: 'w-net-peak', drag: '#w-net-peak-board [data-key="p"]', by: [60, 0] },
      { widget: 'w-net-least', drag: '#w-net-least-board [data-key="z"]', by: [40, 0] },
    ],
    quiz: 'dlt-universal-approximation',
  },
  {
    // Information geometry. Plane figures of js/figures/fisher-planes.mjs.
    page: 'information-geometry.html',
    interact: [
      { widget: 'w-ig-pull', drag: '#w-ig-pull-board [data-key="x"]', by: [-60, 0] },
      { widget: 'w-ig-rulers', drag: '#w-ig-rulers-board [data-key="b"]', by: [40, 0] },
      { widget: 'w-ig-path', drag: '#w-ig-path-board [data-key="b"]', by: [-40, -30] },
      { widget: 'w-ig-parabola', drag: '#w-ig-parabola-board [data-key="q"]', by: [40, 0] },
      { widget: 'w-ig-walks', click: '#wa-k [data-v="ln"]' },
      { widget: 'w-ig-gap', drag: '#w-ig-gap-board [data-key="t"]', by: [40, 0] },
      { widget: 'w-ig-triangle', drag: '#w-ig-triangle-board [data-key="q"]', by: [-40, 0] },
    ],
    quiz: 'ig-statistical-manifold',
  },
  {
    // Diffusion and score-based models. Plane figures of js/figures/score-planes.mjs.
    page: 'diffusion-and-score-based-models.html',
    interact: [
      { widget: 'w-score-uphill', drag: '#w-score-uphill-board [data-key="x"]', by: [-60, 0] },
      { widget: 'w-score-walkers', click: '#la-k [data-v="2"]' },
      { widget: 'w-score-melt', range: '#me-t' },
      { widget: 'w-score-back', click: '#ba-c [data-v="2"]' },
      { widget: 'w-score-guess', drag: '#w-score-guess-board [data-key="x"]', by: [-40, 0] },
      { widget: 'w-score-smooth', drag: '#w-score-smooth-board [data-key="b"]', by: [40, 0] },
    ],
    quiz: 'dsm-score',
  },
  {
    // Causal inference. Plane figures of js/figures/cause-planes.mjs.
    page: 'causal-inference.html',
    interact: [
      { widget: 'w-cause-machines', click: '#ma-e [data-v="x"]' },
      // This point exists only after a button is pressed.
      { widget: 'w-cause-machines', drag: '#w-cause-machines-board [data-key="v"]', by: [-80, 0] },
      { widget: 'w-cause-machines', keys: '#w-cause-machines-board [data-key="v"]', press: ['ArrowLeft'] },
      { widget: 'w-cause-surgery', range: '#su-c' },
      { widget: 'w-cause-simpson', drag: '#w-cause-simpson-board [data-key="s"]', by: [80, 0] },
      { widget: 'w-cause-paths', click: '#w-cause-paths-board [data-key="C"]' },
      { widget: 'w-cause-door', click: '#do-d [data-v="0.4"]' },
      { widget: 'w-cause-types', range: '#ty-r' },
      { widget: 'w-cause-studies', click: '#st-w [data-v="coin"]' },
    ],
    quiz: 'ci-scm',
  },
  {
    // Topological data analysis. Plane figures of js/figures/shape-planes.mjs.
    page: 'topological-data-analysis.html',
    interact: [
      { widget: 'w-tda-balls', range: '#ba-r' },
      { widget: 'w-tda-cycles', click: '#w-tda-cycles-board [data-key="DE"]' },
      { widget: 'w-tda-order', click: '#w-tda-order-board [data-key="AB"]' },
      { widget: 'w-tda-move', drag: '#w-tda-move-board [data-key="p5"]', by: [0, 40] },
      { widget: 'w-tda-cells', click: '#w-tda-cells-board [data-key="c02"]' },
      { widget: 'w-tda-mapper', range: '#mp-n' },
      { widget: 'w-tda-thin', range: '#th-k' },
    ],
    quiz: 'point-clouds-filtrations',
  },
  {
    // p-adic numbers. Plane figures of js/figures/padic-planes.mjs, and an inline-code-cell (Web Worker sandbox).
    page: 'p-adic-numbers.html',
    interact: [
      { widget: 'w-near', drag: '#w-near-board [data-key="y"]', by: [62, 0] },
      { widget: 'w-ratio', range: '#ra-2' },
      { widget: 'w-triangle', drag: '#w-triangle-board [data-key="y"]', by: [60, 20] },
      { widget: 'w-balls', click: '#ba-r [data-v="1"]' },
      { widget: 'w-digits', click: '#w-digits-board [data-key="d0"]' },
      { widget: 'w-tower', drag: '#w-tower-board [data-key="x1"]', by: [180, 0] },
      { widget: 'w-lift', range: '#li-c' },
      { widget: 'w-hensel-sandbox', code: '6*7', expect: '⇒ 42' },
      { widget: 'w-padic-newton', drag: '#w-padic-newton-board [data-key="a0"]', by: [0, -60] },
      { widget: 'w-padic-ram', click: '#va-d [data-v="3"]' },
      { widget: 'w-places', drag: '#w-places-board [data-key="(a, b)"]', by: [80, 0] },
    ],
  },
  {
    // Dynamical systems, on the teaching patterns.
    page: 'dynamical-systems.html',
    interact: [
      { widget: 'w-ds-flow', drag: '#w-ds-flow-board [data-key="p"]', by: [32, 0] },
      { widget: 'w-ds-linear', range: '#li-a' },
      { widget: 'w-ds-trace', drag: '#w-ds-trace-board [data-key="z"]', by: [-38, 0] },
      { widget: 'w-ds-cycle', range: '#cy-m' },
      { widget: 'w-ds-cobweb', range: '#co-r' },
      { widget: 'w-ds-second', range: '#se-r' },
      { widget: 'w-ds-bifurcation', click: '#bi-k [data-v="fork"]' },
      { widget: 'w-ds-chaos', range: '#ch-k' },
      { widget: 'w-ds-area', range: '#ar-t' },
      { widget: 'w-ds-section', drag: '#w-ds-section-board [data-key="r"]', by: [30, 0] },
      { widget: 'w-ds-words', click: '#w-ds-words-board [data-key="d0"]' },
      { widget: 'w-ds-rotation', click: '#er-k [data-v="golden"]' },
      { widget: 'w-ds-lorenz', range: '#lo-t' },
    ],
    quiz: 'dyn-orbits-flows',
  },
  {
    // Modular curves, on the teaching patterns.
    page: 'modular-curves.html',
    interact: [
      { widget: 'w-mc-glue', click: '#mc-n [data-v="2"]' },
      { widget: 'w-mc-subgroup', click: '[data-key="p12"]' },
      { widget: 'w-mc-quotient', click: '[data-key="d11"]' },
      { widget: 'w-mc-torus', range: '#mc-y' },
      { widget: 'w-mc-genus', range: '#mc-g' },
      { widget: 'w-mc-cusps', range: '#mc-f' },
      { widget: 'w-mc-old', range: '#mc-o' },
      { widget: 'w-mc-heegner', click: '#mc-h [data-v="7"]' },
      { widget: 'w-mc-family', drag: '#w-mc-family-board [data-key="p"]', by: [39, 0] },
    ],
    quiz: 'mc-y0-x0',
  },
  {
    // Logic & foundations, on the teaching patterns. A goal met by editing a
    // relation cell by cell, one met by moving arrows, an impossible goal
    // conceded, and a faded proof step.
    page: 'naive-set-theory.html',
    interact: [
      { widget: 'w-eq', click: '[data-key=r2-1]', verify: goalState('open') },
      { widget: 'w-eq', click: '[data-key=r3-2]' },
      { widget: 'w-eq', click: '[data-key=r1-3]' },
      { widget: 'w-eq', click: '[data-key=r3-1]', verify: goalState('met') },
      { widget: 'w-fn', click: '[data-key="A:0"]' },
      { widget: 'w-fn', click: '[data-key="B:1"]', verify: goalState('met') },
      { widget: 'w-fn', click: '.mv-targets-next', verify: goalState('open') },
      { widget: 'w-fn', click: '.mv-targets-acts .mv-linkbtn', verify: goalState('conceded') },
      { widget: 'w-diag', click: '[data-key=dd-4]', verify: goalState('met') },
      { widget: 'w-nst-choice', click: '.ps-chip >> nth=2', verify: proofStep(false) },
      { widget: 'w-nst-choice', click: '.ps-ask .mv-choice >> nth=0', verify: proofStep(true) },
    ],
    outcomes: ['goal w-eq#1 met', 'goal w-fn#1 met', 'goal w-fn#2 met', 'goal w-diag#1 met', 'prediction w-nst-choice#3 correct'],
    quiz: 'sets-functions',
  },
  {
    // Algebra & homological, on the teaching patterns: goals met by tapping and by
    // dragging, impossible goals conceded, a prediction, and asked proof steps.
    page: 'homological.html',
    interact: [
      { widget: 'w-cc', click: '[data-key=e02]', verify: goalState('met') },
      { widget: 'w-ex', click: '[data-key=x8]', verify: goalState('met') },
      { widget: 'w-ex', click: '#ex-b [data-b="6"]', verify: goalState('open') },
      { widget: 'w-snake', click: '.ps-chip >> nth=2', verify: proofStep(false) },
      { widget: 'w-snake', click: '.ps-ask .mv-choice >> nth=1', verify: proofStep(true) },
      { widget: 'w-les', click: '[data-key=d2]', verify: goalState('met') },
      { widget: 'w-proj', click: '.mv-target-tab >> nth=1', verify: goalState('open') },
      { widget: 'w-proj', click: '.mv-targets-acts .mv-linkbtn', verify: goalState('conceded') },
      { widget: 'w-extor', click: '#et-b [data-n="9"]', verify: goalState('met') },
      { widget: 'w-dc', click: '[data-key=v10]' },
      { widget: 'w-dc', click: '[data-key=v11]', verify: goalState('met') },
      { widget: 'w-ts', click: '.mv-choice >> nth=1' },
      { widget: 'w-ts', click: '.mv-commit-reveal' },
    ],
    outcomes: ['goal w-cc#1 met', 'goal w-ex#1 met', 'prediction w-snake#3 correct', 'goal w-les#1 met', 'goal w-proj#2 met', 'goal w-extor#1 met', 'goal w-dc#1 met', 'prediction w-ts correct'],
    quiz: 'chain-complexes',
  },
  {
    // Algebra & homological, on the teaching patterns: goals met with buttons and by
    // tapping, an impossible goal conceded, a prediction, and an asked proof step.
    page: 'algebra.html',
    interact: [
      { widget: 'w-as', click: '.mv-choice >> nth=0' },
      { widget: 'w-as', click: '.mv-commit-reveal' },
      { widget: 'w-dih', click: '#dh-b [data-v="s"]', verify: goalState('open') },
      { widget: 'w-dih', click: '#dh-b [data-v="r"]' },
      { widget: 'w-dih', click: '#dh-b [data-v="s"]', verify: goalState('met') },
      { widget: 'w-clock', click: '[data-key=c5]', verify: goalState('met') },
      { widget: 'w-eucl', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-eucl', click: '.ps-ask .mv-choice >> nth=0', verify: proofStep(true, 2) },
      { widget: 'w-quot', click: '[data-key=A1]', verify: goalState('met') },
      { widget: 'w-quot', click: '.mv-target-tab >> nth=1', verify: goalState('open') },
      { widget: 'w-quot', click: '.mv-targets-acts .mv-linkbtn', verify: goalState('conceded') },
      { widget: 'w-poly', click: '#pl-p [data-v="3"]', verify: goalState('met') },
      { widget: 'w-jh', click: '[data-key=s2]', verify: goalState('open') },
      { widget: 'w-jh', click: '[data-key=s4]', verify: goalState('met') },
      { widget: 'w-nil', click: '#nl-b [data-v="8"]', verify: goalState('met') },
    ],
    outcomes: ['prediction w-as correct', 'goal w-dih#1 met', 'goal w-clock#1 met', 'prediction w-eucl#2 correct', 'goal w-quot#1 met', 'goal w-quot#2 met', 'goal w-poly#1 met', 'goal w-jh#1 met', 'goal w-nil#1 met'],
    quiz: 'algebraic-structures',
  },
  {
    // Algebra & homological. The plane figure module (js/figures/linear-plane.mjs):
    // guesses made by dragging and by keyboard, goals met and conceded, an asked proof step.
    page: 'linear-algebra.html',
    interact: [
      { widget: 'w-map', drag: '#w-map-board [data-handle=g]', to: '#w-map-board [data-handle=c1]' },
      { widget: 'w-map', keys: '#w-map-board [data-handle=g]', press: ['ArrowDown', 'ArrowDown'] },
      { widget: 'w-map', click: '.mv-commit-reveal' },
      { widget: 'w-kernel', keys: '#w-kernel-board [data-handle=c2]', press: ['ArrowDown', 'ArrowDown', 'ArrowRight', 'ArrowRight'], verify: goalState('met') },
      { widget: 'w-kernel', click: '.mv-target-tab >> nth=2', verify: goalState('open') },
      { widget: 'w-kernel', click: '.mv-targets-acts .mv-linkbtn', verify: goalState('conceded') },
      { widget: 'w-eigen', kselect: true },
      { widget: 'w-stretch', drag: '#w-stretch-board [data-handle=angle]', by: [70, 0] },
      { widget: 'w-stretch', click: '.mv-commit-reveal' },
      { widget: 'w-jordan', click: '[data-link="1"]', verify: goalState('open') },
      { widget: 'w-spectral', click: '.ps-chip >> nth=2', verify: proofStep(false, 3) },
      { widget: 'w-spectral', click: '.ps-ask .mv-choice >> nth=1', verify: proofStep(true, 3) },
    ],
    outcomes: ['prediction w-map correct', 'goal w-kernel#1 met', 'goal w-kernel#3 met', 'prediction w-stretch wrong', 'prediction w-spectral#3 correct'],
    quiz: 'lin-maps',
  },
  {
    // Control theory & optimization. The figure module js/figures/feedback-loop.mjs: predictions
    // from choices, goals met by keyboard, mouse and slider, one conceded, an asked proof step.
    page: 'feedback-control.html',
    interact: [
      { widget: 'w-plan', click: '.mv-choice >> nth=1' },
      { widget: 'w-plan', click: '.mv-commit-reveal' },
      { widget: 'w-poles', keys: '#w-poles-board [data-mark=p1]', press: ['ArrowLeft'], verify: goalState('met') },
      { widget: 'w-gains', drag: '#w-gains-board [data-mark=K]', by: [120, 0], verify: goalState('met') },
      { widget: 'w-gains', click: '.mv-target-tab >> nth=2', verify: goalState('open') },
      { widget: 'w-gains', click: '.mv-targets-acts .mv-linkbtn', verify: goalState('conceded') },
      { widget: 'w-reach', keys: '#w-reach-board [data-mark=B]', press: ['ArrowRight', 'ArrowRight'], verify: goalState('met') },
      { widget: 'w-place', click: '.ps-chip >> nth=2', verify: proofStep(false, 3) },
      { widget: 'w-place', click: '.ps-ask .mv-choice >> nth=2', verify: proofStep(true, 3) },
      { widget: 'w-hidden', keys: '#w-hidden-board [data-mark=b]', press: ['ArrowDown', 'ArrowDown'], verify: goalState('met') },
      { widget: 'w-frequency', range: '#w-frequency-zeta' },
      { widget: 'w-nyquist', keys: '#w-nyquist-board [data-mark=q]', press: ['ArrowRight'] },
      { widget: 'w-nyquist', click: '.mv-choice >> nth=0' },
      { widget: 'w-nyquist', click: '.mv-commit-reveal' },
      { widget: 'w-lyapunov', drag: '#w-lyapunov-board [data-mark=cm]', by: [30, -30] },
    ],
    outcomes: ['prediction w-plan correct', 'goal w-poles#1 met', 'goal w-gains#1 met', 'goal w-gains#3 met', 'goal w-reach#1 met', 'prediction w-place#3 correct', 'goal w-hidden#1 met', 'prediction w-nyquist correct'],
    quiz: 'fb-feedback-loop',
  },
  {
    // Probability & statistics. The figure modules js/figures/percolation-grid.mjs and
    // percolation-curves.mjs: links opened by click and keyboard, sliders, a dragged point, predictions.
    page: 'percolation.html',
    interact: [
      { widget: 'w-build', click: '[data-link="12"]' },
      { widget: 'w-build', keys: '#w-build-board [data-link="12"]', press: ['ArrowRight', 'Enter'] },
      { widget: 'w-build', click: '.mv-target-tab >> nth=2', verify: goalState('open') },
      { widget: 'w-build', click: '.mv-targets-acts .mv-linkbtn', verify: goalState('conceded') },
      { widget: 'w-couple', range: '#w-couple-p' },
      { widget: 'w-couple', click: '#w-couple-sample' },
      { widget: 'w-paths', range: '#w-paths-p' },
      { widget: 'w-circuit', click: '[data-link="66"]' },
      { widget: 'w-peierls', click: '.ps-chip >> nth=2', verify: proofStep(false, 3) },
      { widget: 'w-peierls', click: '.ps-ask .mv-choice >> nth=1', verify: proofStep(true, 3) },
      { widget: 'w-tree', drag: '#w-tree-board [data-mark=p]', by: [120, 0] },
      { widget: 'w-tree', keys: '#w-tree-board [data-mark=p]', press: ['PageDown'] },
      { widget: 'w-dual', click: '#w-dual-many' },
      { widget: 'w-dual', click: '.mv-choice >> nth=1' },
      { widget: 'w-dual', click: '.mv-commit-reveal' },
      { widget: 'w-crossing', keys: '#w-crossing-board [data-mark=p]', press: ['PageUp'], verify: goalState('met') },
      { widget: 'w-crossing', range: '#w-crossing-n' },
      { widget: 'w-graph', click: '.mv-choice >> nth=2' },
      { widget: 'w-graph', click: '.mv-commit-reveal' },
      { widget: 'w-graph', range: '#w-graph-p' },
    ],
    outcomes: ['goal w-build#3 met', 'prediction w-peierls#3 correct', 'prediction w-dual correct', 'goal w-crossing#1 met', 'prediction w-graph correct'],
    quiz: 'perc-open-clusters',
  },
  {
    // Learning theory. The figure modules js/figures/online-experts.mjs and bandit-curves.mjs:
    // cells and arms pressed by click and keyboard, a dragged point, sliders, a prediction.
    page: 'online-learning.html',
    interact: [
      { widget: 'w-leader', click: '[data-cell="0"]' },
      { widget: 'w-leader', keys: '#w-leader-board [data-cell="0"]', press: ['ArrowRight', 'Enter'] },
      { widget: 'w-leader', click: '.mv-target-tab >> nth=2', verify: goalState('open') },
      { widget: 'w-leader', click: '.mv-targets-acts .mv-linkbtn', verify: goalState('conceded') },
      { widget: 'w-halving', click: '[data-cell="0"]' },
      { widget: 'w-hedge', range: '#w-hedge-eta' },
      { widget: 'w-hedge', click: '[data-cell="13"]' },
      { widget: 'w-game', drag: '#w-game-board [data-mark=p]', by: [-60, 0] },
      { widget: 'w-game', keys: '#w-game-board [data-mark=p]', press: ['PageDown'] },
      { widget: 'w-descent', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-descent', click: '.ps-ask .mv-choice >> nth=2', verify: proofStep(true, 2) },
      { widget: 'w-commit', keys: '#w-commit-board [data-mark=m]', press: ['PageDown', 'PageDown', 'PageDown'], verify: goalState('met') },
      { widget: 'w-commit', range: '#w-commit-gap' },
      { widget: 'w-ucb', click: '[data-cell="1"]' },
      { widget: 'w-race', click: '.mv-choice >> nth=0' },
      { widget: 'w-race', click: '.mv-commit-reveal' },
      { widget: 'w-race', range: '#w-race-gap' },
      { widget: 'w-weigh', range: '#w-weigh-p' },
    ],
    outcomes: ['goal w-leader#3 met', 'prediction w-descent#2 correct', 'goal w-commit#1 met', 'prediction w-race correct'],
    quiz: 'ol-regret',
  },
  {
    // Algebra. The figure module js/figures/group-cells.mjs: a tile puzzle, blocks of a hexagon, the Fano plane, a tree of swaps.
    page: 'permutation-groups.html',
    interact: [
      { widget: 'w-puzzle', click: '[data-cell="3"]' },
      { widget: 'w-puzzle', click: '[data-cell="1"]', verify: goalState('met') },
      { widget: 'w-blocks', keys: '#w-blocks-board [data-cell="1"]', press: ['ArrowRight', 'Enter', 'ArrowRight', 'ArrowRight', 'Enter'], verify: goalState('met') },
      { widget: 'w-fano', click: '[data-cell="1"]' },
      { widget: 'w-fano', click: '[data-cell="2"]' },
      { widget: 'w-fano', click: '[data-cell="7"]', verify: goalState('met') },
      { widget: 'w-jordan', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-jordan', click: '.ps-ask .mv-choice >> nth=2', verify: proofStep(true, 2) },
      { widget: 'w-tree', click: '[data-cell="1"]' },
      { widget: 'w-tree', click: '[data-cell="3"]' },
      { widget: 'w-tree', click: '[data-cell="7"]', verify: goalState('met') },
    ],
    outcomes: ['goal w-puzzle#1 met', 'goal w-blocks#1 met', 'goal w-fano#1 met', 'prediction w-jordan#2 correct', 'goal w-tree#1 met'],
    quiz: 'pg-actions',
  },
  {
    // Thermodynamics and heat. The figure module js/figures/heat-charts.mjs: a cycle, Carnot's engine, van der Waals' curve, a rod.
    page: 'thermodynamics.html',
    interact: [
      { widget: 'w-cycle', keys: '#w-cycle-board [data-mark=c]', press: ['ArrowDown'], verify: goalState('open') },
      { widget: 'w-cycle', keys: '#w-cycle-board [data-mark=c]', press: ['ArrowDown'], verify: goalState('met') },
      { widget: 'w-engine', keys: '#w-engine-l', press: ['ArrowRight', 'ArrowRight'], verify: goalState('met') },
      { widget: 'w-vapour', keys: '#w-vapour-p', press: Array(10).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-rod', keys: '#w-rod-a', press: ['ArrowLeft', 'ArrowLeft'], verify: goalState('met') },
      { widget: 'w-clausius', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-clausius', click: '.ps-ask .mv-choice >> nth=0', verify: proofStep(true, 2) },
    ],
    outcomes: ['goal w-cycle#1 met', 'goal w-engine#1 met', 'goal w-vapour#1 met', 'goal w-rod#1 met', 'prediction w-clausius#2 correct'],
    quiz: 'thd-energy',
  },
  {
    // Differential Galois theory. The figure module js/figures/monodromy-charts.mjs: walks around 0, a series, integrals, triangles.
    page: 'differential-galois-theory.html',
    interact: [
      { widget: 'w-loops', keys: '#w-loops-k', press: ['ArrowRight'], verify: goalState('open') },
      { widget: 'w-loops', keys: '#w-loops-b', press: ['ArrowLeft'], verify: goalState('met') },
      { widget: 'w-series', keys: '#w-series-c', press: Array(6).fill('ArrowLeft'), verify: goalState('met') },
      { widget: 'w-integral', keys: '#w-integral-board [data-mark=w]', press: ['ArrowUp'], verify: goalState('met') },
      { widget: 'w-triangle', keys: '#w-triangle-l', press: ['ArrowLeft'], verify: goalState('open') },
      { widget: 'w-triangle', keys: '#w-triangle-n', press: ['ArrowRight'], verify: goalState('met') },
      { widget: 'w-gauss', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-gauss', click: '.ps-ask .mv-choice >> nth=1', verify: proofStep(true, 2) },
    ],
    outcomes: ['goal w-loops#1 met', 'goal w-series#1 met', 'goal w-integral#1 met', 'goal w-triangle#1 met', 'prediction w-gauss#2 correct'],
    quiz: 'dgt-liouville',
  },
  {
    // Nonstandard analysis. The figure module js/figures/hyperreal-charts.mjs: a microscope, products, one piece decides, a walk.
    page: 'nonstandard-analysis.html',
    interact: [
      { widget: 'w-zoom', keys: '#w-zoom-a', press: ['ArrowRight'], verify: goalState('open') },
      { widget: 'w-zoom', keys: '#w-zoom-z', press: Array(9).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-sizes', keys: '#w-sizes-c', press: Array(4).fill('ArrowRight'), verify: goalState('open') },
      { widget: 'w-sizes', keys: '#w-sizes-q', press: ['ArrowRight'], verify: goalState('met') },
      { widget: 'w-vote', keys: '#w-vote-r', press: ['ArrowRight'], verify: goalState('met') },
      { widget: 'w-walk', keys: '#w-walk-e', press: Array(4).fill('ArrowLeft'), verify: goalState('met') },
      { widget: 'w-bolzano', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-bolzano', click: '.ps-ask .mv-choice >> nth=2', verify: proofStep(true, 2) },
    ],
    outcomes: ['goal w-zoom#1 met', 'goal w-sizes#1 met', 'goal w-vote#1 met', 'goal w-walk#1 met', 'prediction w-bolzano#2 correct'],
    quiz: 'nsa-infinitesimals',
  },
  {
    // Inequalities. The figure module js/figures/inequality-charts.mjs: means, two areas, triples, averages.
    page: 'inequalities.html',
    interact: [
      { widget: 'w-means', keys: '#w-means-b', press: ['ArrowRight'], verify: goalState('open') },
      { widget: 'w-means', keys: '#w-means-a', press: Array(2).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-young', keys: '#w-young-board [data-mark=w]', press: Array(6).fill('ArrowUp'), verify: goalState('met') },
      { widget: 'w-spread', keys: '#w-spread-board [data-mark=y]', press: Array(3).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-hardy', keys: '#w-hardy-k', press: Array(3).fill('ArrowRight'), verify: goalState('open') },
      { widget: 'w-hardy', keys: '#w-hardy-s', press: Array(8).fill('ArrowLeft'), verify: goalState('met') },
      { widget: 'w-elliott', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-elliott', click: '.ps-ask .mv-choice >> nth=1', verify: proofStep(true, 2) },
    ],
    outcomes: ['goal w-means#1 met', 'goal w-young#1 met', 'goal w-spread#1 met', 'goal w-hardy#1 met', 'prediction w-elliott#2 correct'],
    quiz: 'inq-convex',
  },
  {
    // Hardy spaces. The figure module js/figures/hardy-charts.mjs: means, zeros, an inverse, points on a radius.
    page: 'hardy-spaces.html',
    interact: [
      { widget: 'w-means', keys: '#w-means-p', press: ['ArrowRight', 'ArrowRight'], verify: goalState('open') },
      { widget: 'w-means', keys: '#w-means-a', press: ['ArrowRight'], verify: goalState('met') },
      { widget: 'w-zeros', keys: '#w-zeros-board [data-mark=u]', press: Array(2).fill('ArrowDown'), verify: goalState('met') },
      { widget: 'w-inverse', keys: '#w-inverse-board [data-mark=c]', press: Array(5).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-spread', keys: '#w-spread-q', press: Array(8).fill('ArrowLeft'), verify: goalState('met') },
      { widget: 'w-beurling', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-beurling', click: '.ps-ask .mv-choice >> nth=0', verify: proofStep(true, 2) },
    ],
    outcomes: ['goal w-means#1 met', 'goal w-zeros#1 met', 'goal w-inverse#1 met', 'goal w-spread#1 met', 'prediction w-beurling#2 correct'],
    quiz: 'hsp-means',
  },
  {
    // Seminorms. The figure module js/figures/seminorm-charts.mjs: a gauge, waves, unit balls, polars.
    page: 'topological-vector-spaces.html',
    interact: [
      { widget: 'w-gauge', keys: '#w-gauge-board [data-mark=x]', press: Array(5).fill('ArrowLeft'), verify: goalState('met') },
      { widget: 'w-waves', keys: '#w-waves-m', press: ['ArrowRight'], verify: goalState('met') },
      { widget: 'w-balls', keys: '#w-balls-p', press: Array(5).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-polar', keys: '#w-polar-u', press: Array(5).fill('ArrowLeft'), verify: goalState('met') },
      { widget: 'w-day', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-day', click: '.ps-ask .mv-choice >> nth=2', verify: proofStep(true, 2) },
    ],
    outcomes: ['goal w-gauge#1 met', 'goal w-waves#1 met', 'goal w-balls#1 met', 'goal w-polar#1 met', 'prediction w-day#2 correct'],
    quiz: 'tvs-spaces',
  },
  {
    // Distances. The figure module js/figures/distance-charts.mjs: comparison triangles, cones, thin triangles, a circle of points.
    page: 'metric-geometry.html',
    interact: [
      { widget: 'w-triangle', keys: '#w-triangle-k', press: Array(8).fill('ArrowRight'), verify: goalState('open') },
      { widget: 'w-triangle', keys: '#w-triangle-s', press: Array(2).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-cone', keys: '#w-cone-b', press: Array(3).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-thin', keys: '#w-thin-d', press: Array(4).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-net', keys: '#w-net-e', press: Array(4).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-centre', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-centre', click: '.ps-ask .mv-choice >> nth=1', verify: proofStep(true, 2) },
    ],
    outcomes: ['goal w-triangle#1 met', 'goal w-cone#1 met', 'goal w-thin#1 met', 'goal w-net#1 met', 'prediction w-centre#2 correct'],
    quiz: 'mge-length',
  },
  {
    // Numbers and chance. The figure module js/figures/integer-charts.mjs: coprime pairs, prime factors, smooth numbers, digits.
    page: 'probabilistic-number-theory.html',
    interact: [
      { widget: 'w-sight', keys: '#w-sight-v', press: Array(2).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-factors', keys: '#w-factors-k', press: ['ArrowRight'], verify: goalState('met') },
      { widget: 'w-smooth', keys: '#w-smooth-u', press: Array(13).fill('ArrowLeft'), verify: goalState('met') },
      { widget: 'w-digits', keys: '#w-digits-b', press: Array(8).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-turan', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-turan', click: '.ps-ask .mv-choice >> nth=0', verify: proofStep(true, 2) },
    ],
    outcomes: ['goal w-sight#1 met', 'goal w-factors#1 met', 'goal w-smooth#1 met', 'goal w-digits#1 met', 'prediction w-turan#2 correct'],
    quiz: 'png-chance',
  },
  {
    // Recursions. The figure module js/figures/recursion-charts.mjs: roots, the gamma function, Lyness, an additive function.
    page: 'difference-and-functional-equations.html',
    interact: [
      { widget: 'w-roots', keys: '#w-roots-q', press: Array(8).fill('ArrowLeft'), verify: goalState('met') },
      { widget: 'w-gamma', keys: '#w-gamma-c', press: Array(4).fill('ArrowLeft'), verify: goalState('met') },
      { widget: 'w-lyness', keys: '#w-lyness-a', press: Array(2).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-additive', keys: '#w-additive-v', press: ['ArrowRight'], verify: goalState('met') },
      { widget: 'w-hyers', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-hyers', click: '.ps-ask .mv-choice >> nth=2', verify: proofStep(true, 2) },
    ],
    outcomes: ['goal w-roots#1 met', 'goal w-gamma#1 met', 'goal w-lyness#1 met', 'goal w-additive#1 met', 'prediction w-hyers#2 correct'],
    quiz: 'dfe-sums',
  },
  {
    // Topology. The figure module js/figures/sequence-charts.mjs: pages, circle bundles, loop spaces, the Adams sequence.
    page: 'spectral-sequences.html',
    interact: [
      { widget: 'w-pages', keys: '#w-pages-a', press: ['ArrowRight', 'ArrowRight'], verify: goalState('open') },
      { widget: 'w-pages', keys: '#w-pages-r', press: Array(3).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-stairs', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-stairs', click: '.ps-ask .mv-choice >> nth=1', verify: proofStep(true, 2) },
      { widget: 'w-bundle', keys: '#w-bundle-k', press: ['ArrowLeft'], verify: goalState('met') },
      { widget: 'w-loops', keys: '#w-loops-q', press: ['ArrowRight'], verify: goalState('met') },
      { widget: 'w-adams', keys: '#w-adams-t', press: Array(4).fill('ArrowRight'), verify: goalState('met') },
    ],
    outcomes: ['goal w-pages#1 met', 'prediction w-stairs#2 correct', 'goal w-bundle#1 met', 'goal w-loops#1 met', 'goal w-adams#1 met'],
    quiz: 'ssq-pages',
  },
  {
    // Algebra. The figure module js/figures/ring-charts.mjs: squares of matrices, blocks, the Weyl algebra, words.
    page: 'noncommutative-rings.html',
    interact: [
      { widget: 'w-square', keys: '#w-square-i', press: Array(4).fill('ArrowLeft'), verify: goalState('met') },
      { widget: 'w-blocks', keys: '#w-blocks-a', press: Array(4).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-swap', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-swap', click: '.ps-ask .mv-choice >> nth=0', verify: proofStep(true, 2) },
      { widget: 'w-weyl', keys: '#w-weyl-m', press: ['ArrowRight', 'ArrowRight'], verify: goalState('met') },
      { widget: 'w-words', keys: '#w-words-g', press: ['ArrowRight', 'ArrowRight'], verify: goalState('met') },
    ],
    outcomes: ['goal w-square#1 met', 'goal w-blocks#1 met', 'prediction w-swap#2 correct', 'goal w-weyl#1 met', 'goal w-words#1 met'],
    quiz: 'ncr-one-side',
  },
  {
    // Analysis. The figure module js/figures/limit-charts.mjs: a divergent series, two hills, a spiral, a boundary layer.
    page: 'asymptotic-methods.html',
    interact: [
      { widget: 'w-series', keys: '#w-series-x', press: Array(8).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-tail', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-tail', click: '.ps-ask .mv-choice >> nth=1', verify: proofStep(true, 2) },
      { widget: 'w-hills', keys: '#w-hills-a', press: Array(8).fill('ArrowLeft'), verify: goalState('met') },
      { widget: 'w-phase', keys: '#w-phase-c', press: Array(5).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-layer', keys: '#w-layer-b', press: ['ArrowLeft'], verify: goalState('met') },
    ],
    outcomes: ['goal w-series#1 met', 'prediction w-tail#2 correct', 'goal w-hills#1 met', 'goal w-phase#1 met', 'goal w-layer#1 met'],
    quiz: 'asy-compare',
  },
  {
    // Number theory. The figure module js/figures/orbit-charts.mjs: finite orbits, a clock, canonical heights, odd and even.
    page: 'arithmetic-dynamics.html',
    interact: [
      { widget: 'w-points', keys: '#w-points-a', press: ['ArrowLeft'], verify: goalState('met') },
      { widget: 'w-clock', keys: '#w-clock-c', press: Array(7).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-jumps', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-jumps', click: '.ps-ask .mv-choice >> nth=2', verify: proofStep(true, 2) },
      { widget: 'w-height', keys: '#w-height-q', press: Array(2).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-bits', keys: '#w-bits-x', press: Array(8).fill('ArrowRight'), verify: goalState('met') },
    ],
    outcomes: ['goal w-points#1 met', 'goal w-clock#1 met', 'prediction w-jumps#2 correct', 'goal w-height#1 met', 'goal w-bits#1 met'],
    quiz: 'ady-orbits',
  },
  {
    // Probability. The figure module js/figures/life-charts.mjs: hazards, Kaplan and Meier, Cox, a group with frail persons.
    page: 'survival-analysis.html',
    interact: [
      { widget: 'w-hazard', keys: '#w-hazard-k', press: Array(2).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-steps', keys: '#w-steps-i', press: Array(6).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-partial', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-partial', click: '.ps-ask .mv-choice >> nth=1', verify: proofStep(true, 2) },
      { widget: 'w-cox', keys: '#w-cox-b', press: Array(13).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-mix', keys: '#w-mix-f', press: Array(5).fill('ArrowRight'), verify: goalState('met') },
    ],
    outcomes: ['goal w-hazard#1 met', 'goal w-steps#1 met', 'prediction w-partial#2 correct', 'goal w-cox#1 met', 'goal w-mix#1 met'],
    quiz: 'sv-hazard',
  },
  {
    // Probability. The figure module js/figures/risk-charts.mjs: risk curves, the region of risks, a pull to 0, a sequential test.
    page: 'statistical-decision-theory.html',
    interact: [
      { widget: 'w-coin', keys: '#w-coin-a', press: Array(2).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-rules', keys: '#w-rules-w', press: Array(6).fill('ArrowLeft'), verify: goalState('met') },
      { widget: 'w-constant', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-constant', click: '.ps-ask .mv-choice >> nth=0', verify: proofStep(true, 2) },
      { widget: 'w-shrink', keys: '#w-shrink-c', press: Array(2).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-stop', keys: '#w-stop-u', press: Array(4).fill('ArrowRight'), verify: goalState('open') },
      { widget: 'w-stop', keys: '#w-stop-l', press: Array(4).fill('ArrowRight'), verify: goalState('met') },
    ],
    outcomes: ['goal w-coin#1 met', 'goal w-rules#1 met', 'prediction w-constant#2 correct', 'goal w-shrink#1 met', 'goal w-stop#1 met'],
    quiz: 'dec-risk',
  },
  {
    // Analysis. The figure module js/figures/haar-charts.mjs: dx/x, left and right translates, a transform, borders of sets.
    page: 'locally-compact-groups.html',
    interact: [
      { widget: 'w-scale', keys: '[data-mark="q"]', press: Array(4).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-affine', keys: '#w-affine-s', press: Array(4).fill('ArrowLeft'), verify: goalState('met') },
      { widget: 'w-finite', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-finite', click: '.ps-ask .mv-choice >> nth=2', verify: proofStep(true, 2) },
      { widget: 'w-dual', keys: '#w-dual-d', press: Array(3).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-border', keys: '#w-border-n', press: Array(3).fill('ArrowRight'), verify: goalState('met') },
    ],
    outcomes: ['goal w-scale#1 met', 'goal w-affine#1 met', 'prediction w-finite#2 correct', 'goal w-dual#1 met', 'goal w-border#1 met'],
    quiz: 'ha-groups',
  },
  {
    // Algebra. The figure module js/figures/table-charts.mjs: laws of a table, a congruence, three lattices, two-input functions.
    page: 'universal-algebra.html',
    interact: [
      { widget: 'w-law', keys: '#w-law-a', press: ['ArrowRight'] },
      { widget: 'w-law', keys: '#w-law-b', press: ['ArrowRight', 'ArrowRight'], verify: goalState('met') },
      { widget: 'w-glue', keys: '[data-mark="v"]', press: ['ArrowLeft'], verify: goalState('met') },
      { widget: 'w-birkhoff', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-birkhoff', click: '.ps-ask .mv-choice >> nth=1', verify: proofStep(true, 2) },
      { widget: 'w-triple', keys: '#w-triple-l', press: ['ArrowRight'], verify: goalState('met') },
      { widget: 'w-gate', keys: '#w-gate-f', press: ['ArrowLeft'] },
      { widget: 'w-gate', keys: '#w-gate-g', press: Array(7).fill('ArrowLeft'), verify: goalState('met') },
    ],
    outcomes: ['goal w-law#1 met', 'goal w-glue#1 met', 'prediction w-birkhoff#2 correct', 'goal w-triple#1 met', 'goal w-gate#1 met'],
    quiz: 'ua-algebras',
  },
  {
    // Analysis. The figure module js/figures/shift-charts.mjs: walks on a graph, words, binary digits, cellular automata.
    page: 'symbolic-dynamics.html',
    interact: [
      { widget: 'w-graph', keys: '#w-graph-d', press: ['ArrowLeft'] },
      { widget: 'w-graph', keys: '#w-graph-c', press: ['ArrowRight'], verify: goalState('met') },
      { widget: 'w-word', keys: '#w-word-s', press: ['ArrowRight'] },
      { widget: 'w-word', keys: '#w-word-n', press: ['ArrowRight', 'ArrowRight'], verify: goalState('met') },
      { widget: 'w-morse', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-morse', click: '.ps-ask .mv-choice >> nth=0', verify: proofStep(true, 2) },
      { widget: 'w-code', keys: '[data-mark="x"]', press: ['ArrowLeft'] },
      { widget: 'w-code', keys: '#w-code-m', press: ['ArrowRight', 'ArrowRight'], verify: goalState('met') },
      { widget: 'w-rule', keys: '#w-rule-r', press: Array(25).fill('ArrowLeft'), verify: goalState('met') },
    ],
    outcomes: ['goal w-graph#1 met', 'goal w-word#1 met', 'prediction w-morse#2 correct', 'goal w-code#1 met', 'goal w-rule#1 met'],
    quiz: 'sd-shifts',
  },
  {
    // Algebra. The figure module js/figures/borel-charts.mjs: kept lines, orbits of a torus, two flags, two roots.
    page: 'linear-algebraic-groups.html',
    interact: [
      { widget: 'w-matrix', keys: '[data-mark="u"]', press: ['ArrowDown'] },
      { widget: 'w-matrix', keys: '[data-mark="v"]', press: ['ArrowRight', 'ArrowLeft'] },
      { widget: 'w-matrix', keys: '[data-mark="u"]', press: ['ArrowLeft', 'ArrowRight'] },
      { widget: 'w-matrix', keys: '[data-mark="v"]', press: ['ArrowUp', 'ArrowDown'], verify: goalState('met') },
      { widget: 'w-orbit', keys: '#w-orbit-a', press: ['ArrowLeft'], verify: goalState('met') },
      { widget: 'w-gauss', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-gauss', click: '.ps-ask .mv-choice >> nth=1', verify: proofStep(true, 2) },
      { widget: 'w-flags', keys: '[data-mark="q"]', press: Array(3).fill('ArrowDown') },
      { widget: 'w-flags', keys: '[data-mark="r"]', press: ['ArrowDown'], verify: goalState('met') },
      { widget: 'w-roots', keys: '[data-mark="b"]', press: ['ArrowDown', 'ArrowRight'], verify: goalState('met') },
    ],
    outcomes: ['goal w-matrix#1 met', 'goal w-orbit#1 met', 'prediction w-gauss#2 correct', 'goal w-flags#1 met', 'goal w-roots#1 met'],
    quiz: 'lag-groups',
  },
  {
    // Combinatorics. The figure module js/figures/point-charts.mjs: Sylvester–Gallai, convex quadrilaterals, unit distances, seven colours.
    page: 'discrete-geometry.html',
    interact: [
      { widget: 'w-lines', keys: '[data-mark="p1"]', press: [...Array(3).fill('ArrowRight'), ...Array(2).fill('ArrowDown')] },
      { widget: 'w-lines', keys: '[data-mark="p2"]', press: ['ArrowRight', 'ArrowDown'] },
      { widget: 'w-lines', keys: '[data-mark="p3"]', press: ['ArrowLeft', 'ArrowLeft', 'ArrowDown'] },
      { widget: 'w-lines', keys: '[data-mark="p4"]', press: ['ArrowLeft', 'ArrowUp'] },
      { widget: 'w-lines', keys: '[data-mark="p5"]', press: ['ArrowLeft', ...Array(4).fill('ArrowUp')] },
      { widget: 'w-lines', keys: '[data-mark="p6"]', press: [...Array(3).fill('ArrowRight'), ...Array(2).fill('ArrowUp')], verify: goalState('met') },
      { widget: 'w-kelly', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-kelly', click: '.ps-ask .mv-choice >> nth=2', verify: proofStep(true, 2) },
      { widget: 'w-convex', keys: '[data-mark="p4"]', press: [...Array(3).fill('ArrowRight'), ...Array(5).fill('ArrowDown')] },
      { widget: 'w-convex', keys: '[data-mark="p5"]', press: Array(3).fill('ArrowDown'), verify: goalState('met') },
      { widget: 'w-unit', keys: '[data-mark="p1"]', press: ['ArrowRight'] },
      { widget: 'w-plane', keys: '#w-plane-d', press: Array(8).fill('ArrowRight'), verify: goalState('met') },
    ],
    outcomes: ['goal w-lines#1 met', 'prediction w-kelly#2 correct', 'goal w-convex#1 met', 'goal w-plane#1 met'],
    quiz: 'dg-lines',
  },
  {
    // Number theory. The figure module js/figures/lattice-charts.mjs: two vectors of a lattice, Minkowski's theorem, disc packings, a lattice in motion.
    page: 'geometry-of-numbers.html',
    interact: [
      { widget: 'w-basis', keys: '[data-mark="u"]', press: ['ArrowLeft'] },
      { widget: 'w-basis', keys: '[data-mark="v"]', press: ['ArrowUp'], verify: goalState('met') },
      { widget: 'w-body', keys: '#w-body-a', press: Array(7).fill('ArrowLeft') },
      { widget: 'w-body', keys: '#w-body-b', press: Array(3).fill('ArrowRight') },
      { widget: 'w-body', keys: '#w-body-d', press: Array(5).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-squares', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-squares', click: '.ps-ask .mv-choice >> nth=1', verify: proofStep(true, 2) },
      { widget: 'w-pack', keys: '[data-mark="z"]', press: [...Array(4).fill('ArrowRight'), ...Array(7).fill('ArrowDown')], verify: goalState('met') },
      { widget: 'w-flow', keys: '#w-flow-k', press: ['ArrowRight', 'ArrowRight'] },
      { widget: 'w-flow', keys: '#w-flow-t', press: Array(67).fill('ArrowRight'), verify: goalState('met') },
    ],
    outcomes: ['goal w-basis#1 met', 'goal w-body#1 met', 'prediction w-squares#2 correct', 'goal w-pack#1 met', 'goal w-flow#1 met'],
    quiz: 'gn-lattice',
  },
  {
    // Geometry and topology. The figure module js/figures/torus-charts.mjs: orbits of a rotation, Hofstadter's butterfly, the distance formula, Weyl's law.
    page: 'noncommutative-geometry.html',
    interact: [
      { widget: 'w-orbit', keys: '#w-orbit-w', press: ['ArrowLeft'], verify: goalState('met') },
      { widget: 'w-butterfly', keys: '[data-mark="at"]', press: Array(11).fill('ArrowDown'), verify: goalState('met') },
      { widget: 'w-trace', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-trace', click: '.ps-ask .mv-choice >> nth=2', verify: proofStep(true, 2) },
      { widget: 'w-slope', keys: '[data-mark="f1"]', press: ['ArrowUp'] },
      { widget: 'w-slope', keys: '[data-mark="f3"]', press: ['ArrowUp'] },
      { widget: 'w-slope', keys: '[data-mark="f2"]', press: Array(2).fill('ArrowUp'), verify: goalState('met') },
      { widget: 'w-hear', keys: '#w-hear-a', press: Array(2).fill('ArrowRight') },
      { widget: 'w-hear', keys: '#w-hear-b', press: Array(4).fill('ArrowRight') },
      { widget: 'w-hear', keys: '#w-hear-r', press: Array(12).fill('ArrowRight'), verify: goalState('met') },
    ],
    outcomes: ['goal w-orbit#1 met', 'goal w-butterfly#1 met', 'prediction w-trace#2 correct', 'goal w-slope#1 met', 'goal w-hear#1 met'],
    quiz: 'ncg-algebras',
  },
  {
    // Algebra. The figure module js/figures/quiver-charts.mjs: bars of a chain, the Tits form, an Auslander-Reiten quiver, four lines.
    page: 'quiver-representations.html',
    interact: [
      { widget: 'w-bars', keys: '#w-bars-r', press: ['ArrowRight'] },
      { widget: 'w-bars', keys: '#w-bars-s', press: ['ArrowRight'] },
      { widget: 'w-bars', keys: '#w-bars-c', press: ['ArrowRight'], verify: goalState('met') },
      { widget: 'w-form', keys: '#w-form-m', press: ['ArrowRight'] },
      { widget: 'w-form', keys: '[data-mark="d"]', press: ['ArrowUp'], verify: goalState('met') },
      { widget: 'w-count', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-count', click: '.ps-ask .mv-choice >> nth=0', verify: proofStep(true, 2) },
      { widget: 'w-knit', keys: '[data-mark="N"]', press: ['ArrowUp'], verify: goalState('met') },
      { widget: 'w-lines', keys: '#w-lines-t', press: Array(6).fill('ArrowLeft'), verify: goalState('met') },
    ],
    outcomes: ['goal w-bars#1 met', 'goal w-form#1 met', 'prediction w-count#2 correct', 'goal w-knit#1 met', 'goal w-lines#1 met'],
    quiz: 'qr-quivers',
  },
  {
    // Higher categories. The figure module js/figures/operad-charts.mjs: grafting, the pentagon of trees, two little discs, partner operads.
    page: 'operads.html',
    interact: [
      { widget: 'w-graft', keys: '#w-graft-m', press: Array(2).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-pentagon', keys: '[data-mark="at"]', press: [...Array(14).fill('ArrowDown'), ...Array(8).fill('ArrowRight')], verify: goalState('met') },
      { widget: 'w-tiles', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-tiles', click: '.ps-ask .mv-choice >> nth=1', verify: proofStep(true, 2) },
      { widget: 'w-swap', keys: '[data-mark="two"]', press: [...Array(6).fill('ArrowUp'), ...Array(4).fill('ArrowLeft'), ...Array(4).fill('ArrowUp'), ...Array(12).fill('ArrowLeft'), ...Array(4).fill('ArrowDown'), ...Array(4).fill('ArrowLeft'), ...Array(6).fill('ArrowDown')], verify: goalState('met') },
      { widget: 'w-mirror', keys: '#w-mirror-q', press: ['ArrowLeft'], verify: goalState('met') },
    ],
    outcomes: ['goal w-graft#1 met', 'goal w-pentagon#1 met', 'prediction w-tiles#2 correct', 'goal w-swap#1 met', 'goal w-mirror#1 met'],
    quiz: 'opd-operations',
  },
  {
    // Geometry and topology. The figure module js/figures/germ-charts.mjs: levels, a Newton polygon, a ball in a landscape, light in a cup, monodromy.
    page: 'singularity-theory.html',
    interact: [
      { widget: 'w-morse', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-morse', click: '.ps-ask .mv-choice >> nth=1', verify: proofStep(true, 2) },
      { widget: 'w-split', keys: '#w-split-e', press: Array(4).fill('ArrowRight') },
      { widget: 'w-split', keys: '#w-split-t', press: Array(8).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-newton', keys: '#w-newton-m', press: Array(2).fill('ArrowLeft') },
      { widget: 'w-newton', keys: '#w-newton-n', press: ['ArrowRight'] },
      { widget: 'w-newton', keys: '[data-mark="pq"]', press: Array(3).fill('ArrowLeft'), verify: goalState('met') },
      { widget: 'w-valley', keys: '#w-valley-b', press: Array(10).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-cup', keys: '[data-mark="P"]', press: Array(15).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-turn', keys: '#w-turn-s', press: Array(12).fill('ArrowRight'), verify: goalState('met') },
    ],
    outcomes: ['prediction w-morse#2 correct', 'goal w-split#1 met', 'goal w-newton#1 met', 'goal w-valley#1 met', 'goal w-cup#1 met', 'goal w-turn#1 met'],
    quiz: 'sgt-germs',
  },
  {
    // Mathematical physics. The figure module js/figures/solid-charts.mjs: strain, the stress on a cut, buckling, a hole in a plate, a balloon.
    page: 'elasticity.html',
    interact: [
      { widget: 'w-strain', keys: '#w-strain-b', press: Array(4).fill('ArrowLeft'), verify: goalState('met') },
      { widget: 'w-cut', keys: '#w-cut-w', press: ['ArrowRight'] },
      { widget: 'w-cut', keys: '#w-cut-s', press: Array(6).fill('ArrowLeft'), verify: goalState('met') },
      { widget: 'w-korn', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-korn', click: '.ps-ask .mv-choice >> nth=0', verify: proofStep(true, 2) },
      { widget: 'w-column', keys: '#w-column-p', press: Array(6).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-hole', keys: '#w-hole-h', press: Array(4).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-balloon', keys: '#w-balloon-l', press: Array(16).fill('ArrowLeft'), verify: goalState('met') },
    ],
    outcomes: ['goal w-strain#1 met', 'goal w-cut#1 met', 'prediction w-korn#2 correct', 'goal w-column#1 met', 'goal w-hole#1 met', 'goal w-balloon#1 met'],
    quiz: 'els-strain',
  },
  {
    // Algebraic geometry. The figure module js/figures/real-charts.mjs: Sturm's chain, the roots of a cubic, bounds by squares, ovals of a quartic.
    page: 'real-algebraic-geometry.html',
    interact: [
      { widget: 'w-sturm', keys: '#w-sturm-b', press: Array(3).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-cusp', keys: '#w-cusp-p', press: Array(4).fill('ArrowLeft'), verify: goalState('met') },
      { widget: 'w-motzkin', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-motzkin', click: '.ps-ask .mv-choice >> nth=2', verify: proofStep(true, 2) },
      { widget: 'w-bound', keys: '#w-bound-t', press: Array(4).fill('ArrowRight') },
      { widget: 'w-bound', keys: '#w-bound-m', press: Array(12).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-ovals', keys: '#w-ovals-e', press: Array(6).fill('ArrowLeft'), verify: goalState('met') },
    ],
    outcomes: ['goal w-sturm#1 met', 'goal w-cusp#1 met', 'prediction w-motzkin#2 correct', 'goal w-bound#1 met', 'goal w-ovals#1 met'],
    quiz: 'rag-roots',
  },
  {
    // Analysis. The figure module js/figures/julia-charts.mjs: an orbit near a fixed point, the Mandelbrot set beside a filled Julia set, Newton's method.
    page: 'complex-dynamics.html',
    interact: [
      { widget: 'w-spiral', keys: '#w-spiral-d', press: Array(3).fill('ArrowLeft'), verify: goalState('met') },
      { widget: 'w-crit', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-crit', click: '.ps-ask .mv-choice >> nth=1', verify: proofStep(true, 2) },
      { widget: 'w-pair', keys: '#w-pair-p', press: Array(8).fill('ArrowRight') },
      { widget: 'w-pair', keys: '#w-pair-q', press: Array(5).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-newton', keys: '#w-newton-x', press: Array(2).fill('ArrowLeft') },
      { widget: 'w-newton', keys: '#w-newton-y', press: Array(2).fill('ArrowRight'), verify: goalState('met') },
    ],
    outcomes: ['goal w-spiral#1 met', 'prediction w-crit#2 correct', 'goal w-pair#1 met', 'goal w-newton#1 met'],
    quiz: 'cd-orbits',
  },
  {
    // Probability & statistics. The figure modules js/figures/regression-charts.mjs and weigh-cells.mjs: a line through data, a lever, three groups, shrinking, a weighing plan.
    page: 'linear-models.html',
    interact: [
      { widget: 'w-line', keys: '#w-line-b', press: Array(2).fill('ArrowRight') },
      { widget: 'w-line', keys: '#w-line-a', press: Array(2).fill('ArrowLeft'), verify: goalState('met') },
      { widget: 'w-short', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-short', click: '.ps-ask .mv-choice >> nth=0', verify: proofStep(true, 2) },
      { widget: 'w-lever', keys: '#w-lever-z', press: Array(7).fill('ArrowLeft') },
      { widget: 'w-lever', keys: '#w-lever-u', press: Array(6).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-groups', keys: '#w-groups-m', press: Array(4).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-shrink', keys: '#w-shrink-l', press: Array(4).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-plan', keys: '#w-plan-board [data-cell="10"]', press: ['ArrowRight', 'Enter', 'ArrowDown', 'ArrowRight', 'Enter', 'ArrowDown', 'ArrowLeft', 'ArrowLeft', 'Enter', 'ArrowDown', 'Enter', 'ArrowRight', 'Enter', 'ArrowRight', 'Enter'], verify: goalState('met') },
    ],
    outcomes: ['goal w-line#1 met', 'prediction w-short#2 correct', 'goal w-lever#1 met', 'goal w-groups#1 met', 'goal w-shrink#1 met', 'goal w-plan#1 met'],
    quiz: 'lm-model',
  },
  {
    // Mathematical physics. The figure module js/figures/field-charts.mjs: flux out of a loop, polarised light, a moving observer, a pushed charge.
    page: 'electromagnetism.html',
    interact: [
      { widget: 'w-loop', keys: '#w-loop-r', press: ['ArrowRight'] },
      { widget: 'w-loop', keys: '#w-loop-c', press: Array(2).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-current', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-current', click: '.ps-ask .mv-choice >> nth=1', verify: proofStep(true, 2) },
      { widget: 'w-polar', keys: '#w-polar-d', press: Array(3).fill('ArrowRight') },
      { widget: 'w-polar', keys: '#w-polar-a', press: Array(2).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-observer', keys: '#w-observer-v', press: Array(10).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-news', keys: '#w-news-t', press: Array(2).fill('ArrowRight'), verify: goalState('met') },
    ],
    outcomes: ['goal w-loop#1 met', 'prediction w-current#2 correct', 'goal w-polar#1 met', 'goal w-observer#1 met', 'goal w-news#1 met'],
    quiz: 'em-fields',
  },
  {
    // Analysis. The figure modules js/figures/transform-charts.mjs and shadow-cells.mjs: a damped area, shadows of nine cells, steps for an integral equation, an error.
    page: 'integral-transforms.html',
    interact: [
      { widget: 'w-laplace', keys: '#w-laplace-s', press: ['ArrowLeft'], verify: goalState('met') },
      { widget: 'w-shadow', keys: '#w-shadow-board [data-cell="10"]', press: ['ArrowRight', 'Enter', 'ArrowDown', 'Enter', 'ArrowRight', 'Enter'], verify: goalState('met') },
      { widget: 'w-memory', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-memory', click: '.ps-ask .mv-choice >> nth=2', verify: proofStep(true, 2) },
      { widget: 'w-steps', keys: '#w-steps-n', press: Array(3).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-ripple', keys: '#w-ripple-w', press: Array(15).fill('ArrowRight') },
      { widget: 'w-ripple', keys: '#w-ripple-e', press: Array(2).fill('ArrowRight'), verify: goalState('met') },
    ],
    outcomes: ['goal w-laplace#1 met', 'goal w-shadow#1 met', 'prediction w-memory#2 correct', 'goal w-steps#1 met', 'goal w-ripple#1 met'],
    quiz: 'kr-kernel',
  },
  {
    // Analysis. The figure modules js/figures/function-charts.mjs and hyper-cells.mjs: Gamma, Legendre, a rule with two nodes, a multipole series, Bessel, Gauss's series.
    page: 'special-functions.html',
    interact: [
      { widget: 'w-gamma', keys: '#w-gamma-s', press: Array(2).fill('ArrowLeft'), verify: goalState('met') },
      { widget: 'w-product', keys: '#w-product-m', press: Array(3).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-zeros', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-zeros', click: '.ps-ask .mv-choice >> nth=1', verify: proofStep(true, 2) },
      { widget: 'w-nodes', keys: '#w-nodes-board [data-mark=b]', press: Array(6).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-multipole', keys: '#w-multipole-l', press: Array(4).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-bessel', keys: '#w-bessel-board [data-mark=x]', press: ['PageUp', ...Array(8).fill('ArrowRight')], verify: goalState('met') },
      { widget: 'w-hyper', click: '[data-cell="13"]' },
      { widget: 'w-hyper', click: '[data-cell="33"]', verify: goalState('met') },
    ],
    outcomes: ['goal w-gamma#1 met', 'goal w-product#1 met', 'prediction w-zeros#2 correct', 'goal w-nodes#1 met', 'goal w-multipole#1 met', 'goal w-bessel#1 met', 'goal w-hyper#1 met'],
    quiz: 'sf-gamma',
  },
  {
    // Analysis. The figure modules js/figures/ode-charts.mjs and series-cells.mjs: a slope field, Picard steps, resonance, a string, Hermite's equation.
    page: 'ordinary-differential-equations.html',
    interact: [
      { widget: 'w-slope', keys: '#w-slope-board [data-mark=p]', press: Array(10).fill('ArrowUp'), verify: goalState('met') },
      { widget: 'w-wait', keys: '#w-wait-board [data-mark=c]', press: ['PageUp'], verify: goalState('met') },
      { widget: 'w-iterate', keys: '#w-iterate-n', press: Array(4).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-contract', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-contract', click: '.ps-ask .mv-choice >> nth=0', verify: proofStep(true, 2) },
      { widget: 'w-resonance', keys: '#w-resonance-g', press: Array(4).fill('ArrowLeft') },
      { widget: 'w-resonance', keys: '#w-resonance-board [data-mark=w]', press: ['PageUp'], verify: goalState('met') },
      { widget: 'w-shoot', keys: '#w-shoot-l', press: Array(16).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-series', click: '[data-cell="14"]', verify: goalState('met') },
    ],
    outcomes: ['goal w-slope#1 met', 'goal w-wait#1 met', 'goal w-iterate#1 met', 'prediction w-contract#2 correct', 'goal w-resonance#1 met', 'goal w-shoot#1 met', 'goal w-series#1 met'],
    quiz: 'ode-fields',
  },
  {
    // Algebraic geometry. The figure modules js/figures/root-charts.mjs and digit-cells.mjs: digits, roots of 2, powers, ramification.
    page: 'perfectoid-spaces.html',
    interact: [
      { widget: 'w-sum', click: '[data-cell="20"]' },
      { widget: 'w-sum', keys: '#w-sum-board [data-cell="21"]', press: ['Enter', 'Enter', 'ArrowRight', 'ArrowRight', 'Enter', 'ArrowRight', 'Enter'] },
      { widget: 'w-sum', keys: '#w-sum-board [data-cell="11"]', press: ['Enter', 'Enter', 'ArrowRight', 'Enter', 'ArrowRight', 'ArrowRight', 'Enter'], verify: goalState('met') },
      { widget: 'w-values', keys: '#w-values-n', press: ['ArrowRight'] },
      { widget: 'w-values', keys: '#w-values-board [data-mark=x]', press: ['ArrowRight'], verify: goalState('met') },
      { widget: 'w-powers', keys: '#w-powers-board [data-cell="10"]', press: [...Array(4).fill('Enter'), 'ArrowRight', 'Enter'], verify: goalState('met') },
      { widget: 'w-limit', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-limit', click: '.ps-ask .mv-choice >> nth=1', verify: proofStep(true, 2) },
      { widget: 'w-different', keys: '#w-different-board [data-mark=n]', press: Array(4).fill('ArrowRight'), verify: goalState('met') },
    ],
    outcomes: ['goal w-sum#1 met', 'goal w-values#1 met', 'goal w-powers#1 met', 'prediction w-limit#2 correct', 'goal w-different#1 met'],
    quiz: 'pf-digits',
  },
  {
    // Mathematical physics. The figure modules js/figures/conformal-charts.mjs and kac-cells.mjs: a cylinder, four points, a ring, minimal models.
    page: 'conformal-field-theory.html',
    interact: [
      { widget: 'w-ring', keys: '#w-ring-l', press: ['ArrowRight'] },
      { widget: 'w-ring', keys: '#w-ring-board [data-mark=u]', press: ['PageUp', 'PageUp', ...Array(4).fill('ArrowRight')], verify: goalState('met') },
      { widget: 'w-cross', keys: '#w-cross-board [data-mark=z]', press: ['PageDown', 'PageDown'], verify: goalState('met') },
      { widget: 'w-casimir', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-casimir', click: '.ps-ask .mv-choice >> nth=1', verify: proofStep(true, 2) },
      { widget: 'w-levels', keys: '#w-levels-board [data-mark=l]', press: ['PageUp', 'PageUp', ...Array(2).fill('ArrowRight')], verify: goalState('met') },
      { widget: 'w-weights', click: '[data-cell="103"]' },
      { widget: 'w-weights', keys: '#w-weights-board [data-cell="11"]', press: ['ArrowRight', 'Enter'], verify: goalState('met') },
      { widget: 'w-product', click: '[data-cell="14"]' },
      { widget: 'w-product', click: '[data-cell="31"]', verify: goalState('met') },
    ],
    outcomes: ['goal w-ring#1 met', 'goal w-cross#1 met', 'prediction w-casimir#2 correct', 'goal w-levels#1 met', 'goal w-weights#1 met', 'goal w-product#1 met'],
    quiz: 'cft-critical',
  },
  {
    // Probability. The figure modules js/figures/noise-charts.mjs and growth-cells.mjs: white noise, waves, variances, a growing surface.
    page: 'stochastic-pdes.html',
    interact: [
      { widget: 'w-average', keys: '#w-average-m', press: ['ArrowRight', 'ArrowRight'], verify: goalState('met') },
      { widget: 'w-average', keys: '#w-average-board [data-mark=w]', press: ['ArrowLeft'] },
      { widget: 'w-sum', keys: '#w-sum-board [data-mark=x]', press: ['PageUp', 'PageUp'] },
      { widget: 'w-sum', keys: '#w-sum-n', press: Array(8).fill('ArrowRight'), verify: goalState('met') },
      { widget: 'w-variance', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-variance', click: '.ps-ask .mv-choice >> nth=2', verify: proofStep(true, 2) },
      { widget: 'w-dims', keys: '#w-dims-board [data-mark=n]', press: ['ArrowLeft'], verify: goalState('met') },
      { widget: 'w-growth', click: '[data-cell="5"]' },
      { widget: 'w-growth', keys: '#w-growth-board [data-cell="4"]', press: ['Enter', 'ArrowRight', 'Enter'] },
      ...[5, 3, 4, 7, 6, 5].map((k) => ({ widget: 'w-growth', click: `[data-cell="${k}"]` })),
    ],
    outcomes: ['goal w-average#1 met', 'goal w-sum#1 met', 'prediction w-variance#2 correct', 'goal w-dims#1 met', 'goal w-growth#1 met'],
    quiz: 'spde-noise',
  },
  {
    // Geometry. The figure module js/figures/teich-charts.mjs: shapes of a torus, the least stretching, lengths under a twist.
    page: 'teichmueller-theory.html',
    interact: [
      { widget: 'w-torus', keys: '#w-torus-board [data-mark=tau]', press: ['PageUp', ...Array(4).fill('ArrowRight'), ...Array(4).fill('ArrowDown')], verify: goalState('met') },
      { widget: 'w-stretch', keys: '#w-stretch-board [data-mark=tau]', press: [...Array(5).fill('ArrowRight'), ...Array(5).fill('ArrowDown')], verify: goalState('met') },
      { widget: 'w-grotzsch', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-grotzsch', click: '.ps-ask .mv-choice >> nth=1', verify: proofStep(true, 2) },
      { widget: 'w-twist', keys: '#w-twist-board [data-mark=t]', press: ['PageDown', 'PageDown', 'PageDown'], verify: goalState('met') },
    ],
    outcomes: ['goal w-torus#1 met', 'goal w-stretch#1 met', 'prediction w-grotzsch#2 correct', 'goal w-twist#1 met'],
    quiz: 'tt-tori',
  },
  {
    // Analysis. The figure module js/figures/approx-curves.mjs: Bernstein polynomials, Runge's function, good nodes, the best line.
    page: 'approximation-theory.html',
    interact: [
      { widget: 'w-bernstein', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-bernstein', click: '.ps-ask .mv-choice >> nth=1', verify: proofStep(true, 2) },
      { widget: 'w-coins', keys: '#w-coins-n', press: ['PageUp', 'PageUp', 'PageUp', 'PageUp', 'PageUp', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight'], verify: goalState('met') },
      { widget: 'w-interpolate', keys: '#w-interpolate-t', press: ['End'] },
      { widget: 'w-interpolate', keys: '#w-interpolate-t', press: ['Home'] },
      { widget: 'w-interpolate', keys: '#w-interpolate-n', press: ['ArrowLeft', 'ArrowLeft', 'ArrowLeft'], verify: goalState('met') },
      { widget: 'w-nodes', keys: '#w-nodes-board [data-mark=z0]', press: ['PageDown', 'PageDown', ...Array(7).fill('ArrowLeft')] },
      { widget: 'w-nodes', keys: '#w-nodes-board [data-mark=z2]', press: ['PageUp', 'PageUp', ...Array(7).fill('ArrowRight')], verify: goalState('met') },
      { widget: 'w-minimal', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-line', keys: '#w-line-board [data-mark=b]', press: Array(8).fill('ArrowUp'), verify: goalState('met') },
    ],
    outcomes: ['prediction w-bernstein#2 correct', 'goal w-coins#1 met', 'goal w-interpolate#1 met', 'goal w-nodes#1 met', 'goal w-line#1 met'],
    quiz: 'ap-weierstrass',
  },
  {
    // Probability. The figure modules js/figures/extreme-cells.mjs and extreme-curves.mjs: records, maxima, shapes, floods, clusters.
    page: 'extreme-value-theory.html',
    interact: [
      { widget: 'w-max', keys: '#w-max-board [data-mark=x]', press: ['PageUp', 'ArrowRight'] },
      { widget: 'w-records', click: '[data-cell="3"]' },
      { widget: 'w-records', keys: '#w-records-board [data-cell="3"]', press: ['ArrowLeft', 'Enter', 'ArrowLeft', 'Enter', 'ArrowLeft', 'Enter'], verify: goalState('met') },
      { widget: 'w-harmonic', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-harmonic', click: '.ps-ask .mv-choice >> nth=2', verify: proofStep(true, 2) },
      { widget: 'w-gumbel', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-shape', keys: '#w-shape-s', press: Array(5).fill('ArrowLeft'), verify: goalState('met') },
      { widget: 'w-flood', keys: '#w-flood-N', press: Array(20).fill('ArrowRight') },
      { widget: 'w-flood', keys: '#w-flood-board [data-mark=T]', press: ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight'], verify: goalState('met') },
      { widget: 'w-clusters', click: '[data-cell="2"]' },
      { widget: 'w-clusters', click: '[data-cell="6"]' },
      { widget: 'w-clusters', click: '[data-cell="3"]', verify: goalState('met') },
    ],
    outcomes: ['goal w-records#1 met', 'prediction w-harmonic#2 correct', 'goal w-shape#1 met', 'goal w-flood#1 met', 'goal w-clusters#1 met'],
    quiz: 'evt-maximum',
  },
  {
    // Probability. The figure modules js/figures/queue-cells.mjs and queue-curves.mjs: arrivals, orders, load, uneven service.
    page: 'queueing-theory.html',
    interact: [
      { widget: 'w-slots', click: '[data-cell="1"]' },
      { widget: 'w-slots', keys: '#w-slots-board [data-cell="4"]', press: ['Enter', 'ArrowRight', 'ArrowRight', 'Enter', 'ArrowRight', 'ArrowRight', 'Enter'], verify: goalState('met') },
      { widget: 'w-little', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-little', click: '.ps-ask .mv-choice >> nth=0', verify: proofStep(true, 2) },
      { widget: 'w-cut', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-load', keys: '#w-load-board [data-mark=r]', press: ['PageUp', 'PageUp'], verify: goalState('met') },
      { widget: 'w-spread', keys: '#w-spread-board [data-mark=v]', press: ['PageUp', 'PageUp'], verify: goalState('met') },
      { widget: 'w-order', click: '[data-cell="0"]' },
      { widget: 'w-order', click: '[data-cell="2"]' },
      { widget: 'w-order', click: '[data-cell="1"]' },
      { widget: 'w-order', click: '[data-cell="2"]', verify: goalState('met') },
    ],
    outcomes: ['goal w-slots#1 met', 'prediction w-little#2 correct', 'goal w-load#1 met', 'goal w-spread#1 met', 'goal w-order#1 met'],
    quiz: 'qt-lindley',
  },
  {
    // Combinatorics. The figure module js/figures/game-cells.mjs: allowed moves, Nim against the computer, values, dominoes, stalks.
    page: 'combinatorial-games.html',
    interact: [
      { widget: 'w-marks', click: '[data-cell="2"]', verify: goalState('met') },
      { widget: 'w-nim', click: '[data-cell="2"]', verify: goalState('met') },
      { widget: 'w-nim', click: '.mv-target-tab >> nth=2', verify: goalState('open') },
      { widget: 'w-nim', click: '[data-cell="0"]' },
      { widget: 'w-nim', click: '.mv-targets-acts .mv-linkbtn', verify: goalState('conceded') },
      { widget: 'w-bouton', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-bouton', click: '.ps-ask .mv-choice >> nth=0', verify: proofStep(true, 2) },
      { widget: 'w-mex', keys: '#w-mex-board [data-cell="0"]', press: ['Enter', 'ArrowRight', 'ArrowRight', 'Enter'], verify: goalState('met') },
      { widget: 'w-domino', click: '[data-cell="1"]', verify: goalState('met') },
      { widget: 'w-half', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-stalk', click: '[data-cell="7"]' },
      { widget: 'w-stalk', click: '[data-cell="2"]', verify: goalState('met') },
    ],
    outcomes: ['goal w-marks#1 met', 'goal w-nim#1 met', 'goal w-nim#3 met', 'prediction w-bouton#2 correct', 'goal w-mex#1 met', 'goal w-domino#1 met', 'goal w-stalk#1 met'],
    quiz: 'cg-outcomes',
  },
  {
    // Logic. The figure module js/figures/borel-cells.mjs: a coded set, isolated points, a game of three moves.
    page: 'descriptive-set-theory.html',
    interact: [
      { widget: 'w-code', click: '[data-cell="0"]', verify: goalState('met') },
      { widget: 'w-code', click: '.mv-target-tab >> nth=2', verify: goalState('open') },
      { widget: 'w-code', click: '.mv-targets-acts .mv-linkbtn', verify: goalState('conceded') },
      { widget: 'w-diagonal', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-diagonal', click: '.ps-ask .mv-choice >> nth=0', verify: proofStep(true, 2) },
      { widget: 'w-derive', click: '[data-cell="0"]' },
      { widget: 'w-derive', keys: '#w-derive-board [data-cell="1"]', press: ['Enter', 'Enter'] },
      { widget: 'w-derive', click: '[data-cell="2"]', verify: goalState('met') },
      { widget: 'w-game', click: '[data-cell="4"]' },
      { widget: 'w-game', keys: '#w-game-board [data-cell="4"]', press: ['ArrowLeft', 'ArrowLeft', 'Enter'], verify: goalState('met') },
    ],
    outcomes: ['goal w-code#1 met', 'goal w-code#3 met', 'prediction w-diagonal#2 correct', 'goal w-derive#1 met', 'goal w-game#1 met'],
    quiz: 'ds-space',
  },
  {
    // Number theory. The figure modules js/figures/transcendence-cells.mjs and transcendence-charts.mjs.
    page: 'transcendence.html',
    interact: [
      { widget: 'w-poly', click: '[data-cell="4"]' },
      { widget: 'w-poly', click: '[data-cell="0"]' },
      { widget: 'w-poly', keys: '#w-poly-board [data-cell="3"]', press: ['Enter', 'Enter', 'Enter'], verify: goalState('met') },
      { widget: 'w-poly', click: '.mv-target-tab >> nth=2', verify: goalState('open') },
      { widget: 'w-poly', click: '.mv-targets-acts .mv-linkbtn', verify: goalState('conceded') },
      { widget: 'w-rate', drag: '#w-rate-board [data-mark=m]', by: [0, 60] },
      { widget: 'w-rate', click: '#w-rate-reset', verify: goalState('open') },
      { widget: 'w-hermite', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-hermite', click: '.ps-ask .mv-choice >> nth=1', verify: proofStep(true, 2) },
      { widget: 'w-trap', keys: '#w-trap-board [data-mark=p]', press: ['ArrowRight', 'ArrowRight'], verify: goalState('met') },
      { widget: 'w-sort', click: '.mv-target-tab >> nth=1' },
      { widget: 'w-sort', click: '[data-cell="5"]' },
      { widget: 'w-sort', keys: '#w-sort-board [data-cell="8"]', press: ['Enter', 'Enter'], verify: goalState('met') },
    ],
    outcomes: ['goal w-poly#1 met', 'goal w-poly#3 met', 'prediction w-hermite#2 correct', 'goal w-trap#1 met', 'goal w-sort#2 met'],
    quiz: 'tr-algebraic',
  },
  {
    // First-order logic. Plane figures of js/figures/logic-planes.mjs: tapped cells, points to drag, buttons.
    page: 'first-order-logic-and-completeness.html',
    interact: [
      { widget: 'w-fol-scope', click: '#w-fol-scope-board [data-key="v1"]' },
      { widget: 'w-fol-relation', click: '#w-fol-relation-board [data-key="r10"]' },
      { widget: 'w-fol-proof', click: '#pf-s [data-v="back"]' },
      { widget: 'w-fol-terms', click: '#te-d [data-v="true"]' },
      { widget: 'w-fol-nonstandard', click: '#ns-m [data-v="big"]' },
      { widget: 'w-fol-sizes', click: '#w-fol-sizes-board [data-key="top"]' },
      { widget: 'w-fol-dense', drag: '#w-fol-dense-board [data-key="x1"]', by: [80, 0] },
    ],
    quiz: 'fol-semantics',
  },
  {
    // Spectral graph theory. Plane figures of js/figures/spectral-planes.mjs: vertices to tap, buttons, a slider.
    page: 'spectral-graph-theory.html',
    interact: [
      { widget: 'w-sgt-energy', click: '#w-sgt-energy-board [data-key="v0"]' },
      { widget: 'w-sgt-zeros', click: '#w-sgt-zeros-board [data-key="v2"]' },
      { widget: 'w-sgt-cut', click: '#w-sgt-cut-board [data-key="v1"]' },
      { widget: 'w-sgt-cheeger', click: '#ch-g [data-v="cross"]' },
      { widget: 'w-sgt-walk', click: '#wa-p [data-v="true"]' },
      { widget: 'w-sgt-two', click: '#w-sgt-two-board [data-key="v3"]' },
      { widget: 'w-sgt-embed', click: '#w-sgt-embed-board [data-key="v2"]' },
    ],
    quiz: 'cheeger-inequality',
  },
  {
    // Complexity theory. Plane figures of js/figures/complexity-planes.mjs: cells and vertices to tap, buttons, a slider.
    page: 'complexity-theory.html',
    interact: [
      { widget: 'w-cx-growth', click: '#gr-b [data-v="12"]' },
      { widget: 'w-cx-witness', click: '#w-cx-witness-board [data-key="n2"]' },
      { widget: 'w-cx-gates', click: '#w-cx-gates-board [data-key="y"]' },
      { widget: 'w-cx-clique', click: '#cl-f [data-v="second"]' },
      { widget: 'w-cx-game', click: '#w-cx-game-board [data-key="e2"]' },
      { widget: 'w-cx-diagonal', click: '#w-cx-diagonal-board [data-key="c00"]' },
    ],
    quiz: 'cx-reductions',
  },
  {
    // ZFC and ordinals. Plane figures of js/figures/zfc-planes.mjs: points and boxes to tap, buttons.
    page: 'zfc-and-ordinals.html',
    interact: [
      { widget: 'w-zfc-build', click: '#bu-s [data-v="power"]' },
      { widget: 'w-zfc-ordinals', click: '#w-zfc-ordinals-board [data-key="v0"]' },
      { widget: 'w-zfc-sums', click: '#w-zfc-sums-board [data-key="b0"]' },
      { widget: 'w-zfc-counting', click: '#w-zfc-counting-board [data-key="r3"]' },
      { widget: 'w-zfc-choice', click: '#ch-r [data-v="near"]' },
      { widget: 'w-zfc-continuum', click: '#w-zfc-continuum-board [data-key="a2"]' },
      { widget: 'w-zfc-stages', click: '#st-a [data-v="3"]' },
    ],
    quiz: 'ordinal-arithmetic',
  },
  {
    // Enumerative combinatorics. Plane figures of js/figures/counting-planes.mjs: places, boxes, diagonals and corners to tap, buttons.
    page: 'enumerative-combinatorics.html',
    interact: [
      { widget: 'w-ec-stars', click: '#w-ec-stars-board [data-key="s1"]' },
      { widget: 'w-ec-regions', click: '#ie-t [data-v="AB"]' },
      { widget: 'w-ec-product', click: '#gf-a [data-v="fib"]' },
      { widget: 'w-ec-strands', click: '#pe-s [data-v="2"]' },
      { widget: 'w-ec-boxes', click: '#w-ec-boxes-board [data-key="c12"]' },
      { widget: 'w-ec-hexagon', click: '#w-ec-hexagon-board [data-key="p3"]' },
    ],
    quiz: 'ec-partition-theory',
  },
  {
    // Type theory. Plane figures of js/figures/type-planes.mjs: terms, places, tables and edges to tap, buttons.
    page: 'type-theory-and-hott.html',
    interact: [
      { widget: 'w-tt-terms', click: '#w-tt-terms-board [data-key="t1"]' },
      { widget: 'w-tt-family', click: '#w-tt-family-board [data-key="e21"]' },
      { widget: 'w-tt-transport', click: '#tr-s [data-v="p"]' },
      { widget: 'w-tt-carried', click: '#w-tt-carried-board [data-key="o0"]' },
      { widget: 'w-tt-circle', click: '#ci-s [data-v="1"]' },
      { widget: 'w-tt-space', click: '#w-tt-space-board [data-key="k2"]' },
    ],
    quiz: 'tt-pi-sigma',
  },
  {
    // Computability. Plane figures of js/figures/machine-planes.mjs: digits, cells and tiles to tap, buttons, a slider.
    page: 'computability-and-decidability.html',
    interact: [
      { widget: 'w-co-tape', click: '#tu-s [data-v="s"]' },
      { widget: 'w-co-search', click: '#mu-s [data-v="s"]' },
      { widget: 'w-co-table', click: '#w-co-table-board [data-key="c00"]' },
      { widget: 'w-co-wait', click: '#wa-s [data-v="L"]' },
      { widget: 'w-co-tiles', click: '#w-co-tiles-board [data-key="t1"]' },
      { widget: 'w-co-numbers', click: '#go-s [data-v="3"]' },
    ],
    quiz: 'comp-halting-problem',
  },
  {
    // Order theory. Plane figures of js/figures/order-planes.mjs: elements, cells and points to tap, buttons.
    page: 'order-theory-and-lattices.html',
    interact: [
      { widget: 'w-or-chains', click: '#w-or-chains-board [data-key="v0"]' },
      { widget: 'w-or-build', click: '#w-or-build-board [data-key="v1"]' },
      { widget: 'w-or-law', click: '#dl-l [data-v="diamond"]' },
      { widget: 'w-or-cover', click: '#w-or-cover-board [data-key="v0"]' },
      { widget: 'w-or-sperner', click: '#w-or-sperner-board [data-key="v5"]' },
      { widget: 'w-or-moebius', click: '#w-or-moebius-board [data-key="v1"]' },
      { widget: 'w-or-fixed', click: '#w-or-fixed-board [data-key="c00"]' },
    ],
    quiz: 'ot-posets',
  },
  {
    // Extremal combinatorics. Plane figures of js/figures/forbidden-planes.mjs: vertices, edges, cells and sets to tap, buttons.
    page: 'extremal-combinatorics.html',
    interact: [
      { widget: 'w-ex-triangle', click: '#w-ex-triangle-board [data-key="v0"]' },
      { widget: 'w-ex-groups', click: '#w-ex-groups-board [data-key="v0"]' },
      { widget: 'w-ex-ones', click: '#w-ex-ones-board [data-key="c03"]' },
      { widget: 'w-ex-fit', click: '#ft-h [data-v="five"]' },
      { widget: 'w-ex-sums', click: '#sc-n [data-v="13"]' },
      { widget: 'w-ex-family', click: '#w-ex-family-board [data-key="v6"]' },
      { widget: 'w-ex-removal', click: '#w-ex-removal-board [data-key="e1"]' },
    ],
    quiz: 'turan-theorem',
  },
  {
    // Simplicial complexes. Plane figures of js/figures/simplex-planes.mjs: sets, edges and triangles to tap, points to move, sliders.
    page: 'simplicial-complexes-combinatorial.html',
    interact: [
      { widget: 'w-sc-sets', click: '#w-sc-sets-board [data-key="s12"]' },
      { widget: 'w-sc-numbers', range: '#nu-e' },
      { widget: 'w-sc-glue', click: '#w-sc-glue-board [data-key="e14"]' },
      { widget: 'w-sc-order', click: '#w-sc-order-board [data-key="t6"]' },
      { widget: 'w-sc-ring', click: '#w-sc-ring-board [data-key="f23"]' },
      { widget: 'w-sc-scales', range: '#sc-s' },
    ],
    quiz: 'abstract-simplicial-complex',
  },
  {
    // Coding theory. Plane figures of js/figures/code-planes.mjs: bits, cells and checks to tap, a button, sliders.
    page: 'coding-theory.html',
    interact: [
      { widget: 'w-ct-between', click: '#w-ct-between-board [data-key="r1"]' },
      { widget: 'w-ct-matrix', click: '#w-ct-matrix-board [data-key="h00"]' },
      { widget: 'w-ct-circles', click: '#hm-s [data-v="c"]' },
      { widget: 'w-ct-lines', range: '#rs-a' },
      { widget: 'w-ct-zeros', click: '#w-ct-zeros-board [data-key="z3"]' },
      { widget: 'w-ct-repair', click: '#w-ct-repair-board [data-key="b1"]' },
      { widget: 'w-ct-discs', range: '#la-t' },
    ],
    quiz: 'ct-distance',
  },
  {
    // Model theory. Plane figures of js/figures/model-planes.mjs: numbers, orders and points to tap, points to move, buttons, sliders.
    page: 'model-theory-basics.html',
    interact: [
      { widget: 'w-mt-closed', click: '#w-mt-closed-board [data-key="n2"]' },
      { widget: 'w-mt-apart', click: '#w-mt-apart-board [data-key="o1"]' },
      { widget: 'w-mt-partners', click: '#pa-o [data-v="short"]' },
      { widget: 'w-mt-types', click: '#w-mt-types-board [data-key="p0"]' },
      { widget: 'w-mt-rounds', click: '#w-mt-rounds-board [data-key="b2"]' },
      { widget: 'w-mt-finite', range: '#ax-a' },
    ],
    quiz: 'mt-structures',
  },
  {
    // Forcing. Plane figures of js/figures/forcing-planes.mjs: buttons that add bits or values, strings and cells to tap.
    page: 'forcing-and-independence.html',
    interact: [
      { widget: 'w-fo-dense', click: '#de-b [data-v="1"]' },
      { widget: 'w-fo-filter', click: '#w-fo-filter-board [data-key="t0"]' },
      { widget: 'w-fo-decide', click: '#fr-b [data-v="1"]' },
      { widget: 'w-fo-old', click: '#ol-b [data-v="1"]' },
      { widget: 'w-fo-rows', click: '#w-fo-rows-board [data-key="c00"]' },
      { widget: 'w-fo-antichain', click: '#w-fo-antichain-board [data-key="t1"]' },
      { widget: 'w-fo-above', click: '#ab-p [data-v="0"]' },
    ],
    quiz: 'forcing-posets',
  },
  {
    // Ramsey theory. Plane figures of js/figures/ramsey-planes.mjs: points, distances, numbers and words to tap, buttons, sliders.
    page: 'ramsey-theory.html',
    interact: [
      { widget: 'w-rt-six', click: '#w-rt-six-board [data-key="v1"]' },
      { widget: 'w-rt-split', range: '#sp-r' },
      { widget: 'w-rt-distances', click: '#w-rt-distances-board [data-key="d4"]' },
      { widget: 'w-rt-pairs', click: '#w-rt-pairs-board [data-key="n8"]' },
      { widget: 'w-rt-progress', click: '#w-rt-progress-board [data-key="n3"]' },
      { widget: 'w-rt-words', click: '#w-rt-words-board [data-key="w5"]' },
    ],
    quiz: 'rt-pigeonhole',
  },
  {
    // Algebraic combinatorics. Plane figures of js/figures/tableau-planes.mjs: boxes, monomials, numbers and diagrams to tap, buttons.
    page: 'algebraic-combinatorics.html',
    interact: [
      { widget: 'w-ac-fill', click: '#w-ac-fill-board [data-key="b11"]' },
      { widget: 'w-ac-hook', click: '#w-ac-hook-board [data-key="h22"]' },
      { widget: 'w-ac-balance', click: '#w-ac-balance-board [data-key="m4"]' },
      { widget: 'w-ac-collect', click: '#w-ac-collect-board [data-key="b1"]' },
      { widget: 'w-ac-bump', click: '#w-ac-bump-board [data-key="i4"]' },
      { widget: 'w-ac-branch', click: '#w-ac-branch-board [data-key="p2+2"]' },
    ],
    quiz: 'ac-partitions-tableaux',
  },
  {
    // Polytopes and Ehrhart theory. Plane figures of js/figures/polytope-planes.mjs: conditions and corners to tap, points to move, buttons, sliders.
    page: 'polytopes-and-ehrhart.html',
    interact: [
      { widget: 'w-pe-halves', click: '#w-pe-halves-board [data-key="h2"]' },
      { widget: 'w-pe-cut', click: '#w-pe-cut-board [data-key="v4"]' },
      { widget: 'w-pe-grow', range: '#gr-t' },
      { widget: 'w-pe-mirror', range: '#mi-t' },
      { widget: 'w-pe-star', range: '#st-a' },
    ],
    quiz: 'pe-polytopes',
  },
  {
    // Matroids. Plane figures of js/figures/matroid-planes.mjs: edges to tap, vectors to move, buttons, sliders.
    page: 'matroid-theory.html',
    interact: [
      { widget: 'w-md-stuck', click: '#ms-r [data-v="g"]' },
      { widget: 'w-md-swap', click: '#w-md-swap-board [data-key="e4"]' },
      { widget: 'w-md-close', click: '#w-md-close-board [data-key="e2"]' },
      { widget: 'w-md-dual', click: '#w-md-dual-board [data-key="e6"]' },
      { widget: 'w-md-greedy', range: '#mg-2' },
      { widget: 'w-md-sort', click: '#w-md-sort-board [data-key="e5"]' },
    ],
    quiz: 'matroid-independence-axioms',
  },
  {
    // Partitions. Plane figures of js/figures/partition-planes.mjs: boxes, bars, numbers and columns to tap, buttons, a slider.
    page: 'partitions-generating-functions.html',
    interact: [
      { widget: 'w-pt-mirror', click: '#w-pt-mirror-board [data-key="a1"]' },
      { widget: 'w-pt-double', click: '#w-pt-double-board [data-key="b1"]' },
      { widget: 'w-pt-move', click: '#pf-m button' },
      { widget: 'w-pt-sides', click: '#w-pt-sides-board [data-key="p3"]' },
      { widget: 'w-pt-rows', click: '#pr-m [data-v="7"]' },
      { widget: 'w-pt-eta', range: '#pe-t' },
    ],
    quiz: 'partition-function-pn',
  },
  {
    // Designs. Plane figures of js/figures/design-planes.mjs: points, cells and people to tap, buttons, sliders.
    page: 'designs.html',
    interact: [
      { widget: 'w-ds-missing', click: '#w-ds-missing-board [data-key="p6"]' },
      { widget: 'w-ds-matrix', click: '#w-ds-matrix-board [data-key="c3F"]' },
      { widget: 'w-ds-plane', click: '#w-ds-plane-board [data-key="p4"]' },
      { widget: 'w-ds-squares', range: '#dq-a' },
      { widget: 'w-ds-words', click: '#w-ds-words-board [data-key="p3"]' },
      { widget: 'w-ds-days', click: '#w-ds-days-board [data-key="p1"]' },
    ],
    quiz: 'd-block-designs',
  },
  {
    // Expanders. Plane figures of js/figures/expander-planes.mjs: vertices to tap, buttons, sliders.
    page: 'expanders.html',
    interact: [
      { widget: 'w-xp-cut', click: '#w-xp-cut-board [data-key="v3"]' },
      { widget: 'w-xp-circle', click: '#xq-r [data-v="inverse"]' },
      { widget: 'w-xp-sweep', range: '#xs-k' },
      { widget: 'w-xp-reach', click: '#xr-r [data-v="shear"]' },
      { widget: 'w-xp-zigzag', click: '#xz-go [data-v="go"]' },
      { widget: 'w-xp-bad', click: '#w-xp-bad-board [data-key="v5"]' },
      { widget: 'w-xp-band', range: '#xm-n' },
    ],
    quiz: 'e-definition',
  },
  {
    // Logic. The figure module js/figures/proof-cells.mjs: a derivation built, cuts removed, heads cut; goals met and conceded.
    page: 'proof-theory.html',
    interact: [
      { widget: 'w-prove', click: '[data-cell="0"]' },
      { widget: 'w-prove', keys: '#w-prove-board [data-cell="0"]', press: ['Enter', 'Enter'], verify: goalState('met') },
      { widget: 'w-prove', click: '.mv-target-tab >> nth=2', verify: goalState('open') },
      { widget: 'w-prove', click: '.mv-targets-acts .mv-linkbtn', verify: goalState('conceded') },
      { widget: 'w-reduce', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-reduce', click: '.ps-ask .mv-choice >> nth=0', verify: proofStep(true, 2) },
      { widget: 'w-copies', click: '[data-cell="8"]' },
      { widget: 'w-copies', click: '[data-cell="4"]' },
      { widget: 'w-copies', click: '[data-cell="2"]', verify: goalState('met') },
      { widget: 'w-hydra', click: '[data-cell="1"]' },
      { widget: 'w-hydra', keys: '#w-hydra-board [data-cell="1"]', press: ['ArrowLeft', 'Enter'] },
      { widget: 'w-hydra', click: '#w-hydra-reset', verify: goalState('open') },
    ],
    outcomes: ['goal w-prove#1 met', 'goal w-prove#3 met', 'prediction w-reduce#2 correct', 'goal w-copies#1 met'],
    quiz: 'pt-sequent',
  },
  {
    // Learning theory. The figure modules js/figures/sparse-cells.mjs and sparse-charts.mjs:
    // cells pressed by click and keyboard, dragged points, sliders, goals met and conceded.
    page: 'compressed-sensing.html',
    interact: [
      { widget: 'w-weigh', click: '[data-cell="0"]' },
      { widget: 'w-weigh', keys: '#w-weigh-board [data-cell="0"]', press: ['ArrowDown', 'Enter'] },
      { widget: 'w-weigh', click: '.mv-target-tab >> nth=2', verify: goalState('open') },
      { widget: 'w-weigh', click: '.mv-targets-acts .mv-linkbtn', verify: goalState('conceded') },
      { widget: 'w-ball', range: '#w-ball-p' },
      { widget: 'w-ball', drag: '#w-ball-board [data-mark=turn]', by: [-40, -10] },
      { widget: 'w-kernel', click: '[data-cell="2"]' },
      { widget: 'w-nullproof', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-nullproof', click: '.ps-ask .mv-choice >> nth=2', verify: proofStep(true, 2) },
      { widget: 'w-frame', keys: '#w-frame-board [data-mark=c]', press: ['PageDown', 'PageDown', 'PageDown'] },
      { widget: 'w-phase', drag: '#w-phase-board [data-mark=m]', by: [-60, 0] },
      { widget: 'w-phase', range: '#w-phase-k' },
      { widget: 'w-freq', click: '[data-cell="6"]' },
      { widget: 'w-freq', click: '[data-cell="1"]', verify: goalState('met') },
      { widget: 'w-soft', drag: '#w-soft-board [data-mark=b]', by: [-60, 0] },
      { widget: 'w-soft', range: '#w-soft-lam' },
    ],
    outcomes: ['goal w-weigh#3 met', 'prediction w-nullproof#2 correct', 'goal w-freq#1 met', 'goal w-soft#1 met'],
    quiz: 'cs-sparse',
  },
  {
    // Elementary topos theory, on the teaching patterns.
    page: 'elementary-topos-theory.html',
    interact: [
      { widget: 'w-tp-curry', click: '[data-key="m0-0"]' },
      { widget: 'w-tp-time', click: '[data-key="t2-1"]' },
      { widget: 'w-tp-logic', range: '#tp-p' },
      { widget: 'w-tp-power', click: '[data-key="a0"]' },
      { widget: 'w-tp-orbits', click: '#tp-k [data-v="3"]' },
    ],
    quiz: 'topos-definition',
  },
  {
    // Mathematical physics. The figure module js/figures/fluid-charts.mjs: dragged points, sliders, goals met and conceded.
    page: 'fluid-dynamics.html',
    interact: [
      { widget: 'w-lines', drag: '#w-lines-board [data-mark=t]', by: [60, 0] },
      { widget: 'w-lines', range: '#w-lines-A' },
      { widget: 'w-loop', keys: '#w-loop-board [data-mark=c]', press: ['ArrowRight', 'ArrowUp'] },
      { widget: 'w-loop', click: '.mv-target-tab >> nth=2', verify: goalState('open') },
      { widget: 'w-loop', click: '.mv-targets-acts .mv-linkbtn', verify: goalState('conceded') },
      { widget: 'w-kelvin', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-kelvin', click: '.ps-ask .mv-choice >> nth=0', verify: proofStep(true, 2) },
      { widget: 'w-pair', drag: '#w-pair-board [data-mark=b]', by: [30, -40] },
      { widget: 'w-pair', range: '#w-pair-g' },
      { widget: 'w-pipe', keys: '#w-pipe-board [data-mark=R]', press: ['ArrowRight', 'ArrowRight'], verify: goalState('met') },
      { widget: 'w-pipe', range: '#w-pipe-mu' },
      { widget: 'w-stretch', drag: '#w-stretch-board [data-mark=core]', by: [40, 0] },
      { widget: 'w-stretch', range: '#w-stretch-nu' },
      { widget: 'w-zoom', keys: '#w-zoom-board [data-mark=p]', press: ['ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft'], verify: goalState('met') },
      { widget: 'w-zoom', range: '#w-zoom-d' },
    ],
    outcomes: ['goal w-lines#1 met', 'goal w-loop#3 met', 'prediction w-kelvin#2 correct', 'goal w-pipe#1 met', 'goal w-zoom#1 met'],
    quiz: 'fd-flow',
  },
  {
    // Classical mechanics. Plane figures of js/figures/mechanics-planes.mjs: states and points to drag, sliders, buttons.
    page: 'hamiltonians-classical-mechanics.html',
    interact: [
      { widget: 'w-hcm-state', drag: '#w-hcm-state-board [data-key="A"]', by: [0, -36] },
      { widget: 'w-hcm-legendre', click: '#le-k [data-v="pits"]' },
      { widget: 'w-hcm-well', drag: '#w-hcm-well-board [data-key="z"]', by: [33, 0] },
      { widget: 'w-hcm-steps', click: '#sp-k [data-v="new"]' },
      { widget: 'w-hcm-action', drag: '#w-hcm-action-board [data-key="q2"]', by: [0, -50] },
      { widget: 'w-hcm-shift', click: '#sh-k [data-v="wall"]' },
      { widget: 'w-hcm-period', range: '#pe-e' },
      { widget: 'w-hcm-torus', range: '#to-n' },
      { widget: 'w-hcm-kicked', range: '#ki-k' },
      { widget: 'w-hcm-kepler', range: '#ke-v' },
    ],
    quiz: 'hcm-phase-space',
  },
  {
    // Convex optimization, on the teaching patterns.
    page: 'convex-optimization.html',
    interact: [
      { widget: 'w-co-separate', drag: '#w-co-separate-board [data-key="c"]', by: [32, 0] },
      { widget: 'w-co-chord', drag: '#w-co-chord-board [data-key="a"]', by: [-60, 0] },
      { widget: 'w-co-conjugate', range: '#cj-y' },
      { widget: 'w-co-subgradient', range: '#su-g' },
      { widget: 'w-co-wall', drag: '#w-co-wall-board [data-key="q"]', by: [75, 0] },
      { widget: 'w-co-price', click: '#pr-k [data-v="hill"]' },
      { widget: 'w-co-slice', range: '#sl-z' },
      { widget: 'w-co-descent', range: '#de-s' },
      { widget: 'w-co-prox', click: '#px-l [data-v="2"]' },
      { widget: 'w-co-central', range: '#ce-k' },
      { widget: 'w-co-noise', range: '#no-r' },
    ],
    quiz: 'co-convex-sets-functions',
  },
  {
    // Riemannian geometry, on the teaching patterns.
    page: 'riemannian-geometry.html',
    interact: [
      { widget: 'w-rg-carry', click: '#ca-d [data-v="true"]' },
      { widget: 'w-rg-paths', drag: '#w-rg-paths-board [data-key="M"]', by: [0, -90] },
      { widget: 'w-rg-cylinder', click: '#cy-k [data-v="1"]' },
      { widget: 'w-rg-triangle', drag: '#w-rg-triangle-board [data-key="c"]', by: [-40, 20] },
      { widget: 'w-rg-spread', click: '#sp-k [data-v="-1"]' },
      { widget: 'w-rg-ricci', click: '#w-rg-ricci-board [data-key="k0"]' },
      { widget: 'w-rg-area', drag: '#w-rg-area-board [data-key="b"]', by: [60, 0] },
    ],
    quiz: 'riemannian-metrics',
  },
  {
    // Probability theory, on the teaching patterns: a sigma-algebra built from sets, product rules,
    // Bayes in whole people, laws, inequalities, modes of convergence, limit theorems, processes.
    page: 'probability-theory.html',
    interact: [
      { widget: 'w-events', click: '[data-key=s14]', verify: goalState('open') },
      { widget: 'w-events', click: '[data-key=s0]' },
      { widget: 'w-events', click: '[data-key=s15]', verify: goalState('met') },
      { widget: 'w-indep', click: '[data-key=B1]', verify: goalState('open') },
      { widget: 'w-indep', click: '[data-key=B2]', verify: goalState('met') },
      { widget: 'w-bayes', click: '#by-sens [data-v="100"]', verify: goalState('open') },
      { widget: 'w-bayes', click: '.mv-targets-acts button >> nth=0', verify: goalState('conceded') },
      { widget: 'w-cdf', range: '#cd-u' },
      { widget: 'w-dist', range: '#di-n' },
      { widget: 'w-scale', click: '[data-key=p3]', verify: goalState('open') },
      { widget: 'w-uncor', click: '[data-key="g0,0"]', verify: goalState('open') },
      { widget: 'w-mgf', range: '#cf-t' },
      { widget: 'w-prob-conv', click: '#cm-at [data-v=walk]', verify: goalState('open') },
      { widget: 'w-prob-conv', click: '#cm-w [data-v="1"]', verify: goalState('met') },
      { widget: 'w-lln', click: '#ll-n [data-v="1024"]', verify: goalState('met') },
      { widget: 'w-dml', click: '#w-dml-pin' },
      { widget: 'w-dml', click: '#w-dml-next' },
      { widget: 'w-dml', click: '#w-dml-prev' },
      { widget: 'w-dml', range: '#w-dml-scrub' },
      { widget: 'w-clt', click: '#ct-n [data-v="256"]', verify: goalState('met') },
      { widget: 'w-markov', click: '#mk-b [data-v="0.75"]', verify: goalState('open') },
      { widget: 'w-markov', click: '#mk-a [data-v="0.25"]', verify: goalState('met') },
      { widget: 'w-prob-martingale', click: '[data-key="n1,1"]', verify: goalState('met') },
      { widget: 'w-bm', click: '#bm-n [data-v="1024"]', verify: goalState('open') },
      { widget: 'w-bm', click: '#bm-s [data-v=half]', verify: goalState('met') },
    ],
    quiz: 'sample-spaces-events',
  },
  {
    // Measure theory, on the teaching patterns: strips, atoms, tiles, staircases, moving boxes,
    // sections, an infinite table, densities, a hidden measure and an exponent.
    page: 'measure-theory.html',
    interact: [
      { widget: 'w-rvl', click: '#rs-n [data-v="8"]', verify: goalState('met') },
      { widget: 'w-mt-sigma', click: '[data-key=B0]', verify: goalState('met') },
      { widget: 'w-outer', click: '[data-key=A1]', verify: goalState('met') },
      { widget: 'w-cantor', click: '#cn-k [data-v="4"]', verify: goalState('met') },
      { widget: 'w-preimage', click: '[data-key="2:1"]', verify: goalState('open') },
      { widget: 'w-simple', range: '#si-a' },
      { widget: 'w-dct', click: '#sp-h [data-v="1"]', verify: goalState('met') },
      { widget: 'w-lp-powers', click: '[data-set="a"][data-v="0.5"]', verify: goalState('met') },
      { widget: 'w-lp', click: '#lb-p [data-v="0.5"]', verify: goalState('open') },
      { widget: 'w-product', click: '[data-key="q0,0"]', verify: goalState('open') },
      { widget: 'w-product', click: '[data-key="q0,1"]', verify: goalState('met') },
      { widget: 'w-fubini', click: '#fs-s [data-v="-1"]', verify: goalState('met') },
      { widget: 'w-rn', click: '[data-key="p1,2"]', verify: goalState('open') },
      { widget: 'w-riesz', range: '#te-c' },
      { widget: 'w-hausdorff', click: '#hd-set [data-v=gasket]', verify: goalState('open') },
      { widget: 'w-hausdorff', range: '#hd-s' },
    ],
    quiz: 'sigma-algebras',
  },
  {
    // Functional analysis, on the teaching patterns: unit balls, a nearest point, shares of a norm,
    // extensions of a functional, a solvable equation, shifts, weak limits, extreme points, boxes.
    page: 'functional-analysis.html',
    interact: [
      { widget: 'w-ball', click: '#bl-p [data-v="Infinity"]', verify: goalState('open') },
      { widget: 'w-fs', click: '[data-key=k1]', verify: goalState('open') },
      { widget: 'w-fs', click: '[data-key=k3]', verify: goalState('met') },
      { widget: 'w-opnorm', range: '#op-a' },
      { widget: 'w-fa-bounded-continuous', range: '#bd-n' },
      { widget: 'w-adjoint', click: '[data-key=m1]', verify: goalState('open') },
      { widget: 'w-fa-bigfour', range: '#hb-s' },
      { widget: 'w-spec', click: '[data-key=y1]', verify: goalState('met') },
      { widget: 'w-specclass', click: '#sp-t [data-v="M"]', verify: goalState('open') },
      { widget: 'w-fa-weak', range: '#wk-n' },
      { widget: 'w-refl', click: '#rf-b [data-v="one"]', verify: goalState('met') },
      { widget: 'w-fa-krein-milman', click: '[data-key=A]', verify: goalState('open') },
      { widget: 'w-delta', click: '[data-phi="flat"]', verify: goalState('open') },
    ],
    quiz: 'banach-hilbert-spaces',
  },
  {
    // Algebraic topology. proof-scrubber engine driven by its step buttons.
    // Algebraic topology, on the teaching patterns: paths and loops pushed across cells,
    // lifts, a cover from two permutations, chains, an exact sequence, a surface taken apart.
    page: 'algebraic-topology.html',
    interact: [
      { widget: 'w-paths', click: '[data-key=c00]', verify: goalState('open') },
      { widget: 'w-paths', click: '[data-key=c10]' },
      { widget: 'w-paths', click: '[data-key=c20]' },
      { widget: 'w-paths', click: '[data-key=c30]', verify: goalState('met') },
      { widget: 'w-simpconn', click: '.mv-target-tab >> nth=1', verify: goalState('open') },
      { widget: 'w-simpconn', click: '.mv-targets-acts .mv-linkbtn', verify: goalState('conceded') },
      { widget: 'w-unroll', click: '#w-unroll-on' },
      { widget: 'w-lift', click: '#lf-e [data-v="1"]', verify: goalState('met') },
      { widget: 'w-pi1-s1', click: 'button >> nth=2' },
      { widget: 'w-cov', click: '#cv-a [data-v="t12"]', verify: goalState('open') },
      { widget: 'w-cov', click: '#cv-b [data-v="t23"]', verify: goalState('met') },
      { widget: 'w-tree', click: '#tr-b [data-v="b"]' },
      { widget: 'w-tree', click: '#tr-b [data-v="a"]', verify: goalState('met') },
      { widget: 'w-simp', click: '[data-key=e3] line >> nth=1' },
      { widget: 'w-mv', click: '[data-key=h2]', verify: goalState('open') },
      { widget: 'w-mv', click: '[data-key=h0]', verify: goalState('met') },
      { widget: 'w-chi', click: '.mv-target-tab >> nth=2', verify: goalState('open') },
    ],
    outcomes: ['goal w-paths#1 met', 'goal w-simpconn#2 met', 'goal w-lift#1 met', 'goal w-cov#1 met', 'goal w-tree#1 met', 'goal w-mv#1 met'],
    quiz: 'simply-connected',
  },
  {
    // Point-set topology, on the teaching patterns: families of open sets, a finite
    // map, sets chosen by two taps, a subcover, a cut, and an asked proof step.
    page: 'point-set-topology.html',
    interact: [
      { widget: 'w-top', click: '[data-key=o3]', verify: goalState('met') },
      { widget: 'w-cont', click: '[data-key="X:0"]' },
      { widget: 'w-cont', click: '[data-key="S:0"]', verify: goalState('met') },
      { widget: 'w-wrap', click: '[data-key=l0]', verify: goalState('open') },
      { widget: 'w-wrap', click: '[data-key=l3]', verify: goalState('met') },
      { widget: 'w-cut', click: '[data-key=v2]', verify: goalState('met') },
      { widget: 'w-comp', click: '[data-key=n0]', verify: goalState('open') },
      { widget: 'w-comp', click: '[data-key=n7]', verify: goalState('met') },
      { widget: 'w-hb', click: '.ps-chip >> nth=1', verify: proofStep(false, 2) },
      { widget: 'w-hb', click: '.ps-ask .mv-choice >> nth=0', verify: proofStep(true, 2) },
      { widget: 'w-conn', click: '.mv-target-tab >> nth=2', verify: goalState('open') },
      { widget: 'w-conn', click: '.mv-targets-acts .mv-linkbtn', verify: goalState('conceded') },
      { widget: 'w-ladder', click: '.mv-choice >> nth=2' },
      { widget: 'w-ladder', click: '.mv-commit-reveal' },
    ],
    outcomes: ['goal w-top#1 met', 'goal w-cont#1 met', 'goal w-wrap#1 met', 'goal w-cut#1 met', 'goal w-comp#1 met', 'prediction w-hb#2 correct', 'goal w-conn#3 met', 'prediction w-ladder correct'],
    quiz: 'open-sets',
  },
  {
    // Galois representations, on the teaching patterns.
    page: 'galois-representations.html',
    interact: [
      { widget: 'w-gr-cubic', range: '#cu-p' },
      { widget: 'w-gr-basis', drag: '#w-gr-basis-board [data-key="v"]', by: [60, 0] },
      { widget: 'w-gr-clock', range: '#cl-p' },
      { widget: 'w-gr-torsion', click: '#to-m [data-v="0"]' },
      { widget: 'w-gr-hasse', click: '#ha-c [data-v="37"]' },
      { widget: 'w-gr-block', drag: '#w-gr-block-board [data-key="w"]', by: [-40, 0] },
      { widget: 'w-gr-powers', range: '#pw-k' },
      { widget: 'w-gr-inertia', click: '#in-g [data-v="three"]' },
      { widget: 'w-gr-congruence', range: '#co-m' },
    ],
    quiz: 'galois-rep-definition',
  },
  {
    // Kalman filtering. Plane figures of js/figures/estimate-planes.mjs: sliders, buttons and a point to drag.
    page: 'kalman-filtering-and-state-estimation.html',
    interact: [
      { widget: 'w-kf-trust', range: '#tr-k' },
      { widget: 'w-kf-fuse', range: '#fu-m' },
      { widget: 'w-kf-breath', range: '#br-q' },
      { widget: 'w-kf-shape', click: '#el-o [data-v="m"]' },
      { widget: 'w-kf-gain', drag: '#w-kf-gain-board [data-key="L"]', by: [40, 0] },
      { widget: 'w-kf-past', range: '#pa-y' },
      { widget: 'w-kf-honest', range: '#ho-b' },
    ],
    quiz: 'kf-problem',
  },
];

// Figure-state checks for the category-theory teaching patterns.
function holonomy(want) {
  return async (w) => {
    const said = (await w.locator('#w-hol-out').textContent()).trim();
    assert(want.test(said), `the line below the sphere reads "${said}", expected ${want}`);
  };
}
function goalState(state) {
  return async (w) => {
    const got = await w.locator('.mv-targets').getAttribute('data-state');
    assert(got === state, `goal state is "${got}", expected "${state}"`);
  };
}
function catGoal(state, dashed) {
  return async (w) => {
    const got = await w.locator('.mv-targets').getAttribute('data-state');
    assert(got === state, `w-cat goal state is "${got}", expected "${state}"`);
    const n = await w.locator('#cat-svg path[stroke-dasharray]').count();
    assert(n === dashed, `w-cat draws ${n} missing composite(s), expected ${dashed}`);
  };
}
// w-mvt: the figure module replaced its static form with the live board.
function handleAt({ x, y, says }) {
  return async (w) => {
    const h = w.locator('.drag-handle').first();
    const [cx, cy, text] = [Number(await h.getAttribute('cx')), Number(await h.getAttribute('cy')), await h.getAttribute('aria-valuetext')];
    assert(Math.abs(cx - x) < 0.01 && Math.abs(cy - y) < 0.01, `the point is at (${cx}, ${cy}), not (${x}, ${y})`);
    assert(text === says, `the point says "${text}", not "${says}"`);
  };
}
// From the first of n points, Tab visits each with a visible ring and a name of its own, then leaves the figure.
function tabsThrough(n) {
  return async (w) => {
    const page = w.page(), names = new Set();
    await page.keyboard.press('Shift+Tab');
    for (let i = 0; i < n; i++) {
      await page.keyboard.press('Tab');
      const at = await page.evaluate(() => {
        const e = document.activeElement, ring = e.nextElementSibling;
        return { name: e.getAttribute('aria-label'), handle: e.matches('.drag-handle'), ring: !!ring && getComputedStyle(ring).stroke };
      });
      assert(at.handle, `Tab ${i + 1} of ${n} is not on a point`);
      assert(at.ring && !/, 0\)$/.test(at.ring), `${at.name} shows no focus ring (${at.ring})`);
      names.add(at.name);
    }
    assert(names.size === n, `${n} points share ${names.size} names`);
    await page.keyboard.press('Tab');
    assert(await w.locator('svg').first().evaluate((svg) => !svg.contains(document.activeElement)), 'Tab after the last point did not leave the figure');
  };
}
async function mvtLive(page) {
  const state = await page.locator('#w-mvt').getAttribute('data-figure-state');
  assert(state === 'live', `w-mvt is "${state}", not live: the figure module did not start`);
  assert((await page.locator('#w-mvt-board svg.mv-static').count()) === 0, 'w-mvt still shows its static picture');
}
// The hint offers the arrow keys: they must act on the point a reader has just dragged, with no Tab first.
async function mvtDragThenKey(w, before) {
  await mvtState({ from: 'up' })(w, before);
  const dragged = await mvtX(w);
  await w.page().keyboard.press('ArrowLeft');
  const now = await mvtX(w);
  assert(now < dragged, `w-mvt: an arrow key right after the drag did nothing (x stayed ${now})`);
}
// A press anywhere in the plot takes the point: it ends under the mouse, and the axes have not moved.
async function mvtDragAnywhere(w) {
  const board = await w.locator('.mv-board').boundingBox();
  const point = await w.locator('.mv-board [role=slider]').boundingBox();
  const off = point.x + point.width / 2 - (board.x + board.width * 0.3 + 200);
  assert(Math.abs(off) < 3, `w-mvt: after a drag across the empty plot the point is ${off.toFixed(1)} px from the mouse`);
  const ticks = (await w.locator('.mv-board .mv-tick').allTextContents()).join(' ');
  assert(/^0 0\.5 1 1\.5 2 2\.5 3 /.test(ticks), `w-mvt: a plain drag moved the axes: ${ticks}`);
  await mvtState()(w);
}
// After one press of zoom in: the wheel zooms only with Ctrl (the page keeps
// plain scrolling), Shift + drag pans and leaves x alone, the labels stay apart, and
// reset brings back the opening axes.
async function mvtZoomed(w) {
  const page = w.page();
  // The relayout runs on the next animation frame.
  const settle = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const ticks = () => w.locator('.mv-board .mv-tick').allTextContents().then((t) => t.join(' '));
  const board = await w.locator('.mv-board').boundingBox();
  const a = await mvtX(w);
  await settle();
  const buttonZoom = await ticks();
  assert(await w.locator('.mv-board [role=slider]').isVisible(), 'w-mvt: zooming in with the button lost the point x');
  const clip = await w.evaluate((el) => [...el.querySelectorAll('.mv-board path')].filter((p) => p.hasAttribute('clip-path')).map((p) => getComputedStyle(p).clipPath));
  assert(clip.length === 1 && clip[0].includes('-plot'), `w-mvt: the curve is not cut to the plotted rectangle (${clip})`);
  await page.mouse.move(board.x + board.width * 0.75, board.y + board.height * 0.3);
  const scrolled = await page.evaluate(() => scrollY);
  await page.keyboard.down('Control');
  await page.mouse.wheel(0, -120);
  await page.waitForTimeout(150);
  await page.mouse.wheel(0, -120);
  await page.waitForTimeout(150);
  await page.keyboard.up('Control');
  await settle();
  const wheelZoom = await ticks();
  assert(wheelZoom !== buttonZoom, 'w-mvt: Ctrl + wheel did not zoom the plot');
  assert((await page.evaluate(() => scrollY)) === scrolled, 'w-mvt: Ctrl + wheel scrolled the page');
  await page.keyboard.down('Shift');
  await page.mouse.down();
  await page.mouse.move(board.x + board.width * 0.75 - 150, board.y + board.height * 0.3 + 60, { steps: 6 });
  await page.mouse.up();
  await page.keyboard.up('Shift');
  await settle();
  assert((await ticks()) !== wheelZoom, 'w-mvt: Shift + drag did not pan the plot');
  assert((await mvtX(w)) === a, 'w-mvt: zooming or panning moved x');
  const problems = (await mvtLabelProblems(w)).filter((p) => !p.endsWith('missing'));
  assert(!problems.length, `w-mvt zoomed: ${problems.join('; ')}`);
  await w.locator('[data-zoom=reset]').click();
  await settle();
  const home = await ticks();
  assert(/^0 0\.5 1 1\.5 2 2\.5 3 /.test(home), `w-mvt: reset did not restore the axes: ${home}`);
  const after = await mvtLabelProblems(w);
  assert(!after.length, `w-mvt after reset: ${after.join('; ')}`);
}
async function mvtX(w) {
  return +(await w.locator('#w-mvt-x').inputValue());
}
// Labels and tick numbers of the w-mvt board that leave it or overlap one another.
async function mvtLabelProblems(w) {
  return boardLabelProblems(w, ['a', 'b', 'slope at x', 'average slope']);
}
// The same for any figure module's board; `wanted` labels must be there.
async function boardLabelProblems(w, wanted = []) {
  return w.evaluate((el, wants) => {
    const host = el.querySelector('.mv-board');
    const hb = host.getBoundingClientRect();
    const texts = [...host.querySelectorAll('.JXGtext')].filter((t) => t.getClientRects().length && getComputedStyle(t).visibility !== 'hidden')
      .map((t) => ({ text: t.textContent, r: t.getBoundingClientRect() }));
    const out = [];
    for (const { text, r } of texts) {
      if (r.left < hb.left - 0.5 || r.top < hb.top - 0.5 || r.right > hb.right + 0.5 || r.bottom > hb.bottom + 0.5) out.push(`"${text}" leaves the board`);
    }
    for (let i = 0; i < texts.length; i++) {
      for (let j = i + 1; j < texts.length; j++) {
        const a = texts[i].r, b = texts[j].r;
        const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (ox > 0.5 && oy > 0.5) out.push(`"${texts[i].text}" overlaps "${texts[j].text}"`);
      }
    }
    const named = texts.map((t) => t.text);
    for (const want of wants) if (!named.includes(want)) out.push(`label "${want}" missing`);
    return out;
  }, wanted);
}
// `from`: the slider value captured before the step went up / changed; `x`:
// where x must now be; `fn`: the function now chosen; `found`: how many
// points c are marked; `says`: what the readout must say; `themes`: also
// check the labels in the light and high-contrast themes.
function mvtState({ from, x, fn, found, says, themes } = {}) {
  return async (w, before) => {
    const now = await mvtX(w);
    const at = +(await w.locator('#w-mvt-board [role=slider]').getAttribute('aria-valuenow'));
    // The slider moves in steps of 0.01; a point c lies between two.
    assert(Math.abs(at - now) <= 0.0051, `w-mvt: the point says x = ${at}, the slider ${now}`);
    if (from === 'up') assert(now > before + 0.2, `w-mvt: dragging x to the right moved it from ${before} to ${now}`);
    if (from === 'changed') assert(Math.abs(now - before) > 0.05, `w-mvt: the slider did not move x (${before} → ${now})`);
    if (x !== undefined) assert(Math.abs(at - x) < 1e-9, `w-mvt: x is ${at}, expected ${x}`);
    if (fn) assert((await w.locator('#w-mvt-fn').inputValue()) === fn, `w-mvt: function is not ${fn}`);
    const readout = await w.locator('#w-mvt-out').textContent();
    assert(readout.includes(String(at)), `w-mvt: the readout does not follow x = ${at}: ${readout.slice(0, 120)}`);
    if (says) assert(readout.includes(says), `w-mvt: the readout does not say "${says}": ${readout.slice(-120)}`);
    if (found !== undefined) {
      const names = await w.locator('.mv-board .mv-label').evaluateAll((ls) => ls.filter((l) => l.getClientRects().length && getComputedStyle(l).visibility !== 'hidden').map((l) => l.textContent));
      const marked = names.filter((t) => t === 'c' || t === 'x = c').length;
      assert(marked === found, `w-mvt marks ${marked} points c, expected ${found} (${names})`);
    }
    let problems = await mvtLabelProblems(w);
    if (themes) {
      for (const theme of ['light', 'contrast', 'dark']) {
        await w.evaluate((_, m) => { if (m === 'dark') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', m); }, theme);
        problems = problems.concat((await mvtLabelProblems(w)).map((p) => `${p} (${theme} theme)`));
      }
    }
    assert(!problems.length, `w-mvt labels: ${problems.join('; ')}`);
  };
}
// A live chart figure whose readout says `says`, with `charts` Plot charts drawn.
function chartSays(says, charts) {
  return async (w) => {
    assert((await w.getAttribute('data-figure-state')) === 'live', 'the figure is not live');
    const readout = await w.locator('.readout').textContent();
    assert(readout.includes(says), `the readout does not say "${says}": ${readout.slice(0, 200)}`);
    const drawn = await w.locator('.mv-charted svg[class^=plot]').count();
    assert(drawn === charts, `${drawn} charts drawn, not ${charts}`);
  };
}
// A Möbius figure's readout says `says` (maths read as KaTeX's visible text),
// its labels are in the board and apart, and each point named is drawn or not, as said.
function figureSays(says, { themes, ...marks } = {}) {
  return async (w) => {
    const squeeze = (t) => t.replace(/[\s$\u200b]/g, '').replaceAll('−', '-');
    const readout = await w.locator('.readout').evaluate((el) => { const c = el.cloneNode(true); c.querySelectorAll('.katex-mathml').forEach((m) => m.remove()); return c.textContent; });
    assert(squeeze(readout).includes(squeeze(says)), `the readout does not say "${says}": ${readout.slice(0, 200)}`);
    for (const [mark, shown] of Object.entries(marks)) assert((await w.locator(`[data-mark=${mark}]`).isVisible()) === shown, `the point ${mark} is ${shown ? 'not ' : ''}drawn`);
    for (const theme of themes ? ['light', 'contrast', 'dark'] : ['dark']) {
      if (themes) await w.evaluate((_, m) => { if (m === 'dark') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', m); }, theme);
      const problems = await boardLabelProblems(w);
      assert(!problems.length, `labels (${theme}): ${problems.join('; ')}`);
    }
  };
}
// A figure with a picture in space beside its flat view: the readout, the names over the canvas inside it, and something drawn.
// Where the browser has no WebGL the flat view stands alone, which is what the figure promises.
function stageShows(says, { themes, names = [] } = {}) {
  return async (w) => {
    await figureSays(says, { themes })(w);
    if ((await w.getAttribute('data-stage')) === 'none') { assert(!(await w.locator('.mv-stage').isVisible()), 'the empty stage is shown'); return; }
    const got = await w.locator('.mv-stage').evaluate(async (el) => {
      // A change replaces the names at once and places them in the next animation frame, before anything is painted.
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const canvas = el.querySelector('canvas'), box = el.getBoundingClientRect(), probe = document.createElement('canvas');
      probe.width = 80; probe.height = 64;
      const ctx = probe.getContext('2d');
      ctx.drawImage(canvas, 0, 0, 80, 64);
      const drawn = ctx.getImageData(0, 0, 80, 64).data.filter((v, i) => i % 4 === 3 && v > 0).length;
      const inside = [...el.querySelectorAll('.mv-point')].map((n) => { const r = n.getBoundingClientRect(); return { text: n.textContent, ok: r.left >= box.left - 1 && r.right <= box.right + 1 && r.top >= box.top - 1 && r.bottom <= box.bottom + 1 }; });
      return { drawn, inside };
    });
    assert(got.drawn > 200, `the picture in space is empty (${got.drawn} of 5120 samples drawn)`);
    for (const n of names) assert(got.inside.some((x) => x.text === n), `no name ${n} in the picture in space (${got.inside.map((x) => x.text)})`);
    assert(got.inside.every((x) => x.ok), `names leave the picture in space: ${got.inside.filter((x) => !x.ok).map((x) => x.text)}`);
  };
}
// w-lines: what the "Guess ∞" button offers, whether G has a dot, and what the field of b shows.
function lineFields({ button, G = false, b }) {
  return async (w) => {
    const text = await w.locator('#w-lines-ginf').evaluate((el) => { const c = el.cloneNode(true); c.querySelectorAll('.katex-mathml').forEach((m) => m.remove()); return c.textContent; });
    if (button) assert(text === button, `w-lines: the button says "${text}", not "${button}"`);
    if (button) assert((await w.locator('#w-lines-board [data-mark=G]').isVisible()) === G, `w-lines: G is ${G ? 'not ' : ''}drawn`);
    if (b) assert((await w.locator('#w-lines-b').inputValue()) === b, `w-lines: b shows ${await w.locator('#w-lines-b').inputValue()}, not ${b}`);
  };
}
// w-rigid: the live figure with both grids drawn and D′ withheld.
async function rigidLive(page) {
  const w = page.locator('#w-rigid');
  assert((await w.getAttribute('data-figure-state')) === 'live', 'w-rigid is not live: the figure module did not start');
  assert(await w.locator('#w-rigid-check').isDisabled(), 'w-rigid offers to check a guess before one is made');
  await rigidState({ shown: false, G: '−1 − 2i' })(w);
}
// `shown`: whether D′ is drawn; `map`: whether the image grid is; `G`: where
// the guess is; `says`: what the readout must say; `themes`: also check the labels in the other themes.
function rigidState({ shown, map = true, G, says, themes } = {}) {
  return async (w) => {
    const drawn = (await w.locator('.mv-board .mv-label').evaluateAll((ls) => ls.filter((l) => l.getClientRects().length && getComputedStyle(l).visibility !== 'hidden').map((l) => l.textContent)));
    assert(drawn.some((t) => t.includes('D′')) === shown, `w-rigid: D′ is ${shown ? 'not ' : ''}drawn (${drawn})`);
    const grid = await w.locator('.mv-board [data-stroke^=re]').evaluateAll((ps) => ps.map((p) => (p.getAttribute('d') || '').length > 0));
    assert(grid.length === 2 && grid[0] && grid[1] === map, `w-rigid: grids drawn: ${grid}`);
    const readout = await w.locator('#w-rigid-out').textContent();
    if (says) assert(readout.includes(says), `w-rigid: the readout does not say "${says}": ${readout.slice(0, 160)}`);
    if (G) { const at = await w.locator('[aria-label^="G ="]').getAttribute('aria-label'); assert(at.startsWith(`G = ${G}.`), `w-rigid: ${at}, expected G = ${G}`); }
    for (const theme of themes ? ['light', 'contrast', 'dark'] : ['dark']) {
      if (themes) await w.evaluate((_, m) => { if (m === 'dark') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', m); }, theme);
      const problems = await boardLabelProblems(w);
      assert(!problems.length, `w-rigid labels (${theme}): ${problems.join('; ')}`);
    }
  };
}
function litCells(n) {
  return async (w) => {
    const got = await w.locator('#pb-svg .pb-in').count();
    assert(got === n, `w-pb lights ${got} pullback cells, expected ${n}`);
  };
}
function diffMarks(n) {
  return async (w) => {
    const got = await w.locator('svg .mv-diff').count();
    assert(got === n, `w-kan marks ${got} differing rows, expected ${n}`);
  };
}
async function boundaryBroken(w) {
  assert((await w.locator('.mv-boundary').getAttribute('data-state')) === 'fails', 'w-enr: composition still holds after pushing d(A,C) up');
  assert((await w.locator('#enr-svg path[stroke="var(--pink)"]').count()) === 1, 'w-enr: the violated distance is not marked');
  assert((await w.locator('#enr-svg path[stroke-dasharray="7 4"]').count()) === 2, 'w-enr: the two-step path is not marked');
}
function proofStep(shown, step = 3) {
  return async (w) => {
    const body = (await w.locator('.ps-step-body').textContent()).trim();
    assert(shown ? body.length > 0 : body === '', `proof step ${step} body ${shown ? 'still withheld' : 'shown before its question is answered'}`);
    const next = await w.locator(`.ps-chip >> nth=${step}`).isDisabled();
    assert(next === !shown, `proof step ${step + 1} chip is ${next ? 'disabled' : 'enabled'} ${shown ? 'after' : 'before'} the answer`);
  };
}

// The widget's `sel` has keyboard focus.
function focusOn(sel) {
  return async (w) => {
    const at = await w.evaluate((el, q) => {
      const a = document.activeElement;
      return el.querySelector(q) === a ? null : `${a.tagName}.${a.className}`;
    }, sel);
    assert(at === null, `focus is on ${at}, not ${sel}`);
  };
}

// Meta pages: each `check` asserts the page's main content rendered (and on
// some, drives one real interaction). `katex: true` additionally requires
// rendered KaTeX on the page.
const META_PAGES = [
  {
    // The updates of one field: chosen, kept over a reload, and undone by Back or the button.
    page: 'updates.html',
    check: async (page) => {
      const rows = () => page.locator('.ru-card').count();
      const all = await rows();
      await page.locator('.chip[data-section-id="analysis"]').click();
      const some = await rows();
      assert(some > 0 && some < all, `Analysis lists ${some} of ${all} topics`);
      await load(page, page.url());
      assert(await rows() === some && /field=analysis/.test(page.url()), 'the field was lost on reload');
      await page.locator('#list-state button').click();
      assert(await rows() === all && !/field=/.test(page.url()), 'Show all fields did not');
      await page.goBack();
      await page.waitForFunction((n) => document.querySelectorAll('.ru-card').length === n, some, { timeout: 5000 }).catch(() => {});
      assert(await rows() === some && await page.locator('#field').inputValue() === 'analysis', 'Back did not return to the field');
    },
  },
  {
    // The cheatsheet's search: only sections with a match stay, here and in the rail, and a command copies itself.
    page: 'latex-cheatsheet.html',
    katex: true,
    check: async (page) => {
      const shown = () => page.evaluate(() => [...document.querySelectorAll('section.cat')].filter((s) => s.offsetParent).map((s) => s.id).join());
      const rail = () => page.locator('aside.sidetoc a[href^="#"]:visible').count();
      const all = await rail();
      await page.locator('#cheat-search').fill('mathbb');
      assert(await shown() === 'fonts' && await rail() === 1, `searching mathbb shows "${await shown()}" and ${await rail()} links in the rail`);
      const row = await page.locator('table.macros tr:visible .copy').first().boundingBox();
      assert(row.y > 0 && row.y < 720, `the first match is at ${Math.round(row.y)} px`);
      await page.locator('table.macros .copy:visible').nth(1).focus();
      await page.keyboard.press('Enter');
      await page.locator('#cheat-said.on').filter({ hasText: '\\Bbb{R}' }).waitFor({ timeout: 3000 })
        .catch(() => { throw new AssertionFailure('Enter on a command said nothing about copying it'); });
      await page.locator('#cheat-search').fill('zzz');
      assert(await page.locator('main button:visible', { hasText: 'Show all' }).count() === 1, 'no match does not offer exactly one way back');
      await page.locator('#cheat-none button').click();
      assert((await shown()).split(',').length === 10 && await rail() === all, 'the sections did not come back');
    },
  },
  {
    // Themes: titles in full with their maths set, and the address, the open theme and the focus kept together.
    page: 'tags.html',
    check: async (page) => {
      const state = () => page.evaluate(() => ({ hash: location.hash, open: document.querySelector('.tag-detail.shown #td-title')?.textContent || '',
        pressed: [...document.querySelectorAll('.tag-card[aria-pressed="true"]')].map((c) => c.dataset.tag).join(), focus: document.activeElement.id || document.activeElement.dataset.tag || '' }));
      const settles = async (want, when) => {
        for (let i = 0; i < 30 && JSON.stringify(await state()) !== JSON.stringify(want); i++) await page.waitForTimeout(100);
        assert(JSON.stringify(await state()) === JSON.stringify(want), `${when}: ${JSON.stringify(await state())}`);
      };
      const overview = { hash: '', open: '', pressed: '', focus: 'duality' };
      const duality = { hash: '#duality', open: 'Duality', pressed: 'duality', focus: 'td-title' };
      await page.locator('.tag-card[data-tag="duality"]').focus();
      await page.keyboard.press('Enter');
      await settles(duality, 'Enter on a theme');
      const bad = await page.locator('.td-list .ttl').evaluateAll((ts) => ts.filter((t) => t.scrollWidth > t.clientWidth + 1 || /\$/.test(t.innerText)).map((t) => t.innerText));
      assert(!bad.length, `cut off or with raw TeX: ${bad.slice(0, 3).join('; ')}`);
      await page.keyboard.press('Escape');
      await settles(overview, 'Escape');
      await page.goForward();
      await settles(duality, 'Forward');
      await page.locator('.tag-card[data-tag="compactness"]').click();
      await settles({ hash: '#compactness', open: 'Compactness', pressed: 'compactness', focus: 'td-title' }, 'another theme');
      await page.goBack();
      await settles(duality, 'Back');
      await page.goBack();
      await settles(overview, 'Back to the overview');
      // Escape in the open Collections menu closes the menu alone; a lesson names the theme it was opened from and leads back to it.
      await page.goForward();
      await settles(duality, 'Forward again');
      await page.locator('.mv-col-trigger').click();
      await page.keyboard.press('Escape');
      assert(await page.locator('#mv-col-panel').isHidden() && (await state()).open === 'Duality', 'Escape in the Collections menu closed the theme');
      const lesson = page.locator('.td-list a').last(), href = await lesson.getAttribute('href');
      await lesson.click();
      const back = page.locator('.mv-return-link', { hasText: 'Back to the Duality theme' });
      await back.waitFor({ timeout: NAV_TIMEOUT_MS }).catch(() => { throw new AssertionFailure('the lesson offers no way back to the theme'); });
      await back.click();
      await page.waitForFunction((h) => { const a = document.activeElement, r = a?.getBoundingClientRect(); return !!a && a.getAttribute('href') === h && r.top > 40 && r.bottom < innerHeight; }, href, { timeout: 5000 })
        .catch(async () => { throw new AssertionFailure(`the way back did not return to the link that was followed: ${JSON.stringify(await state())}`); });
      await page.waitForTimeout(300);
      assert(await page.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); return r.top > 40 && r.bottom < innerHeight; }), 'the link that was followed did not stay on the screen');
    },
  },
  {
    // The history page: one breakthrough shown by the timeline, the globe and
    // the text together; true scale; search; a chapter with its globe; lineages.
    page: 'history.html',
    katex: true,
    check: async (page) => {
      const title = page.locator('.hx-now .hx-ev-title'), line = page.locator('.hx-line');
      const current = (host) => page.locator(`${host} svg text.is-now`);
      const shows = async (name, city) => {
        await title.filter({ hasText: name }).waitFor({ timeout: 5000 })
          .catch(async () => { throw new AssertionFailure(`the timeline shows "${await title.textContent()}", expected "${name}"`); });
        await current('.hx-globe').filter({ hasText: city }).waitFor({ timeout: 5000 })
          .catch(() => { throw new AssertionFailure(`the globe does not name ${city} for "${name}"`); });
      };
      await shows('Algebra', 'Baghdad');
      await line.focus();
      await page.keyboard.press('ArrowRight');
      await shows('al-Karajī', 'Baghdad');
      const said = await line.getAttribute('aria-valuetext');
      await line.scrollIntoViewIfNeeded();
      const box = await line.boundingBox();
      await page.mouse.move(box.x + box.width * 0.4, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2, { steps: 8 });
      await page.mouse.up();
      const year = Number((await line.getAttribute('aria-valuetext')).match(/^\d+/)?.[0]);
      assert(year > 1850 && year < 1950, `dragging the timeline to 80% shows "${await line.getAttribute('aria-valuetext')}" (was "${said}")`);
      await page.locator('.hx-scale').click();
      await page.locator('.hx-note').filter({ hasText: /^To scale/ }).waitFor({ timeout: 5000 })
        .catch(() => { throw new AssertionFailure('the timeline was not drawn to scale'); });
      await page.locator('.hx-scale').click();
      await page.locator('.hx-search').fill('Princeton');
      await page.locator('.hx-note').filter({ hasText: /match “Princeton”/ }).waitFor({ timeout: 5000 })
        .catch(() => { throw new AssertionFailure('searching for Princeton counted no matches'); });
      await current('.hx-globe').filter({ hasText: 'Princeton' }).waitFor({ timeout: 5000 })
        .catch(() => { throw new AssertionFailure('searching for Princeton did not turn the globe there'); });
      // Without its accents a name finds the same people here and in who's who; an event there leads here, a name
      // here to its card there, and Back restores the search and the link that was followed.
      await page.locator('.hx-search').fill('Godel');
      await shows('incompleteness', 'Vienna');
      const base = page.url().replace(/[?#].*$/, '');
      await load(page, base.replace('history.html', 'whos-who.html'));
      await page.locator('#who-search').fill('GODEL');
      const names = () => page.locator('.who-card:visible .wc-name').allTextContents();
      const found = (await names()).join();
      assert(/Kurt Gödel/.test(found), `who's who finds "${found}" for GODEL`);
      const entry = page.locator('#who-godel a.ev');
      await entry.focus();
      await page.keyboard.press('Enter');
      await page.waitForURL(/history\.html\?event=godels-incompleteness-theorems/);
      await shows('incompleteness', 'Vienna');
      await page.locator('.hx-now a.hx-who').focus();
      await page.keyboard.press('Enter');
      await page.waitForURL(/whos-who\.html#who-godel/);
      await page.waitForFunction(() => document.activeElement.id === 'who-godel', null, { timeout: 5000 })
        .catch(() => { throw new AssertionFailure('the name did not lead to its card'); });
      await page.goBack();
      await page.goBack();
      await page.waitForFunction(() => document.activeElement.matches('#who-godel a.ev'), null, { timeout: 5000 })
        .catch(() => { throw new AssertionFailure('Back did not return to the link that was followed'); });
      assert((await names()).join() === found, `Back shows "${(await names()).join()}", was "${found}"`);
      await load(page, base);
      // A chapter opens, its small figures draw, and the globe beside it follows the page.
      const chapter = page.locator('#enlightenment details.era');
      await page.locator('.sidetoc a[href="#enlightenment"]').click();
      await page.locator('#enlightenment details.era[open]').waitFor({ timeout: 5000 })
        .catch(() => { throw new AssertionFailure('the chapter did not open from its link in the contents rail'); });
      await chapter.locator('.person', { hasText: 'Gauss' }).first().evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await page.locator('.hx-side [aria-expanded="true"]').first().waitFor({ timeout: 5000 })
        .catch(() => { throw new AssertionFailure('reading about Gauss opened nothing in the list beside the chapter'); });
      const undrawn = await page.locator('.era-toy').evaluateAll((ts) => ts.filter((t) => !t.querySelector('svg, input, button')).length);
      assert(!undrawn, `${undrawn} of the chapters' small figures drew nothing`);
      assert((await page.locator('#lineage svg path').count()) > 20, 'the lineages drew no arcs');
    },
  },
  {
    page: 'index.html',
    check: async (page) => {
      const input = page.locator('#q');
      const results = page.locator('#results');
      const options = results.locator('[role="option"]');
      assert(await page.locator('#continue').isHidden(), 'Continue block shown to a visitor with no progress');

      // "/" focuses the search field from anywhere on the page.
      await page.locator('h1').click();
      await page.keyboard.press('/');
      assert(await input.evaluate((el) => el === document.activeElement), '"/" did not focus the search field');

      // Typeahead: topics first; arrow down + Enter opens the highlighted result.
      await page.keyboard.type('riemann surfaces');
      await options.first().waitFor({ timeout: 5000 })
        .catch(() => { throw new AssertionFailure('typing "riemann surfaces" showed no results'); });
      const n = await options.count();
      assert(n <= 8, `typeahead shows ${n} results, expected at most 8`);
      assert((await results.locator('[role="group"]').first().innerText()).startsWith('Topics'), 'typeahead does not list topics first');
      await page.keyboard.press('ArrowDown');
      assert((await options.first().getAttribute('aria-selected')) === 'true', 'ArrowDown did not select the first result');
      await page.keyboard.press('Escape');
      assert(await results.isHidden(), 'Escape did not close the results');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('ArrowDown');
      await Promise.all([page.waitForURL(/\/riemann-surfaces\.html$/, { timeout: NAV_TIMEOUT_MS }), page.keyboard.press('Enter')])
        .catch(() => { throw new AssertionFailure(`Enter on the first "riemann surfaces" result went to ${page.url()}, not riemann-surfaces.html`); });
      await page.goBack({ waitUntil: 'load' });

      // The lucky button lands on a curated widget, in view below the sticky nav.
      await Promise.all([page.waitForURL(/\.html#.+/, { timeout: NAV_TIMEOUT_MS }), page.locator('#lucky').click()]);
      await page.waitForLoadState('load');
      await page.waitForTimeout(800);
      const landed = await page.evaluate(() => {
        const t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
        const nav = document.querySelector('nav.toc');
        if (!t) return { url: location.href };
        const r = t.getBoundingClientRect();
        return { url: location.href, widget: t.classList.contains('widget'), target: t.matches(':target'),
          top: r.top, navBottom: nav ? nav.getBoundingClientRect().bottom : 0, vh: innerHeight };
      });
      assert(landed.widget && landed.target, `lucky button went to ${landed.url}, which names no .widget`);
      assert(landed.top >= landed.navBottom - 1 && landed.top < landed.vh,
        `lucky widget at ${landed.url} is not in view below the nav (top ${landed.top}, nav bottom ${landed.navBottom}, viewport ${landed.vh})`);
      await page.goBack({ waitUntil: 'load' });

      // Quiet figure preview (#798): shows a pre-rendered gallery SVG and opens at its widget below the sticky nav.
      assert(await page.locator('#figure-preview-art svg').count() === 1, 'home figure preview did not render its gallery SVG');
      assert(await page.locator('#figure-preview-art text').count() === 0, 'home figure preview has text, which is too small to read there');
      await Promise.all([page.waitForURL(/\/complex-analysis\.html#w-res-contour$/, { timeout: NAV_TIMEOUT_MS }), page.locator('#preview-open').click()]);
      await page.waitForLoadState('load');
      await page.waitForTimeout(400);
      const previewLanded = await page.evaluate(() => {
        const t = document.getElementById('w-res-contour');
        const nav = document.querySelector('nav.toc');
        if (!t) return { ok: false };
        const r = t.getBoundingClientRect();
        return { ok: t.classList.contains('widget') && t.matches(':target'), top: r.top, navBottom: nav ? nav.getBoundingClientRect().bottom : 0, vh: innerHeight };
      });
      assert(previewLanded.ok, 'home figure preview link did not target #w-res-contour');
      assert(previewLanded.top >= previewLanded.navBottom - 1 && previewLanded.top < previewLanded.vh,
        `home figure preview target not visible below sticky nav (top ${previewLanded.top}, nav bottom ${previewLanded.navBottom})`);
      await page.goBack({ waitUntil: 'load' });

      // Continue appears once the reader has mastered something, with links to
      // real concept anchors.
      await page.evaluate(() => localStorage.setItem('mvnb.progress.v1', JSON.stringify(
        { 'real-numbers': { v1: true }, compactness: { v1: true }, 'real-continuity': { v1: true } })));
      await page.reload({ waitUntil: 'load' });
      await page.locator('#continue .steps a').first().waitFor({ timeout: 8000 })
        .catch(() => { throw new AssertionFailure('Continue block did not appear with seeded progress'); });
      const hrefs = await page.locator('#continue .steps a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
      assert(hrefs.length >= 1 && hrefs.length <= 3, `Continue shows ${hrefs.length} steps, expected 1–3`);
      for (const href of hrefs) {
        const m = href.match(/^\.\/([A-Za-z0-9-]+)\.html#(.+)$/);
        assert(m && topicSlugs().includes(m[1]), `Continue link ${href} is not a topic page anchor`);
        const anchors = JSON.parse(readFileSync(join(repoRoot, 'concepts', `${m[1]}.json`), 'utf8')).concepts.map((c) => c.anchor);
        assert(anchors.includes(m[2]), `Continue link ${href}: #${m[2]} is no concept anchor of ${m[1]}`);
      }
      // Leave the results open so the theme check reads them too.
      await input.click();
      await page.keyboard.type('galois');
      await options.first().waitFor({ timeout: 5000 });
    },
  },
  {
    // The third link to the Millennium story leads there and back to itself.
    page: 'open-problems.html',
    katex: true,
    check: async (page) => {
      const row = () => page.evaluate(() => [...document.querySelectorAll('main a[href*="stories/millennium"]')].indexOf(document.activeElement));
      await page.locator('main a[href*="stories/millennium"]').nth(2).click();
      await page.locator('.mv-return-link', { hasText: 'Back to Open problems' }).click({ timeout: NAV_TIMEOUT_MS })
        .catch(() => { throw new AssertionFailure('the Millennium story offers no way back to Open problems'); });
      await page.waitForURL(/open-problems\.html/);
      for (let i = 0; i < 30 && await row() !== 2; i++) await page.waitForTimeout(100);
      assert(await row() === 2, `the way back put the focus on link ${await row()} to the story, not on 2`);
      await page.waitForLoadState('load');
      await page.waitForTimeout(400);
    },
  },
  {
    // The figures page: the opening view, a field from the rail, Back, a deep
    // link, and a picture that opens its live figure.
    page: 'gallery.html',
    check: async (page) => {
      const fields = JSON.parse(readFileSync(join(repoRoot, 'widgets/gallery.json'), 'utf8')).fields;
      const names = (figures) => figures.map((f) => f.name).join(' | ');
      const shows = async (heading, figures) => {
        await page.locator('.gl-pane h2').filter({ hasText: heading }).waitFor({ timeout: 5000 })
          .catch(() => { throw new AssertionFailure(`the figures page did not show "${heading}"`); });
        await page.locator('.gl-fig').nth(figures.length - 1).waitFor({ timeout: 5000 }).catch(() => {});
        const got = await page.locator('.gl-fig .gl-name').allTextContents();
        assert(got.join(' | ') === names(figures), `"${heading}" shows ${got.join(' | ')}`);
        // Every picture has something drawn in it, inside its frame.
        const empty = await page.locator('.gl-fig').evaluateAll((as) => as.filter((a) => {
          const svg = a.querySelector('svg');
          const box = svg && svg.getBBox();
          return !box || box.width * box.height === 0;
        }).map((a) => a.getAttribute('href')));
        assert(!empty.length, `nothing drawn for ${empty.join(', ')}`);
      };
      await shows('One from each field', fields.map((f) => f.figures[0]));
      assert((await page.locator('.gl-rail a').count()) === fields.length + 1, 'the rail does not list every field');
      const analysis = fields.find((f) => f.field === 'analysis').figures;
      await page.locator('.gl-rail a[href="#analysis"]').click();
      await shows('Analysis', analysis);
      assert((await page.locator('.gl-rail a[aria-current]').getAttribute('href')) === '#analysis', 'the rail does not mark Analysis as current');
      await page.goBack();
      await shows('One from each field', fields.map((f) => f.figures[0]));
      await page.goForward();
      await shows('Analysis', analysis);
      const { topic, widget } = analysis[0];
      await Promise.all([page.waitForURL(new RegExp(`${topic}\\.html#${widget}$`), { timeout: NAV_TIMEOUT_MS }), page.locator('.gl-fig').first().click()]);
      const top = await page.locator(`#${widget}`).evaluate((w) => w.getBoundingClientRect().top);
      assert(top >= 0 && top < 720, `the picture opened ${topic}.html with its figure ${Math.round(top)}px down, off the screen`);
      const deepUrl = page.url().replace(/[^/]*$/, '') + 'gallery.html#mathematical-physics';
      await page.goto('about:blank');
      await load(page, deepUrl);
      await shows('Mathematical physics', fields.find((f) => f.field === 'mathematical-physics').figures);
    },
  },
  {
    page: 'topics.html',
    check: async (page) => {
      const cards = await page.locator('a.card').count();
      const topics = topicSlugs().length;
      assert(cards >= topics, `topics.html shows ${cards} topic cards, expected ≥ ${topics}`);
      // The rail lists every field; the pane shows one, its topics under level headings.
      const sections = JSON.parse(readFileSync(join(repoRoot, 'concepts/sections.json'), 'utf8')).sections;
      const levels = JSON.parse(readFileSync(join(repoRoot, 'concepts/index.json'), 'utf8')).levels;
      const rail = (id) => page.locator(`.tp-rail a.sj-link[href="#${id}"]`);
      const shown = () => page.locator('.tp-field:not([hidden]) a.card:not([hidden])');
      assert((await page.locator('.tp-rail a.sj-link').count()) === sections.length, 'the rail does not list every field');
      const analysis = sections.find((s) => s.id === 'analysis');
      await rail('analysis').click();
      await page.waitForFunction(() => location.hash === '#analysis', null, { timeout: 3000 })
        .catch(() => { throw new AssertionFailure('clicking Analysis in the rail did not set #analysis'); });
      // The page shows a field on the hashchange event, which the browser fires
      // after location.hash has already changed: wait for the mark, do not read it at once.
      await page.locator('.tp-rail a.sj-link[href="#analysis"][aria-current="true"]').waitFor({ timeout: 3000 })
        .catch(() => { throw new AssertionFailure('the rail does not mark Analysis as current'); });
      assert((await page.locator('.tp-field:not([hidden])').count()) === 1, 'more than one field is shown');
      const hrefs = await shown().evaluateAll((as) => as.map((a) => a.getAttribute('href').slice(2, -5)));
      assert(hrefs.length === analysis.topics.length && hrefs.every((h) => analysis.topics.includes(h)),
        `Analysis shows ${hrefs.length} cards, expected its ${analysis.topics.length} topics`);
      const order = ['prereq', 'standard', 'advanced', 'capstone'];
      const heads = await page.locator('.tp-field:not([hidden]) .tp-level .tp-lv').allTextContents();
      const want = order.filter((l) => analysis.topics.some((t) => levels[t] === l));
      assert(heads.join() === want.join(), `Analysis level headings ${heads.join()}, expected ${want.join()}`);
      // Back and forward move between fields like pages.
      await rail('number-theory').click();
      await page.waitForFunction(() => location.hash === '#number-theory', null, { timeout: 3000 });
      await page.goBack();
      await page.waitForFunction(() => location.hash === '#analysis', null, { timeout: 3000 });
      await page.locator('.tp-rail a.sj-link[href="#analysis"][aria-current="true"]').waitFor({ timeout: 3000 })
        .catch(() => { throw new AssertionFailure('Back did not return the rail to Analysis'); });
      // The filter searches every field, by keyboard: "/" focuses it, Escape clears it.
      await page.keyboard.press('/');
      await page.keyboard.type('galois');
      await page.locator('.tp-status').filter({ hasText: 'match' }).waitFor({ timeout: 3000 })
        .catch(() => { throw new AssertionFailure('filtering "galois" showed no match count'); });
      const found = await shown().evaluateAll((as) => as.map((a) => a.getAttribute('href')));
      assert(found.includes('./galois.html') && found.includes('./galois-representations.html'),
        `filtering "galois" across fields found ${found.join(' ')}`);
      await page.locator('#tp-q').fill('qqzzqq');
      await page.locator('.tp-status').filter({ hasText: 'No topic matches' }).waitFor({ timeout: 3000 })
        .catch(() => { throw new AssertionFailure('a filter with no matches did not say so'); });
      assert((await shown().count()) === 0, 'a filter with no matches still shows cards');
      await page.keyboard.press('Escape');
      assert((await page.locator('#tp-q').inputValue()) === '', 'Escape did not clear the filter');
      assert((await page.locator('.tp-field:not([hidden])').count()) === 1, 'clearing the filter did not return to one field');
      // Open a match from another field, come back.
      await page.locator('#tp-q').fill('galois representations');
      await Promise.all([page.waitForURL(/galois-representations\.html/, { timeout: NAV_TIMEOUT_MS }),
        shown().first().click()]);
      await page.goBack({ waitUntil: 'load' });
      await page.locator('#tp-q').fill('');
      // A deep link opens its field: a fresh load of the address, through
      // load() so the theme check after it does not sample the fade-in.
      const deepUrl = page.url().replace(/#.*$/, '') + '#algebraic-geometry';
      await page.goto('about:blank');
      await load(page, deepUrl);
      // This step has failed once in CI on a tree that passed before and after,
      // and not again in 56 local runs: the message says where the page was, so
      // a recurrence shows whether the address or the rail was wrong.
      const deep = await page.evaluate(() => ({
        at: location.pathname.split('/').pop() + location.hash,
        current: [...document.querySelectorAll('.tp-rail a.sj-link[aria-current]')].map((a) => a.getAttribute('href')).join(' ') || 'no field',
      }));
      assert(deep.current === '#algebraic-geometry', `a deep link did not open its field: at ${deep.at} the rail marks ${deep.current}`);
    },
  },
  {
    // The reader's question answered on load, then a reader's path with real
    // mouse and keyboard: "n" to the next concept, its details, a concept it
    // needs; marking one mastered and undoing it; the goal picker (a field,
    // then a goal); Back to the previous goal; the erase confirmation; the
    // goal kept on a bare visit; a ?capstone= deep link. Ends with a concept
    // chosen, so the theme check covers its details.
    page: 'pathway.html',
    check: pathwayCheck,
  },
  {
    // "Drop one condition": a guess before the first figure, then a goal met in each, by keyboard, by mouse and by slider.
    page: 'counterexamples.html',
    check: async (page) => {
      await page.locator('#w-drop-slope-ask .mv-choice').nth(2).click();
      await page.locator('#w-drop-slope-ask .mv-commit-reveal').click();
      assert((await page.locator('#w-drop-slope-ask').innerText()).includes('Your prediction holds'), 'the first guess was not marked');
      const met = async (id, what) => assert((await page.locator(`#${id}-teach`).innerText()).includes('Done.'), `${what} did not meet goal 1`);
      await page.locator('#w-drop-slope-board [data-mark="a"]').focus();
      for (let i = 0; i < 10; i++) await page.keyboard.press('ArrowLeft');
      await met('w-drop-slope', 'a corner between a and b');
      for (const k of [5, 7, 10, 11, 12]) await page.locator(`#w-drop-region [data-cell="${k}"]`).click();
      await met('w-drop-region', 'a ring round the pole');
      await page.locator('#w-drop-limit-k').fill('1');
      await met('w-drop-limit', 'the height n');
    },
  },
  {
    page: 'search.html',
    check: async (page) => {
      await page.locator('#q').click();
      await page.keyboard.type('Yoneda');
      await page.locator('#results a[href*="category-theory.html"]').first()
        .waitFor({ timeout: 5000 })
        .catch(() => { throw new Error('search for "Yoneda" returned no category-theory result'); });
      // The quiz questions are a second file, loaded once a search is typed.
      await page.locator('#results .hit .label.question').first()
        .waitFor({ timeout: 5000 })
        .catch(() => { throw new Error('search for "Yoneda" returned no quiz question'); });
      await searchEnterCheck(page);
    },
  },
  {
    page: 'review.html',
    check: async (page) => {
      for (const id of ['#w-due', '#w-upcoming', '#w-skip']) {
        const text = (await page.locator(id).innerText()).trim();
        assert(text.length > 20, `${id} rendered no content`);
      }
      // A due concept's Re-quiz opens its quiz, on the screen and focused, though quizzes are hidden; passing it and
      // following the link back leaves the queue one shorter, at the row that took its place.
      const base = page.url().replace(/[?#].*$/, '');
      await page.evaluate(() => {
        const at = (days) => ({ v1: true, hard: false, expert: false, at: Date.now() - days * 864e5 });
        localStorage.setItem('mvnb.progress.v1', JSON.stringify({ countability: at(12), 'sets-functions': at(11), 'yoneda-lemma': at(10) }));
        localStorage.setItem('mvnb.display', JSON.stringify({ quizzesHidden: true }));
      });
      await load(page, base);
      const due = () => page.locator('#due-list .rv-row').evaluateAll((rows) => rows.map((r) => r.dataset.concept).join());
      assert(await due() === 'countability,sets-functions,yoneda-lemma', `due: ${await due()}`);
      await page.locator('#due-list [data-concept="sets-functions"] .rv-go').click();
      await page.waitForURL(/naive-set-theory\.html\?review=sets-functions/);
      const arrived = () => page.evaluate(() => {
        const q = document.activeElement, r = q.getBoundingClientRect();
        return q.dataset.concept === 'sets-functions' && r.top > 40 && r.top < 160;
      });
      await page.waitForLoadState('load');
      for (let i = 0; i < 30 && !(await arrived()); i++) await page.waitForTimeout(100);
      await page.waitForTimeout(500);
      assert(await arrived(), 'Re-quiz did not bring the quiz to the top of the screen with the focus on it');
      const kept = await page.evaluate(() => { MVDisplay.setScheme('paper'); MVDisplay.setScheme('default'); return JSON.parse(localStorage.getItem('mvnb.display')).quizzesHidden; });
      assert(kept, 'arriving from the queue and changing the colours cleared the reader\'s "hide quizzes"');
      await answerQuiz(page, 'naive-set-theory', 'sets-functions');
      await page.locator('.quiz[data-concept="sets-functions"] a[href*="review.html"]').click();
      await page.waitForURL(/review\.html/);
      await page.locator('#rv-last').filter({ hasText: 'next review in 3 days' }).waitFor({ timeout: 5000 })
        .catch(() => { throw new AssertionFailure('the queue does not say when the passed concept is next due'); });
      assert(await due() === 'countability,yoneda-lemma', `due after passing: ${await due()}`);
      assert(await page.evaluate(() => document.activeElement.closest('.rv-row')?.dataset.concept) === 'yoneda-lemma', 'the reader is not back at the place in the queue');
      await load(page, base);
    },
  },
  {
    page: 'progress.html',
    check: async (page) => {
      const want = JSON.parse(readFileSync(join(repoRoot, 'concepts/sections.json'), 'utf8')).sections.length;
      const rows = await page.locator('.sec-row').count();
      assert(rows >= want, `progress shows ${rows} section rows, expected ≥ ${want}`);
      assert((await page.locator('.ribbon').count()) > 0, 'progress shows no achievement ribbons');
    },
  },
  ...storyPages(repoRoot).map(({ slug, name }) => ({ page: name, katex: true, check: (page) => storyCheck(page, slug) })),
  {
    page: 'tours.html',
    katex: true,
    check: async (page) => {
      const tours = await page.locator('section[id]').count();
      assert(tours >= 10, `tours shows ${tours} tour sections, expected ≥ 10`);
      // A card opens its tour alone, the bar above it stays in view on scrolling, and "All tours" goes back.
      await page.locator('.tour-card[data-tour="one-triangle"]').click();
      const open = () => page.locator('section.tour:visible').evaluateAll((els) => els.map((e) => e.id).join());
      assert(await open() === 'one-triangle', `the card opened "${await open()}"`);
      await page.locator('section.tour:visible details summary').click();
      await page.waitForTimeout(600);
      const under = await page.evaluate(() => {
        const r = document.querySelector('#tour-back .back-btn').getBoundingClientRect();
        return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.className;
      });
      assert(under === 'back-btn', `"All tours" is covered by "${under}"`);
      const at = () => page.evaluate(() => ({ y: Math.round(scrollY), focus: document.activeElement.dataset.tour || document.activeElement.closest('section.tour')?.id || '', n: history.length }));
      // Closing a tour goes back in history, which takes a moment, and the page places the focus and the scroll
      // twice, the second time on the next frame: only after that frame may a test move the focus itself.
      const closed = async (tour, how) => {
        await page.waitForFunction((id) => ![...document.querySelectorAll('section.tour')].some((s) => s.offsetParent)
          && document.activeElement.dataset.tour === id, tour, { timeout: 5000 })
          .catch(async () => { throw new AssertionFailure(`${how} left "${await open()}" open, at ${JSON.stringify(await at())}`); });
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      };
      await page.locator('#tour-back .back-btn').click();
      await closed('one-triangle', '"All tours"');
      // By keyboard: the tour's heading takes the focus; Escape and Back return to the card, where it was, adding no history.
      const card = page.locator('.tour-card[data-tour="sato-tate"]');
      await card.focus();
      const before = await at();
      const returned = async (how) => {
        await closed('sato-tate', how);
        const now = await at();
        assert(await open() === '' && now.focus === 'sato-tate' && Math.abs(now.y - before.y) < 3, `${how} returned to ${JSON.stringify(now)}, left from ${JSON.stringify(before)}`);
        return now;
      };
      await page.keyboard.press('Enter');
      await page.waitForTimeout(300);
      const inside = await at();
      assert(await open() === 'sato-tate' && await page.evaluate(() => document.activeElement.tagName) === 'H2' && inside.y === 0, `Enter on a card left the focus at ${JSON.stringify(inside)}`);
      await page.keyboard.press('Escape');
      const after = await returned('Escape');
      assert(after.n === inside.n, 'closing a tour added a history entry');
      await page.goForward();
      await page.goBack();
      await returned('Back');
    },
  },
  {
    // A first-time reader's path through the map, with real mouse and keyboard
    // input: section landmark → whole map → search result → details panel →
    // refocus from the panel → the topic section it links to → back → filter
    // to one section → clear. Ends with a concept focused so the theme check
    // also covers the details panel and the focus labels.
    page: 'mindmap.html',
    check: async (page) => {
      await page.locator('#nodes g.node').first().waitFor({ state: 'attached', timeout: 8000 });
      await page.locator('#loading').waitFor({ state: 'hidden', timeout: 30000 });
      const n = await page.locator('#nodes g.node').count();
      assert(n > 500, `mindmap has only ${n} concept nodes`);
      // The whole map draws a disc per field and nothing smaller.
      const drawn = () => page.evaluate(() => Object.fromEntries(['field-discs', 'topic-discs', 'nodes'].map((id) =>
        [id, [...document.querySelectorAll(`#${id} > .disc, #${id} > .node`)].filter((g) => g.getClientRects().length && g.getBoundingClientRect().width).length])));
      const atRest = await drawn();
      assert(atRest['field-discs'] === 13 && !atRest['topic-discs'] && !atRest.nodes,
        `the whole map should draw 13 fields only, drew ${JSON.stringify(atRest)}`);
      assert(!(await page.locator('#error-banner').isVisible()), 'mindmap error banner is visible');
      const stage = await page.locator('#stage').boundingBox();
      assert(stage.y < 140 && stage.height > VIEWPORT.height * 0.75,
        `map does not fill the viewport: top ${stage.y}px, height ${stage.height}px`);
      const tier = () => page.locator('#stage').getAttribute('data-tier');
      assert(await tier() === 'sections', `map opens at the "${await tier()}" label tier, expected sections`);

      // Section landmark: click its name on the map, fly there.
      await page.locator('.landmark', { hasText: 'Number theory' }).click();
      await waitForChange(page, tier, 'sections', 'clicking the Number theory landmark');
      await page.waitForTimeout(700);
      const ntShown = await page.evaluate(() => {
        const st = document.getElementById('stage').getBoundingClientRect();
        const ids = new Set(window.__MVConcepts.sections.sections.find((s) => s.title === 'Number theory').topics);
        let inside = 0, total = 0;
        for (const g of document.querySelectorAll('#topic-discs .disc')) {
          if (!ids.has(g.dataset.topic)) continue;
          total++;
          const r = g.getBoundingClientRect();
          if (r.x > st.left && r.right < st.right && r.y > st.top && r.bottom < st.bottom) inside++;
        }
        return inside / total;
      });
      assert(ntShown > 0.8, `after the landmark click only ${(ntShown * 100).toFixed(0)}% of Number theory is on screen`);
      assert(await tier() === 'topics', `a section click landed on the "${await tier()}" tier, expected topic names`);
      assert(!(await drawn()).nodes, 'the topics view still draws concepts');

      // Topic name: a drag that starts on it pans and is not a click; a click
      // flies to that topic's concepts.
      const tname = page.locator('.tname:visible').first();
      const topicTitle = (await tname.textContent()).trim();
      const view = () => page.locator('#viewport').getAttribute('transform');
      const before = await view();
      const tb = await tname.boundingBox();
      await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2);
      await page.mouse.down();
      await page.mouse.move(tb.x + tb.width / 2 + 60, tb.y + tb.height / 2 + 30, { steps: 6 });
      await page.mouse.up();
      await page.waitForTimeout(300);
      assert(await view() !== before && await tier() === 'topics',
        `a drag starting on the topic name "${topicTitle}" did not just pan the map`);
      await page.locator('.tname:visible', { hasText: topicTitle }).first().click();
      await waitForChange(page, tier, 'topics', `clicking the topic name "${topicTitle}"`);
      assert(await tier() === 'concepts', `a topic click landed on the "${await tier()}" tier, expected concept titles`);
      assert((await drawn()).nodes === n, 'a topic click did not bring in the concepts');
      await page.getByRole('button', { name: 'Show the whole map' }).click();
      await page.waitForTimeout(700);
      assert(await tier() === 'sections', 'the fit button did not return to the whole map');
      // The disc itself is a target too, away from its name.
      const disc = await page.locator('#field-discs .disc[data-field="Analysis"] .body').boundingBox();
      await page.mouse.click(disc.x + disc.width / 2, disc.y + disc.height * 0.85);
      await waitForChange(page, tier, 'sections', 'clicking the Analysis disc');
      await page.getByRole('button', { name: 'Show the whole map' }).click();
      await page.waitForTimeout(700);

      // Search → result → panel.
      await page.locator('#search').click();
      await page.keyboard.type('Yoneda lemma', { delay: 20 });
      const option = page.getByRole('option', { name: /The Yoneda lemma/ });
      await option.waitFor({ timeout: 3000 });
      await option.click();
      const panel = page.locator('#focus-card');
      const title = panel.locator('h2');
      await title.getByText('The Yoneda lemma').waitFor({ timeout: 3000 })
        .catch(() => { throw new AssertionFailure('choosing the search result did not open its details'); });
      assert((await page.locator('#nodes g.node.focus').getAttribute('data-id')) === 'yoneda-lemma', 'the chosen concept is not focused on the map');
      assert(page.url().includes('focus=yoneda-lemma'), `focus not reflected in the URL: ${page.url()}`);

      // Refocus from the panel, then back to Yoneda through "Leads to".
      await panel.locator('[data-list="needs"] button', { hasText: 'Functors' }).first().click();
      await title.getByText(/Functors/).waitFor({ timeout: 3000 })
        .catch(() => { throw new AssertionFailure('clicking a prerequisite in the panel did not refocus on it'); });
      await panel.locator('[data-list="leads"] button', { hasText: 'Yoneda lemma' }).first().click();
      await title.getByText('The Yoneda lemma').waitFor({ timeout: 3000 });

      // The link lands on the section that teaches it; Back restores the focus.
      await Promise.all([page.waitForURL(/category-theory\.html#yoneda-deep$/), panel.locator('a.mm-read').click()]);
      await page.waitForLoadState('load');
      await page.waitForTimeout(600);
      const top = await page.evaluate(() => document.getElementById('yoneda-deep').getBoundingClientRect().top);
      assert(Math.abs(top) < 120, `landed with the #yoneda-deep section ${Math.round(top)}px from the top of the window`);
      await page.goBack({ waitUntil: 'load' });
      await page.locator('#focus-card h2').getByText('The Yoneda lemma').waitFor({ timeout: 30000 })
        .catch(() => { throw new AssertionFailure('coming back from the topic page did not restore the focus'); });

      // Escape clears the focus.
      await page.locator('#stage').click({ position: { x: 5, y: stage.height - 5 } });
      await page.keyboard.press('Escape');
      await panel.waitFor({ state: 'hidden', timeout: 3000 })
        .catch(() => { throw new AssertionFailure('Escape did not close the details panel'); });

      // Filter to one section from the legend, then clear everything.
      await page.getByRole('button', { name: /^Fields/ }).click();
      await page.locator('#sections-panel button', { hasText: 'Number theory' }).click();
      await page.waitForTimeout(700);
      const dimmed = await page.locator('#nodes g.node.dim').count();
      assert(dimmed > n / 2, `filtering to Number theory dimmed only ${dimmed} of ${n} concepts`);
      await page.getByRole('button', { name: 'Clear all' }).click();
      await page.waitForTimeout(300);
      assert((await page.locator('#nodes g.node.dim').count()) === 0, 'Clear all left concepts dimmed');

      // Leave a concept focused for the theme check.
      await page.locator('#search').click();
      await page.keyboard.type('Yoneda lemma', { delay: 20 });
      await page.keyboard.press('Enter');
      await title.getByText('The Yoneda lemma').waitFor({ timeout: 3000 })
        .catch(() => { throw new AssertionFailure('Enter in the search box did not open the top result'); });
    },
  },
];

// Phone viewport. Everything above runs at desktop width (VIEWPORT); these
// load a topic page as a phone would (390 px, touch) and check its one-row
// top bar, the two panels it opens, and that nothing widens the page.
const PHONE_VIEWPORT = { width: 390, height: 844 };
const PHONE_PAGES = [
  { page: 'quantum-information.html', phone: true, check: phoneBarCheck },
  { page: 'pathway.html', phone: true, meta: true, check: pathwayPhoneCheck },
  { page: storyPages(repoRoot)[0].name, phone: true, meta: true, check: phoneBarCheck },
  // Both were wider than a phone screen until their widest parts were contained.
  { page: 'latex-cheatsheet.html', phone: true, meta: true, katex: true, check: phoneWidthCheck },
  { page: 'progress.html', phone: true, meta: true, check: phoneWidthCheck },
  { page: 'mobius-transformations.html', phone: true, check: (page) => phoneDragCheck(page, 'mark', [['w-tangent', 'v'], ['w-rigid', 'G'], ['w-torus', 'tau']], 'w-rigid') },
  { page: 'linear-algebra.html', phone: true, check: async (page) => { await phoneDragCheck(page, 'handle', [['w-map', 'g'], ['w-kernel', 'c2'], ['w-project', 'v'], ['w-stretch', 'angle']], 'w-det'); await phoneVerdictCheck(page); } },
  // Figures run by controls outside them, whose two ends have to be seen together.
  { page: 'probability-theory.html', phone: true, check: (page) => phoneWholeCheck(page, { widget: 'w-dml', slider: 'w-dml-scrub', press: 'w-dml-play' }) },
  { page: 'feedback-control.html', phone: true, check: (page) => phoneDragCheck(page, 'mark', [['w-poles', 'p1'], ['w-gains', 'K'], ['w-reach', 'B'], ['w-hidden', 'b']], 'w-poles') },
  { page: 'percolation.html', phone: true, check: (page) => phoneDragCheck(page, 'mark', [['w-crossing', 'p']], 'w-crossing') },
  { page: 'online-learning.html', phone: true, check: (page) => phoneDragCheck(page, 'mark', [['w-game', 'p']], 'w-game') },
  { page: 'compressed-sensing.html', phone: true, check: (page) => phoneDragCheck(page, 'mark', [['w-ball', 'turn'], ['w-frame', 'a'], ['w-soft', 'b']], 'w-ball') },
  { page: 'fluid-dynamics.html', phone: true, check: (page) => phoneDragCheck(page, 'mark', [['w-loop', 'c'], ['w-pair', 'b']], 'w-pair') },
  { page: 'proof-theory.html', phone: true, check: phoneWidthCheck },
  { page: 'transcendence.html', phone: true, check: (page) => phoneDragCheck(page, 'mark', [['w-rate', 'm']], 'w-rate') },
  { page: 'descriptive-set-theory.html', phone: true, check: phoneWidthCheck },
  { page: 'counterexamples.html', phone: true, meta: true, katex: true, check: (page) => phoneDragCheck(page, 'mark', [['w-drop-slope', 'a']], 'w-drop-slope') },
  { page: 'combinatorial-games.html', phone: true, check: phoneWidthCheck },
  { page: 'queueing-theory.html', phone: true, check: (page) => phoneDragCheck(page, 'mark', [['w-load', 'r'], ['w-spread', 'v']], 'w-load') },
  { page: 'extreme-value-theory.html', phone: true, check: (page) => phoneDragCheck(page, 'mark', [['w-max', 'x']], 'w-max') },
  { page: 'approximation-theory.html', phone: true, check: (page) => phoneDragCheck(page, 'mark', [['w-line', 'a'], ['w-line', 'b']], 'w-coins') },
  { page: 'teichmueller-theory.html', phone: true, check: (page) => phoneDragCheck(page, 'mark', [['w-torus', 'tau'], ['w-stretch', 'tau']], 'w-torus') },
  { page: 'stochastic-pdes.html', phone: true, check: (page) => phoneDragCheck(page, 'mark', [['w-dims', 'n']], 'w-average') },
  { page: 'conformal-field-theory.html', phone: true, check: (page) => phoneDragCheck(page, 'mark', [['w-cross', 'z']], 'w-ring') },
  { page: 'perfectoid-spaces.html', phone: true, check: (page) => phoneDragCheck(page, 'mark', [['w-values', 'x']], 'w-values') },
  { page: 'ordinary-differential-equations.html', phone: true, check: (page) => phoneDragCheck(page, 'mark', [['w-slope', 'p']], 'w-slope') },
  { page: 'special-functions.html', phone: true, check: (page) => phoneDragCheck(page, 'mark', [['w-nodes', 'b']], 'w-nodes') },
  { page: 'integral-transforms.html', phone: true, check: phoneWidthCheck },
  { page: 'electromagnetism.html', phone: true, check: phoneWidthCheck },
  { page: 'linear-models.html', phone: true, check: phoneWidthCheck },
  { page: 'permutation-groups.html', phone: true, check: phoneWidthCheck },
  { page: 'complex-dynamics.html', phone: true, check: (page) => phoneDragCheck(page, 'mark', [['w-pair', 'c'], ['w-newton', 'start']], 'w-pair') },
  { page: 'real-algebraic-geometry.html', phone: true, check: (page) => phoneDragCheck(page, 'mark', [['w-cusp', 'pq'], ['w-bound', 'tm']], 'w-cusp') },
  { page: 'elasticity.html', phone: true, check: phoneWidthCheck },
  { page: 'singularity-theory.html', phone: true, check: (page) => phoneDragCheck(page, 'mark', [['w-newton', 'pq'], ['w-valley', 'ab'], ['w-cup', 'P']], 'w-cup') },
  { page: 'operads.html', phone: true, check: (page) => phoneDragCheck(page, 'mark', [['w-pentagon', 'at'], ['w-swap', 'two']], 'w-swap') },
  { page: 'quiver-representations.html', phone: true, check: (page) => phoneDragCheck(page, 'mark', [['w-form', 'd'], ['w-knit', 'M']], 'w-form') },
  { page: 'noncommutative-geometry.html', phone: true, check: (page) => phoneDragCheck(page, 'mark', [['w-butterfly', 'at'], ['w-slope', 'f3']], 'w-slope') },
  { page: 'geometry-of-numbers.html', phone: true, check: (page) => phoneDragCheck(page, 'mark', [['w-basis', 'u'], ['w-pack', 'z']], 'w-basis') },
  { page: 'discrete-geometry.html', phone: true, check: (page) => phoneDragCheck(page, 'mark', [['w-lines', 'p6'], ['w-convex', 'p5'], ['w-unit', 'p3'], ['w-plane', 'A']], 'w-lines') },
  { page: 'linear-algebraic-groups.html', phone: true, check: (page) => phoneDragCheck(page, 'mark', [['w-matrix', 'v'], ['w-orbit', 'z'], ['w-flags', 'q'], ['w-roots', 'b']], 'w-matrix') },
  { page: 'symbolic-dynamics.html', phone: true, check: (page) => phoneDragCheck(page, 'mark', [['w-code', 'x']], 'w-code') },
  { page: 'universal-algebra.html', phone: true, check: (page) => phoneDragCheck(page, 'mark', [['w-glue', 'v']], 'w-glue') },
  { page: 'locally-compact-groups.html', phone: true, check: (page) => phoneDragCheck(page, 'mark', [['w-scale', 'q']], 'w-scale') },
  { page: 'statistical-decision-theory.html', phone: true, check: phoneWidthCheck },
  { page: 'survival-analysis.html', phone: true, check: phoneWidthCheck },
  { page: 'arithmetic-dynamics.html', phone: true, check: phoneWidthCheck },
  { page: 'asymptotic-methods.html', phone: true, check: phoneWidthCheck },
  { page: 'noncommutative-rings.html', phone: true, check: phoneWidthCheck },
  { page: 'spectral-sequences.html', phone: true, check: phoneWidthCheck },
  { page: 'difference-and-functional-equations.html', phone: true, check: phoneWidthCheck },
  { page: 'probabilistic-number-theory.html', phone: true, check: phoneWidthCheck },
  { page: 'metric-geometry.html', phone: true, check: phoneWidthCheck },
  { page: 'topological-vector-spaces.html', phone: true, check: phoneWidthCheck },
  { page: 'hardy-spaces.html', phone: true, check: phoneWidthCheck },
  { page: 'inequalities.html', phone: true, check: phoneWidthCheck },
  { page: 'nonstandard-analysis.html', phone: true, check: phoneWidthCheck },
  { page: 'differential-galois-theory.html', phone: true, check: phoneWidthCheck },
  { page: 'thermodynamics.html', phone: true, check: phoneWidthCheck },
  { page: 'gallery.html', phone: true, meta: true, check: phoneWidthCheck },
  { page: 'tags.html', phone: true, meta: true, check: phoneWidthCheck },
  { page: 'updates.html', phone: true, meta: true, check: async (page) => {
    await phoneWidthCheck(page);
    await page.locator('#field').selectOption('learning-theory-and-data-science');
    const bottom = await page.locator('.ru-card').first().evaluate((c) => c.getBoundingClientRect().bottom + scrollY);
    assert(bottom < PHONE_VIEWPORT.height, `the first update of a field ends at ${Math.round(bottom)} px, below the first screen`);
  } },
  { page: 'history.html', phone: true, meta: true, katex: true, check: phoneWidthCheck },
  { page: 'search.html', phone: true, meta: true, check: searchPhoneCheck },
  { page: 'topics.html', phone: true, meta: true, check: fieldStripCheck },
  { page: 'category-theory.html', phone: true, check: phoneOpeningCheck },
  { page: 'ordinary-differential-equations.html', phone: true, check: phoneOpeningCheck },
  { page: 'wavelets.html', phone: true, check: (page) => phoneSliderCheck(page, '.widget:has(#den-sigma)') },
  { page: 'ricci-flow.html', phone: true, check: (page) => phoneSliderCheck(page, '#w-surgery') },
  { page: 'mathematical-chaos.html', phone: true, check: (page) => phoneSliderCheck(page, '#w-mchaos-symbolic') },
  { page: 'microlocal-analysis.html', phone: true, check: (page) => phoneSliderCheck(page, '#w-wv-symbol') },
  { page: 'microlocal-analysis.html', phone: true, check: async (page) => { await phoneSliderCheck(page, '#ml-symbol'); await symbolFigureCheck(page); } },
  // A shared drag engine's figure, and one whose own script listens for the drag.
  { page: 'complex-analysis.html', phone: true, check: (page) => phoneFigureCheck(page, ['w-mobius-drag-board', 'w-contour-board']) },
  { page: 'real-analysis.html', phone: true, check: (page) => phoneFigureCheck(page, ['w-mvt-board']) },
  { page: 'homological.html', phone: true, check: (page) => phoneFigureCheck(page, ['rs-svg']) },
];

// The figure is on screen from edge to edge on first view, while its slider
// and button change it, and with the phone on its side; zooming in or out
// leaves the state its controls reached.
async function phoneWholeCheck(page, { widget, slider, press, reset }) {
  await phoneWidthCheck(page);
  const svg = page.locator(`#${widget} svg[data-fit=whole]:visible`), readout = page.locator(`#${widget} .readout`);
  const whole = async (when) => {
    await page.waitForTimeout(150);
    const cut = await svg.evaluate((el) => {
      const r = el.getBoundingClientRect(), b = (el.closest('.fig-fit-scroll') || el.closest('.widget')).getBoundingClientRect();
      return r.left < b.left - 1 || r.right > b.right + 1 || r.right > innerWidth;
    });
    assert(!cut, `${widget}: part of the figure is out of view ${when}`);
  };
  await whole('on first view');
  await page.locator(`#${slider}`).fill('30');
  await whole('after moving the slider');
  await page.locator(`#${press}`).tap();
  await whole(`after pressing ${press}`);
  if (/-play$/.test(press)) await page.locator(`#${press}`).tap();
  const toggle = page.locator(`#${widget} .fig-fit-toggle`);
  if (await toggle.count()) {
    const said = await readout.textContent();
    await toggle.tap();
    assert(await svg.evaluate((el) => el.getBoundingClientRect().width > el.closest('.fig-fit-scroll').clientWidth + 1), `${widget}: "Zoom in" did not enlarge the figure`);
    await toggle.tap();
    await whole('after zooming in and out');
    assert(await readout.textContent() === said, `${widget}: zooming changed the figure's state`);
  }
  await page.setViewportSize({ width: PHONE_VIEWPORT.height, height: PHONE_VIEWPORT.width });
  await whole('with the phone on its side');
  await page.setViewportSize(PHONE_VIEWPORT);
  await whole('with the phone upright again');
  if (reset) {
    await page.locator(`#${reset}`).tap();
    await whole('after a reset');
    assert(await page.locator(`#${slider}`).inputValue() === '0', `${widget}: reset left the slider where it was`);
  }
}

// The guess, the point it is compared with and the verdict are on screen
// together below the top bar, by touch and by keyboard, on a small phone; the
// answer never moves the page, and the button pressed hands its focus on.
async function phoneVerdictCheck(page) {
  await page.setViewportSize({ width: 375, height: 812 });
  const g = page.locator('#w-map-board [data-handle=g]'), at = (cls) => page.locator(`#w-map ${cls}`);
  const together = async (how, verdict) => {
    await page.waitForTimeout(150);
    const said = await at('.mv-commit-out').textContent();
    assert(verdict ? said.startsWith(verdict) : !/predict/.test(said), `w-map: ${how} said "${said}"`);
    const out = await page.evaluate(() => {
      const top = document.querySelector('nav.toc').getBoundingClientRect().bottom, w = document.getElementById('w-map');
      return [['the guess', '[data-handle=g]'], ['the image', '[data-mark=y]'], ['the verdict', '.mv-commit-out']].filter(([, q]) => {
        const r = w.querySelector(q).getBoundingClientRect();
        return r.top < top || r.bottom > innerHeight;
      }).map(([name]) => name);
    });
    assert(!out.length, `w-map: after ${how}, ${out.join(' and ')} out of view`);
  };
  const act = async (button, key) => {
    const y = await page.evaluate(() => scrollY);
    if (key) { await button.focus(); await page.keyboard.press('Enter'); } else await button.tap();
    await page.waitForTimeout(100);
    const now = await page.evaluate(() => ({ y: scrollY, in: !!document.activeElement.closest('#w-map .mv-commit') }));
    assert(now.y === y, `w-map: the page scrolled ${now.y - y}px on an answer`);
    assert(!key || now.in, 'w-map: pressing a button by keyboard lost the focus');
  };
  await page.locator('#w-map-reset').click();
  await at('.mv-commit').evaluate((el) => el.scrollIntoView({ block: 'end', behavior: 'instant' }));
  for (const key of [false, true]) {
    const how = key ? 'by keyboard' : 'by touch';
    await g.focus();
    await page.keyboard.press('ArrowRight');
    await act(at('.mv-commit-reveal'), key);
    await together(`a wrong guess ${how}`, 'Not what you predicted.');
    await act(at('.mv-commit-again'), key);
    await act(at('.mv-linkbtn:visible').first(), key);
    await together(`"just show me" ${how}`, '');
    await act(at('.mv-commit-again'), key);
  }
  // From wherever G stands to Tx = (1, -1), half a unit at a time.
  const place = async () => (await g.getAttribute('aria-label')).replace(/\u2212/g, '-').match(/\((-?[\d.]+), (-?[\d.]+)\)/).slice(1).map(Number);
  await g.focus();
  for (let i = 0; i < 20; i++) {
    const [x, y] = await place();
    if (x === 1 && y === -1) break;
    await page.keyboard.press(x < 1 ? 'ArrowRight' : x > 1 ? 'ArrowLeft' : y > -1 ? 'ArrowDown' : 'ArrowUp');
  }
  await act(at('.mv-commit-reveal'), true);
  await together('a correct guess', 'Your prediction holds.');
}

// A finger that lands on a figure's point moves the point, not the page. Sent
// as raw touches: Playwright's tap has no drag, and a synthetic DOM event
// would never make the browser scroll. `points` names each one by its widget
// and its data-<attr>; `swiped` is the widget whose chart is then swiped.
async function phoneDragCheck(page, attr, points, swiped) {
  await phoneWidthCheck(page);
  const cdp = await page.context().newCDPSession(page);
  for (const [widget, mark] of points) {
    const handle = page.locator(`#${widget}-board [data-${attr}=${mark}]`);
    await handle.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.waitForTimeout(300);
    const box = await handle.boundingBox(), said = await handle.getAttribute('aria-label');
    const x = box.x + box.width / 2, y = box.y + box.height / 2, top = await page.evaluate(() => scrollY);
    const touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    await touch('touchStart', [{ x, y }]);
    for (let i = 1; i <= 8; i++) await touch('touchMove', [{ x: x + 3 * i, y: y - 5 * i }]);
    await touch('touchEnd', []);
    await page.waitForTimeout(200);
    const now = await handle.boundingBox(), moved = await page.evaluate(() => scrollY) - top;
    assert(moved === 0, `${widget}: dragging ${mark} with a finger scrolled the page ${moved}px`);
    // A mark that lives on a horizontal axis can follow the finger to the right only.
    assert(await handle.getAttribute('aria-label') !== said && (now.y < box.y - 5 || (Math.abs(now.y - box.y) < 1 && now.x > box.x + 5)), `${widget}: ${mark} did not follow the finger`);
  }
  // Off its points a chart still holds the page; the tick numbers beside it scroll it, so a reader can get past.
  const board = page.locator(`#${swiped}-board`);
  for (const [where, x, holds] of [['inside a chart', 0.3, true], ['on the tick numbers', 0.03, false]]) {
    await board.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.waitForTimeout(300);
    const box = await board.boundingBox(), top = await page.evaluate(() => scrollY);
    const at = { x: box.x + box.width * x, y: box.y + box.height * 0.4 };
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
    for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: at.x, y: at.y - 12 * i }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(300);
    const moved = await page.evaluate(() => scrollY) - top;
    assert((moved === 0) === holds, `${swiped}: a swipe ${where} scrolled the page ${moved}px`);
  }
  // The same for a picture in space: the finger turns it, seen by a name that moves with it.
  const stage = page.locator('#w-orbit-stage canvas');
  if (!(await stage.count())) return;
  await stage.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForTimeout(300);
  const box = await stage.boundingBox(), top = await page.evaluate(() => scrollY), x = box.x + box.width / 2, y = box.y + box.height / 2;
  const nameTop = () => page.locator('#w-orbit-stage [data-dot=P]').evaluate((el) => el.style.top), before = await nameTop();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - 8 * i }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(300);
  assert(await page.evaluate(() => scrollY) === top, 'w-orbit: a finger on the sphere scrolled the page');
  assert(before && await nameTop() !== before, 'w-orbit: a finger did not turn the sphere');
}

// Every slider on the page has a track a finger can use, and a finger drags
// those of `widget` through their middle to both ends, the widget redrawing.
async function phoneSliderCheck(page, widget) {
  const phone = page.viewportSize();
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  for (const width of [320, 375, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await page.waitForTimeout(200);
    const short = await page.evaluate(() => [...document.querySelectorAll('input[type=range]')]
      .map((e) => ({ id: e.id, w: e.getBoundingClientRect().width, h: e.getBoundingClientRect().height }))
      .filter((r) => r.w && (r.w < 140 || r.h < 24)).map((r) => `${r.id} ${Math.round(r.w)}×${Math.round(r.h)}`));
    assert(!short.length, `at ${width}px these sliders are too small for a finger: ${short.join(', ')}`);
    const sliders = page.locator(`${widget} input[type=range]`);
    assert(await sliders.count(), `no slider in ${widget}`);
    for (const slider of await sliders.all()) {
      await slider.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await page.waitForTimeout(150);
      const box = await slider.boundingBox(), y = box.y + box.height / 2;
      const at = () => slider.evaluate((el) => (el.value - el.min) / (el.max - el.min));
      const look = () => page.locator(widget).innerHTML();
      const seen = [], drawn = new Set();
      await touch('touchStart', { x: box.x + box.width / 2, y });
      for (const f of [0.5, 0.3, -0.05, 0.4, 0.7, 1.05]) {
        await touch('touchMove', { x: box.x + box.width * f, y });
        await page.waitForTimeout(60);
        seen.push(await at());
        drawn.add(await look());
      }
      await touch('touchEnd');
      const id = await slider.getAttribute('id');
      assert(seen[2] === 0 && seen[5] === 1 && seen[4] > 0 && seen[4] < 1, `at ${width}px a finger took #${id} through ${seen.map((v) => v.toFixed(2)).join(', ')}, not to both ends`);
      assert(drawn.size >= 3, `at ${width}px ${widget} did not redraw as #${id} was dragged`);
    }
  }
  await page.setViewportSize(phone);
}

// No slider on a topic page collapses in a phone's width: a row that does not
// wrap leaves the track a few px, or none, and only the thumb shows.
const MIN_TRACK_PX = 110;
async function sliderWidthCheck(page) {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(100);
  const short = await page.evaluate((min) => [...document.querySelectorAll('.widget input[type=range]')]
    .filter((e) => e.offsetParent && e.getBoundingClientRect().width < min)
    .map((e) => `#${e.id} of #${e.closest('.widget').id} (${Math.round(e.getBoundingClientRect().width)} px)`), MIN_TRACK_PX);
  await page.setViewportSize(VIEWPORT);
  assert(!short.length, `at 375px wide these sliders have collapsed below ${MIN_TRACK_PX}px: ${short.join(', ')}`);
}

// A topic's opening on a phone: the title at the phone size, each line of
// links the width of the page, and the service mark (on a built site) out of
// the text's way, in the "more" panel.
async function phoneOpeningCheck(page) {
  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 800 });
    await page.waitForTimeout(200);
    const r = await page.evaluate(() => ({
      title: parseFloat(getComputedStyle(document.querySelector('.hero h1')).fontSize) / parseFloat(getComputedStyle(document.documentElement).fontSize),
      main: document.querySelector('.page-context').getBoundingClientRect().width,
      rows: [...document.querySelectorAll('.page-context .ctx-value')].map((v) => v.getBoundingClientRect().width),
      mark: document.querySelector('.mv-service-mark')?.getClientRects().length,
    }));
    assert(r.title < 2.2, `at ${width}px the title is ${r.title}rem, the desktop size`);
    assert(r.rows.length && r.rows.every((w) => w > r.main - 2), `at ${width}px the opening's links have ${r.rows.map(Math.round)} of ${Math.round(r.main)}px`);
    assert(!r.mark, `at ${width}px the service mark lies over the page`);
    await phoneWidthCheck(page);
  }
  // Text at twice the size: "more" stays on the screen and the title is not cut off.
  const big = await page.addStyleTag({ content: 'html{font-size:200% !important}' });
  await page.setViewportSize({ width: 320, height: 800 });
  await page.waitForTimeout(200);
  const at200 = await page.evaluate(() => ({ more: document.querySelector('.toc-more-btn').getBoundingClientRect().right,
    cut: [...document.querySelectorAll('.hero h1, .ctx-value')].some((e) => e.scrollWidth > e.clientWidth + 1 && e.clientWidth) }));
  assert(at200.more <= 320 && !at200.cut, `with text at 200% "more" ends at ${Math.round(at200.more)}px and the opening is ${at200.cut ? '' : 'not '}cut off`);
  await big.evaluate((el) => el.remove());
  const mark = page.locator('.mv-service-mark');
  if (!(await mark.count())) return;
  await page.locator('nav.toc .toc-more-btn').tap();
  assert(await mark.isVisible(), 'the "more" panel does not show the service mark');
  await page.keyboard.press('Escape');
}

async function phoneWidthCheck(page) {
  const w = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  assert(w.sw <= w.cw, `page is ${w.sw}px wide on a ${w.cw}px phone screen`);
}

// A swipe up inside a figure the reader drags leaves the page where it is, and
// a finger that lands beside a handle still drags it. Real touches, through
// the DevTools protocol: Playwright's own touch input only taps.
async function phoneFigureCheck(page, ids) {
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const swipe = async (x, y, dx, dy) => {
    await touch('touchStart', { x, y });
    for (let i = 1; i <= 8; i++) { await touch('touchMove', { x: x + (dx * i) / 8, y: y + (dy * i) / 8 }); await page.waitForTimeout(16); }
    await touch('touchEnd');
    await page.waitForTimeout(250);
  };
  for (const id of ids) {
    const fig = page.locator(`#${id}`);
    await fig.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.waitForTimeout(250);
    const box = await fig.boundingBox();
    const y0 = await page.evaluate(() => scrollY);
    await swipe(box.x + 12, box.y + box.height - 12, 0, -100);
    const y1 = await page.evaluate(() => scrollY);
    assert(y1 === y0, `a swipe inside #${id} scrolled the page by ${y1 - y0}px`);
    const handle = await fig.evaluate((el) => {
      const h = el.querySelector('[style*="grab"], [role="slider"], .mv-handle')?.getBoundingClientRect();
      return h && { x: h.x + h.width / 2, y: h.y + h.height / 2 };
    });
    assert(handle, `no handle found in #${id}`);
    const before = await fig.innerHTML();
    await swipe(handle.x + 14, handle.y, 25, -10);
    assert(await fig.innerHTML() !== before, `a finger beside the handle in #${id} did not drag it`);
  }
}

async function phoneBarCheck(page) {
  const navBottom = () => page.evaluate(() => document.querySelector('nav.toc').getBoundingClientRect().bottom);
  const first = await page.evaluate(() => ({
    h: document.querySelector('nav.toc').getBoundingClientRect().height,
    sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
    sections: [...document.querySelectorAll('nav.toc button')].filter((b) => b.offsetParent && /Contents/.test(b.textContent)).length,
  }));
  assert(first.h < 64, `top bar is ${first.h}px tall on a phone, expected under 64`);
  assert(first.sw <= first.cw, `page is ${first.sw}px wide on a ${first.cw}px phone screen`);
  assert(first.sections === 1, `${first.sections} visible "Contents" buttons in the top bar, expected 1`);

  // Contents: the drawer opens, and a section link lands its heading just below the bar.
  await page.locator('nav.toc .sidetoc-drawer-toggle').tap();
  await page.locator('aside.sidetoc.is-drawer-open').waitFor({ timeout: 2000 })
    .catch(() => { throw new AssertionFailure('tapping Contents did not open the section drawer'); });
  const link = page.locator('aside.sidetoc a').nth(2);
  const id = (await link.getAttribute('href')).slice(1);
  await link.tap();
  await page.waitForTimeout(900);
  const landed = await page.evaluate((sid) => ({
    top: document.getElementById(sid).querySelector('h2, h3').getBoundingClientRect().top,
    open: document.querySelector('aside.sidetoc').classList.contains('is-drawer-open'),
  }), id);
  const bottom = await navBottom();
  assert(!landed.open, 'the section drawer stayed open after choosing a section');
  assert(landed.top >= bottom - 1 && landed.top <= bottom + 40,
    `section #${id}'s heading landed at ${Math.round(landed.top)}px, not just below the bar (bottom ${Math.round(bottom)}px)`);

  // More: opens with focus inside, readable in every theme, closes on Escape
  // (focus back on the button) and on a tap outside.
  const more = page.locator('nav.toc .toc-more-btn');
  const panel = page.locator('#toc-more');
  await more.tap();
  assert(await panel.isVisible(), 'tapping "more" did not open its panel');
  assert((await more.getAttribute('aria-expanded')) === 'true', '"more" button not aria-expanded while its panel is open');
  assert(await page.evaluate(() => document.getElementById('toc-more').contains(document.activeElement)), 'focus did not move into the open "more" panel');
  const unreadable = await themeChecks(page, 'with the "more" panel open', { restore: true });
  assert(!unreadable.length, unreadable.join('\n    - '));
  await page.keyboard.press('Escape');
  assert(await panel.isHidden(), 'Escape did not close the "more" panel');
  assert(await more.evaluate((b) => b === document.activeElement), 'focus did not return to "more" when its panel closed');
  await more.tap();
  const open = await panel.boundingBox();
  await page.touchscreen.tap(8, open.y + open.height + 40);
  await page.waitForTimeout(100);
  assert(await panel.isHidden(), 'a tap outside did not close the "more" panel');
  await barFocusCheck(page);
}

// The bar by keyboard, and at the widths between a phone and a desktop: Tab
// reaches every control in the panel and comes round through the button; the
// bar never widens the page; and a resize that ends the compact bar closes
// the panel without losing focus.
async function barFocusCheck(page) {
  const more = page.locator('nav.toc .toc-more-btn');
  const at = () => page.evaluate(() => {
    const a = document.activeElement;
    return a.matches('.toc-more-btn') ? 'more' : a.closest('#toc-more') ? a.name || a.textContent || a.closest('label')?.textContent : `outside (${a.tagName})`;
  });
  await more.focus();
  await page.keyboard.press('Enter');
  const forward = [await at()];
  while (forward.at(-1) !== 'more' && forward.length < 30) { await page.keyboard.press('Tab'); forward.push(await at()); }
  // One stop per radio group: its arrow keys do the rest.
  const want = await page.evaluate(() => {
    const stops = [...document.querySelectorAll('#toc-more :is(input, a[href], button)')]
      .filter((e) => e.getClientRects().length && !e.disabled && (e.type !== 'radio' || e.checked));
    return [...stops.map((e) => e.name || e.textContent || e.closest('label')?.textContent), 'more'];
  });
  assert(want[0] === 'q' && want.some((n) => /^mv-theme/.test(n)) && forward.join() === want.join(),
    `Tab in the "more" panel went [${forward}], expected [${want}]`);
  const back = [];
  while (back.at(-1) !== 'more' && back.length < 30) { await page.keyboard.press('Shift+Tab'); back.push(await at()); }
  assert(back.join() === [...want.slice(0, -1).reverse(), 'more'].join(), `Shift+Tab in the "more" panel went [${back}]`);
  await page.keyboard.press('Escape');

  const phone = page.viewportSize();
  for (const width of [320, 700, 701, 768, 1024, 1180, 1181, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.waitForTimeout(100);
    const w = await page.evaluate(() => ({ bar: document.querySelector('nav.toc').scrollWidth, page: document.documentElement.clientWidth }));
    assert(w.bar <= w.page, `the top bar is ${w.bar}px wide in a ${w.page}px window`);
    assert(await more.isVisible() || await page.locator('.mv-reader-btn').isVisible(), `at ${width}px the bar shows neither "more" nor Display`);
  }
  // The page hears of a new size in the frame after it: act once that has run,
  // or the late event closes the panel this opens.
  const resized = async (/** @type {number} */ width) => {
    await page.setViewportSize({ width, height: 800 });
    await page.waitForFunction((w) => innerWidth === w, width);
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  };
  await resized(768);
  await more.focus();
  await page.keyboard.press('Enter');
  await page.locator('#toc-more input[type=radio]:checked').first().focus();
  await resized(1280);
  const grown = await page.evaluate(() => ({ open: document.querySelector('.toc-more-btn').getAttribute('aria-expanded'),
    on: document.activeElement.className }));
  assert(grown.open === 'false' && grown.on === 'mv-reader-btn', `growing the window left "more" expanded=${grown.open}, focus on "${grown.on}"`);
  await page.setViewportSize(phone);
}

// search.html on a phone: the box and the first result on one small screen,
// the box where it was before anything was typed, and no result widening the page.
async function searchPhoneCheck(page) {
  await barFocusCheck(page);
  for (const [width, height] of [[375, 667], [320, 667], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.locator('#q').fill('');
    await page.locator('#recent').waitFor({ state: 'visible' });
    const top = () => page.locator('#q').evaluate((q) => q.getBoundingClientRect().top + scrollY);
    const before = await top();
    for (const q of ['Algebra', 'galois']) {
      await page.locator('#q').fill(q);
      await page.locator('#results .hit mark', { hasText: new RegExp(q, 'i') }).first().waitFor({ timeout: 5000 });
      assert(await top() === before, `the search box moved from ${before}px to ${await top()}px on typing "${q}"`);
      const title = await page.locator('#results .htitle').first().evaluate((t) => t.getBoundingClientRect().bottom + scrollY);
      assert(title < height, `at ${width}×${height} the first result for "${q}" ends ${Math.round(title)}px down`);
      await phoneWidthCheck(page);
    }
  }
}

// topics.html on a phone: the row of fields shows the selected one, however it
// was selected, without moving the page.
async function fieldStripCheck(page) {
  for (const width of [390, 375, 320]) {
    await page.setViewportSize({ width, height: 700 });
    for (const field of ['learning-theory-and-data-science', 'logic-and-foundations', 'number-theory', null]) {
      if (field) await page.evaluate((f) => { location.hash = f; }, field); else await page.goBack();
      await page.waitForTimeout(200);
      const r = await page.evaluate(() => {
        const a = document.querySelector('.sj-link[aria-current]').getBoundingClientRect();
        return { left: a.left, right: a.right, y: scrollY, on: document.activeElement.tagName };
      });
      assert(r.left >= 0 && r.right <= width, `at ${width}px ${field || 'the field gone back to'} sits at ${Math.round(r.left)} to ${Math.round(r.right)}px in the row`);
      assert(r.y === 0 && r.on === 'BODY', `choosing ${field || 'Back'} scrolled the page ${r.y}px, focus on ${r.on}`);
    }
  }
}

// search.html: Enter opens a result of the query in the field, never of the
// one before it, however soon it follows. Pasting and the keys after it are
// sent in one task, so they always beat the delay before a typed search.
// Links are recorded instead of followed. Ends with a search on screen.
async function searchEnterCheck(page) {
  await page.evaluate(() => {
    window.__opened = [];
    document.getElementById('results').addEventListener('click', (e) => {
      const a = e.target.closest('a.hit');
      if (a) { e.preventDefault(); window.__opened.push(a.querySelector('.htitle').textContent); }
    });
    localStorage.removeItem('mvnb.search.recent.v1');
  });
  const pasteThen = (text, ...keys) => page.evaluate(([t, ks]) => {
    const q = document.getElementById('q');
    window.__opened.length = 0;
    q.value = t;
    q.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste' }));
    for (const key of ks) q.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    return { opened: [...window.__opened], recent: JSON.parse(localStorage.getItem('mvnb.search.recent.v1') || '[]'),
      titles: [...document.querySelectorAll('#results .hit .htitle')].map((x) => x.textContent) };
  }, [text, keys]);

  let got = await pasteThen('Galois', 'Enter');
  assert(got.opened.length === 1 && /galois/i.test(got.opened[0]), `"Galois" pasted over "Yoneda", then Enter, opened [${got.opened}]`);
  assert(got.recent[0] === 'Galois' && !got.recent.includes('Yoneda'), `it left the recent searches [${got.recent}]`);
  got = await pasteThen('zzqxj', 'Enter');
  assert(got.opened.length === 0, `a query with no results opened "${got.opened}"`);
  got = await pasteThen('Yoneda', 'ArrowDown', 'ArrowDown', 'Enter');
  assert(got.titles.length > 1 && got.opened[0] === got.titles[1], `pasting, two ArrowDowns and Enter opened "${got.opened}", not the second result "${got.titles[1]}"`);
  assert(!got.recent.includes('zzqxj'), 'a query with no results is in the recent searches');
  await pasteThen('Yoneda', 'ArrowDown');
  got = await pasteThen(',', 'Enter');
  assert(got.opened.length === 0 && got.titles.length === 0, `a query of only a comma opened "${got.opened}"`);
  await pasteThen('Yoneda', 'ArrowDown');
  got = await pasteThen('', 'Enter');
  assert(got.opened.length === 0 && got.titles.length === 0, `Enter in the cleared field opened "${got.opened}"`);

  // At a reader's pace: the arrow keys choose, and the choice outlasts a pause.
  await page.locator('#q').fill('Yoneda');
  await page.locator('#results .hit').first().waitFor({ timeout: 5000 });
  await page.waitForTimeout(200);
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowUp');
  await page.waitForTimeout(200);
  // The choice is announced, in the same words a reader sees marked.
  const [said, marked] = await page.evaluate(() => [document.getElementById('chosen').textContent, document.querySelector('#results .hit.active .htitle').textContent]);
  assert(said.startsWith(marked), `the chosen result "${marked}" is announced as "${said}"`);
  await page.keyboard.press('Enter');
  const [opened, second] = await page.evaluate(() => [window.__opened.join(), document.querySelectorAll('#results .hit .htitle')[1].textContent]);
  assert(opened === second, `three ArrowDowns, an ArrowUp and Enter opened "${opened}", not the second result "${second}"`);
  await page.keyboard.press('Escape');
  assert(await page.locator('#chosen').textContent() === '', 'Escape left the chosen result announced');
  await page.locator('#q').fill('Yoneda');
  await page.locator('#results .hit').first().waitFor({ timeout: 5000 });
}

// pathway.html (see its PAGES entry).
async function pathwayCheck(page) {
  const terminus = page.locator('.pw-terminus .pw-row');
  await terminus.waitFor({ timeout: 8000 });
  const shown = (sel) => page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth;
  }, sel);
  // On load, without scrolling: the goal, the progress, the next concept with
  // its link, and the goal at the end of the route.
  for (const [sel, what] of [['#pw-goal-title', 'the goal'], ['#pw-progress-text', 'the progress'],
    ['#pw-next-body .pw-primary', 'the link to the next concept'], ['.pw-terminus .pw-row', "the goal's row in the route"]]) {
    assert(await shown(sel), `${what} is not on screen at load`);
  }
  const studyHref = await page.locator('#pw-next-body .pw-primary').getAttribute('href');
  assert(/^\.\/[a-z0-9-]+\.html#/.test(studyHref), `the next concept's link is ${studyHref}, not a topic page section`);
  const title = () => page.locator('#pw-goal-title').innerText();
  const progress = () => page.locator('#pw-progress-text').innerText();
  const firstGoal = await title();
  assert(/^0 of \d+ concepts mastered/.test(await progress()), `progress at load reads "${await progress()}"`);

  // "n" chooses the next concept in the route and shows its details.
  await page.locator('body').click({ position: { x: 5, y: 880 } });
  await page.keyboard.press('n');
  const selected = page.locator('.pw-c.is-selected');
  await selected.locator('.pw-detail:not([hidden])').waitFor({ timeout: 3000 })
    .catch(() => { throw new AssertionFailure('"n" did not open the next concept\'s details'); });
  assert(await page.evaluate(() => document.activeElement && document.activeElement.closest('.pw-c.is-selected') !== null),
    'after "n" focus is not on the chosen concept');
  // Arrow keys move along the route; Enter chooses.
  await page.keyboard.press('ArrowDown');
  const lockedId = await page.evaluate(() => document.activeElement.closest('.pw-c')?.dataset.id || '');
  assert(lockedId, 'ArrowDown did not move to the next concept row');
  await page.keyboard.press('Enter');
  const detail = page.locator(`.pw-c[data-id="${lockedId}"] .pw-detail:not([hidden])`);
  await detail.waitFor({ timeout: 3000 }).catch(() => { throw new AssertionFailure('Enter on a concept row did not show its details'); });
  assert((await detail.innerText()).includes('Needs'), 'a concept\'s details do not say what it needs');
  // A needed concept in the details is chosen with the mouse.
  const need = detail.locator('.pw-link').first();
  const needTitle = (await need.innerText()).trim();
  await need.click();
  await page.locator('.pw-c.is-selected .pw-ct', { hasText: needTitle }).first().waitFor({ timeout: 3000 })
    .catch(() => { throw new AssertionFailure(`choosing "${needTitle}" in the details did not select it`); });

  // Marking the next concept mastered without the quiz, then Undo.
  await page.locator('#pw-next-body [data-act="know"]').click();
  await waitForChange(page, progress, await progress(), 'progress after "mark it mastered"').catch(() => {});
  assert(/^1 of /.test(await progress()), `after marking one concept mastered the progress reads "${await progress()}"`);
  await page.locator('#pw-status [data-act="undo"]').click();
  await page.waitForTimeout(100);
  assert(/^0 of /.test(await progress()), `Undo did not restore the progress: "${await progress()}"`);
  await pathwayUndoCheck(page);

  // A topic heading opens and closes its concepts.
  const head = page.locator('.pw-head').first();
  const was = await head.getAttribute('aria-expanded');
  await head.click();
  assert((await page.locator('.pw-head').first().getAttribute('aria-expanded')) !== was, 'clicking a topic did not open or close it');

  // The goal picker: a field (no more than fifteen), then a goal in it.
  await page.locator('#pw-change').click();
  const picker = page.locator('#pw-picker');
  assert(await picker.isVisible(), 'Change goal did not open the goal picker');
  const nFields = await picker.locator('.pw-pf').count();
  assert(nFields > 1 && nFields <= 15, `the picker offers ${nFields} fields`);
  await picker.locator('.pw-pf', { hasText: 'Analysis' }).click();
  const goals = picker.locator('.pw-pg');
  const nGoals = await goals.count();
  assert(nGoals > 0 && nGoals <= 15, `Analysis offers ${nGoals} goals`);
  const pick = goals.filter({ hasNotText: 'Your goal now' }).first();
  const pickTitle = (await pick.locator('.pw-pg-t').innerText()).trim();
  await pick.click();
  await waitForChange(page, title, firstGoal, 'the goal after picking another');
  assert((await title()).trim() === pickTitle, `picked "${pickTitle}", the page shows "${await title()}"`);
  assert(await picker.isHidden(), 'the picker stayed open after choosing a goal');
  assert(await shown('.pw-terminus .pw-row'), "the new goal's row is not on screen");
  // Escape closes the picker and returns focus to its button.
  await page.locator('#pw-change').click();
  await page.keyboard.press('Escape');
  assert(await picker.isHidden(), 'Escape did not close the goal picker');
  assert(await page.locator('#pw-change').evaluate((b) => b === document.activeElement), 'focus did not return to Change goal');

  // Back returns to the previous goal.
  await page.goBack();
  await waitForChange(page, title, pickTitle, 'the goal after Back');
  assert((await title()) === firstGoal, `Back shows "${await title()}", expected "${firstGoal}"`);

  // Erasing progress asks in the page first; "Keep it" leaves everything.
  await page.locator('#pw-erase').click();
  assert(await page.locator('#pw-erase-confirm').isVisible(), 'Erase all progress did not ask first');
  assert(await page.locator('#pw-erase-yes').isHidden(), 'with nothing mastered, the question still offers to erase');
  await page.locator('#pw-erase-no').click();
  assert(await page.locator('#pw-erase-confirm').isHidden(), '"Keep it" did not close the question');

  // The copied route is pasted into notes elsewhere, so its links are full addresses.
  await page.evaluate(() => {
    window.__copied = [];
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { window.__copied.push(String(t)); return Promise.resolve(); } } });
  });
  await page.locator('#pw-copy-route').click();
  await page.waitForFunction(() => window.__copied.length > 0, null, { timeout: 3000 })
    .catch(() => { throw new AssertionFailure('"Copy the route" put nothing on the clipboard'); });
  const copiedLinks = await page.evaluate(() => [...window.__copied[0].matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]));
  assert(copiedLinks.length > 0, 'the copied route has no links');
  const relative = copiedLinks.filter((h) => !/^(https?|file):\/\/.+\.html#/.test(h));
  assert(relative.length === 0, `the copied route has ${relative.length} link(s) that are not full addresses, e.g. ${relative[0]}`);

  // The goal survives a bare visit; ?capstone= picks its goal.
  // load(), not a bare goto: the contrast check runs when this check returns,
  // and must not sample the page during its fade-in.
  await load(page, page.url().replace(/\?.*$/, ''));
  await terminus.waitFor({ timeout: 8000 });
  assert((await title()) === firstGoal, `a bare visit shows "${await title()}", expected the reader's goal "${firstGoal}"`);
  await load(page, page.url().replace(/\?.*$/, '') + '?capstone=capstone-residue-theorem');
  await terminus.waitFor({ timeout: 8000 });
  assert(/residue theorem/i.test(await title()), `?capstone=capstone-residue-theorem shows "${await title()}"`);
  await page.locator('.pw-terminus .pw-row').click();
  await page.locator('.pw-terminus .pw-detail:not([hidden])').waitFor({ timeout: 3000 })
    .catch(() => { throw new AssertionFailure("clicking the goal's row did not show its details"); });

  // The route whose steps say what they are for (concepts' `why`): the next
  // concept's line, and a sentence under every concept the goal needs.
  await load(page, page.url().replace(/\?.*$/, '') + '?goal=solvability-by-radicals');
  await terminus.waitFor({ timeout: 8000 });
  assert(/^Why this step\? For .+: .+/.test(await page.locator('#pw-next-body .pw-next-why').innerText()), 'the next concept does not say why it is on the route');
  await terminus.click();
  const whys = await page.locator('.pw-terminus .pw-detail li').evaluateAll((ls) => ls.map((l) => !!l.querySelector('.pw-why')));
  assert(whys.length > 0 && whys.every(Boolean), `${whys.filter((w) => !w).length} of the goal's ${whys.length} prerequisites do not say what they are for`);
}

// "Mark as not mastered", Undo and a reload keep the record a concept had, at
// each tier; a record another tab has changed in between is left alone. Ends
// with nothing mastered and the page as it was before.
async function pathwayUndoCheck(page) {
  const url = page.url();
  const id = await page.locator('.pw-terminus .pw-c').getAttribute('data-id');
  const read = () => page.evaluate((k) => JSON.parse(localStorage.getItem('mvnb.progress.v1') || '{}')[k], id);
  const write = (rec) => page.evaluate(([k, r]) => localStorage.setItem('mvnb.progress.v1', JSON.stringify(r ? { [k]: r } : {})), [id, rec]);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const unmark = async (rec) => {
    await write(rec);
    await load(page, url.replace(/[?#].*$/, '') + `?goal=${encodeURIComponent(id)}&selected=${encodeURIComponent(id)}`);
    await page.locator('.pw-terminus [data-act="unknow"]').click();
    assert((await read()) === undefined, `"Mark as not mastered" left ${JSON.stringify(await read())}`);
  };
  const undo = async () => {
    await page.locator('#pw-status [data-act="undo"]').click();
    return page.locator('#pw-status').innerText();
  };
  const at = 1700000000000;
  for (const rec of [{ v1: true, hard: false, expert: false, at }, { v1: true, hard: true, expert: false, at }, { v1: true, hard: true, expert: true, at }]) {
    await unmark(rec);
    const said = await undo();
    assert(/is as it was/.test(said), `after Undo the page says "${said}"`);
    await load(page, page.url());
    assert(same(await read(), rec), `after unmark, Undo and reload the record is ${JSON.stringify(await read())}, was ${JSON.stringify(rec)}`);
    assert(await page.locator('.pw-terminus [data-act="unknow"]').isVisible(), 'after Undo and a reload the concept is not shown as mastered');
  }
  const newer = { v1: true, hard: false, expert: false, at: at + 1 };
  await unmark({ v1: true, hard: true, expert: true, at });
  await write(newer);
  const said = await undo();
  assert(/has changed since/.test(said), `Undo after another tab's change says "${said}"`);
  assert(same(await read(), newer), `Undo overwrote another tab's record: ${JSON.stringify(await read())}`);
  await write(null);
  await load(page, url);
}

async function pathwayPhoneCheck(page) {
  await page.locator('.pw-terminus .pw-row').waitFor({ timeout: 8000 });
  const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  assert(m.sw <= m.cw, `pathway is ${m.sw}px wide on a ${m.cw}px phone screen`);
  await page.locator('#pw-next-body .pw-primary').waitFor({ state: 'visible', timeout: 3000 });
  await page.locator('#pw-change').tap();
  await page.locator('.pw-pf').nth(2).tap();
  await page.locator('.pw-pg').first().tap();
  await page.locator('#pw-picker').waitFor({ state: 'hidden', timeout: 3000 })
    .catch(() => { throw new AssertionFailure('choosing a goal on a phone did not close the picker'); });
  const after = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  assert(after, 'pathway is wider than the phone screen after changing goal');
  await page.locator('.pw-head').first().tap();
  await page.locator('.pw-row').first().tap();
  await page.locator('.pw-detail:not([hidden])').first().waitFor({ timeout: 3000 })
    .catch(() => { throw new AssertionFailure('tapping a concept on a phone did not show its details'); });
}

// ---------------------------------------------------------------------------
// Known failures on today's tree, keyed by page file name. Each entry is a
// list of regexes matched against error strings that would otherwise fail
// the page. Keep this EMPTY unless a page has a real, tracked bug — an entry
// here is a debt, not a fix. No page currently needs one. (updates.html
// renders commit subjects that contain literal `$$` — not math, but it would
// trip the raw-TeX check; meta pages outside the sample are load-only.)
// ---------------------------------------------------------------------------
const KNOWN_FAILURES = {};

const VIEWPORT = { width: 1280, height: 900 };
const CONCURRENCY = 4;
// No page needs a third of this (the slowest take about 30 s in Firefox).
const PAGE_LIMIT_MS = 120000;
// A page with more interactions than this is tested in parts, each on a fresh
// load of the page, so that a long chapter stays within the limit and CI's
// shards share it out.
const PART_STEPS = 20;
const NAV_TIMEOUT_MS = 45000;
const CHANGE_TIMEOUT_MS = 3000;

// ---------------------------------------------------------------------------

class AssertionFailure extends Error {}
function assert(cond, msg) {
  if (!cond) throw new AssertionFailure(msg);
}

let _topicSlugs;
function topicSlugs() {
  _topicSlugs ??= readdirSync(join(repoRoot, 'content'))
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.slice(0, -5));
  return _topicSlugs;
}

function parseArgs(argv) {
  const out = { only: null, headed: false, allPages: false, root: repoRoot, browser: 'firefox', shard: null };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--only') out.only = argv[++i].split(',').map((s) => s.trim().replace(/\.html$/, ''));
    else if (argv[i] === '--headed') out.headed = true;
    else if (argv[i] === '--all-pages') out.allPages = true;
    else if (argv[i] === '--root') out.root = resolve(argv[++i]);
    else if (argv[i] === '--browser' && ['chromium', 'firefox'].includes(argv[i + 1])) out.browser = argv[++i];
    else if (argv[i] === '--shard') {
      const [, k, n] = (argv[++i] || '').match(/^([1-9]\d*)\/([1-9]\d*)$/) || [];
      if (!k || +k > +n) {
        console.error('--shard takes k/n with 1 <= k <= n, such as 2/4');
        process.exit(2);
      }
      out.shard = { k: +k, n: +n };
    } else if (argv[i] === '--help' || argv[i] === '-h') {
      console.log('usage: node scripts/test-browser-smoke.mjs [--only page1,page2] [--all-pages] [--root dir] [--browser firefox|chromium] [--shard k/n] [--headed]');
      process.exit(0);
    } else {
      console.error(`unknown argument: ${argv[i]}`);
      process.exit(2);
    }
  }
  return out;
}

async function waitForChange(page, read, before, what) {
  const deadline = Date.now() + CHANGE_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if ((await read()) !== before) return;
    await page.waitForTimeout(100);
  }
  throw new AssertionFailure(`${what}: no DOM change within ${CHANGE_TIMEOUT_MS} ms`);
}

// Firefox logs this for a MathML element it lays out while the page is still
// arriving: when the HTML received so far ends inside an <msub>, the element
// has one child until the rest comes a moment later. Pages whose maths is
// typeset at build time log it on a few loads in a hundred, scripts or no
// scripts. It is not an error in the page. Maths that is malformed for good
// is: validate-katex-mathml.mjs finds it in every formula in the sources, and
// commonChecks in the settled page, where scripts have typeset theirs too.
const HALF_ARRIVED_MATHML = /Invalid markup: Incorrect number of children for <m\w+\/> tag/;

// MathML elements with a fixed number of children, and that number.
const MATHML_ARITY = { msub: 2, msup: 2, mfrac: 2, mroot: 2, munder: 2, mover: 2, msubsup: 3, munderover: 3 };

// Attach listeners that collect every error-class event for this page.
function collectErrors(page, origin) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !HALF_ARRIVED_MATHML.test(m.text())) {
      const loc = m.location();
      errors.push(`console.error: ${m.text()}${loc?.url ? ` (${loc.url.replace(origin, '')}:${loc.lineNumber})` : ''}`);
    }
  });
  page.on('requestfailed', (r) => {
    // Aborted requests on navigation/reload are the browser's own doing
    // (Chromium and Firefox name the same abort differently).
    const why = r.failure()?.errorText || '';
    if (why === 'net::ERR_ABORTED' || why === 'NS_BINDING_ABORTED') return;
    // Our own route handler blocked it; blockExternalRequests() reports the URL.
    if (why === 'net::ERR_BLOCKED_BY_CLIENT') return;
    errors.push(`request failed: ${r.url().replace(origin, '')} (${why})`);
  });
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(`HTTP ${r.status()}: ${r.url().replace(origin, '')}`);
  });
  page.on('crash', () => errors.push('page crashed'));
  return errors;
}

async function load(page, url) {
  await page.goto(url, { waitUntil: 'load', timeout: NAV_TIMEOUT_MS });
  // auto-render runs on DOMContentLoaded of a deferred script; give pages a
  // beat for post-load drawing (sidetoc, quiz mount, widget init).
  await page.waitForTimeout(400);
}

// Visible text nodes that still contain TeX delimiters after KaTeX ran.
// Hidden nodes are skipped on purpose (e.g. quiz hint boxes are typeset only
// when opened), as are code-ish elements and KaTeX's own MathML annotation.
async function rawTexLeaks(page) {
  return page.evaluate(() => {
    const SKIP = new Set(['SCRIPT', 'STYLE', 'CODE', 'PRE', 'TEXTAREA', 'NOSCRIPT']);
    const re = /\$\$?[^$\n]+?\$\$?|\\\(|\\\[/;
    const hits = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = walker.nextNode());) {
      if (!re.test(n.data)) continue;
      const el = n.parentElement;
      if (el.closest('.katex')) continue;
      let skip = false;
      for (let e = el; e; e = e.parentElement) if (SKIP.has(e.tagName)) { skip = true; break; }
      if (skip || !el.checkVisibility()) continue;
      hits.push(`<${el.tagName.toLowerCase()}${el.className ? '.' + String(el.className).split(' ')[0] : ''}> ${n.data.trim().slice(0, 80)}`);
    }
    return hits;
  });
}

// A hand-written page is held to the topic pages' frame: the same top bar, the body text in Charis SIL,
// nothing wider than the window, and a rail with links where it has one.
// So is a story.
const isRedirect = (p) => p.startsWith('sections/') || MOVED_STORIES.has(p);
const handWritten = (p) => !isRedirect(p);
// Where a story was before stories/<slug>.html → its story: only a built site has a page there.
const MOVED_STORIES = new Map(storyPages(repoRoot).filter((s) => s.legacyFile).map((s) => [s.legacyFile, s]));

// A saved link to a story's old address still opens the story, at the section it names; without scripts, at its top.
async function movedStoryCheck(page, url, { slug, name }) {
  const { sections } = JSON.parse(readFileSync(join(repoRoot, 'stories', `${slug}.json`), 'utf8'));
  const arrives = (p, target) => p.waitForURL((u) => u.pathname.endsWith(`/${name}`) && u.hash === target, { timeout: 8000 })
    .catch(() => { throw new AssertionFailure(`did not lead to ${name}${target} (at ${p.url()})`); });
  await page.goto(`${url}#${sections[1].id}`, { waitUntil: 'commit' });
  await arrives(page, `#${sections[1].id}`);
  await page.waitForLoadState('load');
  await withoutScripts(page, VIEWPORT, async (plain) => {
    await plain.goto(url, { waitUntil: 'commit' });
    await arrives(plain, '');
  });
}

// Runs `use` on a new page of the same browser with JavaScript off.
async function withoutScripts(page, viewport, use) {
  const context = await page.context().browser().newContext({ viewport, javaScriptEnabled: false });
  try {
    await use(await context.newPage());
  } finally {
    await context.close();
  }
}

// A story: its rail lists the essay's sections, and the bar's Contents button
// puts the rail away and brings it back, as on a topic page. Its maths is
// typeset before it is served (in a build; a checkout's page does it in the
// browser), so there it reads whole without JavaScript, wide and narrow.
async function storyCheck(page, slug) {
  const rail = page.locator('aside.sidetoc');
  const links = await rail.locator('a[href^="#"]').count();
  const sections = await page.locator('main > section[id]:has(> h2)').count();
  assert(links === sections, `the story's rail lists ${links} sections, the essay has ${sections}`);
  const toggle = page.locator('nav.toc .sidetoc-drawer-toggle');
  await toggle.click();
  await rail.waitFor({ state: 'hidden', timeout: 2000 })
    .catch(() => { throw new AssertionFailure('Contents did not put the rail away on a story'); });
  await load(page, page.url());
  assert(await rail.isHidden(), 'the rail came back on reload after Contents put it away');
  await toggle.click();
  await rail.waitFor({ state: 'visible', timeout: 2000 })
    .catch(() => { throw new AssertionFailure('Contents did not bring the rail back on a story'); });
  assert(await page.locator('details.changelog tr').count() > 0, 'the changelog footer shows no rows');

  // What a concept link shows on hover may hold maths, which this page has no
  // typesetter for until then.
  const concept = page.locator('main a[data-blurb*="$"]').first();
  if (await concept.count()) {
    await concept.scrollIntoViewIfNeeded();
    await concept.hover();
    await page.locator('.mv-glossary-popover.open .katex').first().waitFor({ timeout: 5000 })
      .catch(() => { throw new AssertionFailure('the maths in a concept link\'s description was not typeset'); });
    await page.mouse.move(0, 0);
    await page.locator('.mv-glossary-popover.open').waitFor({ state: 'hidden', timeout: 5000 });
  }

  const wide = () => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
    bar: document.querySelector('nav.toc').getBoundingClientRect().height });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(200);
  const phone = await page.evaluate(wide);
  assert(phone.sw <= phone.cw, `page is ${phone.sw}px wide in a ${phone.cw}px window`);
  assert(phone.bar < 64, `top bar is ${phone.bar}px tall at 375px, expected under 64`);
  await page.setViewportSize(VIEWPORT);

  await storyProgressCheck(page);
  const figures = page.locator('.widget[data-figure]');
  const live = await figures.count();
  if (live) await page.waitForFunction(() => [...document.querySelectorAll('.widget[data-figure]')].every((w) => w.dataset.figureState === 'live'), null, { timeout: 8000 })
    .catch(() => { throw new AssertionFailure('a figure of the story did not come alive'); });
  const steps = await page.locator('.page-steps a').evaluateAll((els) => els.map((a) => a.pathname.split('/').pop().slice(0, -5)));
  const { prev, next } = storyNeighbours(storyIndex(repoRoot), slug);
  assert(steps.join() === [prev, next].filter(Boolean).map((s) => s.slug).join(), `the story leads on to ${steps.join(', ')}`);
  await page.locator('.page-steps a').last().focus();
  assert(await page.locator('.page-steps a').last().evaluate((a) => a.matches(':focus-visible') && getComputedStyle(a).outlineStyle !== 'none'), 'the link to the next story does not show the keyboard focus');

  // Only the site's build marks its pages so: a checkout's page typesets itself.
  const built = await page.locator('.mv-service-mark').count() > 0;
  for (const width of built || live ? [1280, 375] : []) {
    await withoutScripts(page, { width, height: 812 }, async (plain) => {
      await plain.goto(page.url(), { waitUntil: 'load', timeout: NAV_TIMEOUT_MS });
      const at = `without JavaScript at ${width}px, `;
      for (const w of await plain.locator('.widget[data-figure]').all()) {
        assert(await w.locator('svg.mv-static').isVisible(), `${at}a figure has no still picture`);
        assert(await w.locator('.mv-static-only').isVisible() && !(await w.locator('.mv-live-only:visible').count()), `${at}a figure shows controls that do nothing`);
      }
      if (!built) return;
      const leaks = await rawTexLeaks(plain);
      assert(!leaks.length, `${at}raw TeX in ${leaks.length} place(s): ${leaks.slice(0, 3).join(' | ')}`);
      assert(await plain.locator('main .katex .katex-mathml math').count() > 0, `${at}${slug} has no typeset maths`);
      assert(await plain.locator('main > section[id] > h2').last().isVisible(), `${at}the last section is not there to read`);
      assert(await plain.evaluate(() => getComputedStyle(document.querySelector('main')).opacity) === '1', `${at}the text is not shown`);
      const w = await plain.evaluate(wide);
      assert(w.sw <= w.cw, `${at}the page is ${w.sw}px wide`);
    });
  }
}

// The line on the reader's progress: not there for a new reader, exact for one with some progress.
async function storyProgressCheck(page) {
  const row = page.locator('.story-readiness');
  assert(!(await row.isVisible()), 'the story speaks of progress to a reader who has none');
  const topics = await page.evaluate(() => {
    const topics = document.querySelector('.story-readiness').dataset.topics.split(' ').map((slug) => window.__MVConcepts.topics[slug]);
    const done = {};
    // The first topic whole, the second but for one concept.
    for (const c of [...topics[0].concepts, ...topics[1].concepts.slice(1)]) done[c.id] = { v1: true, at: 1 };
    localStorage.setItem('mvnb.progress.v1', JSON.stringify(done));
    // Topics may share no concept, but the count is read from the data all the same.
    return topics.map((t) => ({ page: t.page, open: !t.concepts.every((c) => done[c.id]) }));
  });
  try {
    await load(page, page.url());
    const open = topics.filter((t) => t.open);
    const says = await row.locator('.ctx-value').innerText();
    assert(says.startsWith(`You have mastered ${topics.length - open.length} of ${topics.length} topics in this story.`), `the story's progress line says "${says}"`);
    const links = await row.locator('a').evaluateAll((els) => els.map((a) => a.pathname.split('/').pop()));
    assert(links.join() === open.map((t) => t.page.replace('./', '')).join(), `the progress line links ${links.join(', ')}`);
    const keys = await page.evaluate(() => Object.keys(localStorage).filter((k) => /stor(y|ies)/i.test(k)));
    assert(!keys.length, `the story stored ${keys.join(', ')}`);
  } finally {
    await page.evaluate(() => localStorage.removeItem('mvnb.progress.v1'));
  }
}

async function redirectCheck(page, url) {
  await page.goto(url);
  await page.waitForURL(/\/topics\.html#[a-z-]+$/, { timeout: 8000 })
    .catch(() => { throw new AssertionFailure(`did not redirect to a field on topics.html (at ${page.url()})`); });
  await page.waitForLoadState('load');
  const field = decodeURIComponent(new URL(page.url()).hash.slice(1));
  const want = await page.evaluate((id) => document.querySelector(`.section-jump a[href="#${id}"]`)?.textContent.trim(), field);
  const shown = (await page.locator('.sec').evaluateAll((els) => els.filter((e) => e.checkVisibility()).map((e) => e.textContent.trim())));
  assert(want && shown.length === 1 && shown[0].startsWith(want), `topics.html#${field} shows ${JSON.stringify(shown)}, expected ${want}`);
}
async function frameChecks(page) {
  const f = await page.evaluate(() => ({
    bar: !!document.querySelector('nav.toc[aria-label="Notebook"] a.toc-home'),
    font: getComputedStyle(document.body).fontFamily.split(',')[0].replace(/["']/g, '').trim(),
    sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
    rail: document.querySelector('aside.sidetoc') ? document.querySelectorAll('aside.sidetoc a').length : null,
  }));
  assert(f.bar, 'no shared top bar (nav.toc[aria-label="Notebook"] with the notebook link)');
  assert(f.font === 'Charis SIL', `body text is set in ${f.font}, not Charis SIL`);
  assert(f.sw <= f.cw, `page is ${f.sw}px wide in a ${f.cw}px window`);
  assert(f.rail === null || f.rail > 0, 'the contents rail is empty');
}

async function commonChecks(page, { topic, katex }) {
  if (topic || katex) {
    const n = await page.locator('.katex').count();
    assert(n > 0, 'no rendered KaTeX (.katex) elements — KaTeX did not load or auto-render did not run');
  }
  const katexErrors = await page.locator('.katex-error').count();
  assert(katexErrors === 0, `${katexErrors} KaTeX render error badge(s) (.katex-error)`);
  // With throwOnError off, a command KaTeX does not know is not an error
  // badge: it is drawn as its own name in the error colour inside the formula.
  const unknown = await page.locator('.katex [style*="cc0000"]').evaluateAll((els) => els.map((e) => e.textContent.trim().slice(0, 30)));
  assert(unknown.length === 0, `${unknown.length} command(s) KaTeX does not know, drawn in red: ${unknown.slice(0, 5).join(' ')}`);
  const malformed = await page.evaluate((arity) => [...document.querySelectorAll(Object.keys(arity).join(','))]
    .filter((el) => el.namespaceURI === 'http://www.w3.org/1998/Math/MathML' && el.children.length !== arity[el.localName])
    .map((el) => `<${el.localName}> with ${el.children.length} children in $${(el.closest('math')?.querySelector('annotation')?.textContent || '?').slice(0, 60)}$`),
  MATHML_ARITY);
  assert(malformed.length === 0, `${malformed.length} malformed MathML element(s): ${malformed.slice(0, 5).join('; ')}`);
  // A second KaTeX pass over maths already typeset finds the `$…$` of a
  // `\text{… $x$ …}` in the formula's TeX annotation and typesets it there.
  const twice = await page.locator('.katex .katex').evaluateAll((els) => els.map((e) => (e.closest('annotation')?.textContent || e.textContent).trim().slice(0, 60)));
  assert(twice.length === 0, `${twice.length} formula(s) typeset inside a formula already typeset: ${twice.slice(0, 3).join('; ')}`);
  const leaks = await rawTexLeaks(page);
  assert(leaks.length === 0, `raw TeX delimiters visible in ${leaks.length} text node(s):\n      ${leaks.slice(0, 5).join('\n      ')}`);
  if (topic) {
    const links = await page.locator('aside.sidetoc a').count();
    assert(links > 0, 'sidetoc not populated (aside.sidetoc has no links)');
    // Rows come from the build output changelogs/<topic>.js (git log); a
    // built site always has at least the topic's creation commit.
    const rows = await page.locator('details.changelog tr').count();
    assert(rows > 0, 'changelog footer shows no rows (details.changelog has no <tr>) — is changelogs/<topic>.js built?');
  }
}

// Check the page in each theme: dark as loaded, then switched in place to
// light and high-contrast (as the toggle does). Any text
// scripts/lib/contrast-check.mjs finds unreadable, in any theme, fails.
const THEMES = ['dark', 'light', 'contrast'];
// The reader's colour schemes besides the default, read from the stylesheet
// so a new scheme is checked without editing this file.
const SCHEMES = [...new Set([...readFileSync(join(repoRoot, 'css', 'colour-schemes.css'), 'utf8')
  .matchAll(/html\[data-scheme="([\w-]+)"\]/g)].map((m) => m[1]))];
// Each theme swap restyles the whole page (about a second on the largest), so
// the swap back to dark is skipped when nothing else runs on the page.
async function themeChecks(page, when, { restore, schemes }) {
  // Theme swaps animate colours (theme-light.css transitions), so transitions
  // are switched off in the same style change as the swap itself: one restyle,
  // not two (emulating reduced motion would cost a whole extra restyle).
  // A scheme ('default' or one of SCHEMES) is set in the same evaluate, so a
  // theme and scheme swap together cost one restyle.
  const setTheme = (mode, scheme) => page.evaluate(([m, sc]) => {
    if (!document.getElementById('mv-smoke-no-transitions')) {
      const st = document.createElement('style');
      st.id = 'mv-smoke-no-transitions';
      st.textContent = '*,*::before,*::after{transition:none!important}';
      document.head.appendChild(st);
    }
    if (window.MVTheme) window.MVTheme.set(m);
    else if (m === 'dark') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', m);
    if (sc && window.MVDisplay) window.MVDisplay.setScheme(sc);
  }, [mode, scheme || null]);
  const isDark = () => page.evaluate(() => (document.documentElement.getAttribute('data-theme') || 'dark') === 'dark');
  const problems = [];
  // Text the check could not judge (over a canvas it cannot read, or canvas
  // text painted with a gradient) fails the page too: unknown is not readable.
  // It does not depend on the theme, so each is reported once.
  const unjudged = new Map();
  const check = async (label) => {
    const report = await readabilityReport(page);
    for (const u of report.unjudged) unjudged.set(`${u.sel}|${u.text}`, u);
    const hits = report.hits;
    if (!hits.length) return;
    problems.push(`${hits.length} text element(s) unreadable in the ${label} ${when}:\n      `
      + hits.slice(0, 8).map((h) => `${h.sel} "${h.text}" ${h.fg} on ${h.bg} = ${h.ratio}:1`).join('\n      ')
      + (hits.length > 8 ? `\n      … and ${hits.length - 8} more` : ''));
  };
  for (const theme of THEMES) {
    // Dark is the default, so it is usually checked with no restyle at all.
    if (theme !== 'dark' || !(await isDark())) await setTheme(theme);
    await check(`${theme} theme`);
  }
  if (schemes) {
    // Alternate the theme order so each scheme change keeps the last theme:
    // contrast → paper light, paper dark → graphite dark, graphite light → …
    for (const [i, scheme] of SCHEMES.entries()) {
      for (const theme of i % 2 ? ['dark', 'light'] : ['light', 'dark']) {
        await setTheme(theme, scheme);
        await check(`${scheme} colours, ${theme} theme`);
      }
    }
  }
  if (unjudged.size) {
    const list = [...unjudged.values()];
    problems.push(`${list.length} text element(s) the contrast check could not judge ${when}:\n      `
      + list.slice(0, 8).map((u) => `${u.sel} "${u.text}": ${u.why}`).join('\n      ')
      + (list.length > 8 ? `\n      … and ${list.length - 8} more` : ''));
  }
  if (restore) await setTheme('dark', schemes ? 'default' : null);
  return problems;
}

async function boxPoint(locator, at) {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  assert(box, `element has no layout box: ${locator}`);
  const [fx, fy] = at || [0.5, 0.5];
  return { x: box.x + box.width * fx, y: box.y + box.height * fy };
}

async function interact(page, step) {
  const widget = page.locator(`#${step.widget}`);
  const label = `widget #${step.widget}`;
  assert((await widget.count()) === 1, `${label} not found`);
  await widget.scrollIntoViewIfNeeded();
  // A picture in space is fetched and drawn when its figure comes near the window.
  await widget.locator('.mv-stage[aria-busy]').waitFor({ state: 'detached', timeout: 10000 });
  // Two reads 300 ms apart must agree, otherwise the widget animates by
  // itself and "it changed" would prove nothing about the control.
  const read = () => widget.innerHTML();
  const before = await read();
  const captured = step.capture ? await step.capture(widget) : undefined;
  await page.waitForTimeout(300);
  assert((await read()) === before, `${label} changes without any input (animated?) — pick a static widget for this check`);

  let what;
  if (step.range) {
    // Click the track well away from the thumb: a click that lands on the
    // thumb itself doesn't move it.
    const input = widget.locator(step.range).first();
    const frac = await input.evaluate((e) => (e.value - e.min) / ((e.max - e.min) || 1));
    const p = await boxPoint(input, [frac > 0.5 ? 0.15 : 0.85, 0.5]);
    await page.mouse.click(p.x, p.y);
    what = `range ${step.range}`;
  } else if (step.click) {
    await widget.locator(step.click).first().click();
    what = `click ${step.click}`;
  } else if (step.kselect) {
    await widget.locator('.ks-button').first().click();
    const opt = widget.locator('.ks-popup.ks-open .ks-option:not(.ks-selected)').first();
    await opt.waitFor({ timeout: 2000 }).catch(() => { throw new AssertionFailure(`${label}: katex-select popup did not open`); });
    const optLeaks = await opt.evaluate((el) => !el.querySelector('.katex') && /\$/.test(el.textContent));
    assert(!optLeaks, `${label}: katex-select option shows raw TeX: ${await opt.textContent()}`);
    await opt.click();
    what = 'katex-select option';
  } else if (step.turn) {
    // Turns a picture in space: a sideways drag. Without WebGL there is nothing to turn.
    if ((await widget.getAttribute('data-stage')) === 'none') { if (step.verify) await step.verify(widget); return; }
    const p = await boxPoint(widget.locator(step.turn), [0.3, 0.5]);
    await page.mouse.move(p.x, p.y);
    await page.mouse.down();
    await page.mouse.move(p.x + 70, p.y + 12, { steps: 5 });
    await page.mouse.up();
    what = `turn ${step.turn}`;
  } else if (step.select) {
    await widget.locator(step.select).first().selectOption(step.value);
    what = `select ${step.select} = ${step.value}`;
  } else if (step.drag) {
    const from = await boxPoint(widget.locator(step.drag).first(), step.at);
    const onto = step.to && await boxPoint(widget.locator(step.to).first());
    const [dx, dy] = onto ? [onto.x - from.x, onto.y - from.y] : step.by;
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    for (let i = 1; i <= 12; i++) await page.mouse.move(from.x + (dx * i) / 12, from.y + (dy * i) / 12);
    await page.mouse.up();
    what = `drag ${step.drag} by ${dx},${dy}`;
  } else if (step.type) {
    await widget.locator(step.type).fill(step.text);
    await widget.locator(step.type).press('Tab');
    what = `type ${step.text} into ${step.type}`;
  } else if (step.clickAt) {
    const p = await boxPoint(widget.locator(step.clickAt).first(), step.at);
    await page.mouse.click(p.x, p.y);
    what = `click at ${step.at} of ${step.clickAt}`;
  } else if (step.keys) {
    await widget.locator(step.keys).first().focus();
    for (const key of step.press) await page.keyboard.press(key);
    what = `keys ${step.press.join(' ')} on ${step.keys}`;
  } else if (step.code) {
    await widget.locator('textarea').fill(step.code);
    await widget.locator('button', { hasText: 'Run' }).click();
    what = 'inline code Run';
  } else {
    throw new Error(`bad interaction spec: ${JSON.stringify(step)}`);
  }
  await waitForChange(page, read, before, `${label} after ${what}`);
  if (step.verify) await step.verify(widget, captured);
  if (step.expect) {
    await widget.getByText(step.expect).first().waitFor({ timeout: CHANGE_TIMEOUT_MS })
      .catch(() => { throw new AssertionFailure(`${label} after ${what}: expected text "${step.expect}" not shown`); });
  }
}

function quizBank(slug) {
  return JSON.parse(readFileSync(join(repoRoot, 'quizzes', `${slug}.json`), 'utf8'));
}

// Answer every v1 question of `conceptId` correctly through the real DOM,
// using the answer key from quizzes/<topic>.json.
async function answerQuiz(page, slug, conceptId) {
  const quiz = quizBank(slug).quizzes[conceptId];
  assert(quiz, `no quiz bank entry for ${conceptId}`);
  const host = page.locator(`.quiz[data-concept="${conceptId}"]`);
  await host.scrollIntoViewIfNeeded();
  const qDivs = host.locator('[data-role="v1-tier"] > div');
  assert((await qDivs.count()) === quiz.questions.length, `quiz ${conceptId}: rendered ${await qDivs.count()} questions, bank has ${quiz.questions.length}`);
  for (const [i, q] of quiz.questions.entries()) {
    const qd = qDivs.nth(i);
    const name = `q-${conceptId}-v1-${i}`;
    if (q.type === 'mcq' || q.type === 'proof-completion') {
      await qd.locator(`input[name="${name}"][value="${q.answer}"]`).check();
    } else if (q.type === 'multi-select') {
      for (const a of q.answer) await qd.locator(`input[name="${name}"][value="${a}"]`).check();
    } else if (q.type === 'numeric') {
      await qd.locator('[data-role="numin"]').fill(String(q.answer));
    } else if (q.type === 'complex') {
      await qd.locator('[data-role="re"]').fill(String(q.answer[0]));
      await qd.locator('[data-role="im"]').fill(String(q.answer[1]));
    } else {
      throw new Error(`answerQuiz: unsupported question type "${q.type}" in ${conceptId} — pick another concept`);
    }
    await qd.locator('[data-role="check"]').click();
    const fb = (await qd.locator('[data-role="fb"]').textContent()).trim();
    assert(fb.includes('✓ correct'), `quiz ${conceptId} Q${i + 1} (${q.type}): feedback "${fb}" instead of ✓ correct`);
  }
  const badge = host.locator('[data-role="badge"]');
  assert((await badge.textContent()).includes('✓ mastered'), `quiz ${conceptId}: no "✓ mastered" badge after answering all v1 questions`);
  return [...quiz.questions.map((q, i) => `quiz-answer ${conceptId} v1:${i + 1} correct`), `mastery ${conceptId} v1 mastered`];
}

// Collects every mv:outcome event the page publishes, for checkOutcomes.
function outcomeRecorderInitScript() {
  window.__mvOutcomes = [];
  document.addEventListener('mv:outcome', (e) => window.__mvOutcomes.push(e.detail));
}

// Asserts that the events published after the first `from` are exactly `expected`.
async function checkOutcomes(page, from, expected, what) {
  const got = (await page.evaluate(() => window.__mvOutcomes.map((d) => [d.kind, d.concept, d.item, d.outcome].filter(Boolean).join(' ')))).slice(from);
  assert(JSON.stringify(got) === JSON.stringify(expected),
    `${what} published mv:outcome [${got.join('; ')}], expected [${expected.join('; ')}]`);
}

async function checkMasteryPersisted(page, conceptId) {
  const stored = await page.evaluate(() => localStorage.getItem('mvnb.progress.v1'));
  let entry;
  try { entry = JSON.parse(stored || '{}')[conceptId]; } catch { entry = undefined; }
  assert(entry && entry.v1 === true, `localStorage mvnb.progress.v1 has no v1 mastery for ${conceptId}: ${stored}`);
  const badge = page.locator(`.quiz[data-concept="${conceptId}"] [data-role="badge"]`);
  await badge.getByText('✓ mastered').waitFor({ timeout: 5000 })
    .catch(() => { throw new AssertionFailure(`quiz ${conceptId}: "✓ mastered" badge missing after reload`); });
}

// Splits a spec whose interactions are many into parts of about PART_STEPS,
// never dividing one widget's steps (they build on each other). Each part
// checks the outcomes its own widgets publish and the theme after them; the
// checks of the page as loaded are in the first part, the quiz in the last.
function inParts(spec) {
  const steps = spec.interact || [];
  if (spec.phone || steps.length <= PART_STEPS) return [spec];
  const byWidget = Map.groupBy(steps, (s) => s.widget);
  const target = steps.length / Math.ceil(steps.length / PART_STEPS);
  const groups = [[]];
  let done = 0;
  for (const own of byWidget.values()) {
    // Start the next part where that leaves this one nearer to its share.
    const share = target * groups.length;
    if (groups.at(-1).length && Math.abs(done - share) <= Math.abs(done + own.length - share)) groups.push([]);
    groups.at(-1).push(...own);
    done += own.length;
  }
  const { interact: _, outcomes, quiz, ...page } = spec;
  const widgetOf = (o) => o.split(' ')[1].replace(/#.*/, '');
  const lost = (outcomes || []).filter((o) => !byWidget.has(widgetOf(o)));
  if (lost.length) throw new Error(`${spec.page}: outcomes of widgets no step drives: ${lost.join('; ')}`);
  return groups.map((interact, i) => {
    const own = new Set(interact.map((s) => s.widget));
    return {
      ...page, interact, part: [i + 1, groups.length],
      ...(outcomes && { outcomes: outcomes.filter((o) => own.has(widgetOf(o))) }),
      ...(quiz && i === groups.length - 1 && { quiz }),
    };
  });
}

async function runPage(browser, origin, spec) {
  const context = await browser.newContext(spec.phone
    ? { viewport: PHONE_VIEWPORT, deviceScaleFactor: 1, isMobile: true, hasTouch: true }
    : { viewport: VIEWPORT, deviceScaleFactor: 1 });
  const external = await blockExternalRequests(context, origin);
  // Several widgets randomise at load; a fixed seed keeps every check, the
  // contrast gate included, from depending on the draw.
  await context.addInitScript(seedRandomInitScript, RANDOM_SEED);
  // Lets the contrast check read canvas pixels (WebGL included) and see the
  // text drawn on a 2D canvas.
  await context.addInitScript(canvasRecorderInitScript);
  await context.addInitScript(outcomeRecorderInitScript);
  const page = await context.newPage();
  const errors = collectErrors(page, origin);
  const failures = [];
  const isTopic = !spec.meta;
  try {
    if (isRedirect(spec.page)) {
      const moved = MOVED_STORIES.get(spec.page);
      if (moved) await movedStoryCheck(page, `${origin}/${spec.page}`, moved);
      else await redirectCheck(page, `${origin}/${spec.page}`);
      await context.close();
      return [...errors, ...external];
    }
    await load(page, `${origin}/${spec.page}`);
    if (!spec.part || spec.part[0] === 1) {
      if (!spec.loadOnly) await commonChecks(page, { topic: isTopic, katex: spec.katex });
      if (!isTopic && handWritten(spec.page)) await frameChecks(page);
      if (spec.check) await spec.check(page);
      failures.push(...await themeChecks(page, 'at load', { restore: !!(spec.interact || spec.quiz), schemes: spec.sampled }));
    }
    for (const step of spec.interact || []) {
      try {
        await interact(page, step);
      } catch (err) {
        failures.push(err.message);
      }
    }
    if (spec.outcomes) {
      try {
        await checkOutcomes(page, 0, spec.outcomes, 'the widget interactions');
      } catch (err) {
        failures.push(err.message);
      }
    }
    if (spec.interact) failures.push(...await themeChecks(page, 'after the widget interactions', { restore: !!spec.quiz }));
    if (spec.quiz) {
      const slug = spec.page.replace(/\.html$/, '');
      const seen = await page.evaluate(() => window.__mvOutcomes.length);
      await checkOutcomes(page, seen, await answerQuiz(page, slug, spec.quiz), `quiz ${spec.quiz}`);
      await page.reload({ waitUntil: 'load', timeout: NAV_TIMEOUT_MS });
      await page.waitForTimeout(400);
      await checkMasteryPersisted(page, spec.quiz);
    }
    if (isTopic && !spec.phone && (!spec.part || spec.part[0] === spec.part[1])) await sliderWidthCheck(page);
  } catch (err) {
    failures.push(err instanceof AssertionFailure ? err.message : `${err.name}: ${err.message.split('\n')[0]}`);
  }
  await context.close();
  errors.push(...external);

  const allowed = KNOWN_FAILURES[spec.page] || [];
  const isKnown = (s) => allowed.some((re) => re.test(s));
  const realErrors = errors.filter((e) => !isKnown(e));
  const realFailures = failures.filter((f) => !isKnown(f));
  if (realErrors.length) realFailures.unshift(`${realErrors.length} browser error(s):\n      ${realErrors.slice(0, 10).join('\n      ')}`);
  return realFailures;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  // Playwright's Firefox has no phone emulation (isMobile is refused).
  let specs = [...PAGES.map((p) => ({ ...p, sampled: true })), ...META_PAGES.map((m) => ({ ...m, meta: true, sampled: true })),
    ...(args.browser === 'firefox' ? [] : PHONE_PAGES),
    ...servedPages(args.root).filter((p) => MOVED_STORIES.has(p)).map((page) => ({ page, meta: true }))];
  if (args.allPages || args.only) {
    // Every other served page: topic pages get the checks every topic page
    // passes (commonChecks); other pages are load-only (errors only).
    const sampled = new Set(specs.filter((s) => !s.phone).map((s) => s.page));
    const topics = new Set(topicSlugs().map((t) => `${t}.html`));
    specs.push(...servedPages(args.root).filter((p) => !sampled.has(p))
      .map((page) => (topics.has(page) ? { page } : { page, meta: true, loadOnly: true })));
  }
  if (args.only) {
    const name = (s) => s.page.replace(/\.html$/, '');
    const unknown = args.only.filter((o) => !specs.some((s) => name(s) === o));
    if (unknown.length) {
      console.error(`test-browser-smoke: not a served page: ${unknown.join(', ')}`);
      process.exit(2);
    }
    specs = specs.filter((s) => args.only.includes(name(s)));
  }
  const pages = new Set(specs.map((s) => s.page)).size;
  specs = specs.flatMap(inParts);
  if (args.shard) {
    // Dealt out in turn, not cut into runs: the sampled pages, which take
    // longest, come first in the list, and this spreads them evenly.
    const { k, n } = args.shard;
    const total = specs.length;
    specs = specs.filter((_, i) => i % n === k - 1);
    if (!specs.length) {
      console.error(`test-browser-smoke: shard ${k}/${n} of ${total} page test(s) is empty`);
      process.exit(2);
    }
    console.log(`test-browser-smoke: shard ${k}/${n}, ${specs.length} of ${total} tests of ${pages} pages`);
  }

  const t0 = Date.now();
  const server = await startStaticServer(args.root);
  // One browser per worker, not one shared by all: a Firefox process has one
  // mouse for all its windows, so a drag held in one page (mouse.down, moves)
  // while another page clicks stalls every page's mouse input for good.
  const launch = () => ({ chromium, firefox })[args.browser].launch({ headless: !args.headed });
  try {
    await (await launch()).close();
  } catch (err) {
    console.error(`test-browser-smoke: could not launch ${args.browser}: ${err.message.split('\n')[0]}`);
    console.error(`Install it with: (cd scripts && npx playwright install ${args.browser})`);
    await server.close();
    process.exit(1);
  }

  const results = new Map();
  const queue = [...specs];
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    let browser = await launch();
    while (queue.length) {
      const spec = queue.shift();
      const t = Date.now();
      // Raw page.mouse calls and page.evaluate have no timeout of their own,
      // so a wedged browser would stall the run forever: a page past the
      // limit fails by name, and its worker carries on in a fresh browser.
      let timer;
      const overrun = new Promise((r) => { timer = setTimeout(() => r(null), PAGE_LIMIT_MS); });
      let failures = await Promise.race([runPage(browser, server.origin, spec), overrun]);
      clearTimeout(timer);
      if (failures === null) {
        failures = [`did not finish within ${PAGE_LIMIT_MS / 1000} s (browser hung?); restarted the browser`];
        await Promise.race([browser.close().catch(() => {}), new Promise((r) => setTimeout(r, 10000))]);
        browser = await launch();
      }
      const label = spec.phone ? `${spec.page} (phone)` : spec.part ? `${spec.page} (part ${spec.part.join(' of ')})` : spec.page;
      results.set(label, failures);
      const ms = Date.now() - t;
      if (failures.length) {
        console.log(`FAIL ${label} (${ms} ms)`);
        for (const f of failures) console.log(`    - ${f}`);
      } else {
        console.log(`ok   ${label} (${ms} ms)`);
      }
    }
    await browser.close();
  }));

  await server.close();
  const failed = [...results].filter(([, f]) => f.length);
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  if (failed.length) {
    console.log(`\ntest-browser-smoke: ${failed.length}/${specs.length} page test(s) FAILED in ${secs}s: ${failed.map(([p]) => p).join(', ')}`);
    process.exit(1);
  }
  console.log(`\ntest-browser-smoke: all ${specs.length} page tests passed in ${secs}s`);
}

await main();
