#!/usr/bin/env python3
"""icons/icon.png から、使う場所ごとのアイコンを作る。

元の画像は角が丸く、外がわが白い。白や透明のままだと、ホーム画面で白い枠が
出る端末があるので、まわりの色をのばして四角くうめる。角は端末が丸くする。

準備: pip install pillow
使い方: python3 tools/build_icons.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ICONS = Path(__file__).resolve().parent.parent / "icons"
CORNER = 0.21  # 元の画像の角の丸み（はばに対する割合）
INSET = 6  # 白がまざった ふちを さける はば
WORK = 1024


def rounded_mask(size, inset):
    big = Image.new("L", (size * 2, size * 2), 0)
    box = (inset * 2, inset * 2, (size - inset) * 2 - 1, (size - inset) * 2 - 1)
    ImageDraw.Draw(big).rounded_rectangle(box, radius=(CORNER * size - inset) * 2, fill=255)
    return big.resize((size, size), Image.LANCZOS)


def extend(art, scale):
    """絵を scale 倍で中央におき、外がわを いちばん近い ふちの色で うめる。"""
    inner = round(WORK * scale)
    offset = (WORK - inner) // 2
    small = art.resize((inner, inner), Image.LANCZOS)
    source = small.load()
    radius = CORNER * inner
    low, high = radius, inner - 1 - radius
    reach = radius - INSET - 2
    filled = Image.new("RGB", (WORK, WORK))
    target = filled.load()
    for y in range(WORK):
        for x in range(WORK):
            px, py = x - offset, y - offset
            # 角丸の四角の中心線から見て、外にある点は ふちまで もどす。
            cx, cy = min(max(px, low), high), min(max(py, low), high)
            dx, dy = px - cx, py - cy
            length = (dx * dx + dy * dy) ** 0.5
            if length > reach:
                px, py = cx + dx * reach / length, cy + dy * reach / length
            target[x, y] = source[round(px), round(py)]
    # いちど小さくして、ふちの細い もようが 筋になって のびるのを消す。
    filled = filled.resize((64, 64), Image.BOX).filter(ImageFilter.MedianFilter(9))
    filled = filled.resize((WORK, WORK), Image.BICUBIC).filter(ImageFilter.GaussianBlur(12))
    filled.paste(small, (offset, offset), rounded_mask(inner, INSET))
    return filled


def main():
    art = Image.open(ICONS / "icon.png").convert("RGB")
    square = extend(art, 1.0)
    for name, pixels in (("icon-192.png", 192), ("icon-512.png", 512), ("icon-apple-180.png", 180)):
        square.resize((pixels, pixels), Image.LANCZOS).save(ICONS / name, optimize=True)
    # 丸く切りぬかれる端末用。字や顔が切れないように 少し小さくする。
    extend(art, 0.82).resize((512, 512), Image.LANCZOS).save(ICONS / "icon-maskable-512.png", optimize=True)
    # ブラウザのタブは 角を丸くしてくれないので、ここだけ 角丸で外を透明にする。
    tab = square.copy()
    tab.putalpha(rounded_mask(WORK, 0))
    tab.resize((48, 48), Image.LANCZOS).save(ICONS / "icon-48.png", optimize=True)


if __name__ == "__main__":
    main()
