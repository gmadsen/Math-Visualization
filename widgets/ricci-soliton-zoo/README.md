# ricci-soliton-zoo

Bespoke widget for the ricci-flow topic.

See [`../README.md`](../README.md) for the registry contract.

## What it does

Three exact Ricci solitons in dimension 2 (round sphere, Hamilton's cigar, a hyperbolic disc) with rings of marked points. The reader predicts which surface keeps its shape and size, then drags time: the sphere shrinks, the disc grows, and the cigar's points slide towards the tip while the surface stays put.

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
{ "type": "widget",        "slug": "ricci-soliton-zoo", "params": { "widgetId": "w-soliton", ... } },
{ "type": "widget-script", "ref": "w-soliton" }
```

The `widget-script` block names its widget by `params.widgetId`; the script
is rendered from that widget block's `params`.
