# integer-charts

Four charts about probabilistic number theory, on `probabilistic-number-theory`. A figure module: [`js/figures/integer-charts.mjs`](../../js/figures/integer-charts.mjs) mounts what [`integer-charts-scene.mjs`](../../js/figures/integer-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | sight: pairs of numbers without a common factor. factors: how many different prime factors the numbers up to x have. smooth: the share of the numbers with only small prime factors. digits: the first digits of powers. Each has three goals, one of them impossible. One of `sight`, `factors`, `smooth`, `digits`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-integer-charts.mjs`.
