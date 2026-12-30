# percolation-grid

Links that are open or closed, in five modes. A figure module in plain SVG ([`js/figures/percolation-grid.mjs`](../../js/figures/percolation-grid.mjs)); clusters, crossings, circuits, goals and the picture are in [`percolation-grid-scene.mjs`](../../js/figures/percolation-grid-scene.mjs), which the build also uses for the static form.

| `mode` | shows | the reader |
|---|---|---|
| `build` | a grid of 7 by 5 points | opens and closes links to make or break a crossing; one goal is impossible |
| `couple` | a box of 23 by 15 points with fixed random heights | raises $p$; one goal is impossible |
| `circuit` | a grid of 9 by 9 points and the circuit round the centre's cluster | opens and closes links to shape the circuit; one goal is impossible |
| `dual` | 5 by 4 points and the dual grid | predicts the chance of a crossing at $p=\frac12$, then tries random patterns |
| `graph` | 60 points of a random graph | predicts the size of the largest cluster, then moves the mean number of links |

Params: `widgetId`, `mode`, `title`, `hint` (see `schema.json`). A link is a button: click or tap it, or go from link to link with the arrow keys and press Enter or Space. Goals and predictions use `MVTeach`; the markup names it (`data-runtime`), so the template loads it.

Unit tests: `scripts/test-percolation-grid.mjs`.
