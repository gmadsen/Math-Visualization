# mobius-lines

After using this, the reader can predict the image of a point under a matrix, infinity included, and say what multiplying the matrix by a number changes (`mobius-transformations`, `w-lines`). A line through 0, spanned by v, meets Y = 1 at x; the reader puts G where they think its image under M meets Y = 1, and checks. Then the image line and the vector Mv are drawn.

The four entries are typed (`2`, `-1.5`, `1/2`, `i`, `1+2i`; up to 10⁶) and shown unrounded. “Guess ∞” becomes “Guess a number” while G is at infinity, where it has no dot to drag. With a complex entry the lines cannot be drawn, so the figure shows the charts of z = X/Y and T(z) instead; "draw" switches by hand. With determinant 0 the kernel is a dashed line and has no image; a determinant below 0.02 of the largest entry squared is called nearly 0. The verdict computes (ax + b)/(cx + d); the picture applies the matrix to the vector.

Checking publishes a `prediction` outcome.

A **figure module** (see [`../README.md`](../README.md) § "Figure modules"): `renderMarkup` writes the widget with its static form; `js/figures/mobius-lines.mjs` makes it live, drawn by `js/figures/panels.mjs`. Both lay out from `scene()` in `js/figures/mobius-lines-scene.mjs`. `renderScript` returns `''`.

## Params

| param | type | notes |
|---|---|---|
| `widgetId` | string | id of the widget; its parts are `<id>-board`, `<id>-out` and `-check`, `-show`, `-ginf`, `-example`, `-reset`, `-a` … `-d`, `-scale`, `-view` |
| `title` | string | plain text |
| `hint` | string | what the reader can do with the live figure, `$…$` maths allowed; the static form shows its own note |

## Usage

```json
{ "type": "widget", "slug": "mobius-lines", "params": { "widgetId": "w-lines", "title": "…", "hint": "…" } }
```

No `widget-script` block: the page loads the module itself.
