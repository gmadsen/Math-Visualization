# field-charts

Four charts about electric and magnetic fields, on `electromagnetism`. A figure module: [`js/figures/field-charts.mjs`](../../js/figures/field-charts.mjs) mounts what [`field-charts-scene.mjs`](../../js/figures/field-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | loop: flux and the charge inside. polar: the path of the field of a light wave. observer: the two fields at different speeds. news: the field lines of a pushed charge. Each has three goals, one of them impossible. One of `loop`, `polar`, `observer`, `news`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-field-charts.mjs`.
