#!/usr/bin/env python3
"""Render pages of two PDFs side by side for layout comparison.

    python scripts/compare-pdf.py old.pdf new.pdf out.png [page] [page_new]
Also prints the fonts embedded in the second PDF and its page count.
"""
import sys
import fitz

old, new, out = sys.argv[1:4]
pa = int(sys.argv[4]) if len(sys.argv) > 4 else 1
pb = int(sys.argv[5]) if len(sys.argv) > 5 else pa
a, b = fitz.open(old), fitz.open(new)
z = 1.5
pa_, pb_ = a[pa - 1].get_pixmap(matrix=fitz.Matrix(z, z)), b[pb - 1].get_pixmap(matrix=fitz.Matrix(z, z))
w, h = pa_.width + pb_.width + 12, max(pa_.height, pb_.height)
sheet = fitz.Pixmap(fitz.csRGB, fitz.IRect(0, 0, w, h), False)
sheet.set_rect(sheet.irect, (150, 150, 150))
pa_.set_origin(0, 0)
sheet.copy(pa_, pa_.irect)
pb_.set_origin(pa_.width + 12, 0)
sheet.copy(pb_, pb_.irect)
sheet.save(out)
fonts = sorted({f[3].split("+")[-1] for p in b for f in p.get_fonts()})
print(f"{new}: {len(b)} page(s), {b[0].rect.width:.0f}x{b[0].rect.height:.0f} pt, fonts: {', '.join(fonts)}")
