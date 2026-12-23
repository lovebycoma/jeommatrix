+++
title = "JeomMatrix: a dot matrix coding font with Hangul"
description = "JeomMatrix is a coding font with the letters of a dot matrix printer: DotMatrix plus all 11,172 Hangul syllables, two Latin cells wide, with ligatures, italics and web fonts."
template = "home.html"

[extra]
lang = "en"
tagline = "Isn’t this how Hangul would look, printed on a dot matrix printer?"
intro = "Why does a dot matrix printer feel nostalgic, even if you have never used one? JeomMatrix brings that feeling to Hangul, the Korean script. It is made dot by dot, like the letters on old receipts and bankbooks."
download = "Download"
source = "GitHub"

[extra.ui]
skip = "Skip to content"
languages = "Language"
dark = "Dark mode"
scene = "WebGL view"
unaffiliated = "A separate project, not affiliated with the makers of DotMatrix or Mona."

[extra.editor]
title = "Try it"
label = "Type something here"
tools = "Text style"
bold = "Bold"
italic = "Italic"
ligatures = "Ligatures"
zero = "Slashed 0"
reset = "Start over"
sample = """
The quick brown fox 0123
다람쥐 헌 쳇바퀴에 타고파.
const dot = (값) => 값 !== null;"""

[extra.styles]
title = "Four styles"
sample = "Dot by 점"

[extra.faq]
title = "Questions"

[[extra.faq.items]]
question = "Is it free, also for commercial use?"
answer = "Yes. It is licensed under the SIL Open Font License 1.1, so people and companies can use it for free in documents, websites, apps, print and video. The font files may not be sold by themselves."

[[extra.faq.items]]
question = "Can I turn the ligatures off?"
answer = "Yes. The ligatures, which draw operators such as => and !== as one sign, are on by default. “Turn off the ligatures” above shows the settings."

[[extra.faq.items]]
question = "Should I install the TTF or the OTF fonts?"
answer = "They look the same and share their names, so install only one. If you are not sure, take TTF."

[[extra.faq.items]]
question = "Do Korean and English line up in tables and code?"
answer = "Yes. A Hangul syllable is exactly two Latin cells wide."

[[extra.faq.items]]
question = "Does it have Chinese or Japanese characters?"
answer = "No. Hanja and kana are shown in another font of your system. Latin, Greek, Cyrillic, Armenian and Hebrew are included."

[[extra.faq.items]]
question = "Why do some syllables look dense?"
answer = "Most Hangul is drawn in 9 × 9 dots. Syllables with many strokes, such as 활, 렬 and 를, are easier to read at a larger size."
+++

## Highlights {#highlights}

- **The columns line up.** A Hangul syllable is exactly two Latin cells wide, so tables, comments and terminals stay in their columns.
- **The same dots.** Hangul is struck with the same dot, on the same grid and with the same wobble as the Latin letters.
- **Diagonals like the printer’s.** The strokes of ㅅ, ㅈ and ㄱ step by half a dot, the way DotMatrix draws A and V.
- **Ligatures next to Hangul.** `=>` and `!==` still join when Hangul is right beside them. You can also turn them off.
- **The original is untouched.** Only Hangul is added. Every other character is DotMatrix, down to the last dot.

## In numbers {#numbers}

| Item | Value |
| --- | --- |
| Characters | 16,140 |
| Hangul syllables | 11,172 |
| Compatibility jamo | 51 |
| Styles | Regular, Bold, Italic, Bold Italic |
| Latin cell | 6 dots (0.6 em) |
| Hangul cell | 12 dots, two Latin cells |
| Line height | 12 rows (1.2 em) |
| Formats | TTF, OTF, WOFF2 |

## How the Hangul is made {#making}

1. **Pixels to dots.** Each pixel of the pixel font Mona S 10 becomes one DotMatrix dot.
2. **Half-dot diagonals.** Dots that would make stairs move by half a dot, and the top of ㅅ splits in two like the top of A.
3. **Strokes kept apart.** Vowel stems stay straight, and strokes that were apart never touch.

{{ <strokes before="ㅅ in Mona S 10" after="ㅅ in JeomMatrix" latin="A in DotMatrix" /> }}

## What to expect {#limits}

- Syllables with many strokes look dense, more so in Bold and at small sizes.
- A few rare syllables look the same as each other: 21 pairs, none of them among the 2,350 syllables of everyday Korean.
- Hanja, kana and fullwidth punctuation are not included.

## Install {#install}

Download `JeomMatrix.zip` from [GitHub Releases](https://github.com/lovebycoma/jeommatrix/releases/latest), unzip it, and install the four fonts in the `ttf` folder. Then pick `JeomMatrix` in the font settings of your editor or terminal.

## Turn off the ligatures {#ligatures}

The ligatures are on by default. To turn them off, use the setting of your application.

- **VS Code:** `"editor.fontLigatures": false`
- **kitty:** `disable_ligatures always`
- **Ghostty:** `font-feature = -calt, -liga`
- **CSS:** `font-variant-ligatures: none`

Elsewhere, turn off both of the OpenType features `calt` and `liga`.

## Use it on the web {#web}

Put the `webfonts` folder of the same zip on your server and link the CSS. The dynamic subset stays light: a page loads only the files of the characters it shows.

```html
<link rel="stylesheet" href="webfonts/jeommatrix-dynamic-subset.css">
```

```css
code {
  font-family: "JeomMatrix", monospace;
}
```

## Credits {#credits}

- [Stefan Schmidt](https://www.stefanschmidtart.com/) drew [DotMatrix](https://github.com/Gissio/font_DotMatrix), the original font.
- [Monad ABXY](https://monadabxy.com) drew [Mona](https://github.com/MonadABXY/mona-font), the source of the Hangul.

JeomMatrix would not exist without these two fonts. Thank you for drawing them so beautifully, and for leaving them open for anyone to build on.
