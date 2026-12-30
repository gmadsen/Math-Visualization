# morphisms-separated-proper

Bespoke widget for `morphisms-fiber-products.html` (§8 *Separated and proper morphisms*,
concept `separated-proper-morphisms`).

See [../README.md](../README.md) for the registry contract (schema + pure render functions)
and the bespoke-vs-shared distinction.

## What it does

The valuative criterion as contrasting cases. The real points of the affine line, the projective
line and the line with two origins are drawn on three identical circles, so that only the added or
missing points differ. The reader picks an arc, $x=t$ or $x=1/t$, predicts in which spaces it has
exactly one limit as $t\to 0$ (`MVTeach.commit`), and slides $t$ down. The limits are computed from
the points each space has over $0$ and $\infty$, and are ringed only after the prediction.

## Params

See [`schema.json`](./schema.json) for the authoritative shape. Required fields:

| field | type | purpose |
|---|---|---|
| `widgetId` | string | DOM id for the outer `<div class="widget">` wrapper (and the `-svg`/`-out`/`-t`/`-btns` children). |
| `title`    | string | Display title rendered in the header. |
| `hint`     | string (optional) | Short hint rendered next to the title. |

The spaces and the two arcs are fixed inside the renderer.

## Usage

Add a `widget` block plus its `widget-script` block to `content/morphisms-fiber-products.json`:

```json
{ "type": "widget",        "slug": "morphisms-separated-proper", "params": { "widgetId": "w-sepprop", "title": "How many limits does an arc have?", "hint": "pick an arc, predict, then slide t down" } },
{ "type": "widget-script", "ref": "w-sepprop" }
```

Then run `node scripts/rebuild.mjs --only widget-params` to AJV-validate the params, and
`node scripts/rebuild.mjs` for the full chain.
