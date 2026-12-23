#!/usr/bin/env python3
"""data/kanji.json のまちがいをさがす。

使い方: python3 tools/check_data.py [ほかのデータファイル]
"""
import re
import sys

import kanjifile

KEYS = {"char", "grade", "strokes", "on", "kun", "onLater", "checked", "paths"}
KATAKANA = re.compile(r"[ァ-ヴー]+")
HIRAGANA = re.compile(r"[ぁ-ん]+(-[ぁ-ん]+)?")  # 「-」から後ろが送りがな
PATH = re.compile(r"M[MCScs0-9.,\s-]+")


def problems(kanji):
    if set(kanji) != KEYS:
        yield f"項目が合わない: {sorted(set(kanji) ^ KEYS)}"
        return
    if len(kanji["char"]) != 1:
        yield "char は1文字にする"
    if kanji["grade"] not in (1, 2):
        yield "grade は 1 か 2"
    if len(kanji["paths"]) != kanji["strokes"]:
        yield f"画数 {kanji['strokes']} と線の数 {len(kanji['paths'])} がちがう"
    if not all(PATH.fullmatch(path) for path in kanji["paths"]):
        yield "paths の形がおかしい"
    if not kanji["on"] + kanji["kun"]:
        yield "読みがない"
    if not all(KATAKANA.fullmatch(reading) for reading in kanji["on"] + kanji["onLater"]):
        yield "音読みはカタカナで書く"
    if not all(HIRAGANA.fullmatch(reading) for reading in kanji["kun"]):
        yield "訓読みはひらがなで書く"


def main():
    items = kanjifile.load(*sys.argv[1:2])["kanji"]
    errors = [f"{k.get('char')}: {p}" for k in items for p in problems(k)]
    chars = [k.get("char") for k in items]
    errors += [f"{c}: 2回入っている" for c in sorted(set(chars)) if chars.count(c) > 1]
    if errors:
        sys.exit("\n".join(errors))
    waiting = [k["char"] for k in items if not k["checked"]["strokeOrder"]]
    print(f"OK  データ {len(items)}字")
    if waiting:
        print(f"    書き順を人がまだ確認していない字: {''.join(waiting)}")


if __name__ == "__main__":
    main()
