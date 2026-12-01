"""Bước 3: ghép khung hình + giọng đọc + phụ đề từng chữ -> MP4.

Chạy:  python video/finish.py [--font "Arial"] [--music nhac.mp3]
Ra:    video/build/final.mp4
"""
import argparse
import json
import pathlib
import subprocess

ROOT = pathlib.Path(__file__).resolve().parent
BUILD = ROOT / "build"

ap = argparse.ArgumentParser()
ap.add_argument("--font", default="Arial", help="Font có dấu tiếng Việt (Arial, Roboto, Be Vietnam Pro...)")
ap.add_argument("--music", help="File nhạc nền (tuỳ chọn), sẽ được giảm âm lượng")
ap.add_argument("--frames", default=str(BUILD / "frames" / "f_%04d.png"))
ap.add_argument("--ffmpeg", default="ffmpeg", help="Đường dẫn ffmpeg nếu chưa có trong PATH")
args = ap.parse_args()

tl = json.load(open(BUILD / "timeline.json", encoding="utf-8"))


def ts(t):
    h, m = int(t // 3600), int(t % 3600 // 60)
    return f"{h}:{m:02d}:{t % 60:05.2f}"


# Phụ đề kiểu TikTok: một chữ một lần, chữ vàng viền đen, giữa màn hình
ass = [
    "[Script Info]", "ScriptType: v4.00+", "PlayResX: 1080", "PlayResY: 1920", "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, Outline, Shadow, Alignment, MarginV",
    f"Style: Word,{args.font},110,&H0000E1FF,&H00000000,&H64000000,-1,7,3,5,0",
    "", "[Events]", "Format: Layer, Start, End, Style, Text",
]
for seg in tl["segments"]:
    for w in seg["words"]:
        word = w["w"].strip(".,!?…")
        pop = r"{\fscx80\fscy80\t(0,80,\fscx100\fscy100)}"  # hiệu ứng nảy nhẹ
        ass.append(f"Dialogue: 0,{ts(w['start'])},{ts(w['end'])},Word,{pop}{word}")
(BUILD / "subs.ass").write_text("\n".join(ass), encoding="utf-8")

cmd = [args.ffmpeg, "-y", "-framerate", str(tl["fps"]), "-i", str(pathlib.Path(args.frames).resolve()), "-i", str(BUILD / "narration.wav")]
if args.music:
    cmd += ["-stream_loop", "-1", "-i", str(pathlib.Path(args.music).resolve())]
    audio = "[1:a]volume=1.0[v];[2:a]volume=0.12[m];[v][m]amix=inputs=2:duration=first[a]"
else:
    audio = "[1:a]anull[a]"
cmd += [
    "-filter_complex", f"[0:v]scale=1080:1920,ass=subs.ass[vout];{audio}",
    "-map", "[vout]", "-map", "[a]",
    "-c:v", "libx264", "-crf", "18", "-preset", "slow", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k", "-shortest", str(BUILD / "final.mp4"),
]
# Chạy trong thư mục build: tránh lỗi dấu ":" của ổ đĩa Windows (C:\\) trong filter ass
subprocess.run(cmd, check=True, cwd=BUILD)
print("Xong:", BUILD / "final.mp4")
