#!/bin/sh
# データのチェックと、検索・手書き認識のテスト。Node.js は いらない（macOS 用）。
set -e
cd "$(dirname "$0")/.."
JSC=/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc
python3 tools/check_data.py
python3 tools/build_sw.py --check
"$JSC" -m tests/kana.test.js

# 手書き認識は 時間がかかるので、くずし方ごとに 同時に うごかす。引数: 1字あたりの回数
OUT=$(mktemp -d)
trap 'rm -rf "$OUT"' EXIT
PIDS=""
for CASE in 0 1 2 3 4; do
  "$JSC" -m tests/recognizer.test.js -- data/kanji.json "${1:-10}" "$CASE" > "$OUT/$CASE" 2>&1 &
  PIDS="$PIDS $!"
done
FAILED=0
for PID in $PIDS; do wait "$PID" || FAILED=1; done
cat "$OUT"/*
exit "$FAILED"
