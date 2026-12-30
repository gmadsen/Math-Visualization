# delta-bumps

The boxes $f_n=n\cdot\mathbf 1_{[0,1/n]}$ tested against three smooth functions $\varphi$: $\int f_n\varphi$ is a mean of $\varphi$ and tends to $\varphi(0)$, so $f_n\to\delta_0$. A figure module on JSXGraph ([`js/figures/delta-bumps.mjs`](../../js/figures/delta-bumps.mjs), through `panels.mjs`); its mathematics, goals and picture are in [`delta-bumps-scene.mjs`](../../js/figures/delta-bumps-scene.mjs). Used by `functional-analysis` (`w-delta`).

| param | meaning |
|---|---|
| `widgetId` | DOM id; the other ids are derived from it |
| `title`, `hint` | the widget's heading and what the reader can do |

Unit tests: `scripts/test-figure-layout.mjs`.
