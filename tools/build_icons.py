#!/usr/bin/env python3
"""icons/icon.png から、使う場所ごとのアイコンを作る。

準備: pip install pillow
使い方: python3 tools/build_icons.py
"""
from pathlib import Path

from PIL import Image, ImageDraw

ICONS = Path(__file__).resolve().parent.parent / "icons"
CORNER = 0.21  # 元の画像の角の丸み（はばに対する割合）。外がわの白を けずる
SKY = (18, 165, 255)


def main():
    icon = Image.open(ICONS / "icon.png").convert("RGB")
    size = icon.width
    mask = Image.new("L", (size * 2, size * 2), 0)
    ImageDraw.Draw(mask).rounded_rectangle((4, 4, size * 2 - 5, size * 2 - 5), radius=CORNER * size * 2, fill=255)
    icon.putalpha(mask.resize((size, size), Image.LANCZOS))

    def save(name, pixels, inner=1.0, background=None):
        art = icon.resize((round(pixels * inner),) * 2, Image.LANCZOS)
        canvas = Image.new("RGBA", (pixels, pixels), background or (0, 0, 0, 0))
        offset = (pixels - art.width) // 2
        canvas.alpha_composite(art, (offset, offset))
        if background:
            canvas = canvas.convert("RGB")
        canvas.save(ICONS / name, optimize=True)

    save("icon-48.png", 48)
    save("icon-192.png", 192)
    save("icon-512.png", 512)
    save("icon-maskable-512.png", 512, inner=0.76, background=SKY)  # 丸く切りぬかれる端末用
    save("icon-apple-180.png", 180, inner=0.94, background=SKY)


if __name__ == "__main__":
    main()
