# probabilistic-method-existence

The existence principle on `probabilistic-method` (`w-existence`): some tournament on $n$ vertices has at least $n!/2^{n-1}$ Hamilton paths. The reader draws random tournaments; each is shown with one Hamilton path marked, and its count joins a histogram beside the mean over all tournaments.

A **figure module** (see [`../README.md`](../README.md) § "Figure modules"), the first on Observable Plot: `renderMarkup` writes the widget with its static form, one tournament and its marked path; `js/figures/tournament-paths.mjs` adds the histogram. Counts are exact (dynamic programming over vertex sets), in `js/figures/tournament-paths-scene.mjs`.

## Params

See [`schema.json`](./schema.json): `widgetId`, `title` and `hint`. The element ids are derived from `widgetId` (`-n`, `-one`, `-many`, `-best`, `-graph`, `-chart`, `-out`).

## Usage

```json
{ "type": "widget", "slug": "probabilistic-method-existence", "params": { "widgetId": "w-existence", "title": "Tournaments and their average", "hint": "draw tournaments and watch the counts pile up: can they all stay below the mean?" } }
```

No `widget-script` block: the template loads the module.
