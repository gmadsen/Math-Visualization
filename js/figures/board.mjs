// ABOUTME: The thin layer every figure module shares over JSXGraph: find the page's widgets for a figure, start a
// ABOUTME: board in the notebook's style (axes, tick numbers, HTML labels in colour tokens), swap out the static form.
// @ts-check
//
// Colours are passed to JSXGraph as var(--token) / color-mix() strings: it
// writes them into SVG attributes and inline styles unchanged, so the figure
// follows the dark, light and high-contrast themes without a redraw.

import JXG from '../../vendor/jsxgraph/jsxgraphcore.mjs';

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
 * static picture, and marks the widget live. Pan, zoom, the navigation bar
 * and JSXGraph's own keyboard handling are off: the figure's handles bring
 * their own keys, and a stray arrow key must not scroll the plot away.
 * @param {HTMLElement} host @param {{ bbox: BBox, title: string, description: string }} opts
 */
export function startBoard(host, { bbox, title, description }) {
  const stat = host.querySelector('svg.mv-static');
  stat?.remove();
  try {
    const board = JXG.JSXGraph.initBoard(host.id, {
      boundingbox: bbox, keepaspectratio: false, axis: false, grid: false,
      showCopyright: false, showNavigation: false, showInfobox: false,
      pan: { enabled: false }, zoom: { enabled: false }, keyboard: { enabled: false }, resize: { enabled: false },
      title, description,
    });
    /** @type {HTMLElement} */ (host.closest('.widget')).dataset.figureState = 'live';
    return board;
  } catch (err) {
    if (stat) host.prepend(stat);
    throw err;
  }
}

/** What every element is unless it says otherwise: not highlighted on hover, not draggable, out of the tab order. */
export const STILL = { highlight: false, fixed: true, tabindex: null };

/**
 * A plot's frame (layout.mjs plotFrame()) drawn as fixed segments: the zero
 * line, the spines and their ticks. `toU` maps a pixel point to board
 * coordinates; the board is rebuilt when its size changes, so they stay put.
 * @param {any} board @param {{ spines: [Pt, Pt][], ticks: [Pt, Pt][], zero: [Pt, Pt] | null }} frame @param {(p: Pt) => Pt} toU
 */
export function plotFrameLines(board, { spines, ticks, zero }, toU) {
  if (zero) board.create('segment', [toU(zero[0]), toU(zero[1])], { ...STILL, strokeColor: 'var(--line)', strokeWidth: 1 });
  for (const [p, q] of [...spines, ...ticks]) board.create('segment', [toU(p), toU(q)], { ...STILL, strokeColor: 'var(--mute)', strokeWidth: 1 });
}

/**
 * A segment whose ends, in pixels, `ends()` gives at each update (null hides
 * nothing but draws nothing sensible, so return one whenever it is shown).
 * For lines the layout clips to the plotted rectangle and moves with a handle.
 * @param {any} board @param {() => [Pt, Pt] | null} ends @param {(p: Pt) => Pt} toU @param {object} style
 */
export function pxSegment(board, ends, toU, style) {
  const at = (/** @type {0 | 1} */ i, /** @type {0 | 1} */ k) => () => { const e = ends(); return e ? toU(e[i])[k] : NaN; };
  return board.create('segment', [[at(0, 0), at(0, 1)], [at(1, 0), at(1, 1)]], { ...STILL, ...style });
}

/**
 * An HTML text centred on its position, in the page's text face (the
 * figure's stylesheet sets it; JSXGraph's inline default font is cleared).
 * @param {any} board @param {string} html @param {string} cls @param {string} color
 */
export function text(board, html, cls, color) {
  return board.create('text', [0, 0, html], {
    ...STILL, display: 'html', parse: false, anchorX: 'middle', anchorY: 'middle',
    cssClass: `JXGtext ${cls}`, highlightCssClass: `JXGtext ${cls}`, cssDefaultStyle: '', highlightCssDefaultStyle: '',
    strokeColor: color, highlightStrokeColor: color, fontSize: null,
  });
}

/**
 * A text element's rendered size in px.
 * @param {any} t @returns {[number, number]}
 */
export function sizeOf(t) {
  const r = t.rendNode.getBoundingClientRect();
  return [Math.ceil(r.width), Math.ceil(r.height)];
}

/**
 * Board coordinates of the pixel point p in a w×h frame showing bbox.
 * @param {BBox} bbox @param {number} w @param {number} h @param {Pt} p @returns {Pt}
 */
export function toUser(bbox, w, h, [x, y]) {
  return [bbox[0] + (x / w) * (bbox[2] - bbox[0]), bbox[1] - (y / h) * (bbox[1] - bbox[3])];
}
