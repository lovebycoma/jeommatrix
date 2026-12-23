> [!WARNING]
> JeomMatrix is a personal vibe-coded project.

<div align="center">

[한국어](README.md) | **English**

# JeomMatrix

Isn't this how Hangul would look, printed on a dot matrix printer?

<img src="images/title.avif" alt="JeomMatrix and its Korean name, 점매트릭스, glowing on a dark screen" width="100%">

</div>

&nbsp;

**JeomMatrix** adds Hangul to [DotMatrix](https://github.com/Gissio/font_DotMatrix), a programming font drawn on the grid of the 9-pin print head of the Epson FX-80. The Hangul comes from the pixel font [Mona](https://github.com/MonadABXY/mona-font): each of its pixels becomes one DotMatrix dot, so Korean and English look as if they came out of the same printer. *Jeom* (점) is Korean for dot.

Only Hangul is added. Every other character is DotMatrix as it was, down to the last dot.

## Contents

- [Highlights](#highlights)
- [What to expect](#what-to-expect)
- [Setting up](#setting-up)
- [The fonts](#the-fonts)
- [Features](#features)
- [How the Hangul is made](#how-the-hangul-is-made)
- [Build](#build)
- [Credits](#credits)
- [License](#license)

## Highlights

<img src="images/nostalgia.avif" alt="Korean text printed on paper: I have never even used a dot matrix printer, so why does it feel nostalgic?" width="100%">

<img src="images/bankbook.avif" alt="A Korean bankbook, with Hangul and numbers in straight columns" width="100%">

<img src="images/code.avif" alt="Code with Hangul names, where the ligatures still join" width="100%">

- **The columns line up.** A Hangul syllable is exactly two Latin cells wide, so tables, comments and terminal programs stay in their columns.
- **The same dots.** Hangul is struck with the same dot, on the same grid and with the same wobble as the Latin letters.
- **Diagonals like the printer's.** The strokes of ㅅ, ㅈ and ㄱ step by half a dot, the way DotMatrix draws A and V, instead of the stairs of a pixel font.
- **Ligatures next to Hangul.** Operators such as `=>` and `!==` still join when Hangul is right beside them, which many programs otherwise turn off.
- **Everything DotMatrix has.** The dotted zero, the italic, box drawing, Braille and Powerline symbols are all there. See the [DotMatrix README](https://github.com/Gissio/font_DotMatrix#readme).

## What to expect

Most Hangul is drawn in 9 × 9 dots. That is little room for a syllable with many strokes, so ones such as 활, 렬 and 를 look dense, more so in Bold and at small sizes. If they are hard to read, try making the text a little larger.

- 21 pairs of rare syllables, such as 롲 and 롳, look exactly the same. None of them is among the 2,350 syllables of KS X 1001, the ones in everyday use.
- Hanja, kana and fullwidth punctuation are not included. Your system fills them in from another font.
- Hangul is nine rows high and the capitals are seven, so it stands one row above and one below them.
- JeomMatrix has the standard width of DotMatrix only. The condensed and expanded widths and DotMatrix Sans are not included.

If a syllable looks wrong, please [open an issue](https://github.com/lovebycoma/jeommatrix/issues) with the syllable and the style. The shapes come from rules, so fixing one usually fixes many like it.

## Setting up

Download `JeomMatrix.zip` from [Releases](https://github.com/lovebycoma/jeommatrix/releases). It holds `ttf` (TrueType outlines) and `otf` (CFF outlines) for desktop applications, and `webfonts` (`.woff2` and CSS) for the web. The TTF and OTF fonts look the same and share their names, so **install only one of the two**. If you are not sure, take `ttf`.

Then pick **JeomMatrix** in the font settings of your application. The ligatures are on by default. If you do not want them, turn them off there.

| Application | Ligatures off |
| --- | --- |
| VS Code | `"editor.fontLigatures": false` |
| kitty | `disable_ligatures always` |
| Ghostty | `font-feature = -calt, -liga` |
| CSS | `font-variant-ligatures: none` |

In other applications where you name OpenType features yourself, turn off **both** `calt` and `liga`: the ligatures next to Hangul use `liga`.

On the web, upload the `webfonts` folder and link its CSS. The dynamic subset splits the fonts into small files, and the browser loads only those with characters of the page. For the whole fonts, use `jeommatrix.css`.

```html
<link rel="stylesheet" href="webfonts/jeommatrix-dynamic-subset.css">
```

The line height of the fonts is 12 rows, about 1.2 em. If Korean text feels tight, try 1.4.

## The fonts

There are four: Regular, Bold, Italic and Bold Italic.

| | Latin | Hangul |
| --- | --- | --- |
| Cell | 6 dots (0.6 em) | 12 dots, two Latin cells |
| Drawn width | usually 5 dots | mostly 8 or 9 dots |
| Height | capitals 7 rows | 9 rows |

**Bold** is the printer's double strike: the second strike is half a row lower. **Italic** slants by half a dot every two rows, for Hangul as for the Latin letters.

## Features

- **16,140 characters**: the 4,917 of DotMatrix, all 11,172 modern Hangul syllables, and 51 compatibility jamo (ㄱ to ㅣ).
- **Programming ligatures**: `->`, `=>`, `!=`, `===`, `<=`, `::`, `|>` and more. Each glyph stays in its cells. The `calt` and `liga` features turn them on and off.
- **Slashed zero**: the zero is dotted; the `zero` feature slashes it.
- **Small caps**: the `smcp` and `c2sc` features, for Latin and Cyrillic.
- **Dot jitter**: Hangul dots wobble as much as the measured dots of DotMatrix.

## How the Hangul is made

1. **Pixels to dots.** Every pixel of a Mona S 10 syllable becomes one DotMatrix dot, centered in two Latin cells and on the height of the capitals.
2. **Half-dot diagonals.** A pixel font draws a diagonal as stairs, two rows down and one dot across. JeomMatrix moves the dots in between by half a dot, and splits the top of ㅅ in two like the top of the DotMatrix A.
3. **Strokes kept apart.** Vowel stems stay straight, and strokes that were apart in Mona are never moved close enough to touch.

```
Mona S 10     JeomMatrix    DotMatrix A

....O....     ....O....     ...O.O...
....O....     ...O.O...     ..O...O..
..O...O..     ..O...O..     .O.....O.
..O...O..     .O.....O.     O.......O
O.......O     O.......O     O.O.O.O.O
O.......O     O.......O     O.......O
```

Pretendard, larger and smaller sizes of Mona, and Galmuri were tried on the way. Mona S 10 was the best balance of size and legibility.

## Build

You need Python 3.10 or later.

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python scripts/build.py
.venv/bin/python scripts/webfonts.py
.venv/bin/python scripts/check.py
```

## Credits

- **[Stefan Schmidt](https://www.stefanschmidtart.com/)** drew DotMatrix, the original font.
- **[Monad ABXY](https://monadabxy.com)** drew Mona, the source of the Hangul.

JeomMatrix would not exist without these two fonts. Thank you for drawing them so beautifully, and for leaving them open for anyone to build on.

JeomMatrix is a separate project, not affiliated with the makers of DotMatrix or Mona.

## License

This project is licensed under the **SIL Open Font License, Version 1.1**, like DotMatrix and Mona. See [OFL.txt](OFL.txt) for the full text, and [openfontlicense.org](https://openfontlicense.org) for the FAQ.
