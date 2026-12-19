"""Giọng đọc tạm bằng Piper (vi_VN-vais1000). Trên máy bạn có thể thay bằng VieNeu 'Hải Đăng'
miễn là giữ đầu ra: build/narration.wav + build/timeline.json (beat: start,end,words)."""
import json, wave, subprocess, os, sys, urllib.request
here = os.path.dirname(os.path.abspath(__file__)); B = os.path.join(here, "build"); os.makedirs(B, exist_ok=True)
M = os.path.join(B, "vi.onnx")
base = "https://huggingface.co/rhasspy/piper-voices/resolve/main/vi/vi_VN/vais1000/medium/vi_VN-vais1000-medium.onnx"
for u, p in ((base, M), (base + ".json", M + ".json")):
    if not os.path.exists(p): urllib.request.urlretrieve(u, p)
from piper import PiperVoice, SynthesisConfig
v = PiperVoice.load(M)
beats = json.load(open(os.path.join(here, "script.json")))["beats"]
GAP = 1.6; t = 0.0; tl = []; chunks = []
sr = v.config.sample_rate
for b in beats:
    wf = os.path.join(B, f"b_{b['id']}.wav")
    with wave.open(wf, "wb") as w: v.synthesize_wav(b["text"], w, syn_config=SynthesisConfig(length_scale=1.3))
    with wave.open(wf) as w: d = w.getnframes() / w.getframerate(); fr = w.readframes(w.getnframes())
    words = b["text"].split(); tot = sum(len(x) + 1 for x in words); c = t; ws = []
    for x in words:
        dd = d * (len(x) + 1) / tot; ws.append({"w": x, "s": round(c, 3), "e": round(c + dd, 3)}); c += dd
    tl.append({"id": b["id"], "shot": b["shot"], "start": round(t, 3), "end": round(t + d, 3), "words": ws})
    chunks.append(fr + b"\x00\x00" * int(sr * GAP)); t += d + GAP
with wave.open(os.path.join(B, "narration.wav"), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(b"".join(chunks))
json.dump({"total": round(t, 3), "beats": tl}, open(os.path.join(B, "timeline.json"), "w"), ensure_ascii=False, indent=1)
print("tổng", round(t, 1), "giây")
