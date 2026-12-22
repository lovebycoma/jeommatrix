> [!WARNING]
> JeomMatrix is a personal vibe-coded project, and updates may stop at any time. [Sponsoring](https://litt.ly/itsinhachae) helps keep it going and growing.

<div align="center">

**English** | [한국어](README.ko.md) | [日本語](README.ja.md)

# JeomMatrix

DotMatrix, with Hangul struck dot by dot.

</div>

&nbsp;

**JeomMatrix** adds Hangul to [DotMatrix](https://github.com/Gissio/font_DotMatrix), a programming font drawn on the grid of the 9-pin print head of the Epson FX-80. The Hangul comes from the pixel font [Mona](https://github.com/MonadABXY/mona-font): each of its pixels becomes one DotMatrix dot, so Korean and English look as if they came out of the same printer. *Jeom* (점) is Korean for dot.

| Family | What it is for | Example |
| --- | --- | --- |
| **JeomMatrix Mono** | Terminals, and code without ligatures. | `안녕하세요, Hello 0123` |
| **JeomMatrix Code** | Code with programming ligatures. | `(값) => 값 !== null` |

Only Hangul is added. Every other character is DotMatrix as it was, down to the last dot.

## Contents

- [Why JeomMatrix for code](#why-jeommatrix-for-code)
- [What to expect](#what-to-expect)
- [Setting up](#setting-up)
- [The fonts](#the-fonts)
- [Features](#features)
- [How the Hangul is made](#how-the-hangul-is-made)
- [Build](#build)
- [Designers](#designers)
- [License](#license)

## Why JeomMatrix for code

- **The columns line up.** A Hangul syllable is exactly two Latin cells wide, so tables, comments and terminal programs stay in their columns.
- **The same dots.** Hangul is struck with the same dot, on the same grid and with the same wobble as the Latin letters.
- **Diagonals like the printer's.** The strokes of ㅅ, ㅈ and ㄱ step by half a dot, the way DotMatrix draws A and V, instead of the stairs of a pixel font.
- **Ligatures next to Hangul.** Operators such as `=>` and `!==` still join when Hangul is right beside them, which many programs otherwise turn off.
- **Everything DotMatrix has.** The dotted zero, the italic, box drawing, Braille and Powerline symbols are all there. See the [DotMatrix README](https://github.com/Gissio/font_DotMatrix#readme).

## What to expect

Some honest notes before you install it.

Most Hangul is drawn in 9 × 9 dots. That is little room for a syllable with many strokes, so ones such as 활, 렬 and 를 look dense, more so in Bold and at small sizes. If they are hard to read, make the text a little larger first.

- 21 pairs of rare syllables, such as 롲 and 롳, look exactly the same. None of them is among the 2,350 syllables of KS X 1001, the ones in everyday use.
- Hanja, kana and fullwidth punctuation are not included. Your system fills them in from another font.
- Hangul is nine rows high and the capitals are seven, so it stands one row above and one below them.
- JeomMatrix has the standard width of DotMatrix only. The condensed and expanded widths and DotMatrix Sans are not included.

If a syllable looks wrong, please [open an issue](https://github.com/lovebycoma/jeommatrix/issues) with the syllable and the style. The shapes come from rules, so fixing one usually fixes many like it.

## Setting up

Download `JeomMatrix.zip` from [Releases](https://github.com/lovebycoma/jeommatrix/releases). It holds `ttf` (TrueType outlines) and `otf` (CFF outlines) for desktop applications, and `webfonts` (`.woff2`) for the web. The TTF and OTF fonts look the same and share their names, so **install only one of the two**. If you are not sure, take `ttf`.

Then pick **JeomMatrix Code** for ligatures, or **JeomMatrix Mono** for none.

**VS Code** (`settings.json`). VS Code turns ligatures off unless you turn them on:

```json
{
  "editor.fontFamily": "'JeomMatrix Code', monospace",
  "editor.fontLigatures": true,
  "terminal.integrated.fontFamily": "JeomMatrix Mono"
}
```

**JetBrains IDEs**: Settings → Editor → Font: choose JeomMatrix Code and check *Enable ligatures*.

**Terminals**:

| Terminal | Setting |
| --- | --- |
| Windows Terminal | `"font": { "face": "JeomMatrix Mono" }` in the profile |
| Kitty | `font_family JeomMatrix Mono` |
| Alacritty | `normal = { family = "JeomMatrix Mono" }` under `[font]` |
| WezTerm | `config.font = wezterm.font("JeomMatrix Code")` |
| Ghostty | `font-family = JeomMatrix Code` |

**The web**: each style is a font of its own:

```css
@font-face {
  font-family: "JeomMatrix Code";
  src: url("fonts/webfonts/JeomMatrixCode-Regular.woff2") format("woff2");
}

code {
  font-family: "JeomMatrix Code", monospace;
  line-height: normal;
}
```

The line height of the fonts is 12 rows, about 1.2 em. If Korean text feels tight, try 1.4.

## The fonts

Both families come in Regular, Bold, Italic and Bold Italic: 8 fonts in all.

| | Latin | Hangul |
| --- | --- | --- |
| Cell | 6 dots (0.6 em) | 12 dots, two Latin cells |
| Drawn width | usually 5 dots | mostly 8 or 9 dots |
| Height | capitals 7 rows | 9 rows |

**Bold** is the printer's double strike: the second strike is half a row lower. **Italic** slants by half a dot every two rows, for Hangul as for the Latin letters.

## Features

- **16,140 characters**: the 4,917 of DotMatrix, all 11,172 modern Hangul syllables, and 51 compatibility jamo (ㄱ to ㅣ).
- **Programming ligatures** (JeomMatrix Code): `->`, `=>`, `!=`, `===`, `<=`, `::`, `|>` and more. Each glyph stays in its cells.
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

Pretendard, larger and smaller sizes of Mona, and [Galmuri](https://github.com/quiple/galmuri) were tried on the way. Mona S 10 was the best balance of size and legibility.

## Build

To build the fonts from source, you need Python 3.10+:

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python scripts/build.py
.venv/bin/python scripts/check.py
```

It takes about half a minute, and the fonts are placed in `fonts/`. `check.py` makes sure that no DotMatrix glyph has changed and that the three formats match. Open `test.html` in a browser to type with the fonts you built.

## Designers

- **[Stefan Schmidt](https://www.stefanschmidtart.com/)** drew DotMatrix, the original font.
- **[Monad ABXY](https://monadabxy.com)** drew Mona, the source of the Hangul.
- **Inha Chae** adapted the Hangul to the dots of DotMatrix.

JeomMatrix is not affiliated with the makers of DotMatrix or Mona. Please report problems with the Hangul here, not to them.

## License

This project is licensed under the **SIL Open Font License, Version 1.1**, like DotMatrix and Mona. See [OFL.txt](OFL.txt) for the full text, and [openfontlicense.org](https://openfontlicense.org) for the FAQ.
