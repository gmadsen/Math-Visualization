# seminorm-charts

Four charts about topological vector spaces, on `topological-vector-spaces`. A figure module: [`js/figures/seminorm-charts.mjs`](../../js/figures/seminorm-charts.mjs) mounts what [`seminorm-charts-scene.mjs`](../../js/figures/seminorm-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | gauge: how a convex set measures vectors. waves: small waves whose derivatives are large. balls: unit balls for p below and above 1, and averages of unit vectors. polar: a rectangle and its polar. Each has three goals, one of them impossible. One of `gauge`, `waves`, `balls`, `polar`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-seminorm-charts.mjs`.
