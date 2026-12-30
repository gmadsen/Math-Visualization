# feedback-loop

A linear system under feedback, in eight modes. A figure module on JSXGraph ([`js/figures/feedback-loop.mjs`](../../js/figures/feedback-loop.mjs), through `panels.mjs`); its mathematics, goals and picture are in [`feedback-loop-scene.mjs`](../../js/figures/feedback-loop-scene.mjs), which the build also uses for the static form.

| `mode` | charts | the reader |
|---|---|---|
| `plan` | 1 | predicts whether a plan or feedback copes when the model is slightly wrong |
| `poles` | 2 | drags two poles and watches the solution; one goal is impossible |
| `gains` | 2 | moves the gains $(k,d)$ of a pendulum and watches the closed loop's poles; one goal is impossible |
| `reach` | 1 | turns the input vector $B$ and sees which states can be reached; one goal is impossible |
| `hidden` | 2 | looks for two starting states with the same output, in three systems; one goal is impossible |
| `frequency` | 2 | moves the input's frequency and the damping; one goal is impossible |
| `nyquist` | 2 | moves $-1/k$, counts the turns of $G(i\omega)$ round it and predicts the unstable poles |
| `lyapunov` | 2 | shapes a quadratic $V$ until it falls along every motion; one goal is impossible |

Params: `widgetId`, `mode`, `title`, `hint` (see `schema.json`). Every point is dragged or moved with the arrow keys. Goals and predictions use `MVTeach`; the markup names it (`data-runtime`), so the template loads it.

Unit tests: `scripts/test-feedback-loop.mjs`.
