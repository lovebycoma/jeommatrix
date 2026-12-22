#!/usr/bin/env python3
"""Write the CSS for the web fonts, and a dynamic subset like the one of Pretendard.

    .venv/bin/python scripts/webfonts.py

Run it after build.py. The dynamic subset splits each font into small files with a
unicode-range, so a browser loads only the files a page needs. hangul-slices.txt has one
file per line: the Korean slices of Google Fonts, which group characters used together.
"""

import shutil
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont

from build import FAMILY, GROUPS, OUT, STYLES

WEBFONTS = OUT / "webfonts"
DYNAMIC = WEBFONTS / "dynamic-subset"
HANGUL_SLICES = Path(__file__).with_name("hangul-slices.txt")

CSS_STYLES = {
    "Regular": (400, "normal"),
    "Bold": (700, "normal"),
    "Italic": (400, "italic"),
    "BoldItalic": (700, "italic"),
}
FEATURES = ["ccmp", "calt", "liga", "zero", "smcp", "c2sc"]
SYMBOLS_PER_SLICE = 400
# The first slice: Latin, common punctuation and arrows. Ligatures need their parts in one file.
BASIC = {*range(0x20, 0x7F), *range(0xA0, 0x100), *range(0x2010, 0x2028), *range(0x2190, 0x2194), 0x2026}


def make_slices(available):
    """Split the characters without overlap: Latin first, then Hangul, then the rest."""
    hangul = [sorted(map(ord, line)) for line in HANGUL_SLICES.read_text("utf-8").split()]
    basic = sorted(BASIC & available)
    rest = sorted(available.difference(basic, *hangul))
    symbols = [rest[i : i + SYMBOLS_PER_SLICE] for i in range(0, len(rest), SYMBOLS_PER_SLICE)]
    slices = [basic, *hangul, *symbols]
    assert sorted(c for s in slices for c in s) == sorted(available)
    return slices


def unicode_range(codepoints):
    ranges = []
    for c in codepoints:
        if ranges and ranges[-1][1] == c - 1:
            ranges[-1][1] = c
        else:
            ranges.append([c, c])
    return ", ".join(f"U+{a:X}" if a == b else f"U+{a:X}-{b:X}" for a, b in ranges)


def font_face(group, style, url, codepoints=None):
    weight, slant = CSS_STYLES[style]
    lines = [
        f'font-family: "{FAMILY} {group}";',
        f"font-weight: {weight};",
        f"font-style: {slant};",
        "font-display: swap;",
        f'src: url("{url}") format("woff2");',
    ]
    if codepoints:
        lines.append(f"unicode-range: {unicode_range(codepoints)};")
    return "@font-face {\n" + "".join(f"  {line}\n" for line in lines) + "}\n"


def write_slice(group, style, number, codepoints):
    # The TTF opens much faster than the WOFF2.
    font = TTFont(OUT / "ttf" / f"{FAMILY}{group}-{style}.ttf", recalcTimestamp=False)
    del font["meta"]
    subsetter = Subsetter(Options(layout_features=FEATURES))
    subsetter.populate(unicodes=codepoints)
    subsetter.subset(font)
    font.flavor = "woff2"
    font.save(DYNAMIC / slice_name(group, style, number))


def slice_name(group, style, number):
    return f"{FAMILY}{group}-{style}.{number}.woff2"


def main():
    shutil.rmtree(DYNAMIC, ignore_errors=True)
    DYNAMIC.mkdir(parents=True)
    slices = make_slices(set(TTFont(OUT / "ttf" / f"{FAMILY}Mono-Regular.ttf").getBestCmap()))

    with ProcessPoolExecutor() as pool:
        jobs = [
            pool.submit(write_slice, group, style, number, codepoints)
            for group in GROUPS for style in STYLES for number, codepoints in enumerate(slices)
        ]
        for job in jobs:
            job.result()

    for group in GROUPS:
        name = f"{FAMILY}-{group}".lower()
        whole = [font_face(group, style, f"{FAMILY}{group}-{style}.woff2") for style in STYLES]
        dynamic = [
            font_face(group, style, f"dynamic-subset/{slice_name(group, style, number)}", codepoints)
            for style in STYLES for number, codepoints in enumerate(slices)
        ]
        (WEBFONTS / f"{name}.css").write_text("\n".join(whole), "utf-8")
        (WEBFONTS / f"{name}-dynamic-subset.css").write_text("\n".join(dynamic), "utf-8")
    print(f"{len(jobs)} files, {len(slices)} per style")


if __name__ == "__main__":
    main()
