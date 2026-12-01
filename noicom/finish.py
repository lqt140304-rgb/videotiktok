"""Bước ghép: khung hình + giọng đọc + SFX + phụ đề từng chữ + nhiệt kế + nhãn bộ phận -> MP4.

Chạy:  python noicom/finish.py [--font "Arial"] [--music nhac.mp3]
Ra:    noicom/build/final.mp4  (1080x1920, 30fps)

Muốn chỉnh vị trí/thời điểm: sửa các dict SUB_Y, LABELS, THERMO, SFX ngay bên dưới.
"""
import argparse
import json
import pathlib
import subprocess

ROOT = pathlib.Path(__file__).resolve().parent
BUILD = ROOT / "build"
SFX_DIR = ROOT / "assets" / "sfx"
W, H = 1080, 1920

# ------------------------------------------------------------------ CẤU HÌNH
# Vị trí dọc của phụ đề theo beat (toạ độ tâm chữ, màn 1080x1920).
# Beat máy quay ở đáy nồi -> đẩy chữ lên 1/3 trên để không che hình.
SUB_Y_DEFAULT = 960
SUB_Y = {"plate": 640, "magnet": 640, "curie": 640}

# Nhãn bộ phận: beat -> (chữ, x, y của chữ, điểm mũi tên chỉ tới (tx, ty))
LABELS = {
    "plate": ("MÂM NHIỆT", 80, 1380, (470, 1180)),
    "magnet": ("NAM CHÂM CẢM BIẾN", 80, 1380, (520, 1180)),
    "curie": ("CẦN GẠT", 80, 1380, (500, 1200)),
    "keepwarm": ("THANH LƯỠNG KIM", 80, 1380, (600, 1150)),
}

# Nhiệt kế góc phải trên: khung (x, y, rộng, cao)
THERMO = dict(x=740, y=110, w=290, h=330, step=0.1)
HOOK_TEMP = ("hook", "103°C")  # chữ to giữa màn ở beat hook

# SFX: (file, beat, offset, gain_dB, trim_to_beat)
#   offset: số giây tính từ đầu beat, hoặc chuỗi "65%" = 65% độ dài beat
#   gain_dB: so với file gốc (đã chuẩn hoá đỉnh 0.9); giữ thấp hơn giọng >= 12 dB
SFX = [
    ("click.wav", "hook", 1.6, -12, False),
    ("click.wav", "curie", "65%", -12, False),
    ("whoosh.wav", "xray", 0.0, -14, False),
    ("whoosh.wav", "magnet", 0.0, -14, False),
    ("boil.wav", "water", 0.0, -24, True),
    ("fire.wav", "history", 0.0, -24, True),
]

# ------------------------------------------------------------------ THAM SỐ
ap = argparse.ArgumentParser()
ap.add_argument("--font", default="Arial", help="Font có dấu tiếng Việt (Arial, Roboto, Be Vietnam Pro...)")
ap.add_argument("--music", help="File nhạc nền (tuỳ chọn), sẽ được giảm âm lượng")
ap.add_argument("--frames", default=str(BUILD / "frames" / "f_%04d.png"))
ap.add_argument("--ffmpeg", default="ffmpeg", help="Đường dẫn ffmpeg nếu chưa có trong PATH")
args = ap.parse_args()

tl = json.load(open(BUILD / "timeline.json", encoding="utf-8"))
segs = tl["segments"]
beats = {s["beat"]: s for s in segs}


def ts(t):
    t = max(t, 0)
    h, m = int(t // 3600), int(t % 3600 // 60)
    return f"{h}:{m:02d}:{t % 60:05.2f}"


def bgr(r, g, b, a=0):
    return f"&H{a:02X}{b:02X}{g:02X}{r:02X}"


def temp_color(c):
    if c < 60:
        return (80, 170, 255)   # xanh
    if c < 100:
        return (255, 150, 40)   # cam
    return (240, 50, 40)        # đỏ


# ------------------------------------------------------------------ ASS
F = args.font
ass = [
    "[Script Info]", "ScriptType: v4.00+", f"PlayResX: {W}", f"PlayResY: {H}", "WrapStyle: 2", "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, "
    "Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, "
    "MarginL, MarginR, MarginV, Encoding",
    f"Style: Word,{F},110,&H0000E1FF,&H000000FF,&H00000000,&H64000000,-1,0,0,0,100,100,0,0,1,7,3,5,0,0,0,1",
    f"Style: Draw,{F},20,&H00FFFFFF,&H000000FF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1",
    f"Style: Temp,{F},54,&H00FFFFFF,&H000000FF,&H00000000,&H64000000,-1,0,0,0,100,100,0,0,1,3,0,5,0,0,0,1",
    f"Style: Hook,{F},230,&H002832F0,&H000000FF,&H00FFFFFF,&H96000000,-1,0,0,0,100,100,0,0,1,10,6,5,0,0,0,1",
    f"Style: Label,{F},46,&H00FFFFFF,&H000000FF,&H00000000,&H78000000,-1,0,0,0,100,100,2,0,1,4,2,1,0,0,0,1",
    "", "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
]


def ev(start, end, style, text, layer=0):
    ass.append(f"Dialogue: {layer},{ts(start)},{ts(end)},{style},,0,0,0,,{text}")


# 1. Phụ đề từng chữ, vị trí theo beat
for seg in segs:
    y = SUB_Y.get(seg["beat"], SUB_Y_DEFAULT)
    for w in seg["words"]:
        word = w["w"].strip(".,!?…")
        ev(w["start"], w["end"], "Word", rf"{{\an5\pos(540,{y})\fscx80\fscy80\t(0,80,\fscx100\fscy100)}}{word}", 5)

# 2a. Hook: "103°C" to giữa màn hình, nảy mạnh rồi ẩn
hb = beats.get(HOOK_TEMP[0])
if hb:
    ev(0, hb["end"], "Hook",
       rf"{{\an5\pos(540,700)\fscx40\fscy40\t(0,180,\fscx118\fscy118)\t(180,320,\fscx100\fscy100)"
       rf"\t(1000,1150,\fscx108\fscy108)\t(1150,1300,\fscx100\fscy100)\fad(0,200)}}{HOOK_TEMP[1]}", 6)

# 2b. Nhiệt kế: vẽ bằng ASS drawing, cập nhật mỗi THERMO["step"] giây
X, Y, TW, TH = THERMO["x"], THERMO["y"], THERMO["w"], THERMO["h"]
tube_x, tube_w = X + 34, 30                   # ống thuỷ ngân
tube_top, tube_bot = Y + 30, Y + TH - 80
bulb_cx, bulb_cy, bulb_r = tube_x + tube_w / 2, Y + TH - 50, 34


def rect(x, y, w, h):
    return f"m {x:.0f} {y:.0f} l {x + w:.0f} {y:.0f} {x + w:.0f} {y + h:.0f} {x:.0f} {y + h:.0f}"


def circle(cx, cy, r):
    k = 0.5523 * r
    return (f"m {cx:.0f} {cy - r:.0f} b {cx + k:.0f} {cy - r:.0f} {cx + r:.0f} {cy - k:.0f} {cx + r:.0f} {cy:.0f} "
            f"b {cx + r:.0f} {cy + k:.0f} {cx + k:.0f} {cy + r:.0f} {cx:.0f} {cy + r:.0f} "
            f"b {cx - k:.0f} {cy + r:.0f} {cx - r:.0f} {cy + k:.0f} {cx - r:.0f} {cy:.0f} "
            f"b {cx - r:.0f} {cy - k:.0f} {cx - k:.0f} {cy - r:.0f} {cx:.0f} {cy - r:.0f}")


def draw(start, end, shape, color, alpha=0, layer=1, fade=""):
    ev(start, end, "Draw", rf"{{\an7\pos(0,0)\bord0\shad0\1c{color}\1a&H{alpha:02X}&{fade}\p1}}{shape}{{\p0}}", layer)


for i_seg, seg in enumerate(segs):
    if not seg.get("temp") or seg["beat"] == HOOK_TEMP[0]:
        continue
    t0, t1 = seg["start"], seg["end"]
    prev = segs[i_seg - 1] if i_seg > 0 else None
    nxt = segs[i_seg + 1] if i_seg + 1 < len(segs) else None
    # nối liền sang khoảng nghỉ trước beat sau để nhiệt kế không nhấp nháy
    t_end = nxt["start"] if nxt and nxt.get("temp") else t1
    a, b = seg["temp"]
    fade_in = "" if prev and prev.get("temp") and prev["beat"] != HOOK_TEMP[0] else r"\fad(200,0)"
    # khung nền + ống rỗng (giữ nguyên cả beat)
    draw(t0, t_end, rect(X, Y, TW, TH), bgr(0, 0, 0), 0x70, 1, fade_in)
    draw(t0, t_end, rect(tube_x - 4, tube_top - 4, tube_w + 8, tube_bot - tube_top + 8), bgr(255, 255, 255), 0x30, 2, fade_in)
    draw(t0, t_end, rect(tube_x, tube_top, tube_w, tube_bot - tube_top), bgr(40, 40, 40), 0, 3, fade_in)
    # vạch chia 0/50/100
    for c in (0, 50, 100):
        yy = tube_bot - (tube_bot - tube_top) * c / 110
        draw(t0, t_end, rect(tube_x + tube_w + 6, yy - 2, 16, 4), bgr(255, 255, 255), 0x20, 3, fade_in)
    # phần cột + bầu + số, đổi theo thời gian
    n = max(1, int((t_end - t0) / THERMO["step"]))
    for i in range(n):
        s0 = t0 + i * (t_end - t0) / n
        s1 = t0 + (i + 1) * (t_end - t0) / n
        f = min(1.0, (s0 - t0) / max(t1 - t0, 1e-6))
        c = a + (b - a) * f
        col = bgr(*temp_color(c))
        hfill = (tube_bot - tube_top) * min(max(c, 0), 110) / 110
        draw(s0, s1, rect(tube_x, tube_bot - hfill, tube_w, hfill + 10), col, 0, 4)
        draw(s0, s1, circle(bulb_cx, bulb_cy, bulb_r), col, 0, 4)
        ev(s0, s1, "Temp", rf"{{\an5\pos({X + 185},{Y + TH / 2:.0f})\1c{col}}}{c:.0f}°C", 5)

# 3. Nhãn bộ phận: chữ + gạch chân + đường kẻ chỉ vào bộ phận
for beat, (text, x, y, (tx, ty)) in LABELS.items():
    seg = beats.get(beat)
    if not seg:
        continue
    t0, t1 = seg["start"] + 0.2, seg["end"]
    fade = r"\fad(250,250)"
    ev(t0, t1, "Label", rf"{{\an1\pos({x},{y}){fade}}}{text}", 6)
    ul_w = len(text) * 30
    draw(t0, t1, rect(x, y + 10, ul_w, 5), bgr(255, 225, 0), 0, 6, fade)
    # đường kẻ mảnh từ đầu gạch chân tới bộ phận (vẽ dạng đa giác mảnh)
    x0, y0 = x + ul_w, y + 12
    dx, dy = tx - x0, ty - y0
    ln = max((dx * dx + dy * dy) ** 0.5, 1)
    px, py = -dy / ln * 2, dx / ln * 2
    line = f"m {x0 + px:.0f} {y0 + py:.0f} l {tx + px:.0f} {ty + py:.0f} {tx - px:.0f} {ty - py:.0f} {x0 - px:.0f} {y0 - py:.0f}"
    draw(t0, t1, line, bgr(255, 255, 255), 0x20, 6, fade)
    draw(t0, t1, circle(tx, ty, 10), bgr(255, 225, 0), 0, 6, fade)

(BUILD / "subs.ass").write_text("\n".join(ass), encoding="utf-8")

# ------------------------------------------------------------------ ÂM THANH
cmd = [args.ffmpeg, "-y", "-framerate", str(tl["fps"]), "-i", str(pathlib.Path(args.frames).resolve()),
       "-i", str((BUILD / "narration.wav").resolve())]
afil, mix = [], ["[nar]"]
afil.append("[1:a]aresample=48000,pan=stereo|c0=c0|c1=c0[nar]")
idx = 2
for k, (fname, beat, off, gain, trim) in enumerate(SFX):
    seg = beats.get(beat)
    if not seg:
        continue
    dur = seg["end"] - seg["start"]
    o = dur * float(off[:-1]) / 100 if isinstance(off, str) else off
    at = seg["start"] + o
    cmd += ["-i", str((SFX_DIR / fname).resolve())]
    chain = f"[{idx}:a]aresample=48000,pan=stereo|c0=c0|c1=c0,volume={gain}dB"
    if trim:
        chain += f",atrim=0:{dur:.2f},afade=t=out:st={max(dur - 0.6, 0):.2f}:d=0.6"
    chain += f",adelay={int(at * 1000)}|{int(at * 1000)}[s{k}]"
    afil.append(chain)
    mix.append(f"[s{k}]")
    idx += 1
if args.music:
    cmd += ["-stream_loop", "-1", "-i", str(pathlib.Path(args.music).resolve())]
    afil.append(f"[{idx}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=0.12[mus]")
    mix.append("[mus]")
afil.append(f"{''.join(mix)}amix=inputs={len(mix)}:duration=first:normalize=0,alimiter=limit=0.95[a]")

cmd += [
    "-filter_complex", f"[0:v]scale={W}:{H},ass=subs.ass[vout];" + ";".join(afil),
    "-map", "[vout]", "-map", "[a]", "-r", str(tl["fps"]),
    "-c:v", "libx264", "-crf", "18", "-preset", "slow", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k", "-shortest", str((BUILD / "final.mp4").resolve()),
]
# Chạy trong thư mục build: tránh lỗi dấu ":" của ổ đĩa Windows (C:\\) trong filter ass
subprocess.run(cmd, check=True, cwd=BUILD)
print("Xong:", BUILD / "final.mp4")
