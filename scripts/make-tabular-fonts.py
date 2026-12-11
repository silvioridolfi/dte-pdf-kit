#!/usr/bin/env python3
"""Genera assets/fonts/EncodeSansTabular-*.ttf: una variante MINIMA de
Encode Sans (solo cifras y signos de numeros) con las cifras tabulares
(las glifos `.tf` del feature OpenType `tnum`) mapeadas directamente en
el cmap. Hace falta porque @react-pdf/renderer no permite activar
features OpenType desde el estilo.

El kit usa esta familia ("Encode Sans Tabular") solo para texto que es
un numero (ver `isNumericText` en src/tokens.ts): asi las columnas de
cifras quedan alineadas sin tocar el ancho de las cifras dentro de un
texto corrido. Mantiene los nombres internos de Encode Sans, asi que
`pdffonts` sigue mostrando solo EncodeSans-*.

No corre en el build (los TTF resultantes estan en el repo); hay que
correrlo solo si cambia alguna de las fuentes base:

    pip install fonttools
    python3 scripts/make-tabular-fonts.py
"""
import os
from fontTools.ttLib import TTFont
from fontTools import subset

ROOT = os.path.join(os.path.dirname(__file__), "..", "assets", "fonts")
WEIGHTS = ["Light", "Regular", "Medium", "SemiBold", "Bold", "ExtraBold"]
# Todo lo que puede tener un texto "numerico" del kit.
KEEP = "0123456789.,%+-−–/ "
TABULAR = list("0123456789.,")

for w in WEIGHTS:
    font = TTFont(os.path.join(ROOT, f"EncodeSans-{w}.ttf"))
    glyphs = set(font.getGlyphOrder())
    for table in font["cmap"].tables:
        if not table.isUnicode():
            continue
        for ch in TABULAR:
            cp = ord(ch)
            if cp in table.cmap:
                name = table.cmap[cp]
                if name + ".tf" in glyphs:
                    table.cmap[cp] = name + ".tf"
    opts = subset.Options()
    opts.layout_features = []
    opts.name_IDs = ["*"]
    opts.notdef_outline = True
    opts.glyph_names = False
    opts.hinting = False
    sub = subset.Subsetter(opts)
    sub.populate(unicodes=[ord(c) for c in KEEP])
    sub.subset(font)
    out = os.path.join(ROOT, f"EncodeSansTabular-{w}.ttf")
    font.save(out)
    print(out, os.path.getsize(out), "bytes")
