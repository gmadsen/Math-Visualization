# mobius-sky

After using this, the reader can say how the sky looks to someone moving fast: the stars crowd towards the heading, and the numbers that name their directions change by a Möbius map (`mobius-transformations`, `w-sky`). The reader predicts where the star S will be seen, checks, then changes the rapidity (from −2 to 2), the heading and the star. The sky is drawn twice, as a sphere with the observer in the middle and as the complex plane; grey dots are the stars seen standing still, pink ones the same stars seen moving.

Conventions: n points from the observer to the star, and its coordinate is z = (n₁ + i n₂)/(1 − n₃), so straight up is ∞. Moving with rapidity η along u, the observer sees the star in the direction of k′, where k = (1, n) is boosted by +η along u. (The light's own momentum is (1, −n), boosted by −η.) With u straight up, z′ = e^η z. Brightness and colour change too and are not shown.

The picture uses the determinant-1 matrix `boostMatrix(u, η)`; the verdict and the angles use the four-vector (`js/figures/celestial.mjs`), and the unit tests compare the two over several headings, the poles included. "Where it was" means the angle changes by less than 1e-6 degrees.

Checking publishes a `prediction` outcome; a new heading asks again. Nothing moves by itself. Without WebGL the plane and all controls remain.

A **figure module** (see [`../README.md`](../README.md) § "Figure modules"): `renderMarkup` writes the widget with its static form; `js/figures/mobius-sky.mjs` makes it live, drawn by `js/figures/panels.mjs` and `js/figures/stage.mjs`. Both lay out from `js/figures/mobius-sky-scene.mjs`. `renderScript` returns `''`.

## Params

| param | type | notes |
|---|---|---|
| `widgetId` | string | id of the widget; its parts are `<id>-stage`, `<id>-board`, `<id>-out` and `-guess`, `-check`, `-show`, `-eta`, `-turn`, `-axis`, `-reset`, `-above`, `-home` |
| `title` | string | plain text |
| `hint` | string | what the reader can do with the live figure, `$…$` maths allowed; the static form shows its own note |

## Usage

```json
{ "type": "widget", "slug": "mobius-sky", "params": { "widgetId": "w-sky", "title": "…", "hint": "…" } }
```

No `widget-script` block: the page loads the module itself.
