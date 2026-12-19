"""Giọng đọc qua API vibi (Eleven v4) có thẻ cảm xúc. Khóa API lấy từ biến môi trường VIBI_KEY (không ghi vào file).
Chạy: VIBI_KEY=... python3 tts_vibi.py  ->  build/narration.wav + build/timeline.json"""
import json, os, pathlib, re, subprocess, time, urllib.request, wave
import numpy as np

ROOT = pathlib.Path(__file__).parent; BUILD = ROOT / "build"; BUILD.mkdir(exist_ok=True)
KEY = os.environ["VIBI_KEY"]; VOICE = "0LaAsXsT37yFLfYl1fZr"; BASE = "https://api.vibi.pro"
SR = 48000; GAP, PAUSE_SENT, SPEED = 0.55, 0.14, 1.12
cfg = json.loads((ROOT / "script.json").read_text(encoding="utf-8"))

# Thẻ cảm xúc cho từng cảnh (đặt ngay trước đoạn cần đọc theo cảm xúc đó)
TAGGED = {
 "hook": "[cheerful] Mèo con hai tháng tuổi trông khỏe re, [concerned] nhưng thật ra bé chưa an toàn đâu.",
 "mom": "[warmly] Lúc mới sinh, mèo con được mẹ truyền kháng thể qua sữa đầu.",
 "shield": "[gently] Kháng thể này như một lớp áo giáp nhỏ, [reassuring] bảo vệ bé khỏi bệnh.",
 "fade": "[sadly] Nhưng lớp áo giáp ấy mỏng dần theo từng tuần.",
 "two": "[worried] Đến khoảng hai tháng tuổi, áo giáp yếu đi, [serious] mầm bệnh bắt đầu có cửa vào.",
 "virus": "[serious] Mèo con hay gặp bốn nhóm bệnh: [slowly] giảm bạch cầu, viêm mũi khí quản, calicivirus, và chlamydia gây viêm kết mạc.",
 "spread": "[alarmed] Chúng lây rất dễ, qua chất thải, nước mũi, [surprised] và cả quần áo, giày dép của người.",
 "weak": "[worried] Mèo con còn bé, sức đề kháng chưa đủ, [serious] nên bệnh có thể nặng rất nhanh.",
 "stray": "[curious] Với mèo nhặt ngoài đường, càng cần để ý, [thoughtful] vì mình không biết mẹ bé đã từng tiêm hay chưa.",
 "vaccine": "[excited] Vắc xin phối hợp bốn bệnh giống như cho cơ thể xem trước mặt kẻ thù.",
 "dose1": "[cheerful] Mũi đầu tiên tiêm khoảng tám tuần tuổi, [encouraging] giúp cơ thể bắt đầu học cách phòng thủ.",
 "why": "[thoughtful] Nhưng kháng thể mẹ còn sót có thể cản vắc xin, [emphasis] nên một mũi là chưa đủ.",
 "dose2": "[cheerful] Vì vậy phải nhắc lại sau ba đến bốn tuần.",
 "final": "[excited] Mũi cuối cùng khi bé đủ mười sáu tuần tuổi, [proud] lúc này áo giáp mới thật sự vững.",
 "rabies": "[calmly] Vắc xin dại thường tiêm khoảng mười hai đến mười sáu tuần.",
 "home": "[serious] Trong lúc chưa tiêm đủ, hãy giữ bé ở trong nhà, [firmly] tránh tiếp xúc mèo lạ.",
 "after": "[gently] Sau tiêm, bé có thể hơi lờ đờ một hai hôm. [softly] Cho bé nghỉ ngơi và theo dõi nhé.",
 "vet": "[friendly] Lịch cụ thể tùy từng bé, hãy hỏi bác sĩ thú y.",
 "recap": "[cheerful] Nhớ nhé: [slowly] tám tuần, mười hai tuần, mười sáu tuần. [warmly] Mỗi mũi tiêm là thêm một lớp áo giáp.",
 "outro": "[warmly] Bé nhà bạn đã tiêm đủ mũi chưa?",
}
def req(path, body=None):
    r = urllib.request.Request(BASE + path, data=json.dumps(body).encode() if body else None, headers={"xi-api-key": KEY, "Content-Type": "application/json", "User-Agent": "curl/8.5.0"})
    return json.load(urllib.request.urlopen(r, timeout=60))
def tts(text):
    j = req(f"/v1/text-to-speech/{VOICE}", {"text": text, "model_id": "eleven_v4", "language_code": "vi", "voice_settings": {"speed": SPEED}})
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
    parts = [x.strip() for x in re.split(r"(?<=[.?!])\s+", TAGGED[b["id"]]) if x.strip()]
    for k, sent in enumerate(parts):
        cache = BUILD / f"v_{b['id']}_{k}.npy"
        if cache.exists(): audio = np.load(cache)
        else: audio = trim(tts(sent)); np.save(cache, audio)
        dur = len(audio) / SR; ws = clean(sent).split()
        wt = np.array([len(w) + 2 + (4 if w.endswith(",") else 0) for w in ws], dtype=float); e = np.concatenate([[0], np.cumsum(wt)]) / wt.sum() * dur
        words += [{"w": w, "s": round(t + e[i], 3), "e": round(t + e[i + 1], 3)} for i, w in enumerate(ws)]
        chunks.append(audio); t += dur
        if k < len(parts) - 1: chunks.append(np.zeros(int(PAUSE_SENT * SR), dtype=np.float32)); t += PAUSE_SENT
    beats.append({"id": b["id"], "shot": b["shot"], "start": round(start, 3), "end": round(t, 3), "words": words})
    print(f"{b['id']:8s} {t - start:5.1f}s", flush=True)
    chunks.append(np.zeros(int(GAP * SR), dtype=np.float32)); t += GAP
full = np.concatenate(chunks)
with wave.open(str(BUILD / "narration.wav"), "wb") as f:
    f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(full, -1, 1) * 32767).astype(np.int16).tobytes())
json.dump({"total": round(t, 3), "beats": beats}, open(BUILD / "timeline.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("tổng", round(t, 1), "giây")
