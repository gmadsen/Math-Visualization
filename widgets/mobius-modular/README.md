# mobius-modular

After using this, the reader can carry a point into the standard domain with the moves S and T, and say why j has one value on the whole orbit while q does not (`mobius-transformations`, `w-modular`). The buttons act on w, which starts at z; the word, its matrix and the path are kept, up to 24 moves. "T alone" makes the target the strip of the one-period figure and switches S off. The slider sets the longest word whose tile is drawn (0 to 6 letters).

The domain is −½ ≤ Re z < ½, |z| ≥ 1, with only the left half of the arc: the edges drawn in orange belong to it, and a point on one of the others is reported as counting for its partner. Arrival is decided by those inequalities, not by the tiles.

The values come from `js/figures/modular.mjs`, which sums the q-series at the point it is given, for Im z from 0.01 to 50, and never moves the point by a transformation law first. Two such sums on one orbit agree to about seven figures in the tests. The readout's two values of j are separate sums, at z and at w; for a point below the range it says so. In the picture j/1728 = r·e^(iθ) sits at distance r/(1 + r) from the centre, so ∞ is the rim.

Reaching the domain by the reader's own move publishes a `goal` outcome, `<id>#1` with both moves and `<id>#2` with T alone; "Show me a move" publishes nothing.

A **figure module** (see [`../README.md`](../README.md) § "Figure modules"): `renderMarkup` writes the widget with its static form; `js/figures/mobius-modular.mjs` makes it live, drawn by `js/figures/panels.mjs`. Both lay out from `scene()` in `js/figures/mobius-modular-scene.mjs`. `renderScript` returns `''`.

## Params

| param | type | notes |
|---|---|---|
| `widgetId` | string | id of the widget; its parts are `<id>-board`, `<id>-out` and `-T`, `-t`, `-S`, `-undo`, `-show`, `-reset`, `-group`, `-i`, `-rho`, `-letters` |
| `title` | string | plain text |
| `hint` | string | what the reader can do with the live figure, `$…$` maths allowed; the static form shows its own note |

## Usage

```json
{ "type": "widget", "slug": "mobius-modular", "params": { "widgetId": "w-modular", "title": "…", "hint": "…" } }
```

No `widget-script` block: the page loads the module itself.
