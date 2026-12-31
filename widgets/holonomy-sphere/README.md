# `holonomy-sphere`

Figure module for parallel transport and holonomy on the unit sphere (`differential-geometry` `#w-hol`, showcase pilot `#849`).

- **Pure scene & math:** `js/figures/holonomy-sphere-scene.mjs` (exact Levi-Civita parallel transport along an octant triangle, latitude circle at colatitude $\theta_0$, and $30^\circ$ geodesic wedge; Gauss–Bonnet area $\Omega = \Delta\alpha$).
- **Live module:** `js/figures/holonomy-sphere.mjs` (Three.js sphere via `stage.mjs` beside a flat tangent-plane comparison via `panels.mjs`, `MVTeach.commit` prediction before stepping, elapsed-time playback pausing offscreen/hidden, keyboard stepping, reduced-motion instant comparison, and WebGL-free fallback).
- **Unit tests:** `scripts/test-holonomy-sphere.mjs`.

## Params

| Param | Type | Required | Description |
|---|---|---|---|
| `widgetId` | string | yes | DOM id on the outer `.widget` container (must preserve `w-hol`). |
| `title` | string | yes | Plain-text widget title. |
| `hint` | string | yes | One-line prompt telling the reader what to do and watch. |
