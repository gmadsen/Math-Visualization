# sato-tate-moments

The averages of $U_n(\cos\theta_p)$, $1\le n\le8$, on `sato-tate` (`w-moments`), over the primes up to $X\le10^4$ of three real curves, one without complex multiplication and two with it. The angles come from point counts, not samples. The reader predicts which averages stay away from $0$, then raises $X$.

A **figure module** (see [`../README.md`](../README.md) § "Figure modules") on Observable Plot. Point counts, averages and their limits are in `js/figures/sato-tate-moments-scene.mjs`.

## Params

See [`schema.json`](./schema.json): `widgetId`, `title` and `hint`. The element ids are derived from `widgetId` (`-chart`, `-x`, `-xval`, `-bound`, `-teach`, `-out`).

## Usage

```json
{"type": "widget", "slug": "sato-tate-moments", "params": {"widgetId": "w-moments", "title": "Averages of $U_n(\\cos\\theta_p)$ over real primes", "hint": "Which averages can tell that a curve is not Sato–Tate?"}}
```

No `widget-script` block: the template loads the module.
