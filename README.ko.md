> [!WARNING]
> 본 프로젝트는 개인이 만든 바이브 코딩 프로젝트입니다. 업데이트가 중단될 위험이 있습니다. [후원](https://litt.ly/itsinhachae)을 해주시면 프로젝트 유지 및 발전에 큰 힘이 됩니다.

<div align="center">

[English](README.md) | **한국어** | [日本語](README.ja.md)

# JeomMatrix

한글도 한 점씩 찍은 DotMatrix

</div>

&nbsp;

**JeomMatrix**는 [DotMatrix](https://github.com/Gissio/font_DotMatrix)에 한글을 더한 폰트입니다. DotMatrix는 도트 프린터 Epson FX-80의 9핀 헤드 격자에 맞춰 그린 코딩 폰트입니다. 한글은 픽셀 폰트 [모나](https://github.com/MonadABXY/mona-font)에서 가져와 픽셀 하나를 DotMatrix의 점 하나로 옮겼습니다. 그래서 한글과 영문이 같은 프린터에서 나온 것처럼 보입니다. 이름의 Jeom은 '점'입니다.

| 폰트 | 쓰는 곳 | 예시 |
| --- | --- | --- |
| **JeomMatrix Mono** | 터미널, 합자 없는 코드 | `안녕하세요, Hello 0123` |
| **JeomMatrix Code** | 프로그래밍 합자를 쓰는 코드 | `(값) => 값 !== null` |

더한 것은 한글뿐입니다. 나머지 글자는 점 하나까지 DotMatrix 그대로입니다.

## 목차

- [코드에 JeomMatrix를 쓰는 이유](#코드에-jeommatrix를-쓰는-이유)
- [미리 알아 둘 것](#미리-알아-둘-것)
- [설치와 설정](#설치와-설정)
- [폰트 구성](#폰트-구성)
- [기능](#기능)
- [한글을 만든 방법](#한글을-만든-방법)
- [직접 빌드하기](#직접-빌드하기)
- [만든 사람](#만든-사람)
- [라이선스](#라이선스)

## 코드에 JeomMatrix를 쓰는 이유

- **줄이 맞습니다.** 한글 한 글자가 정확히 영문 두 칸이라 표, 주석, 터미널 프로그램의 줄이 어긋나지 않습니다.
- **점이 같습니다.** 한글도 영문과 같은 점을 같은 격자에, 같은 정도로 흔들리게 찍었습니다.
- **대각선이 프린터답습니다.** ㅅ, ㅈ, ㄱ의 획은 픽셀 폰트처럼 계단이 지지 않고, DotMatrix의 A와 V처럼 반 점씩 내려갑니다.
- **한글 옆에서도 합자가 됩니다.** 많은 프로그램이 한글 옆에서는 합자를 끄지만, `=>`나 `!==`는 한글과 붙어 있어도 이어집니다.
- **DotMatrix의 기능을 그대로 씁니다.** 점 찍힌 0, 이탤릭, 상자 그리기 문자, 점자, Powerline 기호가 모두 들어 있습니다. 자세한 내용은 [DotMatrix README](https://github.com/Gissio/font_DotMatrix#readme)에 있습니다.

## 미리 알아 둘 것

설치하기 전에 솔직하게 적어 둡니다.

한글은 대부분 가로세로 9점 안에 그립니다. 획이 많은 글자에는 좁은 공간이라 활, 렬, 를 같은 글자는 빽빽해 보입니다. Bold나 작은 크기에서는 더 그렇습니다. 읽기 어려우면 글자 크기를 조금 키워 보세요.

- 롲과 롳처럼 드문 글자 21쌍은 똑같이 보입니다. 일상에서 쓰는 KS X 1001 완성형 2,350자 안에는 이런 글자가 없습니다.
- 한자, 가나, 전각 문장부호는 없습니다. 이런 글자는 시스템의 다른 폰트로 표시됩니다.
- 한글은 9줄, 영문 대문자는 7줄 높이입니다. 한글이 위아래로 한 줄씩 더 큽니다.
- DotMatrix의 기본 폭만 있습니다. 좁거나 넓은 폭과 DotMatrix Sans는 없습니다.

이상하게 보이는 글자가 있으면 글자와 스타일을 적어 [이슈](https://github.com/lovebycoma/jeommatrix/issues)로 알려 주세요. 글자 모양을 규칙으로 다듬기 때문에, 하나를 고치면 비슷한 글자가 함께 고쳐지는 경우가 많습니다.

## 설치와 설정

[Releases](https://github.com/lovebycoma/jeommatrix/releases)에서 `JeomMatrix.zip`을 받으세요. 데스크톱용 `ttf`(TrueType)와 `otf`(CFF), 웹용 `webfonts`(`.woff2`)가 들어 있습니다. TTF와 OTF는 모양과 이름이 같으니 **둘 중 하나만 설치하세요.** 잘 모르겠으면 `ttf`를 고르면 됩니다.

그다음 합자를 쓰려면 **JeomMatrix Code**, 쓰지 않으려면 **JeomMatrix Mono**를 고르세요.

**VS Code** (`settings.json`). VS Code는 합자를 직접 켜야 합니다.

```json
{
  "editor.fontFamily": "'JeomMatrix Code', monospace",
  "editor.fontLigatures": true,
  "terminal.integrated.fontFamily": "JeomMatrix Mono"
}
```

**JetBrains IDE**: Settings → Editor → Font에서 JeomMatrix Code를 고르고 *Enable ligatures*를 켜세요.

**터미널**:

| 터미널 | 설정 |
| --- | --- |
| Windows Terminal | 프로필에 `"font": { "face": "JeomMatrix Mono" }` |
| Kitty | `font_family JeomMatrix Mono` |
| Alacritty | `[font]` 아래에 `normal = { family = "JeomMatrix Mono" }` |
| WezTerm | `config.font = wezterm.font("JeomMatrix Code")` |
| Ghostty | `font-family = JeomMatrix Code` |

**웹**: 스타일마다 파일이 따로 있습니다.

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

폰트의 줄 높이는 12줄, 약 1.2em입니다. 한글이 많은 글이 답답해 보이면 1.4 정도로 늘려 보세요.

## 폰트 구성

두 폰트 모두 Regular, Bold, Italic, Bold Italic이 있어 모두 8개입니다.

| | 영문 | 한글 |
| --- | --- | --- |
| 한 칸 | 6점 (0.6em) | 12점, 영문 두 칸 |
| 글자 폭 | 보통 5점 | 대부분 8~9점 |
| 높이 | 대문자 7줄 | 9줄 |

**Bold**는 프린터의 이중 인쇄처럼 반 줄 아래에 한 번 더 찍습니다. **Italic**은 한글도 영문처럼 두 줄마다 반 점씩 기울어집니다.

## 기능

- **16,140자**: DotMatrix의 4,917자에 현대 한글 음절 11,172자 전부와 호환 자모 51자(ㄱ~ㅣ)를 더했습니다.
- **프로그래밍 합자** (JeomMatrix Code): `->`, `=>`, `!=`, `===`, `<=`, `::`, `|>` 등을 이어 그립니다. 합자가 되어도 칸 수는 그대로입니다.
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

만드는 동안 Pretendard, 모나의 다른 크기, [갈무리](https://github.com/quiple/galmuri)로도 시험해 보았고, 크기와 읽기 쉬움의 균형이 가장 좋은 모나S 10을 골랐습니다.

## 직접 빌드하기

Python 3.10 이상이 필요합니다.

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python scripts/build.py
.venv/bin/python scripts/check.py
```

30초쯤 걸리고, 폰트는 `fonts/`에 만들어집니다. `check.py`는 DotMatrix의 글리프가 하나도 바뀌지 않았는지, 세 형식이 서로 같은지 검사합니다. 브라우저로 `test.html`을 열면 빌드한 폰트로 글을 써 볼 수 있습니다.

## 만든 사람

- **[Stefan Schmidt](https://www.stefanschmidtart.com/)**: 원본 폰트 DotMatrix를 만들었습니다.
- **[Monad ABXY](https://monadabxy.com)**: 한글의 바탕이 된 모나를 만들었습니다.
- **Inha Chae**: 한글을 DotMatrix의 점에 맞춰 옮기고 다듬었습니다.

JeomMatrix는 DotMatrix나 모나의 제작자와 관계없는 별도 프로젝트입니다. 한글에 관한 문제는 원본 제작자가 아니라 이 저장소에 알려 주세요.

## 라이선스

DotMatrix, 모나와 마찬가지로 **SIL Open Font License 1.1**을 따릅니다. 전문은 [OFL.txt](OFL.txt)에, 자주 묻는 질문은 [openfontlicense.org](https://openfontlicense.org)에 있습니다.
