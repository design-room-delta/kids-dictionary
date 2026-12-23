#!/usr/bin/env python3
"""paths が空の漢字に、KanjiVG の書き順データを入れる（インターネットが必要）。

使い方: python3 tools/fill_strokes.py
KanjiVG は CC BY-SA 3.0。くわしくは LICENSES.md。
"""
import re
import subprocess

import kanjifile

# いつ実行しても同じデータになるように、版を固定する。
COMMIT = "9b39713b8901dbd8ac7fc69d27935168e3e44553"
URL = "https://raw.githubusercontent.com/KanjiVG/kanjivg/{}/kanji/{:05x}.svg"


def main():
    data = kanjifile.load()
    for kanji in data["kanji"]:
        if kanji["paths"]:
            continue
        url = URL.format(COMMIT, ord(kanji["char"]))
        svg = subprocess.run(["curl", "-sSf", url], check=True, capture_output=True).stdout.decode("utf-8")
        kanji["paths"] = re.findall(r'<path [^>]*?\bd="([MCScs0-9.,\s-]+)"', svg)
        print(kanji["char"], len(kanji["paths"]))
    kanjifile.save(data)


if __name__ == "__main__":
    main()
