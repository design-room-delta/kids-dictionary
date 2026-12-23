#!/bin/sh
# データのチェックと、検索・手書き認識のテスト。Node.js は いらない（macOS 用）。
set -e
cd "$(dirname "$0")/.."
JSC=/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc
python3 tools/check_data.py
python3 tools/build_sw.py --check
"$JSC" -m tests/kana.test.js
"$JSC" -m tests/recognizer.test.js -- "$@"
