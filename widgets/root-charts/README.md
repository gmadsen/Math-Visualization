# root-charts

Two charts about the fields $\mathbb{Q}_2(2^{1/2^n})$, for the page on perfectoid spaces. A figure module on JSXGraph ([`js/figures/root-charts.mjs`](../../js/figures/root-charts.mjs)); its mathematics, goals and picture are in [`root-charts-scene.mjs`](../../js/figures/root-charts-scene.mjs), which the build also uses for the static form.

| `mode` | shows | the reader |
|---|---|---|
| `values` | the valuations between 0 and 1 that occur at each step $n$ | sets $n$ with a slider and moves the element |
| `different` | the valuation of the different when the $e$-th root of 2 is added at the step $n$ | sets $e$ with a slider and moves $n$ |

In each mode one of the three goals is impossible. Params: `widgetId`, `mode`, `title`, `hint` (see `schema.json`). Points are dragged or moved with the arrow keys. Goals use `MVTeach`; the markup names it (`data-runtime`), so the template loads it.

Unit tests: `scripts/test-root-charts.mjs`.
