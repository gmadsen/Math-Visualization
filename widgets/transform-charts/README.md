# transform-charts

Three charts about integral transforms and integral equations, on `integral-transforms`. A figure module: [`js/figures/transform-charts.mjs`](../../js/figures/transform-charts.mjs) mounts what [`transform-charts-scene.mjs`](../../js/figures/transform-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | laplace: the area under a damped exponential. steps: iteration for an integral equation. ripple: an error in the data and in the answer. Each has three goals, one of them impossible. One of `laplace`, `steps`, `ripple`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-transform-charts.mjs`.
