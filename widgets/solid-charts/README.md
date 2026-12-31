# solid-charts

Five charts about elastic bodies, on `elasticity`. A figure module: [`js/figures/solid-charts.mjs`](../../js/figures/solid-charts.mjs) mounts what [`solid-charts-scene.mjs`](../../js/figures/solid-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | strain: a square after a small shift. cut: the stress across a cut, with Mohr's circle. column: a column under a load. hole: a plate with an elliptic hole. balloon: the pressure in a rubber balloon. Each has three goals, one of them impossible. One of `strain`, `cut`, `column`, `hole`, `balloon`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-solid-charts.mjs`.
