# table-charts

Four charts about universal algebra, on `universal-algebra`. A figure module: [`js/figures/table-charts.mjs`](../../js/figures/table-charts.mjs) mounts what [`table-charts-scene.mjs`](../../js/figures/table-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | law: the table of a linear operation modulo 5 and three laws. glue: the smallest congruence that joins two elements. triple: the distributive law in three lattices. gate: the functions of two inputs that two of them generate. Each has three goals, one of them impossible. One of `law`, `glue`, `triple`, `gate`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-table-charts.mjs`.
