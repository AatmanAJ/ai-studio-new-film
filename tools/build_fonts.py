"""Build the film's static fonts from the open-licensed variable sources.

Each output is one weight, cut down to the characters a film needs, with its pair kerning written as a classic `kern`
table (the browser and Node sides of the renderer read that directly, without a shaping engine).

    uv run --with fonttools --with uharfbuzz tools/build_fonts.py path/to/sources

The sources are variable fonts under the SIL Open Font License 1.1: `GoogleSans[GRAD,opsz,wght].ttf` from
github.com/google/fonts, and `Inter-roman.ttf` from the 3.19 release of github.com/rsms/inter ("Inter Variable/Single
axis"). Later versions of Inter space some letters differently.
"""
import sys
from io import BytesIO
from itertools import product
from pathlib import Path

import uharfbuzz as hb
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont, newTable
from fontTools.ttLib.tables._k_e_r_n import KernTable_format_0
from fontTools.varLib import instancer

OUT = Path(__file__).resolve().parent.parent / "assets/fonts"
CHARACTERS = "".join(map(chr, range(0x20, 0x7F))) + "°·×–—‘’“”•…→ØøÆæÅåÉé"

# The logotype drawn by Google Sans itself, which has a slanted "e", given a character of its own.
LOGOTYPE = {0xE000: "Google.logo"}

SOURCES = {"GoogleSans": "GoogleSans[GRAD,opsz,wght].ttf", "Inter": "Inter-roman.ttf"}
# Output name, source, and where to pin its axes.
FONTS = [
    ("GoogleSans-Regular", "GoogleSans", {"opsz": 18, "wght": 400, "GRAD": 0}),
    ("GoogleSans-Medium", "GoogleSans", {"opsz": 18, "wght": 500, "GRAD": 0}),
    ("Inter-Light", "Inter", {"wght": 300}),
    ("Inter-Regular", "Inter", {"wght": 400}),
    ("Inter-Medium", "Inter", {"wght": 500}),
    ("Inter-SemiBold", "Inter", {"wght": 600}),
    ("Inter-Bold", "Inter", {"wght": 700}),
]


def kerning(font: TTFont) -> dict[tuple[str, str], int]:
    """Pair adjustments in font units, as HarfBuzz would apply them."""
    data = BytesIO()
    font.save(data)
    shaper = hb.Font(hb.Face(data.getvalue()))
    names = font.getBestCmap()

    def width(text: str, kern: bool) -> int:
        buffer = hb.Buffer()
        buffer.add_str(text)
        buffer.guess_segment_properties()
        hb.shape(shaper, buffer, {"kern": kern, "liga": False, "calt": False})
        return sum(position.x_advance for position in buffer.glyph_positions)

    letters = [c for c in (*CHARACTERS, *map(chr, LOGOTYPE)) if ord(c) in names]
    pairs = {}
    for left, right in product(letters, letters):
        adjust = width(left + right, True) - width(left + right, False)
        if adjust:
            pairs[names[ord(left)], names[ord(right)]] = adjust
    return pairs


def build(name: str, source: Path, axes: dict[str, float]) -> None:
    font = instancer.instantiateVariableFont(TTFont(source, recalcTimestamp=False), axes, overlap=1)
    for table in font["cmap"].tables:
        table.cmap.update({code: glyph for code, glyph in LOGOTYPE.items() if glyph in font.getGlyphOrder()})
    subsetter = Subsetter(Options(layout_features=["kern"], notdef_outline=True, hinting=False))
    subsetter.populate(unicodes=[*map(ord, CHARACTERS), *LOGOTYPE])
    subsetter.subset(font)

    pairs = KernTable_format_0(apple=False)
    pairs.coverage, pairs.version, pairs.kernTable = 1, 0, kerning(font)
    font["kern"] = kern = newTable("kern")
    kern.version, kern.kernTables = 0, [pairs]
    for table in ("GPOS", "GSUB", "GDEF", "STAT", "DSIG"):
        if table in font:
            del font[table]
    font.save(OUT / f"{name}.ttf")
    print(f"{name}: {len(pairs.kernTable)} kerning pairs")


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    for name, source, axes in FONTS:
        build(name, folder / SOURCES[source], axes)
