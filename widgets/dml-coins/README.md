# `dml-coins`

Exact standardized Binomial($n, 1/2$) PMF bars stepped against a fixed standard normal density curve (`probability-theory.json#w-dml`, issue #848).

- **Pure scene & math:** `js/figures/dml-coins-scene.mjs` (exact `binomPMF`, standardized bar heights $P(S_n=k)\cdot\sigma$ with area $P(S_n=k)$, pinned reference dashed skyline on fixed axes $z \in [-4, 4]$, density $0..0.46$, and inline legend).
- **Live module:** `js/figures/dml-coins.mjs` (`MVTeach.commit` prediction before stepping, keyboard-operable Previous/Play/Pause/Next/Reset/Pin/Clear pin controls, manual scrub pausing playback, elapsed-time rAF stepping pausing offscreen/hidden, and reduced-motion still comparison).
- **Unit tests:** `scripts/test-dml-coins.mjs`.

## Params

- `widgetId` — DOM id on the outer `.widget` (`w-dml`).
- `title` — Widget heading (plain text).
- `hint` — One-line prompt shown when the live figure mounts (supports `$…$`).
