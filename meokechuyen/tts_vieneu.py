"""Giọng đọc VieNeu-TTS, giọng "Hải Đăng". Đọc từng câu riêng cho ngữ điệu tự nhiên.
Chạy:  <venv có vieneu>/bin/python tts.py   ->  build/narration.wav + build/timeline.json
(Không cài được VieNeu thì dùng tts_piper.py làm giọng tạm.)"""
import json, pathlib, re, wave, subprocess
import numpy as np
from vieneu import Vieneu

ROOT = pathlib.Path(__file__).parent; BUILD = ROOT / "build"; BUILD.mkdir(exist_ok=True)
GAP, PAUSE_SENT, SPEED = 0.6, 0.16, 1.2   # nghỉ giữa cảnh / giữa câu / tốc độ nói          # nghỉ giữa các cảnh / sau dấu . ? !
cfg = json.loads((ROOT / "script.json").read_text(encoding="utf-8"))
tts = Vieneu(); sr = tts.sample_rate

def trim(a, thr=0.012, pad=0.04):
    idx = np.where(np.abs(a) > thr)[0]
    return a if len(idx) == 0 else a[max(idx[0] - int(pad * sr), 0): idx[-1] + int(pad * sr)]

def speedup(a):
    p = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-", "-filter:a", f"atempo={SPEED}", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-"], input=a.astype(np.float32).tobytes(), capture_output=True, check=True)
    return np.frombuffer(p.stdout, dtype=np.float32)

def say(text):
    parts = [x.strip() for x in re.split(r"(?<=[.?!])\s+", text) if x.strip()]; out = []
    for k, sent in enumerate(parts):
        out.append((sent, trim(speedup(np.asarray(tts.infer(sent, voice=cfg["voice"], temperature=0.75), dtype=np.float32).flatten()))))
        if k < len(parts) - 1: out.append((None, np.zeros(int(PAUSE_SENT * sr), dtype=np.float32)))
    return out

chunks, beats, t = [], [], 0.0
for b in cfg["beats"]:
    start, words = t, []
    for sent, audio in say(b["text"]):
        dur = len(audio) / sr
        if sent:
            ws = sent.split(); wt = np.array([len(w) + 2 + (4 if w.endswith(",") else 0) for w in ws], dtype=float)
            e = np.concatenate([[0], np.cumsum(wt)]) / wt.sum() * dur
            words += [{"w": w, "s": round(t + e[k], 3), "e": round(t + e[k + 1], 3)} for k, w in enumerate(ws)]
        chunks.append(audio); t += dur
    beats.append({"id": b["id"], "shot": b["shot"], "start": round(start, 3), "end": round(t, 3), "words": words})
    print(f"{b['id']:8s} {t - start:5.1f}s")
    chunks.append(np.zeros(int(GAP * sr), dtype=np.float32)); t += GAP
full = np.concatenate(chunks)
with wave.open(str(BUILD / "narration.wav"), "wb") as f:
    f.setnchannels(1); f.setsampwidth(2); f.setframerate(sr); f.writeframes((np.clip(full, -1, 1) * 32767).astype(np.int16).tobytes())
json.dump({"total": round(t, 3), "beats": beats}, open(BUILD / "timeline.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("tổng", round(t, 1), "giây")
