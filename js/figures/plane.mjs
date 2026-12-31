// ABOUTME: The live half of the figures drawn on planes (plane-scene.mjs): puts what a figure draws on a JSXGraph board,
// ABOUTME: and wires its points (drag, touch, arrow keys), its taps, its controls and its goals (MVTeach).
// @ts-check

import { mountAll } from './board.mjs';
import { startPanels } from './panels.mjs';
import { layout, record } from './plane-scene.mjs';

/** @type {Record<string, [number, number]>} */
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };

/**
 * Mounts every widget with data-figure `module`; its data-mode names one of `figures`.
 * @param {string} module @param {Record<string, { draw: (fig: any) => void, desc: string }>} figures
 */
export function mountPlanes(module, figures) {
  mountAll(module, (widget) => {
    const MVTeach = /** @type {any} */ (globalThis).MVTeach, figure = figures[widget.dataset.mode ?? ''];
    if (!MVTeach) throw new Error('js/widget-teach.js is not loaded');
    if (!figure) throw new Error(`no figure "${widget.dataset.mode}"`);
    /** @type {(() => void) | null} */ let redraw = null;
    let queued = false;
    const drawn = record(figure.draw, {
      // A figure draws its whole picture again; the board follows once it is done.
      changed() {
        if (queued || !redraw) return;
        queued = true;
        queueMicrotask(() => { queued = false; redraw?.(); });
      },
      goals: (opts) => MVTeach.targets(document.getElementById(`${widget.id}-teach`), opts),
      control: (id) => document.getElementById(id),
    });
    const host = /** @type {HTMLElement} */ (document.getElementById(`${widget.id}-board`));
    /** @type {ReturnType<typeof layout>} */ let now;
    /** @type {import('./panels.mjs').Mark[]} */ const marks = [];
    // A figure may show a point only in some of its states, and not in the first one.
    const mark = () => { for (const h of drawn.handles.values()) if (!marks.some((m) => m.id === h.key)) { marks.push({ id: h.key, name: h.label, size: h.r }); widget.dataset.drag = ''; } };
    redraw = startPanels(host, {
      title: widget.querySelector('.ttl')?.textContent || module, description: figure.desc, tickPx: 12, marks,
      scene: (w) => { mark(); now = layout(drawn, w); return now.scene; },
      moveTo: (key, px) => drawn.handles.get(key)?.go(now.unit(key, px)),
      onKey(key, e) { const d = ARROWS[e.key]; if (d) drawn.handles.get(key)?.by(d); return !!d; },
      describe: (key) => { const h = drawn.handles.get(key); return h ? `${h.label}: ${h.said}` : key; },
    });
  });
}
