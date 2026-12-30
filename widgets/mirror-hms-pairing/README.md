# mirror-hms-pairing

Bespoke widget for the mirror-symmetry topic.

See [`../README.md`](../README.md) for the registry contract.

## What it does

Homological mirror symmetry on an elliptic curve (Polishchuk–Zaslow). The reader picks two stable sheaves, predicts the total dimension of Ext between them, and checks it against the crossings of their mirror lines on a flat torus, counted from the drawn curves. A slider tensors both by a power of L, which shears both lines and leaves the count alone.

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
{ "type": "widget",        "slug": "mirror-hms-pairing", "params": { "widgetId": "hms-widget", ... } },
{ "type": "widget-script", "ref": "hms-widget" }
```

The `widget-script` block names its widget by `params.widgetId`; the script
is rendered from that widget block's `params`.
