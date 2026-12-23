# 使っている素材とライセンス

| 素材 | 使っている場所 | 作者・出典 | ライセンス | 商用利用 |
|---|---|---|---|---|
| 書き順の線データ（KanjiVG） | `data/kanji.json` の `paths` | © Ulrich Apel / [KanjiVG](https://kanjivg.tagaini.net) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | できる（出典の表示と、同じライセンスでの公開が条件） |
| フォント Zen Maru Gothic（Bold） | `fonts/zen-maru-gothic.woff2` | © 2021 The Zen Maru Gothic Project Authors / [Zen Maru Gothic](https://github.com/googlefonts/zen-marugothic) | [SIL OFL 1.1](licenses/font-ofl.txt) | できる（著作権表示とライセンス文を付ける。フォント単体では売れない） |
| 案内の声 | `audio/*.m4a` | **VOICEVOX:ずんだもん**（[VOICEVOX](https://voicevox.hiroshiba.jp/) で作成） | [VOICEVOX 利用規約](https://voicevox.hiroshiba.jp/term/)、[ずんだもん音源利用規約](https://zunko.jp/con_ongen_kiyaku.html) | できる（クレジットの表示が条件。アプリは紹介画面などにも書く） |
| アプリのアイコン | `icons/` | ChatGPT（OpenAI）で作成 | [OpenAI 利用規約](https://openai.com/policies/row-terms-of-use/) | 出力の権利は利用者にある（規約による） |

- 案内の声は、2つの音量をそろえ、M4A に変換しました。**アプリを売るときは、ストアの紹介文にも「VOICEVOX:ずんだもん」と書きます。**（規約の確認日：2026-12-24）
- アイコンは、四隅に色を足し、大きさを変えました。
- Zen Maru Gothic は、使う文字だけを抜き出し、WOFF2 に変換しました。
- **変えたところ：** KanjiVG の SVG から、線の形（`path` の `d`）だけを取り出しました。形は変えていません。
- `data/kanji.json` の `paths` は、CC BY-SA 3.0 で公開しています。
- 取り込んだ版：`9b39713b8901dbd8ac7fc69d27935168e3e44553`

## 参考にした資料

- 読み：文部科学省「[音訓の小・中・高等学校段階別割り振り表（平成29年3月）](https://www.mext.go.jp/a_menu/shotou/new-cs/1385768.htm)」

## 自分たちで作ったもの

画面、手書き検索のプログラム、ボタンの効果音（`js/sound.js` がその場で作る音）は自作です。外部のライブラリは入れていません。

同じ内容を、アプリの「おうちのかたへ」にものせています。素材を変えたら両方を直します。
