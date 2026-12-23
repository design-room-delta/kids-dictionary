#!/usr/bin/env python3
"""アプリで使う文字だけを抜き出した、小さなフォントを作る。

準備: pip install fonttools brotli
使い方: python3 tools/build_font.py 元のフォント.ttf fonts/出力名.woff2
画面の文字を変えたら作り直す。
"""
import sys
from pathlib import Path

from fontTools import subset

ROOT = Path(__file__).resolve().parent.parent
SOURCES = ["index.html", "js/*.js", "licenses/*.txt"]


def used_characters():
    chars = {chr(code) for code in range(0x20, 0x7F)}
    chars |= {chr(code) for code in range(0x3041, 0x3100)}  # ひらがな・カタカナ
    chars |= set("　、。「」（）・ー〜©？！")
    for pattern in SOURCES:
        for path in ROOT.glob(pattern):
            chars |= set(path.read_text(encoding="utf-8"))
    return "".join(sorted(c for c in chars if c.isprintable()))


def main():
    source, output = sys.argv[1:]
    subset.main([source, f"--text={used_characters()}", f"--output-file={output}", "--flavor=woff2", "--layout-features=kern,palt,ccmp"])
    print(f"{output}: {Path(output).stat().st_size / 1000:.0f}KB")


if __name__ == "__main__":
    main()
