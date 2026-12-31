# hardy-charts

Four charts about Hardy spaces, on `hardy-spaces`. A figure module: [`js/figures/hardy-charts.mjs`](../../js/figures/hardy-charts.mjs) mounts what [`hardy-charts-scene.mjs`](../../js/figures/hardy-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | means: the means of a power of 1 - z on circles. zeros: two zeros of a Blaschke product and its turns. inverse: the coefficients of 1/(z - c) on the circle. spread: points on a radius and the products of their distances. Each has three goals, one of them impossible. One of `means`, `zeros`, `inverse`, `spread`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-hardy-charts.mjs`.
