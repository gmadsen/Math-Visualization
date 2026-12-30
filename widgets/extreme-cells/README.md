# extreme-cells

Boards about records and clusters of extreme values. A figure module, plain SVG ([`js/figures/extreme-cells.mjs`](../../js/figures/extreme-cells.mjs)); its rules, goals and picture are in [`extreme-cells-scene.mjs`](../../js/figures/extreme-cells-scene.mjs), which the build also uses for the static form.

| `mode` | shows | the reader |
|---|---|---|
| `records` | six values, one per year, and which of them are records | presses a value to exchange it with the next one |
| `clusters` | twelve days; each storm keeps the water high on two days | presses a day to let a storm begin or not, at most four |

In each mode one of the three goals is impossible, and every goal starts afresh. Params: `widgetId`, `mode`, `title`, `hint` (see `schema.json`). Goals use `MVTeach`; the markup names it (`data-runtime`), so the template loads it.

Unit tests: `scripts/test-extreme-cells.mjs`.
