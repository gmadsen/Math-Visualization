# hdg-dvoretzky-section

Bespoke widget for the high-dimensional-geometry topic.

See [`../README.md`](../README.md) for the registry contract.

## What it does

A random two-dimensional section of the n-dimensional cube (high-dimensional-geometry §2), with n on a logarithmic slider from 3 to 100,000, beside a plot of the ratio r_max/r_min of every section drawn so far. The plot shows how slowly random sections become round.

## Params

See [`schema.json`](./schema.json) for the authoritative shape. Summary:

| field            | kind        | purpose |
|---|---|---|
| `widgetId`       | fundamental | DOM id for the outer `<div class="widget">`. |
| `title`          | fundamental | Header title. |
| `hint`           | fundamental | Header hint. |
| `bodyMarkup`     | *artifact*  | Verbatim inner-body HTML (controls, SVG, readouts). |
| `sectionComment` | *artifact*  | Optional `/* ... */` banner above the IIFE. |
| `bodyScript`     | *artifact*  | Verbatim IIFE body. |

## Usage

```json
{ "type": "widget",        "slug": "hdg-dvoretzky-section", "params": { "widgetId": "w-dvor", ... } },
{ "type": "widget-script", "ref": "w-dvor" }
```

The `widget-script` block names its widget by `params.widgetId`; the script
is rendered from that widget block's `params`.
