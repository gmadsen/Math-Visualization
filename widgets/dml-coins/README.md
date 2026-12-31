# `dml-coins`

The number of heads in $n$ fair flips, scaled to mean $0$ and variance $1$ and drawn as bars against the normal density, for $n=2$ to $40$ (`probability-theory.json#w-dml`, issue #848).

- **Scene and maths:** `js/figures/dml-coins-scene.mjs`: exact binomial probabilities as bars whose area is the probability, the outline of a pinned number of flips, and the normal density, on axes that never change. It draws the same state twice, `wide` and `narrow`; `css/figure.css` shows the narrow drawing up to 560 px.
- **Live module:** `js/figures/dml-coins.mjs`: a prediction before the first step, one step back or forward, playback that stops when the reader moves the slider or the figure leaves the screen, a pinned outline, and a still comparison with reduced motion.
- **Unit tests:** `scripts/test-dml-coins.mjs`.

The text above the figure explains $S_n$, the scaling and the area of a bar.

## Params

- `widgetId` — DOM id on the outer `.widget` (`w-dml`).
- `title` — Widget heading (plain text).
- `hint` — One-line prompt shown when the live figure mounts (supports `$…$`).
