# risk-charts

Four charts about statistical decision theory, on `statistical-decision-theory`. A figure module: [`js/figures/risk-charts.mjs`](../../js/figures/risk-charts.mjs) mounts what [`risk-charts-scene.mjs`](../../js/figures/risk-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | coin: the risks of two estimates for a coin. rules: the risk region of four rules with two states. shrink: the risk of a pull to 0 for a normal mean. stop: a sequential test with two bounds. Each has three goals, one of them impossible. One of `coin`, `rules`, `shrink`, `stop`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-risk-charts.mjs`.
