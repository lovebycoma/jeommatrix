# JeomMatrix

[DotMatrix](https://github.com/Gissio/font_DotMatrix)에 [모나S 10](https://github.com/MonadABXY/mona-font)의 한글을 더한 고정폭 폰트입니다.

- **JeomMatrix Mono**, **JeomMatrix Code**(프로그래밍 합자): Regular, Bold, Italic, Bold Italic
- DotMatrix의 글리프는 하나도 고치지 않았습니다. 더한 것은 한글 음절 11,172자와 호환 자모 51자뿐입니다.
- 한글은 10px 픽셀 폰트인 모나S 10의 픽셀 하나를 DotMatrix의 점 하나로 옮긴 것입니다. 점의 크기와 간격이 영문과 같습니다.
- ㅅ, ㅈ, ㄱ 등의 대각선은 DotMatrix의 A, V처럼 반 점씩 내려가게 다듬었습니다.
- 한글 한 글자의 폭은 영문 두 칸입니다. 글자는 대부분 점 9개 폭에 9줄 높이이고, 대문자(7줄)보다 위아래로 한 줄씩 큽니다.

## 빌드

```bash
uv venv && uv pip install -r requirements.txt
.venv/bin/python scripts/build.py
```

`fonts/ttf`, `fonts/otf`, `fonts/webfonts`에 만들어집니다. TTF와 OTF는 모양과 이름이 같으니 둘 중 하나만 설치하세요. `test.html`을 브라우저로 열면 글을 써 보며 확인할 수 있습니다.

## 라이선스

SIL Open Font License 1.1. 원본 라이선스는 `vendor/dotmatrix/OFL.txt`, `vendor/mona/OFL.txt`에 있습니다.
