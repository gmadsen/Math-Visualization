# julia-charts

Three charts about iterated complex maps, on `complex-dynamics`. A figure module: [`js/figures/julia-charts.mjs`](../../js/figures/julia-charts.mjs) mounts what [`julia-charts-scene.mjs`](../../js/figures/julia-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | spiral: an orbit near a fixed point. pair: the Mandelbrot set and a filled Julia set. newton: the basins of the three roots of z^3 = 1. Each has three goals, one of them impossible. One of `spiral`, `pair`, `newton`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-julia-charts.mjs`.
