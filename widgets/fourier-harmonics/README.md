# `fourier-harmonics`

Interactive Fourier partial-sum showcase (`harmonic-analysis-fourier.json#w-ha-series`, issue #846).

- **Pure scene & math:** `js/figures/fourier-harmonics-scene.mjs` (exact odd-harmonic partial sums for the period-$1$ jump and tent waves, Parseval $L^2$ error, tip-to-tail rotating phasor chain whose vertical height matches $S(x)$ identically, coefficient bar strip with non-colour markers `▲`/`×`, and state cutoff normalization).
- **Live module:** `js/figures/fourier-harmonics.mjs` (`MVTeach.commit` prediction before muting $k=1$, selectable expression chips with `▸` / strikethrough / `(muted)` cues, Mute/Restore without losing phase or target, phase scrubbing pausing playback immediately, elapsed-time rAF playback pausing offscreen/hidden, and reduced-motion step stills).
- **Unit tests:** `scripts/test-fourier-harmonics.mjs`.

## Params

- `widgetId` — DOM id on the outer `.widget` (`w-ha-series`).
- `title` — Widget heading (plain text).
- `hint` — One-line prompt shown when the live figure mounts (supports `$…$`).
