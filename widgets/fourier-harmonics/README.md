# `fourier-harmonics`

A Fourier sum, built from its terms (`harmonic-analysis-fourier.json#w-ha-series`, issue #846).

- **Scene and maths:** `js/figures/fourier-harmonics-scene.mjs`: the sums of the first $m$ terms for the jump and the tent of period $1$, the mean square error from Parseval's formula, the arrows of the terms end to end (their end is as high as the sum), and a bar for each $c_k$, with the marks `▲` (selected) and `×` (muted). It draws the same state twice, `wide` and `narrow`; `css/figure.css` shows the narrow drawing up to 560 px, with bars, arrows and wave one above the other.
- **Live module:** `js/figures/fourier-harmonics.mjs`: a prediction before the term $k=1$ is muted, the terms as buttons, mute and restore, the slider for $x$ directly below the picture, playback that stops when the reader moves something or the figure leaves the screen, and single steps with reduced motion.
- **Unit tests:** `scripts/test-fourier-harmonics.mjs`.

The words *term*, *arrow* and *mute*, and the letters $c_k$, $k$ and $m$, are explained in the text above the figure.

## Params

- `widgetId` — DOM id on the outer `.widget` (`w-ha-series`).
- `title` — Widget heading (plain text).
- `hint` — One-line prompt shown when the live figure mounts (supports `$…$`).
