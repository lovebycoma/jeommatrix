#!/usr/bin/env python3
"""Check the built fonts: original glyphs untouched, Hangul complete, formats identical.

    .venv/bin/python scripts/check.py

Run it after build.py and webfonts.py.
"""

import sys
from concurrent.futures import ProcessPoolExecutor

from fontTools.ttLib import TTFont

from build import FAMILY, GROUPS, JAMO, OUT, SOURCES, STYLES, SYLLABLES, VERSION
from webfonts import DYNAMIC


def dots_of_otf(charstring):
    """The dot positions of a glyph made by to_otf."""
    charstring.decompile()
    x = y = 0
    dots, stack = [], []
    for token in charstring.program:
        if not isinstance(token, str):
            stack.append(token)
            continue
        if token == "rmoveto":
            x, y = x + stack[-2], y + stack[-1]
        elif token == "callgsubr":
            dots.append((x, y))
        stack = []
    return dots


def check(group, style):
    """The name of a font and the checks it fails."""
    name = f"{group}-{style}"
    source = TTFont(SOURCES / f"DotMatrix{name}.ttf")
    ttf = TTFont(OUT / "ttf" / f"{FAMILY}{name}.ttf")
    otf = TTFont(OUT / "otf" / f"{FAMILY}{name}.otf")
    woff2 = TTFont(OUT / "webfonts" / f"{FAMILY}{name}.woff2")
    glyf, hmtx, cmap, old_cmap = ttf["glyf"], ttf["hmtx"].metrics, ttf.getBestCmap(), source.getBestCmap()
    hangul = {*JAMO, *SYLLABLES}
    charstrings = otf["CFF "].cff[0].CharStrings
    start = dots_of_otf(charstrings["_"])[0]

    def same_dots(glyph_name):
        glyph = glyf[glyph_name]
        parts = glyph.components if glyph.isComposite() else []
        want = [(c.x, c.y) for c in parts if c.glyphName == "_"]
        got = [(x - start[0], y - start[1]) for x, y in dots_of_otf(charstrings[glyph_name])]
        return glyph_name == "_" or got == want

    slices = [set(TTFont(p).getBestCmap()) for p in DYNAMIC.glob(f"{FAMILY}{name}.*.woff2")]

    tests = {
        "original glyphs are unchanged": all(
            glyf[g] == source["glyf"][g] and hmtx[g] == source["hmtx"][g] for g in source.getGlyphOrder()
        ),
        "original characters are unchanged": all(cmap[c] == g for c, g in old_cmap.items()),
        "only Hangul is added": cmap.keys() - old_cmap.keys() == hangul,
        "Hangul is two Latin cells wide": {hmtx[cmap[c]][0] for c in hangul} == {2 * hmtx["A"][0]},
        "OTF dots match the TTF": all(map(same_dots, ttf.getGlyphOrder())),
        "all formats have the same characters": cmap == otf.getBestCmap() == woff2.getBestCmap(),
        "the dynamic subset has every character once": (
            set().union(*slices) == cmap.keys() and sum(map(len, slices)) == len(cmap)
        ),
        "the version is right": ttf["name"].getDebugName(5) == f"Version {VERSION}",
    }
    return name, [title for title, passed in tests.items() if not passed]


def main():
    failed = False
    with ProcessPoolExecutor() as pool:
        for job in [pool.submit(check, g, s) for g in GROUPS for s in STYLES]:
            name, errors = job.result()
            failed |= bool(errors)
            print(f"{name}: {'FAILED: ' + ', '.join(errors) if errors else 'ok'}")
    sys.exit(failed)


if __name__ == "__main__":
    main()
