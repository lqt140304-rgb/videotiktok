"""Vẽ hoa văn sen cho thân nồi (tự vẽ bằng code, không dùng hình có bản quyền).

Chạy:  .venv-blender/bin/python noicom/make_textures.py
Ra:    noicom/assets/lotus_band.png  (quấn quanh thân nồi: chiều ngang = chu vi)
"""
import math
import pathlib

from PIL import Image, ImageDraw, ImageFilter

OUT = pathlib.Path(__file__).resolve().parent / "assets"
OUT.mkdir(exist_ok=True)

S = 3  # vẽ to gấp 3 rồi thu nhỏ cho mịn
W, H = 2400 * S, 512 * S
IVORY = (244, 240, 228)
PINK, PINK_D, PINK_L = (222, 120, 140), (176, 72, 96), (246, 190, 200)
GREEN, GREEN_D = (128, 170, 110), (84, 124, 74)
GOLD = (232, 190, 90)

img = Image.new("RGB", (W, H), IVORY)
d = ImageDraw.Draw(img)


def ellipse_poly(cx, cy, rx, ry, ang, n=48):
    ca, sa = math.cos(ang), math.sin(ang)
    pts = []
    for i in range(n):
        t = 2 * math.pi * i / n
        x, y = rx * math.cos(t), ry * math.sin(t)
        pts.append((cx + x * ca - y * sa, cy + x * sa + y * ca))
    return pts


def petal(bx, by, length, width, ang, fill, outline):
    # cánh sen: elip dài, gốc đặt tại (bx, by)
    cx = bx + math.sin(ang) * length / 2
    cy = by - math.cos(ang) * length / 2
    d.polygon(ellipse_poly(cx, cy, width / 2, length / 2, ang), fill=fill, outline=outline, width=3 * S)


def lotus(cx, base_y, size):
    # lá sen phía sau
    for dx, sc in ((-1.1, 0.9), (1.15, 0.75)):
        lx, ly = cx + dx * size, base_y + 0.25 * size
        d.polygon(ellipse_poly(lx, ly, size * 0.75 * sc, size * 0.28 * sc, 0.12 * dx), fill=GREEN, outline=GREEN_D, width=3 * S)
        d.line([(lx, ly), (lx - dx * size * 0.4 * sc, ly - size * 0.05)], fill=GREEN_D, width=3 * S)
    # cuống
    d.line([(cx, base_y), (cx + size * 0.05, base_y + size * 0.6)], fill=GREEN_D, width=6 * S)
    # cánh: lớp sau nhạt, lớp trước đậm
    for ang, L, Wd, col in ((-1.0, 1.0, 0.42, PINK_L), (1.0, 1.0, 0.42, PINK_L),
                            (-0.55, 1.15, 0.5, PINK), (0.55, 1.15, 0.5, PINK), (0.0, 1.25, 0.55, PINK)):
        petal(cx, base_y, size * L, size * Wd, ang, col, PINK_D)
    # gân giữa cánh trước
    d.line([(cx, base_y - size * 0.15), (cx, base_y - size * 1.05)], fill=PINK_D, width=2 * S)
    d.ellipse([cx - size * 0.12, base_y - size * 0.2, cx + size * 0.12, base_y + size * 0.02], fill=GOLD)


# dải hoa văn giữa thân: viền trên/dưới + 8 bông sen lặp lại
top, bot = int(H * 0.30), int(H * 0.74)
for y in (top, bot):
    d.line([(0, y), (W, y)], fill=PINK_D, width=5 * S)
    d.line([(0, y + (8 if y == top else -8) * S), (W, y + (8 if y == top else -8) * S)], fill=PINK, width=2 * S)
n = 8
for i in range(n):
    x = (i + 0.5) * W / n
    lotus(x, bot - 0.12 * H, 0.26 * H * (1.0 if i % 2 == 0 else 0.85))
    # nụ sen nhỏ xen giữa
    bx = (i + 1.0) * W / n
    petal(bx, bot - 0.1 * H, 0.16 * H, 0.08 * H, 0.15, PINK, PINK_D)
    d.line([(bx, bot - 0.1 * H), (bx - 0.02 * H, bot - 0.02 * H)], fill=GREEN_D, width=4 * S)

img = img.filter(ImageFilter.GaussianBlur(S * 0.6)).resize((W // S, H // S), Image.LANCZOS)
img.save(OUT / "lotus_band.png")
print("Đã lưu", OUT / "lotus_band.png")
