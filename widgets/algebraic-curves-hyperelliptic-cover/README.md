# algebraic-curves-hyperelliptic-cover

Build a double cover y^2 = f(x) of the projective line by choosing the roots of f and their multiplicities. The figure draws both square roots, real and imaginary, marks the branch points (infinity included) and solves Riemann-Hurwitz for the genus. Four goals, one of them impossible (an odd number of branch points).

Bespoke passthrough entry — `renderMarkup` returns `params.bodyMarkup`
verbatim and `renderScript` returns `params.bodyScript` verbatim
(empty string if absent). The widget body is irreducibly idiosyncratic
(closures, scoped helpers, page-global library hooks), so its bytes are
carried as ARTIFACT params rather than reconstructed from data. A
portable React / Three.js consumer would discard these artifacts and
render from its own model.

See [../README.md](../README.md) for the registry contract.

## Params

See [`schema.json`](./schema.json) for the authoritative shape.

| field | type | purpose |
|---|---|---|
| `widgetId` | string | DOM id of the widget host element. Must match the id baked into `bodyMarkup`. |
| `bodyMarkup` | string (artifact) | Verbatim host `<div class="widget" id="...">` bytes. |
| `bodyScript` | string (artifact) | Verbatim driving script bytes, including leading newline + `<script>` and trailing `</script>`. |

## Usage

Embed by adding two blocks (or one, when there is no script) to the relevant `content/<topic>.json`:

```json
{ "type": "widget",        "slug": "algebraic-curves-hyperelliptic-cover", "params": { "widgetId": "w-hyper-cover", "bodyMarkup": "...", "bodyScript": "..." } },
{ "type": "widget-script", "ref": "w-hyper-cover" }
```
