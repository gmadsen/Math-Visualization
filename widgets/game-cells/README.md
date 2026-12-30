# game-cells

Boards about games without chance, in five modes. A figure module in plain SVG ([`js/figures/game-cells.mjs`](../../js/figures/game-cells.mjs), through `cells.mjs`); its mathematics, goals and picture are in [`game-cells-scene.mjs`](../../js/figures/game-cells-scene.mjs), which the build also uses for the static form.

| `mode` | shows | the reader |
|---|---|---|
| `marks` | the numbers 0 to 23, lost or won for the player to move | chooses which numbers of coins may be taken |
| `nim` | three heaps, their sizes in binary, and which columns are even | takes coins; from the second goal on the computer answers, always with a best move |
| `mex` | a position $G$ with options of values 0 to 4, beside a heap | chooses the options and the size of the heap |
| `domino` | a region of a 3 by 3 board, and who wins when Left (vertical) or Right (horizontal) begins | puts squares into the region or takes them out |
| `stalk` | a stalk of blue and pink pieces, what each adds, and its value | changes colours and the length |

In each mode one of the three goals is impossible, and each goal starts from its own opening state. Params: `widgetId`, `mode`, `title`, `hint` (see `schema.json`). The parts are buttons: click or tap, or move with the arrow keys and press Enter or Space. Goals use `MVTeach`; the markup names it (`data-runtime`), so the template loads it.

Unit tests: `scripts/test-game-cells.mjs`.
