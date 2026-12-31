# lattice-charts

Four charts about the geometry of numbers, on `geometry-of-numbers`. A figure module: [`js/figures/lattice-charts.mjs`](../../js/figures/lattice-charts.mjs) mounts what [`lattice-charts-scene.mjs`](../../js/figures/lattice-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | body: an ellipse and the integer points. basis: two vectors of a lattice and their parallelogram. pack: the disc packing of a lattice in the plane. flow: a lattice made from a number, squeezed along one axis and stretched along the other. Each has three goals, one of them impossible. One of `body`, `basis`, `pack`, `flow`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-lattice-charts.mjs`.
