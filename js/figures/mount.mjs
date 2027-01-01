// ABOUTME: What every figure module starts with, whatever library it draws on: find the page's widgets for a figure
// ABOUTME: and mount each, leaving a widget whose mount fails with its static form.
// @ts-check

export { accentText } from './tokens.mjs';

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
