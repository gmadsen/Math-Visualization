# gcb-mu2-torsor-visualizer

Bespoke widget for the galois-cohomology-and-brauer topic.

See [`../README.md`](../README.md) for the registry contract.

## What it does

The two square roots of d as a mu_2-torsor over a field K. The reader picks d and K (Q, Q(i), Q(sqrt 2), R or Q_5), predicts whether the torsor is trivial, and sees whether the two geometric points stay separate or form one closed point. Whether d is a square in K is computed, with the reason given.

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
{ "type": "widget",        "slug": "gcb-mu2-torsor-visualizer", "params": { "widgetId": "w-tor", ... } },
{ "type": "widget-script", "ref": "w-tor" }
```

The `widget-script` block names its widget by `params.widgetId`; the script
is rendered from that widget block's `params`.
