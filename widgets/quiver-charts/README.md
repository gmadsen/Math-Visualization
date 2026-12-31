# quiver-charts

Four charts about quiver representations, on `quiver-representations`. A figure module: [`js/figures/quiver-charts.mjs`](../../js/figures/quiver-charts.mjs) mounts what [`quiver-charts-scene.mjs`](../../js/figures/quiver-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | bars: a representation of a chain with three vertices as a sum of bars. form: the Tits form of a quiver with two vertices. knit: maps and extensions in the Auslander-Reiten quiver of a chain. lines: four lines in a plane and their cross-ratio. Each has three goals, one of them impossible. One of `bars`, `form`, `knit`, `lines`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-quiver-charts.mjs`.
