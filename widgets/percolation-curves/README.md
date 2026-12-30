# percolation-curves

Three charts about percolation. A figure module on JSXGraph ([`js/figures/percolation-curves.mjs`](../../js/figures/percolation-curves.mjs), through `panels.mjs`); its mathematics, goals and picture are in [`percolation-curves-scene.mjs`](../../js/figures/percolation-curves-scene.mjs), which the build also uses for the static form.

| `mode` | charts | the reader |
|---|---|---|
| `paths` | 1 | moves $p$ and compares the mean number of open paths with its bound |
| `tree` | 2 | drags $p$ along the curve $\theta(p)$ of a binary tree and sees how the least fixed point answers |
| `crossing` | 1 | drags $p$ and changes the size of the box |

In each mode one of the three goals is impossible. Params: `widgetId`, `mode`, `title`, `hint` (see `schema.json`). Points are dragged or moved with the arrow keys. Goals use `MVTeach`; the markup names it (`data-runtime`), so the template loads it.

Unit tests: `scripts/test-percolation-curves.mjs`.
