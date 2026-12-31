# group-cells

Four small permutation groups that act on something one can press, on `permutation-groups`. A figure module: [`js/figures/group-cells.mjs`](../../js/figures/group-cells.mjs) mounts what [`group-cells-scene.mjs`](../../js/figures/group-cells-scene.mjs) computes. The build draws the static form from the same scene file. The mathematics, the goals and the readouts are there and not in the params.

| param | required | meaning |
|---|---|---|
| `widgetId` | yes | DOM id on the outer `<div class="widget">`; the other ids are derived from it (`<id>-board`, `<id>-reset`, `<id>-teach`, `<id>-out`, and one per slider or button). |
| `mode` | yes | puzzle: five tiles and two moves. blocks: sets of corners of a hexagon. fano: the symmetries of the Fano plane. tree: swaps in a tree with eight leaves. Each has three goals, one of them impossible. One of `puzzle`, `blocks`, `fano`, `tree`. |
| `title` | yes | Widget title (plain text; escaped). |
| `hint` | yes | What the reader can do with the live figure, with $…$ maths. The static form shows its own note instead. |

Unit tests: `scripts/test-group-cells.mjs`.
