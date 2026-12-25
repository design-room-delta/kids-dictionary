# ぽちまろ かんじじてん 1・2年生（ベータ版・開発中）

小学1〜2年生向けの漢字辞典です。指で書いた字から漢字をさがせます。
読み・画数・学年でもさがせて、書き順アニメーションも見られます。1年生80字と2年生160字の、あわせて240字が入っています。

- 広告、ログイン、解析はありません。書いた線は保存も送信もしません。
- 案内の声：VOICEVOX:ずんだもん
- 素材の出典は [LICENSES.md](LICENSES.md) にあります。

## 動かす（macOS）

```sh
python3 -m http.server 8000
```

ブラウザで <http://localhost:8000> を開きます。

## ファイルを変えたら

オフライン用の一覧を更新します。忘れると `tests/run.sh` が知らせます。

```sh
python3 tools/build_sw.py
```

画面の文字を増やしたときは、先に `tools/build_font.py` でフォントを作り直します（使い方はファイルの先頭）。

案内の声を変えるときは、`audio/start.wav` と `audio/pick.wav` を置いて `tools/build_audio.sh` を動かします（wav は Git に入りません）。

## テスト

```sh
tests/run.sh
```

## 漢字を増やす

1. `data/kanji.json` に1字分を足す（`paths` は `[]`、`checked.strokeOrder` は `null`）
2. `python3 tools/fill_strokes.py` で書き順データを入れる（インターネットが必要）
3. `python3 tools/build_sw.py` のあと、`tests/run.sh` でまちがいがないか調べる
4. 書き順を教科書などと見くらべ、`checked.strokeOrder` に日付と確認した人を書く（本名は書かない）

訓読みの `-` から後ろは送りがなです（例：`おお-きい`）。`onLater` は中学校で習う音読みです。
