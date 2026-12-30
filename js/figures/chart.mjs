// ABOUTME: The thin layer statistical plots share over Observable Plot and D3: the notebook's type and colour tokens,
// ABOUTME: a redraw at the width the chart has, and nothing of the plotting itself, which is Plot's.
// @ts-check
//
// Both libraries ship as plain (UMD) builds; imported for their effect they
// set globalThis.d3 and globalThis.Plot, D3 first because Plot reads it.
// Colours go to Plot as var(--token) strings, so a chart follows the dark,
// light and high-contrast themes without a redraw. A colour channel needs
// `color: { type: 'identity' }`, or Plot takes the strings for categories.

import '../../vendor/d3/d3.min.js';
import '../../vendor/plot/plot.umd.min.js';

export const Plot = /** @type {any} */ (globalThis).Plot;
export const d3 = /** @type {any} */ (globalThis).d3;

/**
 * Keeps the Plot chart `options(width)` describes in `host`, drawn at the
 * width `host` has, so its type stays the size it was written in. Returns
 * the function that redraws it after a change of data.
 * @param {HTMLElement} host @param {(width: number) => Record<string, any>} options
 */
export function chart(host, options) {
  let drawn = 0;
  const draw = () => {
    drawn = host.clientWidth;
    if (!drawn) return; // hidden: the observer draws it once it has a width
    const o = options(drawn);
    host.replaceChildren(Plot.plot({
      width: drawn, ...o,
      style: { background: 'transparent', color: 'var(--mute)', fontFamily: 'inherit', fontSize: '12px', overflow: 'visible', ...o.style },
    }));
  };
  new ResizeObserver(() => { if (host.clientWidth !== drawn) draw(); }).observe(host);
  return draw;
}
