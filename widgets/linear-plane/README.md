# linear-plane

A 2×2 matrix acting on the plane, in seven modes. A figure module on JSXGraph ([`js/figures/linear-plane.mjs`](../../js/figures/linear-plane.mjs)); its mathematics, goals and picture are in [`linear-plane-scene.mjs`](../../js/figures/linear-plane-scene.mjs), which the build also uses for the static form.

| `mode` | charts | the reader |
|---|---|---|
| `map` | 2 | places a guess for $Tx$ from $Te_1$ and $Te_2$ |
| `kernel` | 2 | drags the columns to meet goals about kernel and rank; one goal is impossible |
| `det` | 2 | drags the columns to reach a signed area; one goal is impossible |
| `basis` | 1 | moves a basis under a fixed vector and a fixed reflection; one goal is impossible |
| `eigen` | 1 | turns a unit vector, then says how many lines the map keeps |
| `project` | 1 | slides a point along a line to the one nearest to $v$ |
| `stretch` | 1 | turns a unit vector to the direction stretched most |

Params: `widgetId`, `mode`, `title`, `hint` (see `schema.json`). Every handle is dragged or moved with the arrow keys. Goals and predictions use `MVTeach`; the markup names it (`data-runtime`), so the template loads it.

Unit tests: `scripts/test-linear-plane.mjs`.
