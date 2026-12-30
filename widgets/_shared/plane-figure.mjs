// ABOUTME: Build-time markup of a figure drawn on planes (js/figures/plane-scene.mjs): the widget chrome, the opening
// ABOUTME: state as a still picture, the figure's controls, and the place for its goals.

import { figureWidget, staticPanels } from './static-figure.mjs';
import { layout, narrowHeight, record } from '../../js/figures/plane-scene.mjs';

const W = 640;

/**
 * @param {string} module  the figure module, which is also the widget's slug
 * @param {Record<string, { draw: (fig: any) => void, desc: string, height: number, last?: number }>} figures
 * @param {{ widgetId: string, title: string, hint: string, figure: string, controls?: string }} params
 */
export function planeFigure(module, figures, { widgetId: id, title, hint, figure, controls = '' }) {
  const def = figures[figure];
  if (!def) throw new Error(`${module}: no figure "${figure}"`);
  const drawn = record(def.draw), h = def.height;
  return figureWidget({
    widgetId: id, figure: module, mode: figure, title, hint,
    board: staticPanels({
      id, title, desc: def.desc, w: W, h, scene: layout(drawn, W).scene,
      marks: [...drawn.handles.values()].map((p) => ({ id: p.key, size: p.r })), dotR: 9, labelPx: 15, tickPx: 12,
    }),
    boardStyle: `--wide:${h}px;--narrow:${narrowHeight(drawn, def.last)}px`,
    after: controls, controls: [], runtime: 'MVTeach',
  });
}
