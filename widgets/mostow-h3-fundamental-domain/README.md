# mostow-h3-fundamental-domain

Bespoke widget for the mostow-rigidity topic.

See [`../README.md`](../README.md) for the registry contract.

## What it does

Five copies of a regular hyperbolic dodecahedron around a common edge, drawn in the ball model in the plane perpendicular to that edge (mostow-rigidity §2). A slider sets the dihedral angle, and with it the size; the copies close up only at 72°, the Seifert–Weber dodecahedron. The gap or overlap is shaded.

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
{ "type": "widget",        "slug": "mostow-h3-fundamental-domain", "params": { "widgetId": "w-h3-fundamental-domain", ... } },
{ "type": "widget-script", "ref": "w-h3-fundamental-domain" }
```

The `widget-script` block names its widget by `params.widgetId`; the script
is rendered from that widget block's `params`.
