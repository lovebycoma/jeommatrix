> [!WARNING]
> このプロジェクトは個人がバイブコーディングで作っているものです。更新が止まる可能性があります。[支援](https://litt.ly/itsinhachae)していただけると、プロジェクトを続けて育てていく大きな力になります。

<div align="center">

[English](README.md) | [한국어](README.ko.md) | **日本語**

# JeomMatrix

ハングルも一点ずつ打った DotMatrix。

</div>

&nbsp;

**JeomMatrix** は、[DotMatrix](https://github.com/Gissio/font_DotMatrix) にハングルを加えたフォントです。DotMatrix は、ドットプリンター Epson FX-80 の 9 ピンヘッドの格子に合わせて描かれたコーディングフォントです。ハングルはピクセルフォント [Mona](https://github.com/MonadABXY/mona-font) のもので、1 ピクセルを DotMatrix の 1 点に置き換えました。そのため、ハングルと英字が同じプリンターから出てきたように見えます。Jeom(점)は韓国語で「点」という意味です。

| フォント | 使うところ | 例 |
| --- | --- | --- |
| **JeomMatrix Mono** | ターミナル、合字を使わないコード | `안녕하세요, Hello 0123` |
| **JeomMatrix Code** | プログラミング合字を使うコード | `(값) => 값 !== null` |

加えたのはハングルだけです。ほかの文字は、点ひとつまで DotMatrix のままです。

## 目次

- [コードに JeomMatrix を使う理由](#コードに-jeommatrix-を使う理由)
- [あらかじめ知っておくこと](#あらかじめ知っておくこと)
- [インストールと設定](#インストールと設定)
- [フォントの構成](#フォントの構成)
- [機能](#機能)
- [ハングルの作り方](#ハングルの作り方)
- [自分でビルドする](#自分でビルドする)
- [作った人](#作った人)
- [ライセンス](#ライセンス)

## コードに JeomMatrix を使う理由

- **桁がそろいます。** ハングル 1 文字がちょうど英字 2 つ分の幅なので、表もコメントもターミナルの画面もずれません。
- **点が同じです。** ハングルも英字と同じ点を、同じ格子に、同じくらい揺らして打っています。
- **斜めの線がプリンターらしく見えます。** ㅅ、ㅈ、ㄱ の線はピクセルフォントのような階段にならず、DotMatrix の A や V のように半点ずつ下がります。
- **ハングルの隣でも合字になります。** 多くのプログラムはハングルの隣で合字を切りますが、`=>` や `!==` はハングルのすぐ隣でもつながります。
- **DotMatrix の機能がそのまま使えます。** 点入りのゼロ、イタリック、罫線、点字、Powerline の記号がすべて入っています。詳しくは [DotMatrix の README](https://github.com/Gissio/font_DotMatrix#readme) をご覧ください。

## あらかじめ知っておくこと

インストールする前に、正直に書いておきます。

ハングルのほとんどは縦横 9 点の中に描いています。画の多い文字には狭いので、활、렬、를 のような文字は詰まって見えます。Bold や小さいサイズではなおさらです。読みにくいときは、まず文字を少し大きくしてみてください。

- 롲 と 롳 のように、めったに使わない 21 組はまったく同じに見えます。ふだん使う KS X 1001 の 2,350 文字の中に、そうした組はありません。
- 漢字、かな、全角の約物は入っていません。システムのほかのフォントで表示されます。
- ハングルの高さは 9 行、英大文字は 7 行です。ハングルのほうが上下に 1 行ずつ大きくなります。
- DotMatrix の標準の幅だけです。狭い幅や広い幅、DotMatrix Sans はありません。

おかしく見える文字があれば、文字とスタイルを書いて [Issue](https://github.com/lovebycoma/jeommatrix/issues) で知らせてください。文字の形は規則で整えているので、ひとつ直すと似た文字もまとめて直ることがよくあります。

## インストールと設定

[Releases](https://github.com/lovebycoma/jeommatrix/releases) から `JeomMatrix.zip` をダウンロードしてください。デスクトップ用の `ttf`(TrueType)と `otf`(CFF)、ウェブ用の `webfonts`(`.woff2`)が入っています。TTF と OTF は形も名前も同じなので、**どちらか一方だけをインストールしてください。** 迷ったら `ttf` を選んでください。

合字を使うなら **JeomMatrix Code**、使わないなら **JeomMatrix Mono** を選びます。

**VS Code** (`settings.json`)。VS Code では合字を自分でオンにする必要があります。

```json
{
  "editor.fontFamily": "'JeomMatrix Code', monospace",
  "editor.fontLigatures": true,
  "terminal.integrated.fontFamily": "JeomMatrix Mono"
}
```

**JetBrains の IDE**: Settings → Editor → Font で JeomMatrix Code を選び、*Enable ligatures* をオンにします。

**ターミナル**:

| ターミナル | 設定 |
| --- | --- |
| Windows Terminal | プロファイルに `"font": { "face": "JeomMatrix Mono" }` |
| Kitty | `font_family JeomMatrix Mono` |
| Alacritty | `[font]` の下に `normal = { family = "JeomMatrix Mono" }` |
| WezTerm | `config.font = wezterm.font("JeomMatrix Code")` |
| Ghostty | `font-family = JeomMatrix Code` |

**ウェブ**: スタイルごとにファイルが分かれています。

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

フォントの行の高さは 12 行、約 1.2em です。ハングルの多い文章が窮屈に見えたら、1.4 くらいに広げてみてください。

## フォントの構成

どちらにも Regular、Bold、Italic、Bold Italic があり、全部で 8 つです。

| | 英字 | ハングル |
| --- | --- | --- |
| 1 文字分の幅 | 6 点 (0.6em) | 12 点、英字 2 つ分 |
| 文字の幅 | ふつう 5 点 | ほとんどが 8〜9 点 |
| 高さ | 大文字 7 行 | 9 行 |

**Bold** はプリンターの二重印字のように、半行下にもう一度打ちます。**Italic** は、ハングルも英字と同じく 2 行ごとに半点ずつ傾きます。

## 機能

- **16,140 文字**: DotMatrix の 4,917 文字に、現代ハングルの音節 11,172 文字すべてと互換字母 51 文字(ㄱ〜ㅣ)を加えました。
- **プログラミング合字** (JeomMatrix Code): `->`、`=>`、`!=`、`===`、`<=`、`::`、`|>` などをつなげて描きます。合字になっても桁数は変わりません。
- **斜線入りのゼロ**: ふだんは点入りのゼロで、`zero` 機能をオンにすると斜線入りになります。
- **スモールキャップ**: `smcp` と `c2sc` 機能で、ラテン文字とキリル文字に使えます。
- **点の揺れ**: DotMatrix の点の揺れを測り、ハングルにも同じだけ加えました。

## ハングルの作り方

1. **ピクセルを点に。** Mona S 10 の 1 ピクセルを DotMatrix の 1 点に置き換え、英字 2 つ分の幅と大文字の高さの中央に合わせます。
2. **斜めの線は半点ずつ。** ピクセルフォントの斜めの線は、2 行下がるごとに 1 点ずれる階段です。その間の点を半点ずらし、ㅅ の頂点は DotMatrix の A のように 2 つに分けます。
3. **離れた画は離れたまま。** 母音の縦線はまっすぐに保ち、Mona で離れていた画どうしがくっつかないようにします。

```
Mona S 10     JeomMatrix    DotMatrix A

....O....     ....O....     ...O.O...
....O....     ...O.O...     ..O...O..
..O...O..     ..O...O..     .O.....O.
..O...O..     .O.....O.     O.......O
O.......O     O.......O     O.O.O.O.O
O.......O     O.......O     O.......O
```

途中で Pretendard、Mona のほかのサイズ、[Galmuri](https://github.com/quiple/galmuri) も試し、大きさと読みやすさのバランスがいちばんよかった Mona S 10 を選びました。

## 自分でビルドする

Python 3.10 以降が必要です。

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python scripts/build.py
.venv/bin/python scripts/check.py
```

30 秒ほどで、`fonts/` にフォントができます。`check.py` は、DotMatrix のグリフがひとつも変わっていないこと、3 つの形式が一致していることを確かめます。ブラウザーで `test.html` を開くと、ビルドしたフォントで文字を打ってみることができます。

## 作った人

- **[Stefan Schmidt](https://www.stefanschmidtart.com/)**: もとのフォント DotMatrix を作りました。
- **[Monad ABXY](https://monadabxy.com)**: ハングルのもとになった Mona を作りました。
- **Inha Chae**: ハングルを DotMatrix の点に合わせて移し、整えました。

JeomMatrix は、DotMatrix や Mona の制作者とは関係のない別のプロジェクトです。ハングルの問題は、もとの制作者ではなくこのリポジトリに知らせてください。

## ライセンス

DotMatrix、Mona と同じく **SIL Open Font License 1.1** に従います。全文は [OFL.txt](OFL.txt)、よくある質問は [openfontlicense.org](https://openfontlicense.org) にあります。
