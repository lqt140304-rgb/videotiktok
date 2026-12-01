"""Bước 1: tạo giọng đọc + timeline.

Chạy:  .venv-tts/bin/python video/tts.py
Ra:    video/build/narration.wav, video/build/timeline.json
"""
import json
import pathlib
import wave

import re

import numpy as np
from vieneu import Vieneu

ROOT = pathlib.Path(__file__).parent
BUILD = ROOT / "build"
BUILD.mkdir(exist_ok=True)
GAP = 0.45  # giây nghỉ giữa các đoạn
PAUSE_SENT = 0.28  # nghỉ sau dấu . ? !
PAUSE_COMMA = 0.12  # nghỉ sau dấu phẩy (chỉ khi tách câu dài)
LEAD = 0.0  # không im lặng đầu video: giữ chân 2 giây đầu

cfg = json.loads((ROOT / "script.json").read_text(encoding="utf-8"))
tts = Vieneu()
sr = tts.sample_rate



def trim(a, thr=0.012, pad=0.04):
    """Cắt khoảng lặng thừa đầu/cuối để tự đặt nhịp nghỉ."""
    idx = np.where(np.abs(a) > thr)[0]
    if len(idx) == 0:
        return a
    p = int(pad * sr)
    return a[max(idx[0] - p, 0): idx[-1] + p]


def say(text):
    """Đọc từng câu riêng: ngữ điệu tự nhiên hơn đọc cả đoạn dài."""
    parts = [x.strip() for x in re.split(r"(?<=[.?!])\s+", text) if x.strip()]
    out = []
    for k, sent in enumerate(parts):
        a = trim(np.asarray(tts.infer(sent, voice=cfg["voice"], temperature=0.75), dtype=np.float32).flatten())
        out.append((sent, a))
        if k < len(parts) - 1:
            out.append((None, np.zeros(int(PAUSE_SENT * sr), dtype=np.float32)))
    return out


chunks, segs, t = [np.zeros(int(LEAD * sr), dtype=np.float32)], [], LEAD
for i, seg in enumerate(cfg["segments"]):
    seg_start, words = t, []
    for sent, audio in say(seg["text"]):
        dur = len(audio) / sr
        if sent:
            # Thời gian từng chữ trong câu: chia theo độ dài ký tự (+ thêm cho dấu phẩy)
            ws = sent.split()
            weights = np.array([len(w) + 2 + (4 if w.endswith(",") else 0) for w in ws], dtype=float)
            edges = np.concatenate([[0], np.cumsum(weights)]) / weights.sum() * dur
            words += [{"w": w, "start": t + edges[k], "end": t + edges[k + 1]} for k, w in enumerate(ws)]
        chunks.append(audio)
        t += dur
    segs.append({"beat": seg["beat"], "temp": seg.get("temp"), "text": seg["text"], "start": seg_start, "end": t, "words": words})
    print(f"[{i}] {seg["beat"]:10s} {t - seg_start:5.1f}s")
    chunks.append(np.zeros(int(GAP * sr), dtype=np.float32))
    t += GAP

full = np.concatenate(chunks)
pcm = (np.clip(full, -1, 1) * 32767).astype(np.int16)
with wave.open(str(BUILD / "narration.wav"), "wb") as f:
    f.setnchannels(1); f.setsampwidth(2); f.setframerate(sr); f.writeframes(pcm.tobytes())

json.dump({"fps": cfg["fps"], "duration": t + 0.5, "segments": segs},
          open(BUILD / "timeline.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"Tổng: {t:.1f}s -> {BUILD}")
