# life-charts

Four charts about survival analysis, on `survival-analysis`. A figure module: [`js/figures/life-charts.mjs`](../../js/figures/life-charts.mjs) mounts what [`life-charts-scene.mjs`](../../js/figures/life-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | hazard: a hazard and its survival function. steps: the Kaplan-Meier estimate with leavers. cox: the partial likelihood of ten persons. mix: two groups with frail and robust persons. Each has three goals, one of them impossible. One of `hazard`, `steps`, `cox`, `mix`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-life-charts.mjs`.
