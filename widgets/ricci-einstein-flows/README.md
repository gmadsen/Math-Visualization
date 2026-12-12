# ricci-einstein-flows

Bespoke widget for the ricci-flow topic.

See [`../README.md`](../README.md) for the registry contract.

## What it does

Einstein flows by sign of lambda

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
{ "type": "widget",        "slug": "ricci-einstein-flows", "params": { "widgetId": "w-flow-types", ... } },
{ "type": "widget-script", "ref": "w-flow-types" }
```

The `widget-script` block names its widget by `params.widgetId`; the script
is rendered from that widget block's `params`.
