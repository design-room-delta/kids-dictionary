#!/bin/sh
# audio/start.wav と audio/pick.wav（16bit）から、アプリに入れる小さな音声（m4a）を作る。macOS 用。
# 2つの音量を そろえてから変換する。元の wav は かえない。
# 使い方: tools/build_audio.sh
set -e
cd "$(dirname "$0")/../audio"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
for name in start pick; do
  python3 - "$name.wav" "$tmp/$name.wav" <<'PY'
import array, math, sys, wave
with wave.open(sys.argv[1]) as w:
    params = w.getparams()
    data = array.array('h', w.readframes(params.nframes))
assert params.sampwidth == 2, '16bit の wav にしてください'
rms = math.sqrt(sum(v * v for v in data) / len(data)) / 32768
peak = max(map(abs, data)) / 32768
# 平均を -20dB に近づける。ただし いちばん大きい音は -1.5dB まで（音われ防止）。
gain = min(10 ** (-20 / 20) / rms, 10 ** (-1.5 / 20) / peak)
with wave.open(sys.argv[2], 'wb') as w:
    w.setparams(params)
    w.writeframes(array.array('h', (round(v * gain) for v in data)).tobytes())
print(f'{sys.argv[1]}: {20 * math.log10(gain):+.1f}dB')
PY
  afconvert -f m4af -d aac -c 1 -b 48000 "$tmp/$name.wav" "$name.m4a"
  echo "$name.m4a: $(($(wc -c < "$name.m4a") / 1000))KB"
done
