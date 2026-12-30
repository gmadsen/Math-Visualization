# three-body-halo-orbits

Bespoke widget for the §6 halo-orbit / tadpole illustration on the
[`three-body-problem`](../../three-body-problem.html#applications) topic.

See [`../README.md`](../README.md) for the registry contract.

## What it does

The reader sets the launch speed of a spacecraft near the Sun–Earth point $L_2$ and the script integrates
Hill's equations in the plane. Goals: lose it to deep space, make it go once around $L_2$, and (impossible to
the nearest m/s) twice around.

## Params

See [`schema.json`](./schema.json) for the authoritative shape. Summary:

| field            | kind        | purpose |
|---|---|---|
| `widgetId`       | fundamental | DOM id for the outer `<div class="widget">`. |
| `title`          | fundamental | Header title. |
| `hint`           | fundamental | Header hint. |
| `bodyMarkup`     | *artifact*  | Verbatim inner-body HTML (controls row, SVG, readout div, trailing `<p class="small">`). |
| `sectionComment` | *artifact*  | Optional `/* ... */` banner above the IIFE. |
| `bodyScript`     | *artifact*  | Verbatim IIFE body — wires preset buttons + slider, locates $L_1$/$L_2$, animates the libration orbit. |

## Usage

```json
{ "type": "widget",        "slug": "three-body-halo-orbits", "params": { "widgetId": "w-tbp-h2", ... } },
{ "type": "widget-script", "ref": "w-tbp-h2" }
```

The `widget-script` block names its widget by `params.widgetId`; the script
is rendered from that widget block's `params`.
