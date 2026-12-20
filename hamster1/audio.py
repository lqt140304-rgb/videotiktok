"""Thu giọng 2 nhân vật qua vibi, xử lý giọng nội tâm Bánh Bao (cao hơn + vang nhẹ), ghép timeline.
python3 audio.py -> build/voice.wav + build/timeline.json"""
import json, pathlib, re, subprocess, wave
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from vibi import tts, SR
ROOT = pathlib.Path(__file__).parent; B = ROOT / "build"; B.mkdir(exist_ok=True)
VOICE = {"SEN": ("4Da3f5bM6ljtHx4eGQao", 1.08), "BB": ("0LaAsXsT37yFLfYl1fZr", .95)}
cfg = json.loads((ROOT / "script.json").read_text(encoding="utf-8"))
clean = lambda s: re.sub(r"\s+", " ", re.sub(r"\[[^\]]*\]", "", s)).strip()
def trim(a, thr=0.01, pad=0.03):
    idx = np.where(np.abs(a) > thr)[0]
    return a if len(idx) == 0 else a[max(idx[0] - int(pad * SR), 0): idx[-1] + int(pad * SR)]
def squeeze(a, maxgap=0.2, thr=0.012):
    """rút ngắn khoảng lặng dài bên trong câu"""
    win = int(.02 * SR); n = len(a) // win; env = np.array([np.abs(a[i * win:(i + 1) * win]).max() for i in range(n)])
    out, i = [], 0
    while i < n:
        if env[i] < thr:
            j = i
            while j < n and env[j] < thr: j += 1
            keep = min(j - i, int(maxgap / .02)); out.append(a[i * win:(i + keep) * win]); i = j
        else: out.append(a[i * win:(i + 1) * win]); i += 1
    out.append(a[n * win:]); return np.concatenate(out)
TEMPO = {"SEN": 1.2, "BB": 1.12}
def fx(a, who):
    a = squeeze(a)
    af = f"rubberband=tempo={TEMPO[who]}" + (":pitch=1.12:formant=preserved,highpass=f=110,aecho=0.85:0.5:38|76:0.22|0.09" if who == "BB" else "")
    p = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", af, "-f", "f32le", "-ar", str(SR), "-ac", "1", "-"], input=a.astype(np.float32).tobytes(), capture_output=True, check=True)
    return np.frombuffer(p.stdout, dtype=np.float32)
jobs = [(si, li, who, txt) for si, sc in enumerate(cfg["scenes"]) for li, (who, txt) in enumerate(sc["lines"])]
def go(j):
    si, li, who, txt = j; v, sp = VOICE[who]; a = trim(tts(v, txt, sp)); return (si, li), fx(a, who)
audio = dict(ThreadPoolExecutor(6).map(go, jobs))
def words_of(txt, dur, t0):
    ws = clean(txt).split(); wt = np.array([len(w) + 2 + (5 if re.search(r"[,.…!?:]$", w) else 0) for w in ws], float)
    e = np.concatenate([[0], np.cumsum(wt)]) / wt.sum() * dur
    return [{"w": w, "s": round(t0 + e[i], 3), "e": round(t0 + e[i + 1], 3)} for i, w in enumerate(ws)]
chunks, t, scenes = [], 0.0, []
def pad(s):
    global t; chunks.append(np.zeros(int(s * SR), np.float32)); t += s
for si, sc in enumerate(cfg["scenes"]):
    start = t; pad(sc.get("pre", 0.12)); lines = []
    for li, (who, txt) in enumerate(sc["lines"]):
        a = audio[(si, li)]; d = len(a) / SR
        lines.append({"who": who, "text": clean(txt), "s": round(t, 3), "e": round(t + d, 3), "words": words_of(txt, d, t)})
        chunks.append(a); t += d
        if li < len(sc["lines"]) - 1: pad((sc.get("gap") or [])[li] if li < len(sc.get("gap") or []) else 0.35)
    pad(sc.get("post", 0.5) * .8)
    scenes.append({"id": sc["id"], "start": round(start, 3), "end": round(t, 3), "lines": lines})
    print(sc["id"], round(t - start, 2), flush=True)
full = np.concatenate(chunks)
with wave.open(str(B / "voice.wav"), "wb") as f:
    f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(full, -1, 1) * 32767).astype(np.int16).tobytes())
json.dump({"total": round(t, 3), "scenes": scenes}, open(B / "timeline.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("tổng", round(t, 1), "giây")
