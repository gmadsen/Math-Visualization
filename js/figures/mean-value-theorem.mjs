// ABOUTME: The live mean value theorem figure (real-analysis w-mvt) on JSXGraph: the reader moves x along the curve
// ABOUTME: (drag, slider, arrow keys) until its slope equals the average slope; each c is marked once it is found.
// @ts-check
//
// The page loads this module (scripts/lib/topic-shell.mjs) because a widget
// says data-figure="mean-value-theorem"; the widget's markup, static form
// included, comes from widgets/mean-value-theorem/index.mjs.

import { JXG, STILL, accentText, clipToPlot, dragAcross, frameDrawer, mountAll, pxSegment, setVisible, startBoard, text, textSize, toUser, trackView, wireZoomButtons } from './board.mjs';
import { viewContaining, zoomOf } from './layout.mjs';
import { A, B, FNS, LABELS, LABEL_PX, PAD, RADIUS, START, TICK_PX, X_MAX, X_MIN, averageSlope, fmtX, homeView, isAt, meanValuePoints, readoutTeX, scene } from './mean-value-theorem-scene.mjs';

const KEY_STEP = 0.05, PAGE_STEP = 0.25;
// From this zoom on, x and its keys move in steps ten times finer: a step of
// 0.01 would be a visible jump.
const FINE_ZOOM = 4;
// Dragged this close to a point c (in x, at the opening zoom: 5 px), x takes
// it exactly: no pixel or step of the slider is c itself.
const CATCH = 0.025;

/** @param {HTMLElement} widget */
function mount(widget) {
  const id = widget.id;
  const host = /** @type {HTMLElement} */ (document.getElementById(`${id}-board`));
  const slider = /** @type {HTMLInputElement} */ (document.getElementById(`${id}-x`));
  const menu = /** @type {HTMLSelectElement} */ (document.getElementById(`${id}-fn`));
  const show = /** @type {HTMLButtonElement} */ (document.getElementById(`${id}-show`));
  const out = /** @type {HTMLElement} */ (document.getElementById(`${id}-out`));
  /** @type {any} */ let board = null;
  /** @type {any} */ let point = null;
  /** @type {Record<string, any>} */ let labels = {};
  /** @type {any[]} */ let ends = [];
  /** @type {any[]} */ let cDots = [];
  /** @type {ReturnType<typeof frameDrawer>} */ let drawFrame;
  /** @type {ReturnType<typeof scene>} */ let cur;
  let key = menu.value, x = START.x, w = 0, h = 0, home = homeView(key), view = home;
  // The points c found, by function: they stay marked when the reader comes back to it.
  /** @type {Record<string, number[]>} */
  const found = Object.fromEntries(Object.keys(FNS).map((k) => [k, []]));

  const finer = () => (zoomOf(view, home) >= FINE_ZOOM ? 10 : 1);
  /** @param {number} v */
  const toStep = (v) => { const n = 100 * finer(); return Math.min(X_MAX, Math.max(X_MIN, Math.round(v * n) / n)); };

  /** @type {Map<string, [number, number]>} */
  const sizes = new Map();
  /** @type {(t: string, px: number) => [number, number]} */
  const measure = (t, px) => {
    const k = `${px}|${t}`;
    const size = sizes.get(k) ?? (px === TICK_PX ? textSize(host, t, 'mv-tick') : textSize(host, LABELS.find((l) => l.text === t)?.html ?? t, 'mv-label'));
    sizes.set(k, size);
    return size;
  };
  const layOut = (v = view) => scene(key, x, w, h, { measure, view: v, found: found[key] });

  // A new function or a new size starts a new board, at the opening view.
  function build() {
    if (board) JXG.JSXGraph.freeBoard(board);
    w = host.clientWidth; h = host.clientHeight;
    home = view = homeView(key);
    const F = FNS[key];
    cur = layOut();
    board = startBoard(host, {
      bbox: cur.bbox,
      title: widget.querySelector('.ttl')?.textContent || 'The mean value theorem',
      description: 'The graph of f from a = 0 to b = 3, the dashed line joining its ends, whose slope is the average slope, and the line through a movable point x with the slope of the curve there.',
    });
    board.suspendUpdate();
    /** @type {(p: import('./layout.mjs').Pt) => import('./layout.mjs').Pt} */
    const toU = (p) => toUser(cur.bbox, w, h, p);
    /** @param {number} at @param {number} size @param {string} fillColor @param {string} strokeColor */
    const dot = (at, size, fillColor, strokeColor) => board.create('point', [at, F.f(at)], { ...STILL, name: '', withLabel: false, size, fillColor, strokeColor, strokeWidth: 1.5 });
    drawFrame = frameDrawer(board);
    drawFrame(cur);
    const graph = board.create('functiongraph', [F.f, A, B], { ...STILL, strokeColor: 'var(--pink)', strokeWidth: 2 });
    clipToPlot(board, graph, cur.plot);
    ends = [A, B].map((at) => dot(at, RADIUS.end, 'var(--violet)', 'var(--violet)'));
    // When the two slopes are equal, both lines thicken and the reader's turns green.
    pxSegment(board, () => cur.average, toU, { strokeColor: 'var(--violet)', strokeWidth: () => (cur.matched ? 3.5 : 2), dash: 2 });
    pxSegment(board, () => cur.slope, toU, { strokeColor: () => (cur.matched ? 'var(--green)' : 'var(--yellow)'), strokeWidth: () => (cur.matched ? 3.5 : 2) });
    cDots = meanValuePoints(F).map((c) => dot(c, RADIUS.c, 'var(--green)', 'var(--panel)'));
    // Not draggable by JSXGraph: dragAcross() moves it, from anywhere on the plot.
    point = board.create('point', [x, F.f(x)], {
      ...STILL, name: '', withLabel: false, size: RADIUS.x, strokeColor: 'var(--panel)', strokeWidth: 1.5, showInfobox: false,
      fillColor: () => (cur.matched ? 'var(--green)' : 'var(--yellow)'),
    });
    labels = Object.fromEntries(LABELS.map((l) => [l.id, text(board, l.html, 'mv-label',
      l.id === 'slope' ? () => accentText(cur.matched ? 'green' : l.color) : accentText(l.color))]));
    board.unsuspendUpdate();
    wirePoint();
    update();
    trackView(board, { w, h, pad: PAD, home }, (v) => {
      view = v;
      if (!cur.matched) x = toStep(x); // zoomed out, x goes back to whole steps
      update();
      drawFrame(cur);
      return cur.bbox;
    });
  }

  // Draws the figure at x.
  function update() {
    const F = FNS[key];
    point.moveTo([x, F.f(x)]);
    cur = layOut();
    for (const l of LABELS) {
      const placed = cur.labels.find((p) => p.id === l.id && p.ok);
      setVisible(labels[l.id], !!placed);
      if (placed) labels[l.id].setCoords(...toUser(cur.bbox, w, h, [placed.cx, placed.cy]));
    }
    const shown = (/** @type {any} */ p) => cur.inPlot(cur.px(p.X(), p.Y()));
    for (const p of [...ends, point]) setVisible(p, shown(p));
    for (const p of cDots) setVisible(p, found[key].some((c) => Math.abs(c - p.X()) < 1e-6) && shown(p));
    slider.step = String(0.01 / finer());
    slider.value = String(x);
    const node = point.rendNode;
    node.setAttribute('aria-valuenow', fmtX(x));
    node.setAttribute('aria-valuetext', `x = ${fmtX(x)}, slope ${F.df(x).toFixed(3)}, average slope ${averageSlope(F).toFixed(3)}${cur.matched ? ', equal' : ''}`);
    const tex = readoutTeX(key, x, found[key]);
    const setMath = /** @type {any} */ (globalThis).setMathHTML;
    if (typeof setMath === 'function') setMath(out, tex); else out.textContent = tex;
    board.update();
  }

  /**
   * Moves x to `to`, stopping at a point c on the way: one within `reach` of
   * `to`, or, for a single step of the keys or the slider, one it would pass.
   * @param {number} to @param {{ reach?: number, shown?: boolean }} [how]  `shown`: the figure moved x, not the reader
   */
  function moveTo(to, { reach = 1e-6, shown = false } = {}) {
    const from = x, oneStep = Math.abs(to - from) <= KEY_STEP / finer() + 1e-9;
    const c = meanValuePoints(FNS[key]).find((p) => Math.abs(to - p) <= reach || (oneStep && reach < 1e-3 && !isAt(from, p) && (from - p) * (to - p) < 0));
    x = c ?? toStep(to);
    if (c !== undefined && !found[key].some((p) => isAt(p, c))) {
      found[key] = [...found[key], c].sort((p, q) => p - q);
      if (!shown && found[key].length === 1) {
        widget.dispatchEvent(new CustomEvent('mv:outcome', {
          bubbles: true, detail: { kind: 'goal', widget: id, item: `${id}#${Object.keys(FNS).indexOf(key) + 1}`, outcome: 'met' },
        }));
      }
    }
    update();
    // Zoomed in, the slider and the keys can take x out of view: follow it.
    const follow = viewContaining(view, [x, FNS[key].f(x)]);
    if (follow !== view) board.setBoundingBox(layOut(follow).bbox, false, 'update');
  }

  function wirePoint() {
    const node = point.rendNode;
    // JSXGraph leaves a point out of the tab order while its own keyboard handling is off.
    node.setAttribute('tabindex', '0');
    node.setAttribute('role', 'slider');
    node.setAttribute('aria-label', 'point x on the curve');
    node.setAttribute('aria-valuemin', String(X_MIN));
    node.setAttribute('aria-valuemax', String(X_MAX));
    node.addEventListener('keydown', (/** @type {KeyboardEvent} */ e) => {
      const step = KEY_STEP / finer(), page = PAGE_STEP / finer();
      const next = { ArrowRight: x + step, ArrowUp: x + step, ArrowLeft: x - step, ArrowDown: x - step,
        PageUp: x + page, PageDown: x - page, Home: X_MIN, End: X_MAX }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      moveTo(next);
    });
    // The focus ring: an SVG point has no outline in every browser, so its stroke shows focus.
    node.addEventListener('focus', () => point.setAttribute({ strokeColor: 'var(--ink)', strokeWidth: 2.5 }));
    node.addEventListener('blur', () => point.setAttribute({ strokeColor: 'var(--panel)', strokeWidth: 1.5 }));
  }

  dragAcross(host, {
    handleAt: () => cur.px(x, FNS[key].f(x))[0],
    moveTo: (px) => {
      // Kept inside the plot: past its edge x would leave the view, and the view would chase the mouse.
      const { x: left, w: width } = cur.plot, EDGE = 8;
      const at = Math.min(left + width - EDGE, Math.max(left + EDGE, px));
      moveTo(toUser(cur.bbox, w, h, [at, 0])[0], { reach: CATCH / Math.max(1, zoomOf(view, home)) });
    },
    grab: () => point.rendNode.focus({ preventScroll: true }), // the arrow keys then act on it
  });
  wireZoomButtons(widget, () => board, () => {
    const at = /** @type {import('./layout.mjs').Pt} */ ([x, FNS[key].f(x)]);
    return cur.inPlot(cur.px(...at)) ? at : null;
  });
  slider.addEventListener('input', () => moveTo(+slider.value));
  show.addEventListener('click', () => {
    const cs = meanValuePoints(FNS[key]);
    // The first not found yet; with all found, the one after x.
    const next = cs.find((c) => !found[key].some((p) => isAt(p, c))) ?? cs.find((c) => c > x + 1e-6) ?? cs[0];
    moveTo(next, { shown: true });
  });
  menu.addEventListener('change', () => { key = menu.value; x = START.x; build(); });
  new ResizeObserver(() => {
    if (board && (host.clientWidth !== w || host.clientHeight !== h)) build();
  }).observe(host);
  // Labels were measured in whatever face had loaded; measure again once the page's fonts are in.
  document.fonts?.ready.then(() => { sizes.clear(); update(); drawFrame(cur); });

  build();
}

mountAll('mean-value-theorem', mount);
