// ABOUTME: The thin layer every figure module shares over JSXGraph: find the page's widgets for a figure, start a
// ABOUTME: board in the notebook's style (axes, tick numbers, HTML labels in colour tokens), swap out the static form.
// @ts-check
//
// Colours are passed to JSXGraph as var(--token) / color-mix() strings: it
// writes them into SVG attributes and inline styles unchanged, so the figure
// follows the dark, light and high-contrast themes without a redraw.

import JXG from '../../vendor/jsxgraph/jsxgraphcore.mjs';
import { MAX_ZOOM, MIN_ZOOM, clampView, viewOfBBox } from './layout.mjs';

export { JXG };

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {[number, number, number, number]} BBox  [xmin, ymax, xmax, ymin], JSXGraph's order */

/** Accent text readable on the panel in every theme (AGENTS.md § House conventions → SVG). @param {string} hue */
export const accentText = (hue) => `color-mix(in srgb, var(--${hue}) var(--accent-text-mix), var(--ink))`;

/**
 * Runs `mount(widget)` for each widget on the page that names `figure` in
 * data-figure. A widget whose mount throws keeps its static form.
 * @param {string} figure @param {(widget: HTMLElement) => void} mount
 */
export function mountAll(figure, mount) {
  for (const widget of /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll(`.widget[data-figure="${figure}"]`))) {
    try {
      mount(widget);
    } catch (err) {
      console.error(`figure ${figure} (#${widget.id}) stays static:`, err);
    }
  }
}

/**
 * Starts a JSXGraph board in `host` (the widget's .mv-board), replacing the
 * static picture, and marks the widget live. A plain drag is the figure's own
 * (dragAcross()); Shift + drag pans; Ctrl + wheel (a trackpad's pinch) and a
 * two-finger pinch zoom. The plain wheel is left to the page, which is long
 * and must scroll.
 * JSXGraph's navigation bar and keyboard handling are off: the figure's
 * handles bring their own keys, and a stray arrow key must not scroll the
 * plot away. A figure whose view never changes passes `fixedView`: no pan, no zoom.
 * @param {HTMLElement} host @param {{ bbox: BBox, title: string, description: string, fixedView?: boolean }} opts
 */
export function startBoard(host, { bbox, title, description, fixedView = false }) {
  const stat = host.querySelector('svg.mv-static');
  stat?.remove();
  try {
    const board = JXG.JSXGraph.initBoard(host.id, {
      boundingbox: bbox, keepaspectratio: false, axis: false, grid: false,
      showCopyright: false, showNavigation: false, showInfobox: false,
      pan: { enabled: !fixedView, needShift: true, needTwoFingers: true }, browserPan: { enabled: true },
      // JSXGraph refuses a step once past its limits; trackView() sets the exact ones.
      zoom: {
        enabled: !fixedView, wheel: !fixedView, needShift: false, needCtrl: true, factorX: 1.25, factorY: 1.25,
        max: MAX_ZOOM * 0.99, min: MIN_ZOOM * 1.01, pinch: !fixedView, pinchHorizontal: false, pinchVertical: false,
      },
      keyboard: { enabled: false }, resize: { enabled: false },
      title, description,
    });
    const svg = /** @type {SVGSVGElement} */ (board.renderer.svgRoot);
    svg.setAttribute('role', 'group');
    svg.setAttribute('aria-label', title);
    /** @type {HTMLElement} */ (host.closest('.widget')).dataset.figureState = 'live';
    return board;
  } catch (err) {
    if (stat) host.prepend(stat);
    throw err;
  }
}

/**
 * Keeps a plot's layout in step with its axes: when the reader zooms or
 * pans, calls `relayout(view)` once per frame with the view now shown, within
 * layout.mjs's limits, and fits the board to the bounding box it returns.
 * `pad` is the frame's margins, `home` the opening view.
 * @param {any} board
 * @param {{ w: number, h: number, pad: import('./layout.mjs').Pad, home: import('./layout.mjs').View }} frame
 * @param {(view: import('./layout.mjs').View) => BBox} relayout
 */
export function trackView(board, { w, h, pad, home }, relayout) {
  let queued = false, fitting = false;
  board.on('boundingbox', () => {
    if (queued || fitting) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      if (JXG.boards[board.id] !== board) return; // replaced since
      const view = clampView(viewOfBBox(board.getBoundingBox(), w, h, pad), home);
      // One redraw for the whole change: creating, removing or restyling an element each cost one.
      fitting = true;
      board.suspendUpdate();
      board.setBoundingBox(relayout(view), false, 'update');
      board.unsuspendUpdate();
      fitting = false;
    });
  });
}

/**
 * Lets the reader move a figure's one handle by pressing or dragging anywhere
 * on the plot, not only on the handle, which is a small target: `moveTo(px)`
 * gets the pointer's x within the host. Pressed on the handle itself
 * (`handleAt()` is its x), the drag keeps the offset, so a press alone does
 * not move it. `grab()` runs when a drag starts, for the keyboard focus.
 * On a touch screen a vertical swipe scrolls the page (css/figure.css), so a
 * finger takes the handle only once it moves sideways, or with a tap.
 * The host outlives its boards: call this once per widget.
 * @param {HTMLElement} host
 * @param {{ handleAt: () => number, moveTo: (px: number) => void, grab: () => void }} handle
 */
export function dragAcross(host, { handleAt, moveTo, grab }) {
  const ON_HANDLE = 12, TOUCH_SLOP = 6;
  /** @type {{ id: number, from: number, offset: number, moving: boolean } | null} */
  let drag = null;
  const at = (/** @type {PointerEvent} */ e) => e.clientX - host.getBoundingClientRect().left;
  const start = (/** @type {number} */ px) => {
    if (!drag) return;
    drag.moving = true;
    grab();
    moveTo(px - drag.offset);
  };
  host.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary) { drag = null; return; } // a second finger: a pinch
    if (e.button !== 0 || e.shiftKey || e.ctrlKey) return;
    const px = at(e), off = px - handleAt();
    drag = { id: e.pointerId, from: px, offset: Math.abs(off) <= ON_HANDLE ? off : 0, moving: false };
    host.setPointerCapture(e.pointerId);
    if (e.pointerType !== 'touch') start(px);
  });
  host.addEventListener('pointermove', (e) => {
    if (drag?.id !== e.pointerId) return;
    if (e.buttons === 0) { drag = null; return; } // released where no pointerup reached us
    const px = at(e);
    if (drag.moving) moveTo(px - drag.offset);
    else if (Math.abs(px - drag.from) >= TOUCH_SLOP) start(px);
  });
  host.addEventListener('pointerup', (e) => {
    if (drag?.id === e.pointerId && !drag.moving) start(at(e));
    drag = null;
  });
  host.addEventListener('pointercancel', () => { drag = null; });
  // The press's default action would take the focus off the handle again.
  host.addEventListener('mousedown', (e) => e.preventDefault());
}

/**
 * Lets the reader drag any of several points over the plane: `pick(px, reach)`
 * names the one to take at a pressed point, or null; `at(id)` is its place,
 * so a press that is off centre does not move it. A finger takes only a point
 * it lands on, and then holds the page still: touch-action on the point alone
 * is not enough, since Chromium still scrolls from an SVG shape.
 * The host outlives its boards: call this once per widget.
 * @template {string} Id
 * @param {HTMLElement} host
 * @param {{ pick: (px: Pt, reach: number) => Id | null, at: (id: Id) => Pt, moveTo: (id: Id, px: Pt) => void, grab: (id: Id) => void }} points
 */
export function dragPoints(host, { pick, at, moveTo, grab }) {
  /** @type {{ pointer: number, id: Id, off: Pt } | null} */
  let drag = null;
  const TOUCH_REACH = 26, MOUSE_REACH = 18;
  const pos = (/** @type {{ clientX: number, clientY: number }} */ e) => { const r = host.getBoundingClientRect(); return /** @type {Pt} */ ([e.clientX - r.left, e.clientY - r.top]); };
  host.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1 && pick(pos(e.touches[0]), TOUCH_REACH) !== null) e.preventDefault();
  }, { passive: false });
  host.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    const p = pos(e), id = pick(p, e.pointerType === 'touch' ? TOUCH_REACH : MOUSE_REACH);
    if (id === null) return;
    const q = at(id);
    drag = { pointer: e.pointerId, id, off: [p[0] - q[0], p[1] - q[1]] };
    host.setPointerCapture(e.pointerId);
    grab(id);
  });
  host.addEventListener('pointermove', (e) => {
    if (drag?.pointer !== e.pointerId) return;
    if (e.buttons === 0) { drag = null; return; } // released where no pointerup reached us
    const p = pos(e);
    moveTo(drag.id, [p[0] - drag.off[0], p[1] - drag.off[1]]);
  });
  for (const end of /** @type {const} */ (['pointerup', 'pointercancel'])) host.addEventListener(end, () => { drag = null; });
  // The press's default action would take the focus off the point again.
  host.addEventListener('mousedown', (e) => e.preventDefault());
}

/**
 * Wires a widget's zoom buttons to the board `current()` gives. They zoom
 * about the point `focus()` gives, what the reader is looking at (the middle
 * of a plot is often empty), or about the middle when it gives null.
 * @param {HTMLElement} widget @param {() => any} current @param {() => Pt | null} focus
 */
export function wireZoomButtons(widget, current, focus) {
  for (const b of /** @type {NodeListOf<HTMLButtonElement>} */ (widget.querySelectorAll('[data-zoom]'))) {
    b.addEventListener('click', () => {
      const board = current(), at = focus() ?? [];
      if (b.dataset.zoom === 'in') board.zoomIn(...at);
      else if (b.dataset.zoom === 'out') board.zoomOut(...at);
      else board.zoom100();
    });
  }
}

/**
 * Cuts an element's drawing to the plotted rectangle, so a curve that runs
 * out of view does not cross the tick numbers.
 * @param {any} board @param {any} element @param {import('./layout.mjs').Box} plot
 */
export function clipToPlot(board, element, plot) {
  const id = `${board.container}-plot`, ns = 'http://www.w3.org/2000/svg';
  const svg = element.rendNode.ownerSVGElement;
  let clip = svg.querySelector(`#${id}`);
  if (!clip) {
    clip = svg.appendChild(document.createElementNS(ns, 'clipPath'));
    clip.id = id;
    const rect = clip.appendChild(document.createElementNS(ns, 'rect'));
    for (const [k, v] of Object.entries({ x: plot.x, y: plot.y, width: plot.w, height: plot.h })) rect.setAttribute(k, String(v));
  }
  // JSXGraph's own clip, to the whole board, is an inline style and would win.
  element.setAttribute({ clip: false });
  element.rendNode.setAttribute('clip-path', `url(#${id})`);
}

/** What every element is unless it says otherwise: not highlighted on hover, not draggable, out of the tab order. */
export const STILL = { highlight: false, fixed: true, tabindex: null };

/**
 * Gives the board's plot frame (layout.mjs plotFrame()): returns a function
 * that draws one, replacing the last: the zero line, the spines and ticks
 * under everything else, and the tick numbers. Plain elements, not
 * JSXGraph's: the frame is laid out in pixels already, and creating some
 * forty JSXGraph elements at each step of a zoom takes a sixth of a second.
 * @param {any} board
 */
export function frameDrawer(board) {
  const ns = 'http://www.w3.org/2000/svg', host = board.containerObj;
  const path = (/** @type {string} */ stroke) => {
    const el = document.createElementNS(ns, 'path');
    el.style.cssText = `fill:none;stroke:${stroke};stroke-width:1`;
    return el;
  };
  const zeroLine = path('var(--line)'), axes = path('var(--mute)');
  board.renderer.svgRoot.prepend(zeroLine, axes);
  const numbers = document.createElement('div');
  numbers.className = 'mv-ticks';
  host.append(numbers);
  const d = (/** @type {[Pt, Pt][]} */ segs) => segs.map(([p, q]) => `M${p.join()}L${q.join()}`).join('');
  /** @param {{ spines: [Pt, Pt][], ticks: [Pt, Pt][], zero: [Pt, Pt] | null, tickLabels: import('./layout.mjs').TickLabel[] }} frame */
  return ({ spines, ticks, zero, tickLabels }) => {
    zeroLine.setAttribute('d', zero ? d([zero]) : '');
    axes.setAttribute('d', d([...spines, ...ticks]));
    numbers.replaceChildren(...tickLabels.map((t) => {
      const el = document.createElement('div');
      el.className = 'JXGtext mv-tick';
      el.textContent = t.text;
      el.style.left = `${t.cx}px`;
      el.style.top = `${t.cy}px`;
      return el;
    }));
  };
}

/**
 * A segment whose ends, in pixels, `ends()` gives at each update; null hides it.
 * For lines the layout clips to the plotted rectangle and moves with a handle.
 * @param {any} board @param {() => [Pt, Pt] | null} ends @param {(p: Pt) => Pt} toU @param {object} style
 */
export function pxSegment(board, ends, toU, style) {
  const at = (/** @type {0 | 1} */ i, /** @type {0 | 1} */ k) => () => { const e = ends(); return e ? toU(e[i])[k] : NaN; };
  return board.create('segment', [[at(0, 0), at(0, 1)], [at(1, 0), at(1, 1)]], { ...STILL, ...style, visible: () => ends() !== null });
}

/**
 * An HTML text centred on its position, in the page's text face (the
 * figure's stylesheet sets it; JSXGraph's inline default font is cleared).
 * @param {any} board @param {string} html @param {string} cls @param {string | (() => string)} color
 */
export function text(board, html, cls, color) {
  return board.create('text', [0, 0, html], {
    ...STILL, display: 'html', parse: false, anchorX: 'middle', anchorY: 'middle',
    cssClass: `JXGtext ${cls}`, highlightCssClass: `JXGtext ${cls}`, cssDefaultStyle: '', highlightCssDefaultStyle: '',
    strokeColor: color, highlightStrokeColor: color, fontSize: null,
  });
}

/**
 * The size in px of `html` drawn in `host` by text() with class `cls`. Taken
 * from a throwaway element, not the board's own texts: JSXGraph draws those
 * only when it redraws, and a layout needs the sizes before.
 * @param {HTMLElement} host @param {string} html @param {string} cls @returns {[number, number]}
 */
export function textSize(host, html, cls) {
  const el = document.createElement('div');
  el.className = `JXGtext ${cls}`;
  el.style.cssText = 'position:absolute;visibility:hidden';
  el.innerHTML = html;
  host.append(el);
  const r = el.getBoundingClientRect();
  el.remove();
  return [Math.ceil(r.width), Math.ceil(r.height)];
}

/** Shows or hides an element. JSXGraph redraws the board at every setAttribute, so only on a change. @param {any} el @param {boolean} on */
export function setVisible(el, on) {
  if (el.visProp.visible !== on) el.setAttribute({ visible: on });
}

/**
 * Board coordinates of the pixel point p in a w×h frame showing bbox.
 * @param {BBox} bbox @param {number} w @param {number} h @param {Pt} p @returns {Pt}
 */
export function toUser(bbox, w, h, [x, y]) {
  return [bbox[0] + (x / w) * (bbox[2] - bbox[0]), bbox[1] - (y / h) * (bbox[1] - bbox[3])];
}
