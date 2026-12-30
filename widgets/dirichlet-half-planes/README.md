# dirichlet-half-planes

Half-planes of convergence on `dirichlet-series-euler-products` (`w-halfplane`). The reader picks one of three series ($a_n=(-1)^{n+1}$, $1$, $(-1)^{n+1}\sqrt n$) and drags $s$ over the plane; two charts show the real part of the partial sums and the sum of the sizes of the terms, up to $10^5$ terms. Each point tried leaves a mark that says whether the series converges there. Three goals, the last impossible.

A **figure module** (see [`../README.md`](../README.md) § "Figure modules") on Observable Plot. The verdicts come from the known abscissas in `js/figures/dirichlet-half-planes-scene.mjs`, never from the partial sums, which are too slow near an edge.

## Params

See [`schema.json`](./schema.json): `widgetId`, `title` and `hint`. The element ids are derived from `widgetId` (`-plane`, `-handle`, `-sums`, `-sizes`, `-regions`, `-teach`, `-out`).

## Usage

```json
{"type": "widget", "slug": "dirichlet-half-planes", "params": {"widgetId": "w-halfplane", "title": "Where a Dirichlet series converges", "hint": "Drag $s$: does the sum settle, and does the sum of the sizes?"}}
```

No `widget-script` block: the template loads the module.
