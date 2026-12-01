"""Bước 1: tạo giọng đọc + timeline.

Chạy:  .venv-tts/bin/python video/tts.py
Ra:    video/build/narration.wav, video/build/timeline.json
"""
import json
import pathlib
import wave

import numpy as np
from vieneu import Vieneu

ROOT = pathlib.Path(__file__).parent
BUILD = ROOT / "build"
BUILD.mkdir(exist_ok=True)
GAP = 0.35  # giây nghỉ giữa các đoạn
LEAD = 0.3  # giây im lặng đầu video

cfg = json.loads((ROOT / "script.json").read_text(encoding="utf-8"))
tts = Vieneu()
sr = tts.sample_rate

chunks, segs, t = [np.zeros(int(LEAD * sr), dtype=np.float32)], [], LEAD
for i, seg in enumerate(cfg["segments"]):
    audio = np.asarray(tts.infer(seg["text"], voice=cfg["voice"]), dtype=np.float32).flatten()
    dur = len(audio) / sr
    # Thời gian từng chữ: chia theo độ dài ký tự (đủ khớp cho phụ đề từng chữ)
    words = seg["text"].split()
    weights = np.array([len(w) + 2 for w in words], dtype=float)
    edges = np.concatenate([[0], np.cumsum(weights)]) / weights.sum() * dur
    segs.append({
        "shot": seg["shot"], "text": seg["text"], "start": t, "end": t + dur,
        "words": [{"w": w, "start": t + edges[k], "end": t + edges[k + 1]} for k, w in enumerate(words)],
    })
    print(f"[{i}] {seg['shot']:14s} {dur:5.1f}s")
    chunks += [audio, np.zeros(int(GAP * sr), dtype=np.float32)]
    t += dur + GAP

full = np.concatenate(chunks)
pcm = (np.clip(full, -1, 1) * 32767).astype(np.int16)
with wave.open(str(BUILD / "narration.wav"), "wb") as f:
    f.setnchannels(1); f.setsampwidth(2); f.setframerate(sr); f.writeframes(pcm.tobytes())

json.dump({"fps": cfg["fps"], "duration": t + 0.5, "segments": segs},
          open(BUILD / "timeline.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"Tổng: {t:.1f}s -> {BUILD}")
