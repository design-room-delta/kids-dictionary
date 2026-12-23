#!/bin/sh
# audio/start.wav と audio/pick.wav から、アプリに入れる小さな音声（m4a）を作る。macOS 用。
# 使い方: tools/build_audio.sh
set -e
cd "$(dirname "$0")/../audio"
for name in start pick; do
  afconvert -f m4af -d aac -c 1 -b 48000 "$name.wav" "$name.m4a"
  echo "$name.m4a: $(($(wc -c < "$name.m4a") / 1000))KB"
done
