# sparse-cells

Boards about what a few measurements can tell apart, in three modes. A figure module in plain SVG ([`js/figures/sparse-cells.mjs`](../../js/figures/sparse-cells.mjs), through `cells.mjs`); its mathematics, goals and picture are in [`sparse-cells-scene.mjs`](../../js/figures/sparse-cells-scene.mjs), which the build also uses for the static form.

| `mode` | shows | the reader |
|---|---|---|
| `weigh` | three weighings of seven coins | chooses which coins take part, so that one fake coin can be named |
| `kernel` | the sizes of the entries of a vector that spans the kernel | changes them until sparse vectors are recovered |
| `freq` | twelve frequencies and twelve places for a spike | chooses which frequencies to measure |

In each mode one of the three goals is impossible. Params: `widgetId`, `mode`, `title`, `hint` (see `schema.json`). Cells are buttons: click or tap, or move with the arrow keys and press Enter or Space. Goals use `MVTeach`; the markup names it (`data-runtime`), so the template loads it.

Unit tests: `scripts/test-sparse-cells.mjs`.
