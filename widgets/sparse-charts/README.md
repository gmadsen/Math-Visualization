# sparse-charts

Four charts about recovering sparse vectors. A figure module on JSXGraph ([`js/figures/sparse-charts.mjs`](../../js/figures/sparse-charts.mjs), through `panels.mjs`); its mathematics, goals and picture are in [`sparse-charts-scene.mjs`](../../js/figures/sparse-charts-scene.mjs), which the build also uses for the static form.

| `mode` | charts | the reader |
|---|---|---|
| `ball` | 1 | turns a line of solutions and changes the norm whose ball touches it |
| `frame` | 1 | turns three unit vectors to make their coherence small |
| `phase` | 1 | drags the number of measurements and changes the number of entries |
| `soft` | 2 | drags the data of a soft threshold and changes its weight |

In each mode one of the three goals is impossible. The counts in `phase` are the results of 400 random trials for each pair, solved as linear programs beforehand. Params: `widgetId`, `mode`, `title`, `hint` (see `schema.json`). Points are dragged or moved with the arrow keys. Goals use `MVTeach`; the markup names it (`data-runtime`), so the template loads it.

Unit tests: `scripts/test-sparse-charts.mjs`.
