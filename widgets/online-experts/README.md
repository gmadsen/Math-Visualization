# online-experts

Boards about learning from experts and about bandits, in four modes. A figure module in plain SVG ([`js/figures/online-experts.mjs`](../../js/figures/online-experts.mjs)); the learners' rules, goals and picture are in [`online-experts-scene.mjs`](../../js/figures/online-experts-scene.mjs), which the build also uses for the static form.

| `mode` | shows | the reader |
|---|---|---|
| `leader` | ten rounds, two experts, follow-the-leader | chooses who errs in each round |
| `halving` | what eight experts say on five days, and the majority's vote | chooses the outcomes |
| `hedge` | ten rounds, two experts, Hedge | chooses who errs, and the learning rate |
| `arms` | three arms with their upper confidence bounds | pulls arms; each pull pays exactly the mean |

In each mode one of the three goals is impossible. Params: `widgetId`, `mode`, `title`, `hint` (see `schema.json`). Cells and arms are buttons: click or tap, or move with the arrow keys and press Enter or Space. Goals use `MVTeach`; the markup names it (`data-runtime`), so the template loads it.

Unit tests: `scripts/test-online-experts.mjs`.
