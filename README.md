> [!WARNING]
> 본 프로젝트는 개인이 만든 바이브 코딩 프로젝트입니다.

<div align="center">

**한국어** | [English](README.en.md)

<img src="images/title.avif" alt="어두운 화면에 JeomMatrix로 쓴 JeomMatrix, 점매트릭스" width="100%">

&nbsp;

# JeomMatrix

한글을 도트 매트릭스 프린터로 프린트하면 이런 느낌 아닐까?

</div>

&nbsp;

**JeomMatrix**는 [DotMatrix](https://github.com/Gissio/font_DotMatrix)에 한글을 더한 폰트입니다. DotMatrix는 도트 매트릭스 프린터 Epson FX-80의 9핀 헤드 격자에 맞춰 그린 코딩 폰트입니다. 한글은 픽셀 폰트 [모나](https://github.com/MonadABXY/mona-font)에서 가져와 픽셀 하나를 DotMatrix의 점 하나로 옮겼습니다. 그래서 한글과 영문이 같은 프린터에서 나온 것처럼 보입니다. 이름의 Jeom은 '점'입니다.

더한 것은 한글뿐입니다. 나머지 글자는 점 하나까지 DotMatrix 그대로입니다.

## 목차

- [특징](#특징)
- [미리 알아 둘 것](#미리-알아-둘-것)
- [설치와 설정](#설치와-설정)
- [폰트 구성](#폰트-구성)
- [기능](#기능)
- [한글을 만든 방법](#한글을-만든-방법)
- [직접 빌드하기](#직접-빌드하기)
- [크레딧](#크레딧)
- [라이선스](#라이선스)

## 특징

<img src="images/nostalgia.avif" alt="종이에 인쇄한 글: Dot Matrix Printer 써 본 적도 없는데 향수가 느껴지는 이유는 뭘까?" width="100%">

<img src="images/bankbook.avif" alt="영문과 한글의 줄이 맞는 통장 거래 내역" width="100%">

<img src="images/code.avif" alt="한글 옆에서도 합자가 이어지는 코드" width="100%">

- **줄이 맞습니다.** 한글 한 글자가 정확히 영문 두 칸이라 표, 주석, 터미널 프로그램의 줄이 어긋나지 않습니다.
- **점이 같습니다.** 한글도 영문과 같은 점을 같은 격자에, 같은 정도로 흔들리게 찍었습니다.
- **대각선이 프린터답습니다.** ㅅ, ㅈ, ㄱ의 획은 픽셀 폰트처럼 계단이 지지 않고, DotMatrix의 A와 V처럼 반 점씩 내려갑니다.
- **한글 옆에서도 합자가 됩니다.** 많은 프로그램이 한글 옆에서는 합자를 끄지만, `=>`나 `!==`는 한글과 붙어 있어도 이어집니다.
- **DotMatrix의 기능을 그대로 씁니다.** 점 찍힌 0, 이탤릭, 상자 그리기 문자, 점자, Powerline 기호가 모두 들어 있습니다. 자세한 내용은 [DotMatrix README](https://github.com/Gissio/font_DotMatrix#readme)에 있습니다.

## 미리 알아 둘 것

한글은 대부분 가로세로 9점 안에 그립니다. 획이 많은 글자에는 좁은 공간이라 활, 렬, 를 같은 글자는 빽빽해 보입니다. Bold나 작은 크기에서는 더 그렇습니다. 읽기 어려우면 글자 크기를 조금 키워 보세요.

- 롲과 롳처럼 드문 글자 21쌍은 똑같이 보입니다. 일상에서 쓰는 KS X 1001 완성형 2,350자 안에는 이런 글자가 없습니다.
- 한자, 가나, 전각 문장부호는 없습니다. 이런 글자는 시스템의 다른 폰트로 표시됩니다.
- 한글은 9줄, 영문 대문자는 7줄 높이입니다. 한글이 위아래로 한 줄씩 더 큽니다.
- DotMatrix의 기본 폭만 있습니다. 좁거나 넓은 폭과 DotMatrix Sans는 없습니다.

이상하게 보이는 글자가 있으면 글자와 스타일을 적어 [이슈](https://github.com/lovebycoma/jeommatrix/issues)로 알려 주세요. 글자 모양을 규칙으로 다듬기 때문에, 하나를 고치면 비슷한 글자가 함께 고쳐지는 경우가 많습니다.

## 설치와 설정

[Releases](https://github.com/lovebycoma/jeommatrix/releases)에서 `JeomMatrix.zip`을 받으세요. 데스크톱용 `ttf`(TrueType)와 `otf`(CFF), 웹용 `webfonts`(`.woff2`, CSS)가 들어 있습니다. TTF와 OTF는 모양과 이름이 같으니 **둘 중 하나만 설치하세요.** 잘 모르겠으면 `ttf`를 고르면 됩니다.

프로그램의 글꼴 설정에서 **JeomMatrix**를 고르세요. 합자는 기본으로 켜져 있고, 원하지 않으면 프로그램에서 끌 수 있습니다.

| 프로그램 | 합자 끄기 |
| --- | --- |
| VS Code | `"editor.fontLigatures": false` |
| kitty | `disable_ligatures always` |
| Ghostty | `font-feature = -calt, -liga` |
| CSS | `font-variant-ligatures: none` |

오픈타입 기능을 직접 적는 다른 프로그램에서는 `calt`와 `liga`를 **둘 다** 끄세요. 한글 옆의 합자는 `liga`로 동작합니다.

웹에서는 `webfonts` 폴더를 서버에 올리고 CSS를 연결하세요. 다이나믹 서브셋은 폰트를 작은 파일로 나눠 두고 페이지에 나온 글자의 파일만 받습니다. 폰트를 통째로 받으려면 `jeommatrix.css`를 쓰세요.

```html
<link rel="stylesheet" href="webfonts/jeommatrix-dynamic-subset.css">
```

폰트의 줄 높이는 12줄, 약 1.2em입니다. 한글이 많은 글이 답답해 보이면 1.4 정도로 늘려 보세요.

## 폰트 구성

Regular, Bold, Italic, Bold Italic 네 가지입니다.

| | 영문 | 한글 |
| --- | --- | --- |
| 한 칸 | 6점 (0.6em) | 12점, 영문 두 칸 |
| 글자 폭 | 보통 5점 | 대부분 8~9점 |
| 높이 | 대문자 7줄 | 9줄 |

**Bold**는 프린터의 이중 인쇄처럼 반 줄 아래에 한 번 더 찍습니다. **Italic**은 한글도 영문처럼 두 줄마다 반 점씩 기울어집니다.

## 기능

- **16,140자**: DotMatrix의 4,917자에 현대 한글 음절 11,172자 전부와 호환 자모 51자(ㄱ~ㅣ)를 더했습니다.
- **프로그래밍 합자**: `->`, `=>`, `!=`, `===`, `<=`, `::`, `|>` 등을 이어 그립니다. 합자가 되어도 칸 수는 그대로이고, `calt`와 `liga` 기능으로 켜고 끕니다.
- **빗금 0**: 기본은 점 찍힌 0이고, `zero` 기능을 켜면 빗금 0이 됩니다.
- **작은 대문자**: `smcp`, `c2sc` 기능으로 쓰며 라틴 문자와 키릴 문자에 적용됩니다.
- **점 흔들림**: DotMatrix의 점이 흔들리는 정도를 재서 한글에도 똑같이 적용했습니다.

## 한글을 만든 방법

1. **픽셀을 점으로.** 모나S 10의 픽셀 하나를 DotMatrix의 점 하나로 옮기고, 영문 두 칸의 가운데와 대문자 높이의 가운데에 맞춥니다.
2. **대각선은 반 점씩.** 픽셀 폰트의 대각선은 두 줄 내려갈 때 한 점씩 꺾이는 계단입니다. 그 사이의 점을 반 점씩 옮기고, ㅅ의 꼭대기는 DotMatrix의 A처럼 둘로 가릅니다.
3. **획은 떨어진 채로.** 모음의 기둥은 곧게 두고, 모나에서 떨어져 있던 획은 서로 붙지 않게 합니다.

```
모나S 10      JeomMatrix    DotMatrix A

....O....     ....O....     ...O.O...
....O....     ...O.O...     ..O...O..
..O...O..     ..O...O..     .O.....O.
..O...O..     .O.....O.     O.......O
O.......O     O.......O     O.O.O.O.O
O.......O     O.......O     O.......O
```

만드는 동안 Pretendard, 모나의 다른 크기, 갈무리로도 시험해 보았고, 크기와 읽기 쉬움의 균형이 가장 좋은 모나S 10을 골랐습니다.

## 직접 빌드하기

Python 3.10 이상이 필요합니다.

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python scripts/build.py
.venv/bin/python scripts/webfonts.py
.venv/bin/python scripts/check.py
```

## 크레딧

- **[Stefan Schmidt](https://www.stefanschmidtart.com/)**: 원본 폰트 DotMatrix를 만들었습니다.
- **[Monad ABXY](https://monadabxy.com)**: 한글의 바탕이 된 모나를 만들었습니다.

두 폰트가 없었다면 JeomMatrix도 없었습니다. 멋진 글자를 만들고, 누구나 고쳐 쓸 수 있게 열어 주셔서 고맙습니다.

JeomMatrix는 DotMatrix나 모나의 제작자와 관계없는 별도 프로젝트입니다.

## 라이선스

DotMatrix, 모나와 마찬가지로 **SIL Open Font License 1.1**을 따릅니다. 전문은 [OFL.txt](OFL.txt)에, 자주 묻는 질문은 [openfontlicense.org](https://openfontlicense.org)에 있습니다.
