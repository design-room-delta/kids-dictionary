#!/usr/bin/env python3
"""オフライン用の sw.js に、保存するファイルの一覧と版を書く。

使い方: python3 tools/build_sw.py          … 書きかえる（ファイルを変えたら毎回）
        python3 tools/build_sw.py --check  … 最新かどうかだけ調べる
"""
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PATTERNS = ["index.html", "css/*.css", "js/*.js", "data/*.json", "fonts/*.woff2", "licenses/*.txt", "icons/icon-*.png", "manifest.webmanifest", "audio/*.m4a"]


def main():
    files = sorted(path for pattern in PATTERNS for path in ROOT.glob(pattern))
    digest = hashlib.sha256()
    for path in files:
        digest.update(path.relative_to(ROOT).as_posix().encode() + b"\0" + path.read_bytes())
    names = ["./"] + [path.relative_to(ROOT).as_posix() for path in files]
    listing = "[\n" + "".join(f"  {json.dumps(name)},\n" for name in names) + "]"
    target = ROOT / "sw.js"
    old = target.read_text(encoding="utf-8")
    new = re.sub(r"const VERSION = .*;", f"const VERSION = '{digest.hexdigest()[:12]}';", old, count=1)
    new = re.sub(r"const FILES = \[.*?\];", f"const FILES = {listing};", new, count=1, flags=re.S)
    if "--check" in sys.argv:
        if new != old:
            sys.exit("sw.js が古いです。python3 tools/build_sw.py を実行してください")
        print("OK  オフライン用の一覧は最新")
    else:
        target.write_text(new, encoding="utf-8")
        print(f"sw.js を更新: {len(names)}ファイル")


if __name__ == "__main__":
    main()
