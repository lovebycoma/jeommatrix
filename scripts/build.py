#!/usr/bin/env python3
"""DotMatrix Mono/Code 에 한글을 더해 JeomMatrix Mono/Code 를 만든다.

    .venv/bin/python scripts/build.py

DotMatrix 의 글리프는 하나도 고치지 않는다. 한글은 10px 픽셀 폰트인 모나S 10 의 픽셀 하나를
DotMatrix 의 점 하나로 옮겨 영문 두 칸(12점) 가운데에 놓는다. 픽셀 폰트의 계단진 대각선은
DotMatrix 의 A, V 처럼 반칸씩 내려가게 다듬는다.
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

ROW = 204  # DotMatrix 의 줄 간격 (폰트 단위). 0 번 줄은 baseline 바로 위이다
PIXEL = 100  # 모나의 픽셀 크기 (폰트 단위)
# 모나의 한글은 0..8 번 줄이다. 한 줄 내리면 대문자(0..6)와 가운데가 맞는다
SHIFT = -1
MARGIN = 1  # 한글 왼쪽의 빈 점. 9점 폭의 한글이 11점(영문 5+1+5)의 가운데에 온다
JITTER = (6, 10)  # 점 흔들림의 표준편차 (가로, 세로). DotMatrix 의 점을 잰 값이다. (0, 0) 이면 끈다

SYLLABLES = range(0xAC00, 0xD7A4)
JAMO = range(0x3131, 0x3164)

class FastBrotli:
    """품질 11 은 이 폰트에서 하나에 8분 넘게 걸린다. 10 은 몇 초이고 5% 클 뿐이다."""

    MODE_FONT = brotli.MODE_FONT
    Decompressor = brotli.Decompressor

    @staticmethod
    def compress(data, mode):
        return brotli.compress(data, mode=mode, quality=10)


woff2.brotli = FastBrotli


def _fast_encode_components(self, glyph, _original=woff2.WOFF2GlyfTable._encodeComponents):
    # fontTools 는 bytes 를 매번 이어 붙여 컴포넌트 수의 제곱으로 느리다
    if isinstance(self.compositeStream, bytes):
        self.compositeStream = bytearray(self.compositeStream)
    _original(self, glyph)


woff2.WOFF2GlyfTable._encodeComponents = _fast_encode_components


def composite(components):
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
    """한글 옆의 기호도 합자가 되게 한다.

    HarfBuzz 는 한글 스크립트에서 calt 를 끈다 ("값 => 값" 의 => 도 한글로 묶인다).
    hang 스크립트를 만들어 같은 룩업을 liga 로 연결한다.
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
    """TTF 를 OTF(CFF) 로 바꾼다. 점의 곡선은 서브루틴 하나에 두고 글리프는 위치만 옮겨 가며 부른다."""
    glyf, hmtx, order = font["glyf"], font["hmtx"].metrics, font.getGlyphOrder()
    pen = T2CharStringPen(None, None, roundTolerance=0)
    glyf["_"].draw(ReverseContourPen(pen), glyf)  # CFF 는 바깥 윤곽의 방향이 TrueType 과 반대이다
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
        x, y = -x0, -y0  # 점의 곡선은 시작한 자리로 돌아온다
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
    font.recalcBBoxes = False  # TTF 를 저장할 때 이미 계산했다


def rename(font, group, style):
    """이름, 저작권, 만든 사람, 버전을 적는다. 원본의 저작권과 디자이너는 남긴다."""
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
    font["OS/2"].achVendID = "NONE"  # B2UF 는 원본 제작자의 것이다


def read_pixels(glyphset, name):
    """픽셀 폰트 글리프를 (열, 줄) 목록으로 읽는다."""
    pen = RecordingPen()
    glyphset[name].draw(pen)
    walls = []  # 세로 변: (x, 아래, 위, 방향)
    for op, points in pen.value:
        if op == "moveTo":
            start = last = points[0]
            continue
        x, y = points[0] if op == "lineTo" else start
        if x == last[0] and y != last[1]:
            walls.append((x, min(y, last[1]), max(y, last[1]), 1 if y > last[1] else -1))
        elif x != last[0] and y != last[1]:
            raise ValueError(f"{name}: 픽셀 글리프가 아니다")
        last = x, y
    if not walls:
        return []
    columns = range(min(w[0] for w in walls) // PIXEL, max(w[0] for w in walls) // PIXEL)
    rows = range(min(w[1] for w in walls) // PIXEL, max(w[2] for w in walls) // PIXEL)
    return [
        (c, r) for r in rows for c in columns
        if sum(d for x, lo, hi, d in walls if x > c * PIXEL and lo <= r * PIXEL < hi)
    ]


def soften(pixels, hanging=False):
    """(열, 줄) 픽셀을 (반칸, 줄) 점으로 바꾸면서 대각선과 큰 ㅇ 을 DotMatrix 처럼 다듬는다.

    hanging: 모음이 ㅜ ㅝ ㅞ ㅟ ㅠ 이다 (기둥이 아래로 내려온다)
    """
    rows = {}
    for c, r in pixels:
        rows.setdefault(r, set()).add(2 * c)

    def run(r, x):
        """x 가 든 가로획의 양 끝"""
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
        """모음 기둥인가: 오른쪽의 긴 세로획, 또는 ㅜ 계열의 가로획에 달린 세로획"""
        column = [r]
        while x in rows.get(column[-1] + 1, ()):
            column.append(column[-1] + 1)
        return x >= 10 and len(column) >= 4 or (
            hanging and any(q <= 5 and length(q, x) >= 5 for q in column)
        )

    # 대각선: 대각선 아래로 이어지는 외점은 그 중간으로 옮긴다. 양쪽으로 이어지는 꼭대기는 둘로 가른다
    for r, xs in rows.items():
        below, under, above = (rows.get(r + n, set()) for n in (-1, -2, 1))
        targets = {}
        for x in xs:
            if x in below or length(r, x) > 1:
                continue
            t = [x + d for d in (-2, 2) if x + d in below and length(r - 1, x + d) <= 2]
            # 다른 자모의 꼭대기(아래에서 양쪽으로 갈라지는 점)로는 이어지지 않는다
            t = [y for y in t if y in under or not {y - 2, y + 2} <= under]
            # 모음 기둥은 받침이 닿아도 휘지 않는다. 받침 ㅅ 의 꼭대기(2번 줄)를 겸할 때만 가른다
            if t and (len(t) == 2 and r <= 2 or not stem(r, x)):
                targets[x] = t
        # 옆 획이 이어지는 점은 이 획의 것이 아니다 (ㄲ 의 두 획)
        taken = {t[0] for t in targets.values() if len(t) == 1}
        for x, t in targets.items():
            if len(t) == 2 and len(taken & set(t)) == 1:
                t = [y for y in t if y not in taken]
            moved[r][x] = [(x + y) // 2 for y in t]
        # ㅅ 의 두 다리는 함께 움직인다
        for x in xs:
            if x + 2 in above and x + 4 in xs and length(r + 1, x + 2) == 1:
                legs = x, x + 4
                if any(moved[r][leg] == [leg] for leg in legs):
                    for leg in legs:
                        moved[r][leg] = [leg]

    # 큰 ㅇ: 숫자 0 처럼 모서리를 둥글린다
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
        # 떨어져 있던 두 획이 맞닿게 되면 제자리로 돌린다 (ㅆ 의 두 꼭대기)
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
    font = TTFont(MONA)
    glyphset, cmap = font.getGlyphSet(), font.getBestCmap()
    return {
        cp: soften(
            read_pixels(glyphset, cmap[cp]),
            hanging=cp in SYLLABLES and (cp - SYLLABLES[0]) // 28 % 21 in range(13, 18),
        )
        for cp in (*JAMO, *SYLLABLES)
    }


def build(group, style, hangul):
    font = TTFont(SOURCES / f"DotMatrix{group}-{style}.ttf")
    glyf, hmtx, order = font["glyf"], font["hmtx"].metrics, font.getGlyphOrder()
    cell = hmtx["A"][0]
    # Bold 는 원본과 똑같이 반 줄 아래에 한 번 더 찍는다
    strikes = [0, -ROW // 2] if "Bold" in style else [0]
    rng = random.Random(1)

    added = {}
    for cp, dots in hangul.items():
        comps = []
        for column, row in dots:
            row += SHIFT
            # Italic 은 원본의 l 과 똑같이 두 줄마다 반칸씩 민다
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
    # 한글 호환 자모, 음절
    os2.ulUnicodeRange2 |= 1 << (52 - 32) | 1 << (56 - 32)
    os2.ulCodePageRange1 |= 1 << 19  # 949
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
