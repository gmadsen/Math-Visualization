# sequence-charts

Four charts about spectral sequences, on `asymptotic-methods`. A figure module: [`js/figures/sequence-charts.mjs`](../../js/figures/sequence-charts.mjs) mounts what [`sequence-charts-scene.mjs`](../../js/figures/sequence-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | series: errors of a divergent series. hills: Laplace's method with two hills. phase: an oscillating integral as a path. layer: a boundary layer and its matched approximation. Each has three goals, one of them impossible. One of `series`, `hills`, `phase`, `layer`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-sequence-charts.mjs`.
