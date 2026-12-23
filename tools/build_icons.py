#!/usr/bin/env python3
"""icons/icon.png（四隅までぬった正方形の絵）から、使う場所ごとのアイコンを作る。

角は端末が丸くするので、丸くしたり透明にしたりしない（白い枠の原因になる）。

準備: pip install pillow
使い方: python3 tools/build_icons.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ICONS = Path(__file__).resolve().parent.parent / "icons"
WORK = 1024
CORNER = 0.21  # タブ用アイコンの角の丸み


def padded(art, scale):
    """絵を scale 倍で中央におき、まわりを ふちの色をのばして うめる。"""
    inner = round(WORK * scale)
    offset = (WORK - inner) // 2
    small = art.resize((inner, inner), Image.LANCZOS)
    source = small.load()
    canvas = Image.new("RGB", (WORK, WORK))
    target = canvas.load()
    for y in range(WORK):
        for x in range(WORK):
            target[x, y] = source[min(max(x - offset, 3), inner - 4), min(max(y - offset, 3), inner - 4)]
    canvas = canvas.resize((64, 64), Image.BOX).filter(ImageFilter.MedianFilter(9))
    canvas = canvas.resize((WORK, WORK), Image.BICUBIC).filter(ImageFilter.GaussianBlur(12))
    # さかい目が線に見えないように、ふちを少しぼかして重ねる。
    mask = Image.new("L", (inner, inner), 0)
    ImageDraw.Draw(mask).rectangle((10, 10, inner - 11, inner - 11), fill=255)
    canvas.paste(small, (offset, offset), mask.filter(ImageFilter.GaussianBlur(4)))
    return canvas


def main():
    art = Image.open(ICONS / "icon.png").convert("RGB")
    for name, pixels in (("icon-192.png", 192), ("icon-512.png", 512), ("icon-apple-180.png", 180)):
        art.resize((pixels, pixels), Image.LANCZOS).save(ICONS / name, optimize=True)
    # 丸く切りぬかれる端末用。字や顔が切れない範囲で できるだけ大きくする。
    padded(art, 0.92).resize((512, 512), Image.LANCZOS).save(ICONS / "icon-maskable-512.png", optimize=True)
    # ブラウザのタブは 角を丸くしてくれないので、ここだけ 角丸にする。
    tab = art.resize((WORK, WORK), Image.LANCZOS)
    mask = Image.new("L", (WORK, WORK), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, WORK - 1, WORK - 1), radius=CORNER * WORK, fill=255)
    tab.putalpha(mask)
    tab.resize((48, 48), Image.LANCZOS).save(ICONS / "icon-48.png", optimize=True)


if __name__ == "__main__":
    main()
