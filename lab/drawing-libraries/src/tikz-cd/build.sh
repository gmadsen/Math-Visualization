#!/bin/sh
# ABOUTME: Builds subobject-classifier.svg from the tikz-cd source (DVI mode, then dvisvgm with embedded WOFF2
# ABOUTME: fonts, a 4pt margin round the ink (the frame test reads glyph em boxes), and black mapped to currentColor).
set -e
cd "$(dirname "$0")"
TMP=$(mktemp -d)
latex -interaction=nonstopmode -halt-on-error -output-directory="$TMP" subobject-classifier.tex >/dev/null
dvisvgm --font-format=woff2 --currentcolor --bbox=4pt --zoom=1.6 --stdout "$TMP/subobject-classifier.dvi" > subobject-classifier.svg 2>/dev/null
rm -r "$TMP"
