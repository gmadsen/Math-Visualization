# ABOUTME: Builds fonts/display-accents/display-accents.woff2: the accented Latin letters KaTeX_Main lacks (è, é, ö, Č, ő …),
# ABOUTME: each composed from KaTeX_Main's own base letter and accent glyph, placed the way TeX's \accent places them.
#
# Why: titles are set in KaTeX_Main (Computer Modern, --font-math-display in
# css/notebook.css). Its cmap has no precomposed accented letters and no
# combining marks, so the browser draws "è" in "Adèles" from the next font in
# the stack (a Latin Modern or Noto install, whatever the machine has), at a
# visibly different size and weight from the letters around it. This font
# sits second in that stack and supplies those letters from KaTeX_Main's own
# outlines, so a title is one face throughout.
#
# Placement is TeX's (The TeXbook, ch. 21; \accent in tex.web): the accent is
# centred on the base letter's advance width and raised by the base letter's
# height less the x-height, since the accent glyphs are drawn to sit over an
# x-height letter. The cedilla hangs at the baseline, centred. An i or j under
# an accent above uses the dotless form. Letters whose accent KaTeX_Main does
# not carry (the ogonek in ą, the stroke in ł, the comma below in ș) are left
# out and still fall back to the next font.
#
# Licence: KaTeX's fonts are SIL OFL 1.1 with the Reserved Font Name
# "KaTeX_Main", so the derived font is renamed ("Notebook Display Accents");
# fonts/display-accents/OFL.txt is the licence it ships with.
#
# Run from the repository root after `npm ci --prefix scripts` (for the KaTeX
# package), with fontTools and brotli installed:
#   python3 scripts/build-display-accents-font.py
# Output is deterministic for a given KaTeX version and fontTools version
# (made with KaTeX 0.16.11 and fontTools 4.46.0).

import os
import unicodedata

from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import Glyph, GlyphComponent

SRC = 'scripts/node_modules/katex/dist/fonts/KaTeX_Main-Regular.ttf'
OUT = 'fonts/display-accents/display-accents.woff2'
FAMILY = 'Notebook Display Accents'

# Combining mark -> KaTeX_Main's spacing accent glyph.
ABOVE = {
    0x0300: 'uni02CB',      # grave
    0x0301: 'uni02CA',      # acute
    0x0302: 'circumflex',
    0x0303: 'tilde',
    0x0304: 'uni02C9',      # macron
    0x0306: 'breve',
    0x0307: 'dotaccent',
    0x0308: 'dieresis',
    0x030A: 'ring',
    0x030B: 'hungarumlaut',
    0x030C: 'caron',
}
BELOW = {0x0327: 'cedilla'}
DOTLESS = {'i': 'dotlessi', 'j': 'uni0237'}


def main():
    font = TTFont(SRC)
    cmap = font.getBestCmap()
    glyf, hmtx = font['glyf'], font['hmtx']
    glyf[cmap[ord('x')]].recalcBounds(glyf)
    x_height = glyf[cmap[ord('x')]].yMax

    made = {}
    for cp in range(0x00C0, 0x0180):
        if cp in cmap:
            continue
        parts = unicodedata.normalize('NFD', chr(cp))
        base, marks = parts[0], [ord(m) for m in parts[1:]]
        if not ('A' <= base <= 'Z' or 'a' <= base <= 'z') or len(marks) != 1:
            continue
        mark = marks[0]
        accent = ABOVE.get(mark) or BELOW.get(mark)
        if accent is None:
            continue
        base_name = DOTLESS.get(base, cmap[ord(base)]) if mark in ABOVE else cmap[ord(base)]
        base_glyph, accent_glyph = glyf[base_name], glyf[accent]
        base_glyph.recalcBounds(glyf)
        base_w, accent_w = hmtx[base_name][0], hmtx[accent][0]
        dx = round((base_w - accent_w) / 2)
        dy = round(max(0, base_glyph.yMax - x_height)) if mark in ABOVE else 0

        name = 'uni%04X' % cp
        g = Glyph()
        g.numberOfContours = -1
        g.components = []
        for comp_name, x, y in ((base_name, 0, 0), (accent, dx, dy)):
            c = GlyphComponent()
            c.glyphName, c.x, c.y, c.flags = comp_name, x, y, 0x0004  # ROUND_XY_TO_GRID
            g.components.append(c)
        glyf[name] = g  # also appends name to the glyph order
        g.recalcBounds(glyf)
        hmtx[name] = (base_w, g.xMin)
        made[cp] = name

    font.setGlyphOrder(glyf.glyphOrder)
    for table in font['cmap'].tables:
        if table.isUnicode():
            table.cmap.update(made)

    opts = Options()
    opts.flavor = 'woff2'
    opts.hinting = False
    opts.name_IDs = ['*']
    opts.notdef_outline = True
    sub = Subsetter(opts)
    sub.populate(unicodes=sorted(made))
    sub.subset(font)

    names = font['name']
    for rec in list(names.names):
        if rec.nameID in (1, 3, 4, 6, 16):
            names.removeNames(nameID=rec.nameID)
    names.setName(FAMILY, 1, 3, 1, 0x409)
    names.setName(FAMILY + ' Regular', 4, 3, 1, 0x409)
    names.setName('NotebookDisplayAccents-Regular', 6, 3, 1, 0x409)
    names.setName('NotebookDisplayAccents-Regular; derived from KaTeX_Main-Regular', 3, 3, 1, 0x409)

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    font.flavor = 'woff2'
    font.save(OUT, reorderTables=False)
    print(f'{OUT}: {len(made)} letters, {os.path.getsize(OUT)} bytes')
    print(''.join(chr(cp) for cp in sorted(made)))


if __name__ == '__main__':
    main()
