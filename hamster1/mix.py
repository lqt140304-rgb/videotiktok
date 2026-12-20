"""Hiệu ứng âm thanh + nhạc nền tự tổng hợp, trộn với giọng -> build/mix.wav
Phần 1-2: nhạc vui nhẹ (marimba + pizzicato bass). Phần 3 (từ cảnh 17): piano êm."""
import numpy as np, json, wave, subprocess, os
here = os.path.dirname(os.path.abspath(__file__)); sr = 48000
D = json.load(open(f'{here}/build/sfx.json')); TL = json.load(open(f'{here}/build/timeline.json'))
total = TL['total'] + .3; N = int(total * sr)
rs = np.random.default_rng(3)
def rd(p):
    a = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(sr), '-'], capture_output=True).stdout
    return np.frombuffer(a, np.float32).copy()
voice = rd(f'{here}/build/voice.wav'); voice = np.pad(voice, (0, max(0, N - len(voice))))[:N]
T = lambda d: np.arange(int(d * sr)) / sr
env = lambda t, a, d: (1 - np.exp(-t / a)) * np.exp(-t / d)
noise = lambda n: rs.standard_normal(n)
def lp(x, k):  # lọc thông thấp 1 cực
    y = np.empty_like(x); acc = 0.
    for i in range(len(x)): acc += k * (x[i] - acc); y[i] = acc
    return y
def sfx(n, d):
    if n == 'pop':
        t = T(.18); f = 500 + 900 * np.exp(-t * 30); return np.sin(2 * np.pi * np.cumsum(f) / sr) * env(t, .002, .05) * .5
    if n == 'whoosh':
        t = T(.6); x = lp(noise(len(t)), .08); return x * np.sin(np.pi * t / .6) ** 2 * 1.2
    if n == 'xray':
        t = T(.9); f = 300 + 900 * t; return (np.sin(2 * np.pi * np.cumsum(f) / sr) * .3 + np.sin(2 * np.pi * np.cumsum(f * 1.5) / sr) * .15) * np.sin(np.pi * t / .9) * .5
    if n == 'paper':
        t = T(.35); return lp(noise(len(t)), .5) * env(t, .01, .08) * .35 * (1 + .5 * np.sin(t * 90))
    if n == 'stuff':  # "phụt"
        t = T(.22); x = lp(noise(len(t)), .15) * env(t, .003, .05); f = 180 * np.exp(-t * 8); return (x * .9 + np.sin(2 * np.pi * np.cumsum(f) / sr) * env(t, .002, .06) * .6) * .7
    if n == 'tenten':
        out = np.zeros(int(1.0 * sr))
        for i, (m, t0) in enumerate([(72, 0), (79, .22)]):
            t = T(.75); f = 440 * 2 ** ((m - 69) / 12); w = (np.sin(2 * np.pi * f * t) + .3 * np.sin(4 * np.pi * f * t)) * env(t, .004, .25) * .35
            s = int(t0 * sr); out[s:s + len(w)] += w[:len(out) - s]
        return out
    if n == 'seeds':
        out = np.zeros(int(1.3 * sr))
        for i in range(55):
            s = int((rs.random() ** 1.5) * 1.1 * sr); t = T(.02); w = np.sin(2 * np.pi * (2500 + rs.random() * 2500) * t) * np.exp(-t * 400) * .25 * rs.random()
            out[s:s + len(w)] += w
        return out
    if n == 'sniff':
        out = np.zeros(int(1.2 * sr))
        for k in range(3):
            t = T(.18); w = lp(noise(len(t)), .3) * np.sin(np.pi * t / .18) * .3; s = int(k * .3 * sr); out[s:s + len(w)] += w
        return out
    if n == 'lid':
        t = T(.4); return (np.sin(2 * np.pi * 220 * t) + .5 * np.sin(2 * np.pi * 523 * t)) * env(t, .001, .08) * .35 + lp(noise(len(t)), .3) * env(t, .001, .02) * .3
    if n == 'plop':
        t = T(.25); f = 260 * np.exp(-t * 6); return np.sin(2 * np.pi * np.cumsum(f) / sr) * env(t, .002, .06) * .5
    if n == 'knock':  # cộc cộc lên thanh kim loại
        out = np.zeros(int(.5 * sr))
        for k in range(2):
            t = T(.3); w = (np.sin(2 * np.pi * 1850 * t) * .5 + np.sin(2 * np.pi * 2730 * t) * .3 + np.sin(2 * np.pi * 900 * t) * .4) * np.exp(-t * 35) + lp(noise(len(t)), .6) * np.exp(-t * 300) * .5
            s = int(k * .14 * sr); out[s:s + len(w)] += w * .45
        return out
    if n == 'bite':
        t = T(.15); return lp(noise(len(t)), .7) * env(t, .001, .02) * .6 + np.sin(2 * np.pi * 1200 * t) * env(t, .001, .03) * .2
    if n == 'dig':
        out = np.zeros(int(1.2 * sr))
        for k in range(8):
            t = T(.1); w = lp(noise(len(t)), .4) * np.sin(np.pi * t / .1) * .25; s = int(k * .14 * sr); out[s:s + len(w)] += w
        return out
    if n == 'wheel':  # lạch cạch bánh xe
        t = T(d); x = np.zeros(len(t)); per = int(sr / 11)
        for s in range(0, len(t), per):
            tt = T(.03); w = np.sin(2 * np.pi * 3100 * tt) * np.exp(-tt * 250) * .18 + noise(len(tt)) * np.exp(-tt * 400) * .08
            x[s:s + len(w)] += w[:len(x) - s]
        x += lp(noise(len(t)), .05) * .05
        fade = np.minimum(1, np.minimum(t / .3, (d - t) / .4)); return x * fade
    if n == 'sparkle':
        out = np.zeros(int(1.2 * sr))
        for k, m in enumerate([84, 88, 91, 96]):
            t = T(.6); w = np.sin(2 * np.pi * 440 * 2 ** ((m - 69) / 12) * t) * env(t, .002, .15) * .18; s = int(k * .08 * sr); out[s:s + len(w)] += w
        return out
    if n == 'puff':
        t = T(.3); return lp(noise(len(t)), .2) * env(t, .005, .08) * .7
    if n == 'ding':
        t = T(1.2); f = 1318; return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.76 * t)) * env(t, .002, .35) * .25
    raise ValueError(n)
fx = np.zeros(N)
for e in D['sfx']:
    w = sfx(e['n'], e['d']) * e['v']; s = int(e['t'] * sr)
    if s >= N: continue
    fx[s:s + len(w)] += w[:N - s]
# ---- nhạc ----
mus = np.zeros(N); p3 = D['music']['part3']
f_ = lambda m: 440 * 2 ** ((m - 69) / 12)
def add(w, t0):
    s = int(t0 * sr)
    if s < N: mus[s:s + len(w)] += w[:N - s]
def marimba(m, d=.5, a=.2):
    t = T(d); f = f_(m); return (np.sin(2 * np.pi * f * t) + .25 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 30)) * env(t, .002, .14) * a
def pizz(m, a=.28):
    t = T(.5); f = f_(m); return (np.sin(2 * np.pi * f * t) + .3 * np.sin(4 * np.pi * f * t)) * env(t, .004, .12) * a
def piano(m, d=2.5, a=.2):
    t = T(d); f = f_(m); w = sum(np.sin(2 * np.pi * f * h * t * (1 + .0004 * h)) * np.exp(-t * (1.2 + h * .9)) / h ** 1.3 for h in range(1, 6))
    return w * (1 - np.exp(-t * 300)) * a
bpm = 104; b = 60 / bpm
prog = [[60, 64, 67], [57, 60, 64], [62, 65, 69], [55, 59, 62]]
pat = [0, 2, 1, 2, None, 2, 1, 0]
t0 = 0.0; bar = 0
while t0 < p3 - .1:
    ch = prog[bar % 4]
    add(pizz(ch[0] - 24), t0); add(pizz(ch[0] - 24 + 7, .2), t0 + 2 * b)
    for j, k in enumerate(pat):
        tt = t0 + j * b / 2
        if tt >= p3 - .1: break
        if k is not None: add(marimba(ch[k] + 12, a=.16 if j % 2 else .2), tt)
    t0 += 4 * b; bar += 1
# phần 3: piano chậm
bp = 60 / 76; prog3 = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]]; t0 = p3 + .2; bar = 0
while t0 < total:
    ch = prog3[bar % 4]
    add(piano(ch[0] - 12, 4.0, .22), t0)
    for j, k in enumerate([0, 1, 2, 1, 2, 1]):
        add(piano(ch[k] + 12, 2.0, .13), t0 + j * bp * 4 / 6)
    if bar % 2 == 1: add(piano(ch[2] + 24, 2.5, .08), t0 + bp * 2)
    t0 += bp * 4; bar += 1
# chuyển phần: nhạc 1-2 tắt dần trước cảnh 17
tt = np.arange(N) / sr
mus *= np.where(tt < p3, np.clip((p3 + .1 - tt) / .6, 0, 1), 1)
mus *= np.minimum(1, np.minimum(tt / .5, (total - tt) / 1.5))
mus /= np.abs(mus).max()
# hạ nhạc khi có lời (sidechain mượt)
e = np.abs(voice); k = int(.05 * sr); e = np.convolve(e, np.ones(k) / k, 'same')
duck = 1 - .55 * np.clip(e / .03, 0, 1)
duck = np.convolve(duck, np.ones(int(.25 * sr)) / int(.25 * sr), 'same')
mix = voice * 1.0 + fx * .55 + mus * .13 * duck
mix = mix / max(1, np.abs(mix).max() / .95)
with wave.open(f'{here}/build/mix.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((mix * 32767).astype('<i2').tobytes())
print('mix', round(total, 2), 's', 'peak voice', round(float(np.abs(voice).max()), 2))
