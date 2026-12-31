# distance-charts

Four charts about metric geometry, on `metric-geometry`. A figure module: [`js/figures/distance-charts.mjs`](../../js/figures/distance-charts.mjs) mounts what [`distance-charts-scene.mjs`](../../js/figures/distance-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | triangle: a triangle in the surface of constant curvature and its flat comparison triangle. cone: the shortest path between two points of a cone. thin: how thick triangles of the hyperbolic plane are. net: points on a circle and discs around them. Each has three goals, one of them impossible. One of `triangle`, `cone`, `thin`, `net`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-distance-charts.mjs`.
