// ABOUTME: What every figure module starts with, whatever library it draws on: find the page's widgets for a figure
// ABOUTME: and mount each, leaving a widget whose mount fails with its static form.
// @ts-check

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
