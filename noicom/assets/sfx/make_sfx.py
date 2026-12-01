"""Tự tổng hợp hiệu ứng âm thanh (không cần API, không bản quyền).

Chạy:  python noicom/assets/sfx/make_sfx.py   (cần numpy)
Ra:    click.wav, whoosh.wav, boil.wav, fire.wav cùng thư mục
"""
import pathlib
import wave

import numpy as np

SR = 48000
OUT = pathlib.Path(__file__).resolve().parent
rng = np.random.default_rng(7)


def save(name, a, peak=0.9):
    a = a / (np.max(np.abs(a)) + 1e-9) * peak
    pcm = (np.clip(a, -1, 1) * 32767).astype(np.int16)
    with wave.open(str(OUT / name), "wb") as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes(pcm.tobytes())


def lowpass(x, cutoff):
    # lọc thông thấp 1 cực, đơn giản
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x); acc = 0.0
    for i, v in enumerate(x):
        acc = (1 - a) * v + a * acc
        y[i] = acc
    return y


def t(sec):
    return np.arange(int(sec * SR)) / SR


# 1. "Tách": hai cú click nhựa ngắn sát nhau
tt = t(0.25)
click = np.zeros_like(tt)
for off, amp in ((0.0, 1.0), (0.018, 0.6)):
    m = tt >= off
    tau = tt[m] - off
    click[m] += amp * (rng.standard_normal(m.sum()) * np.exp(-tau * 900)
                       + np.sin(2 * np.pi * 2600 * tau) * np.exp(-tau * 400) * 0.6)
save("click.wav", click)

# 2. "Vù": noise lọc, tần số quét lên rồi xuống, to dần rồi tắt
tt = t(0.9)
n = rng.standard_normal(len(tt))
env = np.sin(np.pi * tt / tt[-1]) ** 2
sweep = np.zeros_like(n)
for lo, hi in ((300, 3000),):
    # trộn 2 dải lọc với tỉ lệ thay đổi theo thời gian
    low, high = lowpass(n, lo), lowpass(n, hi)
    mix = np.clip(tt / tt[-1] * 1.6, 0, 1)
    sweep = low * (1 - mix) + (high - low) * mix
save("whoosh.wav", sweep * env)

# 3. Nước sôi lục bục: nhiều bọt (sin giảm dần, tần số ngẫu nhiên) trên nền noise trầm
tt = t(6.0)
boil = lowpass(rng.standard_normal(len(tt)), 400) * 0.25
for _ in range(260):
    st = rng.uniform(0, 5.9); f0 = rng.uniform(250, 900)
    i0 = int(st * SR); L = int(0.06 * SR)
    tau = np.arange(L) / SR
    boil[i0:i0 + L] += np.sin(2 * np.pi * f0 * (1 + 3 * tau) * tau) * np.exp(-tau * 70) * rng.uniform(0.3, 1)
fade = np.minimum(1, np.minimum(tt / 0.5, (tt[-1] - tt) / 0.5))
save("boil.wav", boil * fade)

# 4. Lửa tí tách: rì rào trầm + tiếng nổ lách tách ngẫu nhiên
tt = t(5.0)
fire = lowpass(rng.standard_normal(len(tt)), 250) * 0.5
for _ in range(90):
    i0 = int(rng.uniform(0, 4.95) * SR); L = int(0.012 * SR)
    fire[i0:i0 + L] += rng.standard_normal(L) * np.exp(-np.arange(L) / SR * 500) * rng.uniform(0.5, 2)
fade = np.minimum(1, np.minimum(tt / 0.4, (tt[-1] - tt) / 0.6))
save("fire.wav", fire * fade)
print("Đã tạo SFX trong", OUT)
