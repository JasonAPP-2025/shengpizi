# -*- coding: utf-8 -*-
"""生成 PWA 图标（192 / 512 / maskable 512）。运行：python tools/make_icons.py"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "icons"
OUT.mkdir(parents=True, exist_ok=True)

BG = (28, 63, 110, 255)       # #1c3f6e
FRAME = (255, 255, 255, 235)
TEXT = (255, 255, 255, 255)

FONT_CANDIDATES = [
    r"C:\Windows\Fonts\msyhbd.ttc",
    r"C:\Windows\Fonts\msyh.ttc",
    r"C:\Windows\Fonts\simhei.ttf",
    r"C:\Windows\Fonts\simsun.ttc",
]


def load_font(size: int) -> ImageFont.FreeTypeFont:
    for path in FONT_CANDIDATES:
        if Path(path).exists():
            try:
                return ImageFont.truetype(path, size)
            except OSError:
                continue
    raise SystemExit("未找到可用的中文字体")


def rounded_mask(size: int, radius: int) -> Image.Image:
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=255)
    return mask


def draw_icon(size: int, maskable: bool, filename: str) -> None:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0) if not maskable else BG)
    d = ImageDraw.Draw(img)

    if maskable:
        # 全出血背景 + 中心安全区
        d.rectangle((0, 0, size, size), fill=BG)
        safe = int(size * 0.62)
        frame_box = ((size - safe) // 2, (size - safe) // 2, (size + safe) // 2, (size + safe) // 2)
        radius = int(safe * 0.14)
        d.rounded_rectangle(frame_box, radius=radius, outline=FRAME, width=max(4, int(size * 0.018)))
        font_size = int(size * 0.34)
    else:
        d.rounded_rectangle((0, 0, size - 1, size - 1), radius=int(size * 0.22), fill=BG)
        inset = int(size * 0.10)
        d.rounded_rectangle(
            (inset, inset, size - inset, size - inset),
            radius=int(size * 0.12),
            outline=FRAME,
            width=max(3, int(size * 0.022)),
        )
        font_size = int(size * 0.46)

    font = load_font(font_size)
    char = "僻"
    bbox = d.textbbox((0, 0), char, font=font)
    w, h = bbox[2] - bbox[0], bbox[3] - bbox[1]
    x = (size - w) / 2 - bbox[0]
    y = (size - h) / 2 - bbox[1]
    d.text((x, y), char, font=font, fill=TEXT)

    if not maskable:
        mask = rounded_mask(size, int(size * 0.22))
        img.putalpha(Image.composite(img.getchannel("A"), Image.new("L", (size, size), 0), mask))

    img.save(OUT / filename, "PNG")
    print("written", OUT / filename, img.size)


if __name__ == "__main__":
    draw_icon(192, False, "icon-192.png")
    draw_icon(512, False, "icon-512.png")
    draw_icon(512, True, "icon-maskable-512.png")
