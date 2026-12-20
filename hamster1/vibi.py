"""Gọi vibi (Eleven v4). Không cần khóa trong file: proxy gắn sẵn. Có cache theo nội dung."""
import hashlib, json, pathlib, subprocess, time, urllib.request
import numpy as np
BASE = "https://api.vibi.pro"; SR = 48000
CACHE = pathlib.Path(__file__).parent / "cache"; CACHE.mkdir(exist_ok=True)
H = {"Content-Type": "application/json", "User-Agent": "curl/8.5.0", "xi-api-key": "proxy"}
def req(path, body=None):
    r = urllib.request.Request(BASE + path, data=json.dumps(body).encode() if body else None, headers=H)
    return json.load(urllib.request.urlopen(r, timeout=90))
def tts(voice, text, speed=1.0):
    key = hashlib.md5(f"{voice}|{text}|{speed}".encode()).hexdigest()[:16]; f = CACHE / f"{key}.mp3"
    if not f.exists():
        for attempt in range(3):
            try:
                j = req(f"/v1/text-to-speech/{voice}", {"text": text, "model_id": "eleven_v4", "language_code": "vi", "voice_settings": {"speed": speed}})
                for _ in range(90):
                    time.sleep(2); h = req(f"/v1/history/{j['id']}")
                    if h["status"] == "completed": break
                    if h["status"] in ("failed", "error"): raise RuntimeError(h)
                f.write_bytes(urllib.request.urlopen(urllib.request.Request(h["result"]["audio_url"], headers={"User-Agent": "curl/8.5.0"}), timeout=90).read()); break
            except Exception as e:
                print("retry", e); time.sleep(5)
    p = subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-f", "f32le", "-ar", str(SR), "-ac", "1", "-"], capture_output=True, check=True)
    return np.frombuffer(p.stdout, dtype=np.float32)
