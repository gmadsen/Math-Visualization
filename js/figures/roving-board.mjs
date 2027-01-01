// ABOUTME: Shared roving-tabindex interaction primitive for discrete SVG boards (cells.mjs, percolation-grid.mjs).
// ABOUTME: Extracted after comparing panels.mjs, plane.mjs, and cell/grid boards (#637 item 8): shares click, arrow-key
// ABOUTME: roving tabindex, Enter/Space activation, and focus restoration across full SVG innerHTML redraws with zero JSXGraph dependency.
// @ts-check

/** Screen/grid arrow deltas shared by discrete cell and lattice boards (row increases downward). */
export const GRID_ARROW_KEYS = /** @type {const} */ ({
  ArrowRight: [1, 0],
  ArrowLeft: [-1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
});

/**
 * Wires click, focus tracking, roving-tabindex arrow navigation, Enter/Space
 * activation, and post-redraw focus restoration onto a discrete SVG board.
 *
 * @param {SVGSVGElement} svg  the board's root `<svg>` element
 * @param {SVGGElement} shapes  the `<g>` container whose `innerHTML` is redrawn
 * @param {{
 *   attr: string,
 *   neighbour: (focus: number, dx: number, dy: number) => number,
 *   onActivate: (index: number) => void,
 *   settle?: (focus: number) => number,
 *   initialFocus?: number,
 * }} opts
 */
export function wireRovingBoard(svg, shapes, { attr, neighbour, onActivate, settle, initialFocus = 0 }) {
  let focus = initialFocus;
  const sel = `[data-${attr}]`;
  const node = (/** @type {number} */ k) => /** @type {SVGGElement | null} */ (shapes.querySelector(`[data-${attr}="${k}"]`));
  const itemOf = (/** @type {Event} */ e) => {
    const target = /** @type {Element | null} */ (e.target);
    const hit = target && typeof target.closest === 'function' ? target.closest(sel) : null;
    if (!hit) return null;
    const raw = hit.getAttribute(`data-${attr}`);
    return raw === null ? null : +raw;
  };

  svg.setAttribute('role', 'group');
  svg.addEventListener('click', (e) => {
    const k = itemOf(e);
    if (k === null) return;
    focus = k;
    onActivate(k);
  });
  svg.addEventListener('focusin', (e) => {
    const k = itemOf(e);
    if (k !== null) focus = k;
  });
  svg.addEventListener('keydown', (e) => {
    const dir = GRID_ARROW_KEYS[/** @type {keyof typeof GRID_ARROW_KEYS} */ (e.key)];
    if (itemOf(e) === null) return;
    if (dir) {
      node(focus)?.setAttribute('tabindex', '-1');
      focus = neighbour(focus, dir[0], dir[1]);
      node(focus)?.setAttribute('tabindex', '0');
      node(focus)?.focus({ preventScroll: true });
    } else if (e.key === 'Enter' || e.key === ' ') {
      onActivate(focus);
    } else {
      return;
    }
    e.preventDefault();
  });

  return {
    get focus() { return focus; },
    /**
     * Redraws `shapes.innerHTML` using `draw(focus)` while preserving keyboard
     * focus on the active item (or moving to `fallback` if that item vanished).
     * @param {(focus: number) => string} draw
     * @param {HTMLElement | null} [fallback]
     */
    render(draw, fallback = null) {
      const active = shapes.ownerDocument?.activeElement ?? null;
      const had = Boolean(active && shapes.contains(active));
      if (settle) focus = settle(focus);
      shapes.innerHTML = draw(focus);
      if (had) (node(focus) ?? fallback)?.focus({ preventScroll: true });
    },
  };
}
