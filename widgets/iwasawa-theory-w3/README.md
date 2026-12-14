# `iwasawa-theory-w3`

Verbatim-renderer slug for an inline widget on the `iwasawa-theory` topic. Uses the shared verbatim renderer at `widgets/_shared/verbatim-renderer.mjs`; `bodyMarkup` and `bodyScript` are the full widget body and the driving script extracted as opaque strings so existing pages render byte for byte as authored.

To upgrade this widget into a bespoke renderer with semantic params (slider ranges, color tokens, etc.), replace `widgets/iwasawa-theory-w3/index.mjs` with a custom `renderMarkup` / `renderScript` and update the schema accordingly.
