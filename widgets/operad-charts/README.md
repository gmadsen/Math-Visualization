# operad-charts

Four charts about operads, on `operads`. A figure module: [`js/figures/operad-charts.mjs`](../../js/figures/operad-charts.mjs) mounts what [`operad-charts-scene.mjs`](../../js/figures/operad-charts-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | graft: one operation on an input of another. pentagon: the space of trees with four inputs. swap: two little discs that move around each other. mirror: the series of two operads. Each has three goals, one of them impossible. One of `graft`, `pentagon`, `swap`, `mirror`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-operad-charts.mjs`.
