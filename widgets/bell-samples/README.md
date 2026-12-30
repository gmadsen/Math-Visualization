# bell-samples

Finite CHSH experiments on `quantum-information` (`w-bell-samples`): 40 estimates of $S$ from each of three sources, beside the exact value. The sources are tables of results fixed in advance with $S=2$, the singlet at directions that respect the bound, and the singlet at its best directions. The reader predicts which sources ever give an estimate above $2$, then raises the number of pairs. The samples come from a seeded generator, so the opening question has one answer.

A **figure module** (see [`../README.md`](../README.md) § "Figure modules") on Observable Plot. The sampling, the exact averages and the spread are in `js/figures/bell-samples-scene.mjs`.

## Params

See [`schema.json`](./schema.json): `widgetId`, `title` and `hint`. The element ids are derived from `widgetId` (`-chart`, `-n`, `-nval`, `-more`, `-again`, `-teach`, `-out`).

## Usage

```json
{"type": "widget", "slug": "bell-samples", "params": {"widgetId": "w-bell-samples", "title": "Forty experiments from each source", "hint": "Commit to an answer first."}}
```

No `widget-script` block: the template loads the module.
