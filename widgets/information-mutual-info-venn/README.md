# information-mutual-info-venn

Bespoke widget for the information-theory topic.

See [`../README.md`](../README.md) for the registry contract.

## What it does

Information Venn diagram showing H(X), H(Y), I(X;Y) with two correlation sliders.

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
{ "type": "widget",        "slug": "information-mutual-info-venn", "params": { "widgetId": "w-mi", ... } },
{ "type": "widget-script", "ref": "w-mi" }
```

The `widget-script` block names its widget by `params.widgetId`; the script
is rendered from that widget block's `params`.
