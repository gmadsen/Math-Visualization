#!/usr/bin/env node
// ABOUTME: Unit tests for js/mindmap-core.js, the DOM-free logic behind mindmap.html: ranked concept search,
// ABOUTME: camera fitting and zooming, label tiers, prerequisite closure and the portrait rotation.
//
// The module is browser code (an IIFE that assigns window.MVMindmapCore); it
// is loaded here under a stub window, the way test-progress.mjs loads
// js/progress.js. Search is also checked against the live concept graph, so a
// ranking change that buries an obvious hit ("Yoneda lemma") fails here.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = readFileSync(join(repoRoot, 'js', 'mindmap-core.js'), 'utf8');
const M = new Function('window', SRC + '\nreturn window.MVMindmapCore;')({});

const close = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;

test('fitView centres the box in the rect and fits the binding axis', () => {
  const v = M.fitView({ x0: 0, y0: 0, x1: 200, y1: 100 }, { x: 0, y: 0, w: 1000, h: 1000 }, 0);
  assert.equal(v.k, 5); // width binds: 1000 / 200
  // Box centre (100, 50) lands on the rect centre (500, 500).
  assert.ok(close(100 * v.k + v.x, 500) && close(50 * v.k + v.y, 500));
});

test('fitView honours padding, rect offset and zoom bounds', () => {
  const v = M.fitView({ x0: 10, y0: 10, x1: 110, y1: 110 }, { x: 50, y: 20, w: 300, h: 200 }, 20);
  assert.equal(v.k, 1.6); // (200 - 40) / 100
  assert.ok(close(60 * v.k + v.x, 50 + 150) && close(60 * v.k + v.y, 20 + 100));
  assert.equal(M.fitView({ x0: 0, y0: 0, x1: 1, y1: 1 }, { x: 0, y: 0, w: 500, h: 500 }, 0, null, 2.5).k, 2.5);
  assert.equal(M.fitView({ x0: 0, y0: 0, x1: 1e6, y1: 1e6 }, { x: 0, y: 0, w: 500, h: 500 }, 0, 0.5).k, 0.5);
});

test('zoomAbout keeps the point under the cursor fixed and clamps the zoom', () => {
  const v0 = { x: 30, y: -40, k: 0.7 };
  const v1 = M.zoomAbout(v0, 400, 250, 2);
  assert.ok(close(v1.k, 1.4));
  const before = { x: (400 - v0.x) / v0.k, y: (250 - v0.y) / v0.k };
  assert.ok(close(before.x * v1.k + v1.x, 400) && close(before.y * v1.k + v1.y, 250));
  assert.equal(M.zoomAbout(v0, 0, 0, 1e9).k, M.K_MAX);
  assert.equal(M.zoomAbout(v0, 0, 0, 1e-9).k, M.K_MIN);
});

test('label tiers: sections, then topics, then concepts as you zoom in', () => {
  // Desktop-sized fit (0.6): topics from min(TOPIC_K, 0.9).
  assert.equal(M.labelTier(0.6, 0.6), 'sections');
  assert.equal(M.labelTier(M.TOPIC_K, 0.6), 'topics');
  assert.equal(M.labelTier(M.CONCEPT_K - 0.01, 0.6), 'topics');
  assert.equal(M.labelTier(M.CONCEPT_K, 0.6), 'concepts');
  // Phone-sized fit (0.2): any real zoom-in (1.5x) already shows topics.
  assert.equal(M.labelTier(0.25, 0.2), 'sections');
  assert.equal(M.labelTier(0.31, 0.2), 'topics');
  assert.equal(M.labelTier(M.TOPIC_K), 'topics'); // no fit known: absolute threshold
  assert.ok(M.nodeScale(0.1) >= 0.45 && M.nodeScale(0.1) < 1);
  assert.equal(M.nodeScale(2), 1);
});

test('portrait rotation is a quarter turn and its delta inverse round-trips', () => {
  const H = 1560;
  assert.deepEqual(M.toDisplay(100, 200, false, H), { x: 100, y: 200 });
  const a = M.toDisplay(100, 200, true, H);
  const b = M.toDisplay(130, 190, true, H);
  const d = M.displayDeltaToData(b.x - a.x, b.y - a.y, true);
  assert.deepEqual(d, { x: 30, y: -10 });
  assert.deepEqual(M.displayDeltaToData(5, 7, false), { x: 5, y: 7 });
});

test('prerequisiteClosure walks prerequisites transitively and excludes the start', () => {
  // 0 <- 1 <- 2, 3 <- 2, 4 unrelated (inAdj[i] = prerequisites of i)
  const inAdj = [[], [0], [1, 3], [], [2]];
  assert.deepEqual([...M.prerequisiteClosure(inAdj, 2)].sort(), [0, 1, 3]);
  assert.deepEqual([...M.prerequisiteClosure(inAdj, 0)], []);
  assert.deepEqual([...M.prerequisiteClosure(inAdj, 4)].sort(), [0, 1, 2, 3]);
});

test('texToText turns title math into readable plain text', () => {
  assert.equal(M.texToText('$\\pi(x)$ and the prime number theorem'), 'π(x) and the prime number theorem');
  assert.equal(M.texToText('Liquid $\\mathbb{R}$-vector spaces'), 'Liquid ℝ-vector spaces');
  assert.equal(M.texToText('The homotopy category $K(\\mathcal{A})$'), 'The homotopy category K(A)');
  assert.equal(M.texToText('$H^1$, crossed homomorphisms'), 'H¹, crossed homomorphisms');
  assert.equal(M.texToText('Highest-weight vectors for $\\mathfrak{sl}_2$'), 'Highest-weight vectors for sl₂');
  assert.equal(M.texToText('Drinfeld–Jimbo $U_q(\\mathfrak{sl}_2)$'), 'Drinfeld–Jimbo U_q(sl₂)');
  assert.equal(M.texToText('The Hodge filtration $F^\\bullet$'), 'The Hodge filtration F•');
  assert.equal(M.texToText('Local Langlands for $\\GL_n$'), 'Local Langlands for GLₙ');
  assert.equal(M.texToText('$L^2(\\Gamma\\backslash\\mathbb{H})$'), 'L²(Γ\\ℍ)');
  assert.equal(M.texToText('Presheaf toposes $\\hat{C} = [C^{\\mathrm{op}}, \\mathbf{Set}]$'), 'Presheaf toposes C = [Cᵒᵖ, Set]');
  assert.equal(M.texToText('Young tableaux and irreps of S_n'), 'Young tableaux and irreps of S_n'); // no $: untouched
});

test('trimmedBox ignores far-flung outliers', () => {
  const pts = Array.from({ length: 20 }, (_, i) => ({ x: i, y: i * 2 }));
  pts.push({ x: 1000, y: -1000 });
  const b = M.trimmedBox(pts, 0.05);
  assert.ok(b.x1 < 100 && b.y0 > -100, JSON.stringify(b));
  assert.deepEqual(M.trimmedBox(pts, 0), M.boxOf(pts));
});

test('fold drops accents and TeX markup', () => {
  assert.equal(M.fold('Kähler manifolds'), 'kahler manifolds');
  // The names of who's who and the history page, as a reader without the accents types them.
  for (const [name, typed] of [['Kurt Gödel', 'kurt godel'], ['Paul Erdős', 'PAUL ERDOS'], ['Henri Poincaré', 'henri poincare'],
    ['Wacław Sierpiński', 'waclaw sierpinski'], ['Muḥammad ibn Mūsā al-Khwārizmī', 'muhammad ibn musa al-khwarizmi']])
    assert.equal(M.fold(name), M.fold(typed));
  assert.equal(M.fold('$\\infty$-categories'), 'infty categories');
  assert.equal(M.fold('  '), '');
});

test('searchConcepts ranks exact > prefix > word start > substring > topic-only', () => {
  const items = [
    { id: 'a', title: 'Group cohomology', topicTitle: 'Algebra' },
    { id: 'b', title: 'Groups', topicTitle: 'Algebra' },
    { id: 'c', title: 'Lie groups', topicTitle: 'Geometry' },
    { id: 'd', title: 'Subgroupoids', topicTitle: 'Algebra' },
    { id: 'e', title: 'Haar measure', topicTitle: 'Lie groups' },
    { id: 'f', title: 'Group', topicTitle: 'Algebra' },
  ];
  const r = M.searchConcepts(items, 'group', 10);
  assert.equal(r.total, 6);
  assert.deepEqual(r.results.map((i) => items[i].id), ['f', 'b', 'a', 'c', 'd', 'e']);
  assert.equal(M.searchConcepts(items, 'group', 2).results.length, 2);
  assert.deepEqual(M.searchConcepts(items, '', 5), { total: 0, results: [] });
  // Every word must match somewhere; order does not matter.
  // A leading article does not cost a title its prefix rank.
  const art = [{ id: 'x', title: 'Theta functions and lattices', topicTitle: '' }, { id: 'y', title: 'The theta lift', topicTitle: '' }];
  assert.deepEqual(M.searchConcepts(art, 'theta', 2).results.map((i) => art[i].id), ['y', 'x']);
  assert.deepEqual(M.searchConcepts(items, 'measure lie', 5).results.map((i) => items[i].id), ['e']);
});

test('searchConcepts on the real concept graph puts the obvious hit first', () => {
  const bundle = { };
  new Function('window', readFileSync(join(repoRoot, 'concepts', 'bundle.js'), 'utf8'))(bundle);
  const C = bundle.__MVConcepts;
  assert.ok(C, 'concepts/bundle.js did not define __MVConcepts (run node scripts/rebuild.mjs --build-outputs)');
  const items = [];
  for (const t of C.index.topics) for (const c of C.topics[t].concepts) items.push({ ...c, topicTitle: C.topics[t].title });
  const first = (q) => items[M.searchConcepts(items, q, 8).results[0]].id;
  assert.equal(first('yoneda lemma'), 'yoneda-lemma');
  assert.equal(first('Yoneda'), 'yoneda-lemma');
  assert.equal(first('quadratic reciprocity'), items.find((c) => /^quadratic reciprocity/i.test(c.title)).id);
});

test('tierBand gives a zoom range that lands in the named tier', () => {
  for (const kFit of [0.25, 0.55, 1.2]) {
    for (const t of ['topics', 'concepts']) {
      const [lo, hi] = M.tierBand(t, kFit);
      assert.ok(lo < hi, `${t} band empty at kFit ${kFit}`);
      assert.equal(M.labelTier(lo, kFit), t);
      assert.equal(M.labelTier(hi, kFit), t);
    }
  }
  // A section that would fit at concept zoom on a big screen is capped to topics.
  const [, hi] = M.tierBand('topics', 0.5);
  assert.ok(hi < M.CONCEPT_K);
});

const B = { x0: 0, y0: 0, x1: 400, y1: 300 };
const inside = (r, b) => r.x0 >= b.x0 && r.y0 >= b.y0 && r.x1 <= b.x1 && r.y1 <= b.y1;
const overlaps = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

test('placeLabel puts a label right of its dot, flipping left at the edge', () => {
  const r = M.placeLabel({ sx: 100, sy: 100, gap: 5, w: 80, h: 14 }, B, [], [], false);
  assert.deepEqual([r.x0, r.x1], [105, 185]);
  const l = M.placeLabel({ sx: 380, sy: 100, gap: 5, w: 80, h: 14 }, B, [], [], false);
  assert.deepEqual([l.x0, l.x1], [295, 375]);
});

test('placeLabel never returns a box cut by the stage or under a control', () => {
  // Dot near the left edge with a long name: whole name fits neither side.
  assert.equal(M.placeLabel({ sx: 20, sy: 100, gap: 5, w: 390, h: 14 }, B, [], [], false), null);
  // Off-screen dot: no label.
  assert.equal(M.placeLabel({ sx: -30, sy: 100, gap: 5, w: 40, h: 14 }, B, [], [], false), null);
  // Both sides blocked by a toolbar box: no label.
  const bar = { x0: 0, y0: 0, x1: 400, y1: 40 };
  assert.equal(M.placeLabel({ sx: 200, sy: 20, gap: 5, w: 60, h: 14 }, B, [bar], [], false), null);
  // Blocked by an already placed label on the right: goes left.
  const placed = { x0: 100, y0: 90, x1: 200, y1: 110 };
  const r = M.placeLabel({ sx: 95, sy: 100, gap: 5, w: 50, h: 14 }, B, [], [placed], false);
  assert.ok(r && r.x1 <= 90 && !overlaps(r, placed));
});

test('placeLabel with force keeps a must-show label whole and clear of controls', () => {
  const zoom = { x0: 350, y0: 200, x1: 400, y1: 300 };
  const bar = { x0: 0, y0: 0, x1: 400, y1: 40 };
  const cases = [
    { sx: 20, sy: 100, gap: 5, w: 300, h: 14 },   // too long for either side: shifted
    { sx: 330, sy: 250, gap: 5, w: 200, h: 14 },  // right side under the zoom buttons
    { sx: 200, sy: 45, gap: 5, w: 80, h: 14 },    // sides clipped by the toolbar
  ];
  for (const o of cases) {
    const r = M.placeLabel(o, B, [zoom, bar], [], true);
    assert.ok(r, 'forced label placed');
    assert.ok(inside(r, B), `inside stage: ${JSON.stringify(r)}`);
    assert.ok(!overlaps(r, zoom) && !overlaps(r, bar), `clear of controls: ${JSON.stringify(r)}`);
  }
  // A forced label still needs its dot on screen.
  assert.equal(M.placeLabel({ sx: -10, sy: 100, gap: 5, w: 40, h: 14 }, B, [], [], true), null);
});

test('placeBox keeps a centred name inside the stage and off the controls', () => {
  // Centred at the right edge: shifted inward, whole.
  const r = M.placeBox({ cx: 395, cy: 150, w: 120, h: 24 }, B, [], []);
  assert.ok(r && inside(r, B));
  // Under the toolbar: moved below it.
  const bar = { x0: 0, y0: 0, x1: 400, y1: 40 };
  const s = M.placeBox({ cx: 200, cy: 20, w: 120, h: 24 }, B, [bar], []);
  assert.ok(s && inside(s, B) && !overlaps(s, bar));
  // Wider than the stage: nothing.
  assert.equal(M.placeBox({ cx: 200, cy: 150, w: 500, h: 24 }, B, [], []), null);
});

test('placeBox finds a nearby free spot when names crowd the same place', () => {
  const placed = [];
  for (let i = 0; i < 6; i++) {
    const r = M.placeBox({ cx: 200, cy: 150, w: 150, h: 24 }, B, [], placed);
    assert.ok(r && inside(r, B), `name ${i} placed`);
    assert.ok(!placed.some((p) => overlaps(p, r)), `name ${i} clear of the others`);
    placed.push(r);
  }
  // The first one stays where it was asked to be.
  assert.deepEqual([placed[0].x0, placed[0].y0], [125, 138]);
});

test('placeLabel with force stacks crowded must-show labels instead of overlapping them', () => {
  const placed = [];
  // Six focus neighbours whose dots sit almost on top of each other: more
  // than the four spots beside, above and below one dot.
  for (let i = 0; i < 6; i++) {
    const r = M.placeLabel({ sx: 150 + i, sy: 150 + i, gap: 5, w: 180, h: 14 }, B, [], placed, true);
    assert.ok(r && inside(r, B));
    assert.ok(!placed.some((p) => overlaps(p, r)), `label ${i} overlaps another`);
    placed.push(r);
  }
});

test('placeLabel with force uses any free row before overlapping', () => {
  const placed = [];
  // Twelve must-show labels around one spot: more than four rows either side.
  for (let i = 0; i < 12; i++) {
    const r = M.placeLabel({ sx: 200, sy: 150, gap: 5, w: 220, h: 14 }, B, [], placed, true);
    assert.ok(r && inside(r, B));
    assert.ok(!placed.some((p) => overlaps(p, r)), `label ${i} overlaps another`);
    placed.push(r);
  }
});

test('spreadDiscs parts overlapping discs and leaves separate ones alone', () => {
  const gap = 5;
  const items = [
    { x: 0, y: 0, r: 20 }, { x: 10, y: 0, r: 20 }, { x: 10, y: 0, r: 8 }, { x: 3, y: 12, r: 14 },
    { x: 500, y: 500, r: 30 },
  ];
  const before = JSON.stringify(items);
  const out = M.spreadDiscs(items, gap);
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const d = Math.hypot(out[i].x - out[j].x, out[i].y - out[j].y);
      assert.ok(d >= items[i].r + items[j].r + gap - 0.05, `discs ${i} and ${j} are ${d} apart`);
    }
  }
  assert.deepEqual(out[4], { x: 500, y: 500 });
  assert.equal(JSON.stringify(items), before, 'the items given were changed');
});

test('groupLinks counts links between groups, either way, and drops the weak ones', () => {
  const groupOf = [0, 0, 1, 2];
  const edges = [[0, 1], [0, 2], [2, 1], [3, 0]].map(([from, to]) => ({ from, to }));
  assert.deepEqual(M.groupLinks(edges, groupOf, 1), [{ a: 0, b: 1, n: 2 }, { a: 0, b: 2, n: 1 }]);
  assert.deepEqual(M.groupLinks(edges, groupOf, 2), [{ a: 0, b: 1, n: 2 }]);
});

test('placeByDisc names a disc beside it or not at all', () => {
  const o = { cx: 300, cy: 200, r: 20, w: 80, h: 16 };
  const overlaps = (p, q) => p.x0 < q.x1 && p.x1 > q.x0 && p.y0 < q.y1 && p.y1 > q.y0;
  const stage = { x0: 0, y0: 0, x1: 600, y1: 400 };
  const own = { x0: 281, y0: 181, x1: 319, y1: 219 };
  const under = M.placeByDisc(o, stage, [own], []);
  assert.ok(under.y0 >= 220 && close((under.x0 + under.x1) / 2, 300));
  const above = M.placeByDisc(o, stage, [own], [{ x0: 200, y0: 221, x1: 400, y1: 260 }]);
  assert.ok(above.y1 <= 200 - 20 && !overlaps(above, own));
  assert.equal(M.placeByDisc(o, stage, [own], [{ x0: 100, y0: 100, x1: 500, y1: 300 }]), null);
});
