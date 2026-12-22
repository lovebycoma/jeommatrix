#!/usr/bin/env python3
"""만든 폰트를 검사한다: 원본 글리프가 그대로인지, 한글이 다 있는지, 세 형식이 같은지.

    .venv/bin/python scripts/check.py       # build.py 와 webfonts.py 다음에
"""

import sys
from concurrent.futures import ProcessPoolExecutor

from fontTools.ttLib import TTFont

from build import FAMILY, GROUPS, JAMO, OUT, SOURCES, STYLES, SYLLABLES, VERSION
from webfonts import DYNAMIC


def dots_of_otf(charstring):
    """to_otf 가 만든 글리프의 점 위치"""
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
        "원본 글리프가 그대로이다": all(
            glyf[g] == source["glyf"][g] and hmtx[g] == source["hmtx"][g] for g in source.getGlyphOrder()
        ),
        "원본 글자가 그대로이다": all(cmap[c] == g for c, g in old_cmap.items()),
        "더한 글자는 한글뿐이다": cmap.keys() - old_cmap.keys() == hangul,
        "한글은 영문 두 칸이다": {hmtx[cmap[c]][0] for c in hangul} == {2 * hmtx["A"][0]},
        "OTF 의 점이 TTF 와 같다": all(map(same_dots, ttf.getGlyphOrder())),
        "세 형식의 글자가 같다": cmap == otf.getBestCmap() == woff2.getBestCmap(),
        "다이나믹 서브셋에 모든 글자가 한 번씩 있다": (
            set().union(*slices) == cmap.keys() and sum(map(len, slices)) == len(cmap)
        ),
        "버전이 맞다": ttf["name"].getDebugName(5) == f"Version {VERSION}",
    }
    return name, [title for title, passed in tests.items() if not passed]


def main():
    failed = False
    with ProcessPoolExecutor() as pool:
        for job in [pool.submit(check, g, s) for g in GROUPS for s in STYLES]:
            name, errors = job.result()
            failed |= bool(errors)
            print(f"{name}: {'실패: ' + ', '.join(errors) if errors else '통과'}")
    sys.exit(failed)


if __name__ == "__main__":
    main()
