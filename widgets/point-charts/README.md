# point-charts

Four charts about discrete geometry, on `discrete-geometry`. A figure module: [`js/figures/point-charts.mjs`](../../js/figures/point-charts.mjs) mounts what [`point-charts-scene.mjs`](../../js/figures/point-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | lines: six points and the lines through them. convex: five points and the convex quadrilaterals. unit: seven points and the pairs at the distance 1. plane: a coloured plane of hexagons and a segment of the length 1. Each has three goals, one of them impossible. One of `lines`, `convex`, `unit`, `plane`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-point-charts.mjs`.
