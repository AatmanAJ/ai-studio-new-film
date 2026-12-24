"""Draws the "Google AI Studio" wordmark from Google Sans and writes it as one outline.

The logotype is not plain type: its capital G is taller, its small letters are lower, its "e" slants and its spacing is
tight. Google Sans has the logo letters; this sets each at its own size, weight and position.

    uv run --with fonttools tools/build_wordmark.py path/to/GoogleSans[GRAD,opsz,wght].ttf
"""
import json
import sys
from pathlib import Path

from fontTools.misc.transform import Transform
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

OUT = Path(__file__).resolve().parent.parent / "src/parts/wordmark.json"

# Glyph, weight, size across, size down, position. One unit is a pixel of the closing lockup, whose symbol is 109.2 wide;
# x is counted from the symbol's left edge and the baseline is y = 0.
LETTERS = [
    ("G.logo", 512, 139.6, 138.2, 148.52),
    ("o.logo", 540, 123.0, 120.4, 258.04),
    ("o.logo", 540, 123.0, 120.4, 331.04),
    ("g.logo", 541, 122.7, 126.0, 404.90),
    ("l.logo", 523, 135.6, 136.5, 474.57),
    ("e.logo", 523, 121.7, 121.9, 500.17),
    ("A", 490, 125.3, 125.3, 582.05),
    ("I", 490, 127.5, 126.5, 664.40),
    ("S", 485, 128.4, 126.9, 712.03),
    ("t", 485, 127.6, 127.6, 777.14),
    ("u", 487, 128.0, 126.9, 821.64),
    ("d", 495, 127.3, 126.9, 890.96),
    ("i", 480, 128.5, 128.7, 963.76),
    ("o", 492, 127.2, 126.9, 988.64),
]


def main(source: Path) -> None:
    font = TTFont(source)
    path = ""
    em = font["head"].unitsPerEm
    for glyph, weight, across, down, x in LETTERS:
        outlines = font.getGlyphSet(location={"opsz": 18, "wght": weight})
        pen = SVGPathPen(outlines, ntos=lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
        outlines[glyph].draw(TransformPen(pen, Transform(across / em, 0, 0, -down / em, x, 0)))
        path += pen.getCommands()
    OUT.write_text(json.dumps({"path": path}) + "\n")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
