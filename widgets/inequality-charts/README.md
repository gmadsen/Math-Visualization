# inequality-charts

Four charts about inequalities, on `inequalities`. A figure module: [`js/figures/inequality-charts.mjs`](../../js/figures/inequality-charts.mjs) mounts what [`inequality-charts-scene.mjs`](../../js/figures/inequality-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | means: the power means of two numbers. young: two areas that cover a rectangle. spread: two triples of numbers and which one is more even. hardy: the averages of the numbers 1/n^s. Each has three goals, one of them impossible. One of `means`, `young`, `spread`, `hardy`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-inequality-charts.mjs`.
