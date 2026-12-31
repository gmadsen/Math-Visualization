# shift-charts

Four charts about symbolic dynamics, on `symbolic-dynamics`. A figure module: [`js/figures/shift-charts.mjs`](../../js/figures/shift-charts.mjs) mounts what [`shift-charts-scene.mjs`](../../js/figures/shift-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | graph: walks on a graph with two vertices. word: the words of a sequence that comes from a line. code: the doubling map and binary digits. rule: the 256 elementary cellular automata. Each has three goals, one of them impossible. One of `graph`, `word`, `code`, `rule`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-shift-charts.mjs`.
