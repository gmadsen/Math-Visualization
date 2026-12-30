# mobius-orbit

After using this, the reader can tell from the two fixed points of a map, and the factor at one of them, whether an orbit returns, goes round for ever, or is drawn to a fixed point (`mobius-transformations`, `w-orbit`). The reader chooses what the orbit of z will do and checks; then Step, Back and Play apply the map, up to 24 times. z, P and Q can be dragged in either chart, z on the left and 1/z on the right, so infinity is a point like the others.

The map is w ↦ kw with P in the place of 0 and Q in the place of ∞, or w ↦ w + 1 with Q in the place of ∞. P and Q cannot be brought closer than 0.1 on the sphere (chordal distance). Under the charts the same points sit on a sphere that can be turned, with 0 at the bottom and ∞ at the top. Once the guess is judged it also shows the curve the orbit runs along: the map done t times for real t (`flow()` in `js/figures/dynamics.mjs`). The curve is computed apart from the steps, and the unit tests check that it passes through them. Without WebGL the sphere is left out.

"60 more points" adds a fixed cloud, spread evenly over the sphere, which moves with the steps.

The picture applies the matrix step by step. The verdict takes no step: it solves c z² + (d − a) z − b = 0, reads the factor (the derivative, in the chart 1/z at ∞) from the eigenvalue at each root, and compares its size with 1. "Comes back" means the factor's n-th power is 1 for some n up to 24; the turn by 1 radian never closes, and the readout says only that it has not closed after 24 steps. Kinds of map: elliptic (size 1), hyperbolic (positive real, not 1), loxodromic (any other size-changing factor), parabolic (one fixed point), identity. Tolerances are in `js/figures/dynamics.mjs`.

Checking publishes a `prediction` outcome. Play takes one step every 0.7 s and nothing slides, so it needs no reduced-motion variant.

A **figure module** (see [`../README.md`](../README.md) § "Figure modules"): `renderMarkup` writes the widget with its static form; `js/figures/mobius-orbit.mjs` makes it live, drawn by `js/figures/panels.mjs`. Both lay out from `scene()` in `js/figures/mobius-orbit-scene.mjs`. `renderScript` returns `''`.

## Params

| param | type | notes |
|---|---|---|
| `widgetId` | string | id of the widget; its parts are `<id>-board`, `<id>-out` and `-map`, `-guess`, `-check`, `-show`, `-step`, `-back`, `-play`, `-reset`, `-move`, `-cloud`, `-stage`, `-above`, `-home` |
| `title` | string | plain text |
| `hint` | string | what the reader can do with the live figure, `$…$` maths allowed; the static form shows its own note |

## Usage

```json
{ "type": "widget", "slug": "mobius-orbit", "params": { "widgetId": "w-orbit", "title": "…", "hint": "…" } }
```

No `widget-script` block: the page loads the module itself.
