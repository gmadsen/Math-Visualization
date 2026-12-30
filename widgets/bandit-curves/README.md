# bandit-curves

Four charts about games and bandits. A figure module on JSXGraph ([`js/figures/bandit-curves.mjs`](../../js/figures/bandit-curves.mjs), through `panels.mjs`); its mathematics, goals and picture are in [`bandit-curves-scene.mjs`](../../js/figures/bandit-curves-scene.mjs), which the build also uses for the static form.

| `mode` | charts | the reader |
|---|---|---|
| `game` | 1 | drags the keeper's probability in a 2 by 2 game |
| `commit` | 2 | drags the number of trials of explore-then-commit and moves the gap |
| `race` | 1 | predicts which of four rules does worst, then sees their regret and moves the gap |
| `weigh` | 1 | moves the probability of an arm and sees the importance-weighted estimate |

`game`, `commit` and `weigh` have three goals each, one of them impossible. The curves of `race` are averages of 200 simulated runs with fixed random numbers, computed in the page. Params: `widgetId`, `mode`, `title`, `hint` (see `schema.json`). Points are dragged or moved with the arrow keys. Goals and the prediction use `MVTeach`; the markup names it (`data-runtime`), so the template loads it.

Unit tests: `scripts/test-bandit-curves.mjs`.
