# regression-charts

Four charts about linear models, on `linear-models`. A figure module: [`js/figures/regression-charts.mjs`](../../js/figures/regression-charts.mjs) mounts what [`regression-charts-scene.mjs`](../../js/figures/regression-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | line: the sum of squares for a line through five points. lever: how one point moves the line. groups: variance between and within three groups. shrink: bias and variance of a shrunk estimate. Each has three goals, one of them impossible. One of `line`, `lever`, `groups`, `shrink`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-regression-charts.mjs`.
