#!/usr/bin/env python3
"""Build JeomMatrix Mono and Code: DotMatrix plus Hangul.

    .venv/bin/python scripts/build.py

The glyphs of DotMatrix stay untouched. The Hangul comes from Mona S 10, a 10px pixel font:
one pixel becomes one dot, centered in two Latin cells (12 dots). Its stepped diagonals are
smoothed to move by half a dot, like the A and V of DotMatrix.
"""

import copy
import random
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import brotli
from fontTools.fontBuilder import FontBuilder
from fontTools.misc.psCharStrings import T2CharString
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.reverseContourPen import ReverseContourPen
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.ttLib import TTFont, woff2
from fontTools.varLib.featureVars import sortFeatureList
from fontTools.ttLib.tables._g_l_y_f import Glyph, GlyphComponent


ROOT = Path(__file__).resolve().parent.parent
MONA = ROOT / "vendor/mona/MonaS10.woff2"
SOURCES = ROOT / "vendor/dotmatrix"
OUT = ROOT / "fonts"

FAMILY = "JeomMatrix"
VERSION = "1.000"
URL = "https://github.com/lovebycoma/jeommatrix"
GROUPS = ["Mono", "Code"]
STYLES = ["Regular", "Bold", "Italic", "BoldItalic"]

ROW = 204  # row pitch of DotMatrix, in font units; row 0 sits on the baseline
PIXEL = 100  # pixel size of Mona, in font units
SHIFT = -1  # one row down, to center the Hangul (rows 0-8) on the capitals (rows 0-6)
MARGIN = 1  # empty dots on the left; centers 9 dots of Hangul in 11 (Latin 5 + 1 + 5)
JITTER = (6, 10)  # standard deviation of the dots (x, y), measured from DotMatrix

SYLLABLES = range(0xAC00, 0xD7A4)
JAMO = range(0x3131, 0x3164)


class FastBrotli:
    """Quality 10 takes seconds and adds 5% in size. Quality 11 takes over 8 minutes a font."""

    MODE_FONT = brotli.MODE_FONT
    Decompressor = brotli.Decompressor

    @staticmethod
    def compress(data, mode):
        return brotli.compress(data, mode=mode, quality=10)


woff2.brotli = FastBrotli


def _fast_encode_components(self, glyph, _original=woff2.WOFF2GlyfTable._encodeComponents):
    # fontTools appends to bytes, which is quadratic in the number of components.
    if isinstance(self.compositeStream, bytes):
        self.compositeStream = bytearray(self.compositeStream)
    _original(self, glyph)


woff2.WOFF2GlyfTable._encodeComponents = _fast_encode_components


def composite(components):
    """A glyph made of (name, x, y) components."""
    glyph = Glyph()
    if not components:
        glyph.numberOfContours = 0
        return glyph
    glyph.numberOfContours = -1
    glyph.components = []
    for name, x, y in components:
        c = GlyphComponent()
        c.glyphName, c.x, c.y, c.flags = name, x, y, 0x4
        glyph.components.append(c)
    return glyph


def add_hangul_script(font):
    """Keep the ligatures next to Hangul.

    HarfBuzz turns calt off for the Hangul script, which also claims a => between Hangul.
    A hang script offers the same lookups as liga.
    """
    gsub = font["GSUB"].table
    records, features = gsub.ScriptList.ScriptRecord, gsub.FeatureList.FeatureRecord
    hang = copy.deepcopy(next(r for r in records if r.ScriptTag == "DFLT"))
    hang.ScriptTag = "hang"
    langsys = hang.Script.DefaultLangSys
    for n, i in enumerate(langsys.FeatureIndex):
        if features[i].FeatureTag == "calt":
            liga = copy.deepcopy(features[i])
            liga.FeatureTag = "liga"
            features.append(liga)
            langsys.FeatureIndex[n] = len(features) - 1
    records.append(hang)
    records.sort(key=lambda r: r.ScriptTag)
    gsub.FeatureList.FeatureCount = len(features)
    gsub.ScriptList.ScriptCount = len(records)
    sortFeatureList(gsub)


def to_otf(font):
    """Turn a TTF into an OTF. The dot is one subroutine, which the glyphs call at each position."""
    glyf, hmtx, order = font["glyf"], font["hmtx"].metrics, font.getGlyphOrder()
    pen = T2CharStringPen(None, None, roundTolerance=0)
    glyf["_"].draw(ReverseContourPen(pen), glyf)  # CFF contours run the other way
    x0, y0, move, *curves = pen.getCharString(optimize=False).program
    assert move == "rmoveto" and curves[-1] == "endchar"
    dot = T2CharString(program=[*curves[:-1], "return"])

    default = max(w for w, _ in hmtx.values())
    charstrings = {}
    for name in order:
        glyph = glyf[name]
        if name == "_":
            dots = [(0, 0)]
        elif glyph.isComposite():
            dots = [(c.x, c.y) for c in glyph.components if c.glyphName == "_"]
        else:
            dots = []
        width = hmtx[name][0]
        program = [] if width == default else [width]
        x, y = -x0, -y0  # the dot ends where it starts
        for dx, dy in dots:
            program += [dx - x, dy - y, "rmoveto", -107, "callgsubr"]
            x, y = dx, dy
        charstrings[name] = T2CharString(program=[*program, "endchar"])

    for tag in ("glyf", "loca", "prep", "gasp"):
        del font[tag]
    font.sfntVersion = "OTTO"
    names, head = font["name"], font["head"]
    builder = FontBuilder(font=font)
    builder.setupCFF(
        names.getDebugName(6),
        {
            "FullName": names.getDebugName(4),
            "FamilyName": names.getDebugName(16) or names.getDebugName(1),
            "Weight": "Bold" if font["OS/2"].usWeightClass >= 700 else "Regular",
            "FontBBox": [head.xMin, head.yMin, head.xMax, head.yMax],
        },
        charstrings,
        {"defaultWidthX": default, "nominalWidthX": 0},
    )
    font["CFF "].cff.GlobalSubrs.append(dot)
    font["maxp"].tableVersion = 0x00005000
    font["post"].formatType = 3
    font.recalcBBoxes = False  # known from saving the TTF


def rename(font, group, style):
    """Set the names, credits and version. The original copyright and designer stay."""
    names, ps_name = font["name"], f"{FAMILY}{group}-{style}"
    old, new = f"DotMatrix {group}", f"{FAMILY} {group}"
    for r in names.names:
        if r.nameID in (1, 4, 6, 16):
            s = str(r)
            r.string = s.replace(old, new).replace(old.replace(" ", ""), new.replace(" ", ""))
    for name_id, text in {
        0: f"{names.getDebugName(0)}; Copyright (c) 2025, Monad ABXY (https://monadabxy.com);"
           f" Copyright 2026 The {FAMILY} Project Authors ({URL})",
        3: f"{VERSION};{ps_name}",
        5: f"Version {VERSION}",
        8: "Inha Chae",
        9: "Stefan Schmidt (DotMatrix); Monad ABXY (Mona, Hangul); Inha Chae (Hangul adaptation)",
        10: "DotMatrix with Hangul from Mona S 10, one pixel to a dot.",
        11: URL,
    }.items():
        names.setName(text, name_id, 3, 1, 0x409)
    font["head"].fontRevision = float(VERSION)
    font["OS/2"].achVendID = "NONE"  # B2UF belongs to the maker of DotMatrix


def read_pixels(glyphset, name):
    """Read a glyph of the pixel font as a list of (column, row)."""
    pen = RecordingPen()
    glyphset[name].draw(pen)
    walls = []  # vertical edges: (x, bottom, top, direction)
    for op, points in pen.value:
        if op == "moveTo":
            start = last = points[0]
            continue
        x, y = points[0] if op == "lineTo" else start
        if x == last[0] and y != last[1]:
            walls.append((x, min(y, last[1]), max(y, last[1]), 1 if y > last[1] else -1))
        elif x != last[0] and y != last[1]:
            raise ValueError(f"{name}: not a pixel glyph")
        last = x, y
    if not walls:
        return []
    columns = range(min(w[0] for w in walls) // PIXEL, max(w[0] for w in walls) // PIXEL)
    rows = range(min(w[1] for w in walls) // PIXEL, max(w[2] for w in walls) // PIXEL)
    return [
        (c, r) for r in rows for c in columns
        if sum(d for x, lo, hi, d in walls if x > c * PIXEL and lo <= r * PIXEL < hi)
    ]


def soften(pixels, hanging=False, twin=False):
    """Turn (column, row) pixels into (half column, row) dots, with smooth diagonals and round ㅇ.

    hanging: the vowel is ㅜ ㅝ ㅞ ㅟ ㅠ, whose stem hangs down.
    twin: the initial is ㅆ or ㅉ.
    """
    rows = {}
    for c, r in pixels:
        rows.setdefault(r, set()).add(2 * c)

    def run(r, x):
        """Both ends of the horizontal stroke at x."""
        a = b = x
        while a - 2 in rows[r]:
            a -= 2
        while b + 2 in rows[r]:
            b += 2
        return a, b

    def length(r, x):
        a, b = run(r, x)
        return (b - a) // 2 + 1

    moved = {r: {x: [x] for x in xs} for r, xs in rows.items()}

    def stem(r, x):
        """Is this a vowel stem: a long stroke on the right, or one hanging from a ㅜ?"""
        column = [r]
        while x in rows.get(column[-1] + 1, ()):
            column.append(column[-1] + 1)
        return x >= 10 and len(column) >= 4 or (
            hanging and any(q <= 5 and length(q, x) >= 5 for q in column)
        )

    # Diagonals: a single dot moves halfway to the next one below. A peak splits in two.
    for r, xs in rows.items():
        below, under, above = (rows.get(r + n, set()) for n in (-1, -2, 1))
        targets = {}
        for x in xs:
            if x in below or length(r, x) > 1:
                continue
            t = [x + d for d in (-2, 2) if x + d in below and length(r - 1, x + d) <= 2]
            # Do not join the peak of another letter.
            t = [y for y in t if y in under or not {y - 2, y + 2} <= under]
            # Vowel stems stay straight, unless they are also the peak of a final ㅅ (row 2).
            if t and (len(t) == 2 and r <= 2 or not stem(r, x)):
                targets[x] = t
        # A dot that continues the stroke next to it is taken (the two strokes of ㄲ).
        taken = {t[0] for t in targets.values() if len(t) == 1}
        for x, t in targets.items():
            if len(t) == 2 and len(taken & set(t)) == 1:
                t = [y for y in t if y not in taken]
            moved[r][x] = [(x + y) // 2 for y in t]
        # The two legs of ㅅ move together.
        for x in xs:
            if x + 2 in above and x + 4 in xs and length(r + 1, x + 2) == 1:
                legs = x, x + 4
                if any(moved[r][leg] == [leg] for leg in legs):
                    for leg in legs:
                        moved[r][leg] = [leg]

    # Narrow ㅆ and ㅉ: the peaks are too close to split, so the outer legs lean in instead,
    # over the upper half of their height. The middle leg, which both letters share, stays.
    for r, xs in rows.items() if twin else ():
        for a in xs:
            legs, peaks = {a, a + 4, a + 8}, {a + 2, a + 6}

            def apart(q):
                return legs <= rows.get(q, set()) and not peaks & rows[q]

            # The peaks are two rows high, unlike the legs of a wide ㅆ over the stems of ㅛ.
            above = rows.get(r + 1, set())
            if not apart(r) or not peaks <= above & rows.get(r + 2, set()) or legs & above:
                continue
            height = 1
            while apart(r - height):
                height += 1
            for q in range(r, r - max(1, height // 2), -1):
                moved[q][a], moved[q][a + 8] = [a + 1], [a + 7]

    # Large ㅇ: round the corners like the digit 0.
    for top, xs in rows.items():
        for a, b in {run(top, x) for x in xs}:
            left, right, bottom = a - 2, b + 2, top - 1
            while {left, right} <= rows.get(bottom, set()):
                bottom -= 1
            if (
                b - a < 4 or top - bottom <= 5
                or a not in rows.get(bottom, ()) or run(bottom, a) != (a, b)
                or any(length(r, x) > 1 for r in (top - 1, bottom + 1) for x in (left, right))
            ):
                continue
            for r, side in ((top, top - 1), (bottom, bottom + 1)):
                for x in range(a, b + 1, 2):
                    moved[r][x] = [x + 1] if x < b else []
                moved[side][left], moved[side][right] = [left + 1], [right - 1]

    dots = []
    for r, row in moved.items():
        # Undo the moves that make separate strokes touch (the two peaks of ㅆ).
        while True:
            xs = sorted((x, source) for source, new in row.items() for x in new)
            back = {
                source
                for (x, p), (y, q) in zip(xs, xs[1:])
                if y - x < 2 or (y - x == 2 and q - p > 2)
                for source in (p, q) if row[source] != [source]
            }
            if not back:
                break
            for source in back:
                row[source] = [source]
        dots += [(x, r) for x, _ in xs]
    return dots


def read_hangul():
    """The dots of every Hangul letter, by code point."""
    font = TTFont(MONA)
    glyphset, cmap = font.getGlyphSet(), font.getBestCmap()
    return {
        cp: soften(
            read_pixels(glyphset, cmap[cp]),
            hanging=cp in SYLLABLES and (cp - SYLLABLES[0]) // 28 % 21 in range(13, 18),
            twin=cp in SYLLABLES and (cp - SYLLABLES[0]) // 588 in (10, 13),
        )
        for cp in (*JAMO, *SYLLABLES)
    }


def build(group, style, hangul):
    """Add the Hangul to one font and save it as TTF, WOFF2 and OTF."""
    font = TTFont(SOURCES / f"DotMatrix{group}-{style}.ttf")
    glyf, hmtx, order = font["glyf"], font["hmtx"].metrics, font.getGlyphOrder()
    cell = hmtx["A"][0]
    # Bold strikes again half a row lower, like the original.
    strikes = [0, -ROW // 2] if "Bold" in style else [0]
    rng = random.Random(1)

    added = {}
    for cp, dots in hangul.items():
        comps = []
        for column, row in dots:
            row += SHIFT
            # Italic leans half a column every two rows, like the original l.
            lean = row // 2 - 1 if "Italic" in style else 0
            for strike in strikes:
                jx, jy = (max(-25, min(25, rng.gauss(0, sd))) for sd in JITTER)
                x = (2 * MARGIN + column + 1 + lean) * cell / 12
                comps.append(("_", round(x + jx), round(row * ROW + ROW / 2 + strike + jy)))
        name = f"uni{cp:04X}"
        glyph = composite(comps)
        order.append(name)
        glyf.glyphs[name] = glyph
        glyph.recalcBounds(glyf)
        hmtx[name] = (2 * cell, glyph.xMin)
        added[cp] = name

    font.setGlyphOrder(order)
    glyf.glyphOrder = order
    for table in font["cmap"].tables:
        if table.isUnicode() and table.format in (4, 12):
            table.cmap.update(added)

    os2 = font["OS/2"]
    os2.ulUnicodeRange2 |= 1 << (52 - 32) | 1 << (56 - 32)  # compatibility jamo, syllables
    os2.ulCodePageRange1 |= 1 << 19  # code page 949
    add_hangul_script(font)
    rename(font, group, style)

    name = f"{FAMILY}{group}-{style}"
    for folder in ("ttf", "otf", "webfonts"):
        (OUT / folder).mkdir(parents=True, exist_ok=True)
    font.save(OUT / "ttf" / f"{name}.ttf")
    font.flavor = "woff2"
    font.save(OUT / "webfonts" / f"{name}.woff2")
    font.flavor = None
    to_otf(font)
    font.save(OUT / "otf" / f"{name}.otf")
    return f"{name}: +{len(added)}"


def main():
    hangul = read_hangul()
    with ProcessPoolExecutor() as pool:
        for job in [pool.submit(build, g, s, hangul) for g in GROUPS for s in STYLES]:
            print(job.result(), flush=True)


if __name__ == "__main__":
    main()
