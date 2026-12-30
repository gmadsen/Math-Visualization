# noise-charts

Three charts about white noise and the stochastic heat equation. A figure module on JSXGraph ([`js/figures/noise-charts.mjs`](../../js/figures/noise-charts.mjs)); its mathematics, goals and picture are in [`noise-charts-scene.mjs`](../../js/figures/noise-charts-scene.mjs), which the build also uses for the static form.

| `mode` | shows | the reader |
|---|---|---|
| `average` | white noise on a grid of $2^m$ cells and its average over the window $[0,w]$ | sets $m$ and the sample with sliders, and moves $w$ |
| `sum` | the first $n$ waves of the stochastic heat equation in equilibrium | sets $n$ and the sample with sliders, and moves $x$ |
| `dims` | the variance at a point against the largest wave number $N$, in one, two and three dimensions | moves $N$ |

In each mode one of the three goals is impossible. The random numbers are the same on every visit. Params: `widgetId`, `mode`, `title`, `hint` (see `schema.json`). Points are dragged or moved with the arrow keys. Goals use `MVTeach`; the markup names it (`data-runtime`), so the template loads it.

Unit tests: `scripts/test-noise-charts.mjs`.
