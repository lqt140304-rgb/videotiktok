"""Trộn giọng đọc + tiếng động + nhạc nền -> build/mix.wav.
Nhạc tự hạ nhỏ khi Bé Cam nói (ducking); cuối cùng chuẩn hoá -14 LUFS, đỉnh thật -1.5 dB (chuẩn TikTok)."""
import numpy as np, subprocess, json
from snd import *

voice = read('build/narration.wav')[0]
music, fx = read('build/music.wav'), read('build/sfx.wav')
music = np.array([band(c, 55, None, 2) for c in music]); fx = np.array([band(c, 32, None, 3) for c in fx])   # bỏ ù siêu trầm
n = max(len(voice), music.shape[1], fx.shape[1]); pad_ = lambda a: np.pad(a, [(0, 0)] * (a.ndim - 1) + [(0, n - a.shape[-1])])
voice, music, fx = pad_(voice), pad_(music), pad_(fx)

# giọng: cắt ù dưới 70 Hz, thêm chút vang phòng rất nhẹ cho hoà vào cảnh
voice = band(voice, 70, None)
V2 = pan(voice, 0); V2 = reverb(V2, make_ir(.45, .005, 7000, 41), .05)

# ducking: bao hình giọng (lên nhanh 15 ms, xuống chậm 300 ms) -> nhạc giảm tới 9 dB
hop = 240; fr = np.sqrt(np.convolve(voice ** 2, np.ones(hop) / hop, 'same'))[::hop]
lvl = np.clip((20 * np.log10(fr + 1e-6) + 45) / 20, 0, 1)
sm = np.zeros_like(lvl); a_up, a_dn = 1 - np.exp(-hop / SR / .015), 1 - np.exp(-hop / SR / .3)
for i in range(1, len(lvl)): sm[i] = sm[i - 1] + (lvl[i] - sm[i - 1]) * (a_up if lvl[i] > sm[i - 1] else a_dn)
duck = db(-9 * np.interp(np.arange(n) / hop, np.arange(len(sm)), sm))

vr = np.sqrt((voice[np.abs(voice) > .02] ** 2).mean()); V2 *= db(-16) / vr   # giọng về -16 dB làm mốc
mix = V2 + music * db(-5) * duck + fx * 2
write('build/mix_raw.wav', mix / max(1, np.abs(mix).max() * 1.05))

# chuẩn hoá: đo độ to (LUFS) bằng ffmpeg, đưa về -14, rồi chặn đỉnh nhẹ (nhìn trước 5 ms) để không vỡ tiếng
def lufs(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(json.loads(r[r.rindex('{'):r.rindex('}') + 1])['input_i'])


def limit(x, thr=db(-2.3), look=.005, rel=.08):
    b = 48; nb = x.shape[1] // b + 1; xp = np.pad(np.abs(x).max(0), (0, nb * b - x.shape[1])).reshape(nb, b).max(1)
    g = np.minimum(1, thr / np.maximum(xp, 1e-9)); L = int(look * SR / b) + 1
    g = np.array([g[max(0, i - L):i + L + 1].min() for i in range(nb)])          # nhìn trước/sau
    k = np.exp(-b / SR / rel); out = g.copy()
    for i in range(1, nb): out[i] = min(g[i], out[i - 1] * k + (1 - k) * g[i])  # nhả chậm
    gs = np.repeat(out, b)[:x.shape[1]]; gs = np.convolve(gs, np.ones(b) / b, 'same')
    return x * gs


x = mix
for _ in range(2):
    write('build/mix_raw.wav', x / max(1, np.abs(x).max()) * .5); gain = db(-14 - lufs('build/mix_raw.wav')) * .5 / max(1, np.abs(x).max())
    x = limit(x * gain)
write('build/mix.wav', x)
print('mix ok', lufs('build/mix.wav'), 'LUFS, đỉnh', round(20 * np.log10(np.abs(x).max()), 1), 'dB')
import os
os.remove('build/mix_raw.wav')
