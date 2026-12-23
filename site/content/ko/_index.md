+++
title = "JeomMatrix: 한글 도트 매트릭스 코딩 폰트"
description = "JeomMatrix는 도트 매트릭스 프린터의 글자를 본뜬 한글 코딩 폰트입니다. DotMatrix에 한글 11,172자를 더했고, 한글과 영문의 줄이 맞습니다. 합자, 이탤릭, 웹폰트를 지원합니다."
template = "home.html"

[extra]
lang = "ko"
tagline = "한글을 도트 매트릭스 프린터로 프린트하면 이런 느낌 아닐까?"
intro = "도트 매트릭스 프린터를 써 본 적도 없는데 향수가 느껴지는 이유는 뭘까요? JeomMatrix는 그 느낌을 한글로 옮긴 폰트입니다. 통장과 영수증에서 보던 글자처럼, 점을 하나씩 찍어 만들었습니다."
download = "내려받기"
source = "GitHub"

[extra.ui]
skip = "본문으로 건너뛰기"
languages = "언어"
dark = "다크 모드"
scene = "WebGL 화면"
unaffiliated = "DotMatrix나 모나의 제작자와 관계없는 별도 프로젝트입니다."

[extra.editor]
title = "써 보기"
label = "여기에 글을 써 보세요"
tools = "글자 모양"
bold = "굵게"
italic = "기울임"
ligatures = "합자"
zero = "빗금 0"
reset = "처음으로"
sample = """
다람쥐 헌 쳇바퀴에 타고파.
The quick brown fox 0123
const 점 = (값) => 값 !== null;"""

[extra.styles]
title = "네 가지 스타일"
sample = "점을 찍다"

[extra.faq]
title = "자주 묻는 질문"

[[extra.faq.items]]
question = "무료인가요? 상업적으로 써도 되나요?"
answer = "네. SIL Open Font License 1.1을 따르므로 개인과 회사 모두 무료로 쓸 수 있고, 문서, 웹사이트, 앱, 인쇄물, 영상에 넣어도 됩니다. 다만 폰트 파일만 따로 판매할 수는 없습니다."

[[extra.faq.items]]
question = "합자를 끌 수 있나요?"
answer = "네. => 나 !== 같은 기호를 이어 그리는 합자는 기본으로 켜져 있고, 편집기나 터미널의 설정으로 끌 수 있습니다. 설정하는 법은 위의 ‘합자 끄기’에 있습니다."

[[extra.faq.items]]
question = "TTF와 OTF 중 무엇을 설치해야 하나요?"
answer = "모양과 이름이 같으니 하나만 설치하세요. 잘 모르겠으면 TTF를 고르면 됩니다."

[[extra.faq.items]]
question = "표와 코드에서 한글과 영문의 줄이 맞나요?"
answer = "맞습니다. 한글 한 글자의 폭이 정확히 영문 두 칸입니다."

[[extra.faq.items]]
question = "한자나 일본어도 있나요?"
answer = "없습니다. 한자와 가나는 시스템의 다른 폰트로 표시됩니다. 라틴 문자, 그리스 문자, 키릴 문자, 아르메니아 문자, 히브리 문자는 있습니다."

[[extra.faq.items]]
question = "왜 어떤 글자는 빽빽해 보이나요?"
answer = "한글을 대부분 가로세로 9점 안에 그리기 때문입니다. 활, 렬, 를처럼 획이 많은 글자는 글자 크기를 키우면 읽기 쉬워집니다."
+++

## 특징 {#highlights}

- **줄이 맞습니다.** 한글 한 글자가 정확히 영문 두 칸이라 표, 주석, 터미널 화면의 줄이 어긋나지 않습니다.
- **점이 같습니다.** 한글도 영문과 같은 점을 같은 격자에, 같은 정도로 흔들리게 찍었습니다.
- **대각선이 프린터답습니다.** ㅅ, ㅈ, ㄱ의 획이 DotMatrix의 A와 V처럼 반 점씩 내려갑니다.
- **한글 옆에서도 합자가 됩니다.** `=>`나 `!==`는 한글과 붙어 있어도 이어집니다. 원하지 않으면 끌 수 있습니다.
- **원본은 그대로입니다.** 더한 것은 한글뿐이고, 나머지 글자는 점 하나까지 DotMatrix입니다.

## 숫자로 보기 {#numbers}

| 항목 | 값 |
| --- | --- |
| 전체 글자 | 16,140자 |
| 한글 음절 | 11,172자 |
| 호환 자모 | 51자 |
| 스타일 | Regular, Bold, Italic, Bold Italic |
| 영문 한 칸 | 6점 (0.6em) |
| 한글 한 칸 | 12점, 영문 두 칸 |
| 줄 높이 | 12줄 (1.2em) |
| 파일 형식 | TTF, OTF, WOFF2 |

## 한글을 만든 방법 {#making}

1. **픽셀을 점으로.** 픽셀 폰트 모나S 10의 픽셀 하나를 DotMatrix의 점 하나로 옮깁니다.
2. **대각선은 반 점씩.** 계단처럼 꺾이는 점을 반 점씩 옮기고, ㅅ의 꼭대기는 A처럼 둘로 가릅니다.
3. **획은 떨어진 채로.** 모음의 기둥은 곧게 두고, 떨어져 있던 획은 서로 붙지 않게 합니다.

{{ <strokes before="모나S 10의 ㅅ" after="JeomMatrix의 ㅅ" latin="DotMatrix의 A" /> }}

## 미리 알아 둘 것 {#limits}

- 획이 많은 글자는 빽빽해 보입니다. Bold나 작은 크기에서는 더 그렇습니다.
- 몇몇 드문 글자는 서로 똑같이 보입니다. 모두 21쌍이고, 일상에서 쓰는 완성형 2,350자 안에는 없습니다.
- 한자, 가나, 전각 문장부호는 없습니다.

## 설치 {#install}

[GitHub Releases](https://github.com/lovebycoma/jeommatrix/releases/latest)에서 `JeomMatrix.zip`을 받아 압축을 풀고, `ttf` 폴더의 폰트 네 개를 설치하세요. 그다음 편집기나 터미널의 글꼴 설정에서 `JeomMatrix`를 고르면 됩니다.

## 합자 끄기 {#ligatures}

합자는 기본으로 켜져 있습니다. 끄려면 쓰는 프로그램에 이렇게 설정하세요.

- **VS Code:** `"editor.fontLigatures": false`
- **kitty:** `disable_ligatures always`
- **Ghostty:** `font-feature = -calt, -liga`
- **CSS:** `font-variant-ligatures: none`

다른 프로그램에서는 오픈타입 기능 `calt`와 `liga`를 둘 다 끄세요.

## 웹에서 쓰기 {#web}

 같은 압축 파일에 있는 `webfonts` 폴더를 서버에 올리고 CSS를 연결하세요. 다이나믹 서브셋은 페이지에 나온 글자의 파일만 받아서 가볍습니다.

```html
<link rel="stylesheet" href="webfonts/jeommatrix-dynamic-subset.css">
```

```css
code {
  font-family: "JeomMatrix", monospace;
}
```

## 크레딧 {#credits}

- [Stefan Schmidt](https://www.stefanschmidtart.com/): 원본 폰트 [DotMatrix](https://github.com/Gissio/font_DotMatrix)를 만들었습니다.
- [Monad ABXY](https://monadabxy.com): 한글의 바탕이 된 [모나](https://github.com/MonadABXY/mona-font)를 만들었습니다.

두 폰트가 없었다면 JeomMatrix도 없었습니다. 멋진 글자를 만들고, 누구나 고쳐 쓸 수 있게 열어 주셔서 고맙습니다.
