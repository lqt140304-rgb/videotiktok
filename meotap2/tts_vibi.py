"""Giọng đọc qua API vibi (Eleven v4) có thẻ cảm xúc. Khóa API lấy từ biến môi trường VIBI_KEY (không ghi vào file).
Chạy: VIBI_KEY=... python3 tts_vibi.py  ->  build/narration.wav + build/timeline.json"""
import json, os, pathlib, re, subprocess, time, urllib.request, wave
import numpy as np

ROOT = pathlib.Path(__file__).parent; BUILD = ROOT / "build"; BUILD.mkdir(exist_ok=True)
KEY = os.environ.get("VIBI_KEY", "proxy-injected"); VOICE = "0LaAsXsT37yFLfYl1fZr"; BASE = "https://api.vibi.pro"
SR = 48000; GAP, PAUSE_SENT, SPEED = 0.4, 0.12, 1.1
cfg = json.loads((ROOT / "script.json").read_text(encoding="utf-8"))

# Thẻ cảm xúc cho từng cảnh (đặt ngay trước đoạn cần đọc theo cảm xúc đó)
TAGGED = {b["id"]: b["tagged"] for b in cfg["beats"]}
SPD = {b["id"]: b.get("speed", SPEED) for b in cfg["beats"]}
def req(path, body=None):
    r = urllib.request.Request(BASE + path, data=json.dumps(body).encode() if body else None, headers={"xi-api-key": KEY, "Content-Type": "application/json", "User-Agent": "curl/8.5.0"})
    return json.load(urllib.request.urlopen(r, timeout=60))
def tts(text, speed=SPEED):
    j = req(f"/v1/text-to-speech/{VOICE}", {"text": text, "model_id": "eleven_v4", "language_code": "vi", "voice_settings": {"speed": speed}})
    for _ in range(60):
        time.sleep(2); h = req(f"/v1/history/{j['id']}")
        if h["status"] == "completed": break
        if h["status"] in ("failed", "error"): raise RuntimeError(h)
    mp3 = urllib.request.urlopen(urllib.request.Request(h["result"]["audio_url"], headers={"User-Agent": "curl/8.5.0"}), timeout=60).read()
    p = subprocess.run(["ffmpeg", "-v", "error", "-i", "-", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-"], input=mp3, capture_output=True, check=True)
    return np.frombuffer(p.stdout, dtype=np.float32)
def trim(a, thr=0.012, pad=0.04):
    idx = np.where(np.abs(a) > thr)[0]
    return a if len(idx) == 0 else a[max(idx[0] - int(pad * SR), 0): idx[-1] + int(pad * SR)]
clean = lambda s: re.sub(r"\s+", " ", re.sub(r"\[[^\]]*\]", "", s)).strip()

chunks, beats, t = [], [], 0.0
for b in cfg["beats"]:
    start, words = t, []
    parts, tag = [], ""
    for x in re.split(r"(?<=[.?!])\s+", TAGGED[b["id"]]):   # câu không có thẻ thì mượn thẻ cảm xúc gần nhất
        x = x.strip()
        if not x: continue
        m = re.findall(r"\[[^\]]*\]", x)
        if m and x.startswith("["): tag = m[-1]
        elif tag: x = tag + " " + x
        if m: tag = m[-1]
        parts.append(x)
    for k, sent in enumerate(parts):
        cache = BUILD / f"v_{b['id']}_{k}.npy"
        if cache.exists(): audio = np.load(cache)
        else: audio = trim(tts(sent, SPD[b["id"]])); np.save(cache, audio)
        dur = len(audio) / SR; ws = clean(sent).split()
        wt = np.array([len(w) + 2 + (4 if w.endswith(",") else 0) for w in ws], dtype=float); e = np.concatenate([[0], np.cumsum(wt)]) / wt.sum() * dur
        words += [{"w": w, "s": round(t + e[i], 3), "e": round(t + e[i + 1], 3)} for i, w in enumerate(ws)]
        chunks.append(audio); t += dur
        if k < len(parts) - 1: ps = b.get("pause", PAUSE_SENT); chunks.append(np.zeros(int(ps * SR), dtype=np.float32)); t += ps
    beats.append({"id": b["id"], "shot": b["shot"], "start": round(start, 3), "end": round(t, 3), "words": words})
    print(f"{b['id']:8s} {t - start:5.1f}s", flush=True)
    g = b.get("gap", GAP); chunks.append(np.zeros(int(g * SR), dtype=np.float32)); t += g
full = np.concatenate(chunks)
with wave.open(str(BUILD / "narration.wav"), "wb") as f:
    f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(full, -1, 1) * 32767).astype(np.int16).tobytes())
json.dump({"total": round(t, 3), "beats": beats}, open(BUILD / "timeline.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("tổng", round(t, 1), "giây")
