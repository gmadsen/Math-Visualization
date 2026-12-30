# borel-cells

Boards about sets of sequences and points, in three modes. A figure module in plain SVG ([`js/figures/borel-cells.mjs`](../../js/figures/borel-cells.mjs), through `cells.mjs`); its mathematics, goals and picture are in [`borel-cells-scene.mjs`](../../js/figures/borel-cells-scene.mjs), which the build also uses for the static form.

| `mode` | shows | the reader |
|---|---|---|
| `code` | a set $\bigcup_n\bigcap_m$ (or another order) as a tree, with its class at each level, and six sequences | changes the two operations, the range of $m$ and the condition |
| `derive` | a countable closed set on a line | makes limits of copies and more parts, and takes the isolated points away |
| `game` | a game of three moves with eight ends, and who wins from each position | puts ends into the set $A$ or takes them out |

In each mode one of the three goals is impossible, and each goal starts from the opening state. The class shown in `code` is what the form proves, not the smallest class of the set. Params: `widgetId`, `mode`, `title`, `hint` (see `schema.json`). The parts are buttons: click or tap, or move with the arrow keys and press Enter or Space. Goals use `MVTeach`; the markup names it (`data-runtime`), so the template loads it.

Unit tests: `scripts/test-borel-cells.mjs`.
