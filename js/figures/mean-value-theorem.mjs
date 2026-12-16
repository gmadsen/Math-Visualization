// ABOUTME: The live mean value theorem figure (real-analysis w-mvt) on JSXGraph: drag a along the curve (mouse, touch,
// ABOUTME: arrow keys) or use the slider; the tangent, readout and labels follow, laid out by the shared scene.
// @ts-check
//
// The page loads this module (scripts/lib/topic-shell.mjs) because a widget
// says data-figure="mean-value-theorem"; the widget's markup, static form
// included, comes from widgets/mean-value-theorem/index.mjs.

import { JXG, STILL, accentText, clipToPlot, frameDrawer, mountAll, pxSegment, setVisible, startBoard, text, textSize, toUser, trackView, wireZoomButtons } from './board.mjs';
import { viewContaining, zoomOf } from './layout.mjs';
import { A_MAX, A_MIN, FNS, LABELS, LABEL_PX, PAD, RADIUS, TICK_PX, X0, X1, fmtA, homeView, meanValuePoint, readoutTeX, scene, secantSlope } from './mean-value-theorem-scene.mjs';

const KEY_STEP = 0.05, PAGE_STEP = 0.25;
// From this zoom on, a and its keys move in steps ten times finer: a step of
// 0.01 would be a visible jump.
const FINE_ZOOM = 4;

/** @param {HTMLElement} widget */
function mount(widget) {
  const id = widget.id;
  const host = /** @type {HTMLElement} */ (document.getElementById(`${id}-board`));
  const slider = /** @type {HTMLInputElement} */ (document.getElementById(`${id}-a`));
  const menu = /** @type {HTMLSelectElement} */ (document.getElementById(`${id}-fn`));
  const out = /** @type {HTMLElement} */ (document.getElementById(`${id}-out`));
  /** @type {any} */ let board = null;
  /** @type {any} */ let glider = null;
  /** @type {Record<string, any>} */ let labels = {};
  /** @type {ReturnType<typeof scene> | null} */ let cur = null;
  /** @type {any[]} */ let points = [];
  /** @type {ReturnType<typeof frameDrawer>} */ let drawFrame;
  let key = menu.value, w = 0, h = 0, home = homeView(key), view = home;

  const finer = () => (zoomOf(view, home) >= FINE_ZOOM ? 10 : 1);
  /** @param {number} a */
  const clampA = (a) => { const n = 100 * finer(); return Math.min(A_MAX, Math.max(A_MIN, Math.round(a * n) / n)); };

  /** @type {Map<string, [number, number]>} */
  const sizes = new Map();
  /** @type {(t: string, px: number) => [number, number]} */
  const measure = (t, px) => {
    const k = `${px}|${t}`;
    const size = sizes.get(k) ?? (px === TICK_PX ? textSize(host, t, 'mv-tick') : textSize(host, LABELS.find((l) => l.text === t)?.html ?? t, 'mv-label'));
    sizes.set(k, size);
    return size;
  };

  // A new function or a new size starts a new board, at the opening view.
  function build() {
    if (board) JXG.JSXGraph.freeBoard(board);
    w = host.clientWidth; h = host.clientHeight;
    home = view = homeView(key);
    const F = FNS[key], a0 = clampA(+slider.value);
    cur = scene(key, a0, w, h, measure, view);
    board = startBoard(host, {
      bbox: cur.bbox,
      title: widget.querySelector('.ttl')?.textContent || 'Mean value theorem',
      description: 'The graph of f on [0, 3], the secant from 0 to 3, the tangent at the point a on the curve, and the point c where the tangent is parallel to the secant.',
    });
    board.suspendUpdate();
    /** @type {(p: import('./layout.mjs').Pt) => import('./layout.mjs').Pt} */
    const toU = (p) => toUser(/** @type {NonNullable<typeof cur>} */ (cur).bbox, w, h, p);
    drawFrame = frameDrawer(board);
    drawFrame(cur);
    const graph = board.create('functiongraph', [F.f, X0, X1], { ...STILL, strokeColor: 'var(--pink)', strokeWidth: 2 });
    clipToPlot(board, graph, cur.plot);
    const A = board.create('point', [X0, F.f(X0)], { ...STILL, name: '', withLabel: false, size: RADIUS.end, fillColor: 'var(--violet)', strokeColor: 'var(--violet)' });
    const B = board.create('point', [X1, F.f(X1)], { ...STILL, name: '', withLabel: false, size: RADIUS.end, fillColor: 'var(--violet)', strokeColor: 'var(--violet)' });
    pxSegment(board, () => cur?.secant ?? null, toU, { strokeColor: 'var(--violet)', strokeWidth: 2, dash: 2 });
    points = [A, B];
    // a runs on a hidden copy of the curve over [A_MIN, A_MAX], so a drag
    // cannot take it past the slider's range.
    const track = board.create('functiongraph', [F.f, A_MIN, A_MAX], { ...STILL, visible: false });
    glider = board.create('glider', [a0, F.f(a0), track], {
      highlight: false, name: '', withLabel: false, size: RADIUS.a, fillColor: 'var(--yellow)', strokeColor: 'var(--panel)', strokeWidth: 1.5,
      showInfobox: false,
    });
    // The tangent at a, clipped by the scene to the plotted rectangle; it follows a on each update.
    pxSegment(board, () => cur?.tangent ?? null, toU, { strokeColor: 'var(--yellow)', strokeWidth: 2 });
    const c = meanValuePoint(F);
    if (c !== null) {
      // The dashed stretch through c parallel to the secant.
      pxSegment(board, () => cur?.cTangent ?? null, toU, { strokeColor: 'var(--green)', strokeWidth: 2, dash: 2 });
      points.push(board.create('point', [c, F.f(c)], { ...STILL, name: '', withLabel: false, size: RADIUS.c, fillColor: 'var(--green)', strokeColor: 'var(--panel)', strokeWidth: 1.5 }));
    }
    labels = Object.fromEntries(LABELS.map((l) => [l.id, text(board, l.html, 'mv-label', accentText(l.color))]));
    points.push(glider);
    board.unsuspendUpdate();
    wireGlider();
    update();
    trackView(board, { w, h, pad: PAD, home }, (v) => {
      view = v;
      const a = clampA(glider.X()); // zoomed out, a goes back to whole steps
      glider.moveTo([a, F.f(a)]);
      update();
      drawFrame(/** @type {NonNullable<typeof cur>} */ (cur));
      return /** @type {NonNullable<typeof cur>} */ (cur).bbox;
    });
  }

  function update() {
    const a = clampA(glider.X());
    cur = scene(key, a, w, h, measure, view);
    const s = cur;
    for (const l of LABELS) {
      const placed = s.labels.find((p) => p.id === l.id && p.ok);
      setVisible(labels[l.id], !!placed);
      if (placed) labels[l.id].setCoords(...toUser(s.bbox, w, h, [placed.cx, placed.cy]));
    }
    for (const p of points) setVisible(p, s.inPlot(s.px(p.X(), p.Y())));
    slider.step = String(0.01 / finer());
    slider.value = String(a);
    const node = glider.rendNode;
    node.setAttribute('aria-valuenow', String(a));
    node.setAttribute('aria-valuetext', `a = ${fmtA(a)}, tangent slope ${FNS[key].df(a).toFixed(3)}, secant slope ${secantSlope(FNS[key]).toFixed(3)}`);
    const tex = readoutTeX(key, a);
    const setMath = /** @type {any} */ (globalThis).setMathHTML;
    if (typeof setMath === 'function') setMath(out, tex); else out.textContent = tex;
    board.update();
  }

  /** @param {number} a */
  function moveTo(a) {
    a = clampA(a);
    glider.moveTo([a, FNS[key].f(a)]);
    update();
    // Zoomed in, the slider and the keys can take a out of view: follow it.
    const follow = viewContaining(view, [a, FNS[key].f(a)]);
    if (follow !== view) board.setBoundingBox(scene(key, a, w, h, measure, follow).bbox, false, 'update');
  }

  function wireGlider() {
    glider.on('drag', () => moveTo(glider.X()));
    const node = glider.rendNode;
    // JSXGraph cancels the press's default action, which is what would focus the point for the arrow keys.
    glider.on('down', () => node.focus({ preventScroll: true }));
    // JSXGraph leaves a point out of the tab order while its own keyboard handling is off.
    node.setAttribute('tabindex', '0');
    node.setAttribute('role', 'slider');
    node.setAttribute('aria-label', 'point a on the curve');
    node.setAttribute('aria-valuemin', String(A_MIN));
    node.setAttribute('aria-valuemax', String(A_MAX));
    node.style.cursor = 'grab';
    node.addEventListener('keydown', (/** @type {KeyboardEvent} */ e) => {
      const a = glider.X(), step = KEY_STEP / finer(), page = PAGE_STEP / finer();
      const next = { ArrowRight: a + step, ArrowUp: a + step, ArrowLeft: a - step, ArrowDown: a - step,
        PageUp: a + page, PageDown: a - page, Home: A_MIN, End: A_MAX }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      moveTo(next);
    });
    // The focus ring: an SVG point has no outline in every browser, so its stroke shows focus.
    node.addEventListener('focus', () => glider.setAttribute({ strokeColor: 'var(--ink)', strokeWidth: 2.5 }));
    node.addEventListener('blur', () => glider.setAttribute({ strokeColor: 'var(--panel)', strokeWidth: 1.5 }));
  }

  wireZoomButtons(widget, () => board, () => {
    const a = glider.X(), fa = FNS[key].f(a);
    return cur?.inPlot(cur.px(a, fa)) ? [a, fa] : null;
  });
  slider.addEventListener('input', () => moveTo(+slider.value));
  menu.addEventListener('change', () => { key = menu.value; build(); });
  new ResizeObserver(() => {
    if (board && (host.clientWidth !== w || host.clientHeight !== h)) build();
  }).observe(host);
  // Labels were measured in whatever face had loaded; measure again once the page's fonts are in.
  document.fonts?.ready.then(() => { sizes.clear(); update(); if (cur) drawFrame(cur); });

  build();
}

mountAll('mean-value-theorem', mount);
