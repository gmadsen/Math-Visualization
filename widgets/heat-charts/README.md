# heat-charts

Four charts about thermodynamics and heat, on `thermodynamics`. A figure module: [`js/figures/heat-charts.mjs`](../../js/figures/heat-charts.mjs) mounts what [`heat-charts-scene.mjs`](../../js/figures/heat-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | cycle: heat and work of a gas on a rectangle in the plane of volume and pressure. engine: the share of heat that a reversible engine turns into work. vapour: van der Waals curve and Maxwell equal areas. rod: heat and entropy in a rod that loses no heat. Each has three goals, one of them impossible. One of `cycle`, `engine`, `vapour`, `rod`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-heat-charts.mjs`.
