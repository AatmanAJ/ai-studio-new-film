"""Adds Material Symbols (Apache 2.0) to src/parts/symbols.json, as path data in a box of 960 units with y from -960 to 0.

    python3 tools/fetch_symbols.py mic add_circle:300 cloud:400:fill

Each argument is a name, then an optional weight (100-700, 400 by default), "fill", and the size it was drawn for
("20px", "40px" or "48px", 24px by default). Icons for larger sizes have finer lines.
"""
import json
import re
import sys
import urllib.request
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "src/parts/symbols.json"
SOURCE = "https://raw.githubusercontent.com/google/material-design-icons/master/symbols/web/{name}/materialsymbolsoutlined/{file}_{size}.svg"


def fetch(name: str, weight: str, filled: bool, size: str) -> str:
    traits = ("" if weight == "400" else f"wght{weight}") + ("fill1" if filled else "")
    url = SOURCE.format(name=name, file=f"{name}_{traits}" if traits else name, size=size)
    with urllib.request.urlopen(url) as response:
        return " ".join(re.findall(r'<path d="([^"]+)"', response.read().decode()))


def main(wanted: list[str]) -> None:
    symbols = json.loads(OUT.read_text()) if OUT.exists() else {}
    for spec in wanted:
        name, *traits = spec.split(":")
        weight = next((t for t in traits if t.isdigit()), "400")
        size = next((t for t in traits if t.endswith("px")), "24px")
        symbols[spec] = fetch(name, weight, "fill" in traits, size)
    OUT.write_text(json.dumps(dict(sorted(symbols.items())), indent=1) + "\n")


if __name__ == "__main__":
    main(sys.argv[1:])
