"""Tiếng động tập 2, tự tổng hợp, khớp đúng hành động trong scene.js -> build/sfx.wav (stereo 48 kHz).
Mọi mốc thời gian lấy theo lời đọc (timeline.json) và công thức chuyển động trong scene.js."""
import numpy as np
from snd import *

X = Bus(DUR)        # tiếng động trong phòng (có vang phòng)
UI = Bus(DUR)       # tiếng "hoạt hình" cho chữ/biểu tượng (khô, ít vang)


# ---------------- công thức tiếng ----------------
def whoosh(d=.4, lo0=300, lo1=1500, g=1.0):
    t = T(d); u = t / d; s = sweep(noise(d), lo0 + (lo1 - lo0) * np.sin(np.pi * u), (lo0 + (lo1 - lo0) * np.sin(np.pi * u)) * 3.5)
    return s * np.sin(np.pi * u) ** 2 * g * 1.6


def slowmo(d):
    t = T(d); u = t / d; s = sweep(noise(d), 60 + 200 * u, 300 + 900 * u) * np.sin(np.pi * u) ** 1.5 * 1.6
    return s + np.sin(2 * np.pi * np.cumsum(55 - 15 * u) / SR) * np.sin(np.pi * u) * .25


def ping(f, d=.4, dec=20, a=1.0):
    t = T(d); return a * np.sin(2 * np.pi * f * t + rng.random() * 6) * np.exp(-dec * t) * np.minimum(1, t / .0005)


def ceramic_crash():
    d = 1.6; s = np.zeros(int(d * SR)); t = T(d)
    b = band(noise(.4), 1800, 12000) * np.exp(-T(.4) * 22); s[:len(b)] += b * 1.1
    th = band(noise(.25), 50, 300) * np.exp(-T(.25) * 18) * 2.2 + np.sin(2 * np.pi * 85 * T(.25)) * np.exp(-T(.25) * 20) * .9; s[:len(th)] += th
    for k in range(34):   # mảnh sứ ngân
        o = int(abs(rng.normal(0, .05)) * SR); p = ping(rng.uniform(2200, 9500), .5, rng.uniform(18, 55), rng.uniform(.08, .3))
        s[o:o + len(p)] += p[:len(s) - o]
    for k in range(14):   # mảnh văng nảy lách cách
        o = int(rng.uniform(.18, 1.0) * SR); a = .22 * (1.15 - o / SR)
        p = ping(rng.uniform(3000, 8000), .12, 60, a) + band(noise(.12), 3000, 10000) * np.exp(-T(.12) * 120) * a * .6
        s[o:o + len(p)] += p[:len(s) - o]
    return s


def splash():
    d = .7; s = band(noise(d), 500, 5000) * np.exp(-T(d) * 9) * .5
    for k in range(18):
        o = int(rng.uniform(0, .45) * SR); dd = rng.uniform(.03, .07); tt = T(dd); f0 = rng.uniform(700, 2200)
        b = np.sin(2 * np.pi * np.cumsum(f0 * (1 + 2.5 * tt / dd)) / SR) * np.exp(-tt * 50) * .25; s[o:o + len(b)] += b[:len(s) - o]
    return s


def scrape(d):
    t = T(d); grit = np.abs(rng.standard_normal(int(d * 45) + 2)); grit = np.interp(t * 45, np.arange(len(grit)), grit)
    s = band(noise(d), 250, 2600) * (.35 + .65 * grit) + reson(noise(d), 1250, 18) * 1.5
    return s * np.minimum(1, np.minimum(t / .05, (d - t) / .08)) * .5


def keyclick(v=1.0, muffled=False):
    d = .06; t = T(d)
    if muffled: return (reson(noise(d), 1100, 4) * np.exp(-t * 70) * 1.2 + band(noise(d), 80, 500) * np.exp(-t * 90) * .8) * v
    c = band(noise(d), 3000, 9000) * np.exp(-t * 400) * .6 + reson(noise(d), rng.uniform(1300, 1900), 6) * np.exp(-t * 90) * 1.8
    c += np.sin(2 * np.pi * 210 * t) * np.exp(-t * 120) * .25
    return c * v


def pawstep(v=1.0, surface='wood'):
    d = .06; t = T(d); lo, hi = (80, 700) if surface == 'wood' else (60, 400)
    s = band(noise(d), lo, hi) * np.exp(-t * 70) * 2.0
    if surface != 'soft': s[:int(.004 * SR)] += band(noise(.004), 4000, 9000) * .15
    return s * v


def footstep(kind='slipper', v=1.0):
    if kind == 'slipper':
        d = .18; t = T(d); s = band(noise(d), 400, 3000) * np.minimum(1, t / .015) * np.exp(-t * 18) * .5
        s += band(noise(d), 60, 260) * np.exp(-t * 45) * 1.6
    else:   # giày đế thấp đi làm
        d = .2; t = T(d); s = band(noise(d), 1500, 6500) * np.exp(-t * 160) * .9 + reson(noise(d), 900, 6) * np.exp(-t * 60) * 1.4
        s += band(noise(d), 50, 240) * np.exp(-t * 40) * 1.8
    return s * v


def creak(d=.9, f0=40, f1=110, res=(520, 1100, 2300), g=1.0):
    t = T(d); rate = f0 + (f1 - f0) * (.5 - .5 * np.cos(np.pi * t / d)) + 12 * np.sin(2 * np.pi * 3 * t)
    ph = np.cumsum(rate) / SR; imp = (np.diff(np.floor(ph), prepend=0) > 0).astype(float) * (.6 + .4 * rng.random(len(t)))
    s = sum(reson(imp, f, 30) * a for f, a in zip(res, (1, .7, .35)))
    return fade(s * np.sin(np.pi * t / d) ** .5, .01, .05) * g * 6


def roll(d=.6):
    t = T(d); return band(noise(d), 120, 900) * (.6 + .4 * np.sin(2 * np.pi * 11 * t)) * np.sin(np.pi * t / d) * .45


def rustle(d=.4, g=1.0):
    t = T(d); gr = np.abs(rng.standard_normal(int(d * 30) + 2)); gr = np.interp(t * 30, np.arange(len(gr)), gr)
    return band(noise(d), 900, 6000) * gr * np.sin(np.pi * t / d) * .35 * g


def thud_soft(v=1.0, low=55):
    d = .25; t = T(d); return (band(noise(d), 40, 320) * np.exp(-t * 22) * 2.2 + np.sin(2 * np.pi * low * t) * np.exp(-t * 25) * .5) * v


def buckle():
    s = np.zeros(int(.3 * SR))
    for o, f in ((0, 3600), (.035, 5200), (.09, 4300)):
        p = ping(f, .2, 35, .25); i = int(o * SR); s[i:i + len(p)] += p[:len(s) - i]
    return s


def sigh(d=1.3, g=1.0):
    t = T(d); e = np.minimum(1, t / .25) * np.exp(-np.maximum(t - .25, 0) * 2.6)
    s = reson(noise(d), 750, 5) + reson(noise(d), 1250, 6) * .6 + band(noise(d), 2000, 5000) * .15
    return s * e * .45 * g


def buzz(n=2):
    s = []
    for k in range(n):
        t = T(.22); v = np.tanh(np.sin(2 * np.pi * 172 * t) * 4) * (1 + .3 * np.sin(2 * np.pi * 30 * t))
        s += [band(v, None, 1200) * np.minimum(1, np.minimum(t / .02, (.22 - t) / .02)) * .35, np.zeros(int(.12 * SR))]
    return np.concatenate(s)


def tick(tock=False):
    d = .05; t = T(d); return reson(noise(d), 2400 if tock else 3300, 10) * np.exp(-t * 160) * 1.6


def laser(d=.35):
    t = T(d); f = 2500 + 350 * np.sin(2 * np.pi * 11 * t) - 600 * t / d
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * (1 + .5 * np.sin(2 * np.pi * 55 * t)) * np.minimum(1, t / .01) * np.exp(-t * 5) * .22


def hum(d, f=2600, g=.02):
    t = T(d); return np.sin(2 * np.pi * (f + 30 * np.sin(2 * np.pi * 7 * t)) * t) * g * np.minimum(1, np.minimum(t / .1, (d - t) / .1))


def dimdown(d=1.3):
    t = T(d); u = t / d; return (np.sin(2 * np.pi * np.cumsum(110 - 55 * u) / SR) * .35 + band(noise(d), 60, 300) * .6) * np.sin(np.pi * u) * .6


def pop(f0=420, f1=1500, d=.05, g=1.0):
    t = T(d); return np.sin(2 * np.pi * np.cumsum(f0 + (f1 - f0) * t / d) / SR) * np.sin(np.pi * t / d) * .5 * g


def sparkle(g=1.0, base=96):
    d = .7; s = np.zeros(int(d * SR))
    for k, m in enumerate([0, 4, 7, 12, 16]):
        f = mf(base - 12 + m); p = ping(f, .5, 12, .25); p[:int(.3 * SR)] += ping(f * 2.76, .3, 25, .08); i = int(k * .05 * SR); s[i:i + len(p)] += p[:len(s) - i]
    s += band(noise(d), 6000, 14000) * np.exp(-T(d) * 7) * .08
    return s * g


def poweroff():
    d = .55; t = T(d); s = np.sin(2 * np.pi * np.cumsum(1100 * np.exp(-t * 7) + 70) / SR) * np.exp(-t * 4) * .3
    s[:int(.01 * SR)] += band(noise(.01), 1000, 6000) * .4
    return s


def question():
    d = .28; t = T(d); f = 520 + 340 * (t / d) ** 2; return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) * .3


def claw(d=.12):
    t = T(d); gr = (rng.random(len(t)) < 90 / SR).astype(float)
    g = band(np.convolve(gr, np.exp(-np.arange(200) / 30), 'same'), 2000, 9000)
    return (g * 3 + band(noise(d), 2500, 8000) * .25) * np.sin(np.pi * t / d)


def skid(d):
    t = T(d); f = 1700 + 300 * np.sin(2 * np.pi * 3 * t) + 120 * rng.standard_normal(len(t)).cumsum() / np.sqrt(len(t))
    ph = np.cumsum(f) / SR; s = np.sin(2 * np.pi * ph) + .4 * np.sin(4 * np.pi * ph) + .2 * np.sin(6 * np.pi * ph)
    sl = np.abs(rng.standard_normal(int(d * 40) + 2)); sl = np.interp(t * 40, np.arange(len(sl)), sl)
    return (s * .2 * sl + band(noise(d), 600, 4000) * .25) * np.sin(np.pi * t / d) ** .5


def knock():
    d = .5; t = T(d); return (sum(ping(f, d, dd, a) for f, dd, a in ((210, 14, .6), (470, 22, .4), (1150, 40, .2))) + band(noise(d), 100, 1500) * np.exp(-t * 60) * .8)


def pant(d):
    t = T(d); ph = (t * 14 / (2 * np.pi)) % 1; out_ = np.where(ph < .5, np.sin(np.pi * ph / .5), 0); in_ = np.where(ph >= .5, np.sin(np.pi * (ph - .5) / .5), 0)
    s = (reson(noise(d), 1150, 4) + reson(noise(d), 2600, 5) * .5) * out_ ** 1.5 * .55 + band(noise(d), 1500, 4500) * in_ ** 2 * .2
    return s * np.minimum(1, t / .2) * np.minimum(1, (d - t) / .6)


def purr(d):
    t = T(d); cyc = 2.0; ph = (t % cyc) / cyc; exh = ph < .55
    rate = np.where(exh, 26, 22); pulses = (.5 + .5 * np.sin(2 * np.pi * np.cumsum(rate) / SR)) ** 4
    br = np.where(exh, np.sin(np.pi * ph / .55), .55 * np.sin(np.pi * (ph - .55) / .45)) ** .6
    s = (band(noise(d), 35, 420) * 2.4 + reson(noise(d), 160, 3) * .8) * pulses * br
    return s * np.minimum(1, t / .6) * np.minimum(1, (d - t) / 1.2) * .9


def stroke(d, t0):
    t = T(d); a = np.abs(np.cos(2.2 * (t + t0))) ** 1.5
    return band(noise(d), 1800, 7500) * a * .18 * np.minimum(1, t / .3) * np.minimum(1, (d - t) / .4)


def bird():
    d = rng.uniform(.25, .5); t = T(d); n = rng.integers(2, 5); s = np.zeros(len(t)); seg = d / n
    for k in range(n):
        tt = T(seg * .7); f = rng.uniform(3200, 5200) * (1 + .25 * np.sin(np.pi * tt / (seg * .7))); c = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / (seg * .7))
        i = int(k * seg * SR); s[i:i + len(c)] += c[:len(s) - i]
    return s * .06


def roomtone(d, lo=80, hi=1800, g=.006):
    return band(noise(d), lo, hi) * g


# ---------------- đặt tiếng theo cảnh ----------------
def lv(sig, L):
    """Chỉnh tiếng về độ to L dB (RMS đoạn to nhất 0,3 s), giọng đọc khoảng -16 dB."""
    a = np.atleast_2d(sig); m = a.mean(0) if a.shape[0] > 1 else a[0]; w = min(len(m), int(.3 * SR))
    e = np.sqrt(np.convolve(m ** 2, np.ones(w) / w, 'valid').max() + 1e-12)
    return sig * db(L) / e


def put(bus, sig, t, L, p=0.0): bus.add(lv(sig, L), t, 1, p)


H, C, L_, CH, D, CS, N, DP, LP, E, O = (S0[k] for k in ('hook', 'cup', 'laptop', 'chair', 'dot', 'chase', 'night', 'deep', 'lap', 'end', 'outro'))
# không khí phòng: ngày có chim ngoài cửa sổ, tối có đồng hồ tích tắc
for t0, t1, lo, hi, L in ((0, D, 80, 1800, -54), (D, N, 60, 900, -56), (N, E, 50, 700, -57), (E, DUR, 80, 1800, -54)):
    X.add(pan(lv(roomtone(t1 - t0, lo, hi), L), 0), t0, 1)
for tb in (1.4, 3.1, 11.6, 13.0, 17.2, 53.0, 54.9, 58.6, 60.2): put(X, bird(), tb, -40, .7)
for k in range(int((LP + 2 - N) / 1.0)): put(X, tick(k % 2 == 1), N + .5 + k, -38 if N + k < DP + 6 else -42, -.55)

# 1. Sen lau nhà phía sau: mỗi lần cây lau đổi chiều là một tiếng "xoẹt"
d = C - H; t = T(d); sp = np.abs(np.cos(t * 2.4)) ** 1.3
mop = (band(noise(d), 500, 3500) * .5 + reson(noise(d), 900, 2) * .4 + band(noise(d), 120, 400) * .3) * sp
put(X, fade(mop, .3, .3), H, -29, .45)
put(UI, pop(380, 900, .05), at('hook', 'chủ'), -28)
put(UI, pop(500, 1300, .06), at('hook', 'sen'), -25); put(UI, sparkle(), at('hook', 'sen') + .03, -28, .3)

# 2. Cốc: chân mèo đẩy, cốc trượt trên mặt bàn gỗ, rơi chậm, vỡ, nước bắn
coc, trong, khong = at('cup', 'cốc'), at('cup', 'trọng'), at('cup', 'không')
tFall = trong - .05; tHit = tFall + np.sqrt(2 * 3 / 39) / .32
for k in range(3): put(X, pawstep(), coc + .05 + k * .35, -31, -.2)
put(X, scrape(trong - coc - .3), coc + .2, -27, -.2)
put(X, slowmo(tHit - tFall), tFall, -26, -.1)
put(X, ceramic_crash(), tHit, -12, -.15); put(X, splash(), tHit + .02, -21, -.1)
put(UI, sparkle(1, 100), khong - .3, -27, .2)

# 3. Laptop: tay Sen gõ phím (9 lần/giây), mèo bước lên, dẫm phím, máy tắt
nen, ngoi, het = at('laptop', 'nên'), at('laptop', 'ngồi'), at('laptop', 'hết')
put(X, band(noise(het - L_), 200, 2500), L_, -46, -.1)          # quạt laptop
t_ = L_
while t_ < nen - .2:
    put(X, keyclick(), t_, -27 + rng.uniform(-3, 0), rng.uniform(-.3, .1)); t_ += 1 / 9 + rng.uniform(-.025, .025)
put(UI, question(), nen - .3, -25, .25)
wi0, wi1 = nen - .5, ngoi + .2
for k in range(7): put(X, pawstep(), wi0 + .1 + k * (wi1 - wi0 - .2) / 6, -31, -.4 + k * .06)
t_ = wi0 + (wi1 - wi0) * .5
while t_ < het:
    put(X, keyclick(1, True), t_, -29 + rng.uniform(-3, 0), -.05); t_ += 1 / 10 + rng.uniform(-.03, .03)
put(X, poweroff(), het + .05, -22)

# 4. Ghế: Sen đứng dậy (ghế cót két + bánh xe lăn), dép lẹp xẹp đi ra, mèo nhảy lên nệm
put(X, creak(.7, 35, 90, (420, 900, 1900)), CH + .05, -26, -.2); put(X, roll(.7), CH + .1, -30, -.2); put(X, rustle(.6), CH + .05, -31, -.1)
put(X, creak(.3, 70, 120, (1300, 1700, 3400)), CH + .4, -31, -.2)
for k in range(6):
    tl = .7 + (np.pi / 2 + k * np.pi) / 6.5
    put(X, footstep('slipper'), CH + tl, -26 - k * 2.5, -.2 + k * .14)
am, cua = at('chair', 'còn'), at('chair', 'của')
put(X, whoosh(.35, 300, 1400), am - .5, -31, .2); put(X, pawstep(), am - .5, -31, .2)
put(X, thud_soft(), am + .1, -24, -.1); put(X, creak(.25, 60, 90, (420, 900, 1900)), am + .12, -31, -.1)
put(UI, sparkle(1, 91), am + .05, -29, -.3)
put(X, rustle(.6), cua - .2, -32, -.1)

# 5. Chấm đỏ: đèn tối dần, chấm đỏ "tít" xuất hiện, mèo lắc mông, dấu "!"
cai = at('dot', 'cái')
put(X, dimdown(), D + .05, -28)
put(UI, laser(), cai - .3, -25, .2); put(X, hum(CS - cai + .3), cai - .2, -46, .2)
put(X, rustle(.6), cai + .1, -32)
put(UI, pop(500, 1300, .05), cai + .55, -26); put(UI, sparkle(1, 100), cai + .57, -29)

# 6. Rượt đuổi
len_, xuong, chui, khong2 = (at('chase', w) for w in ('lên', 'xuống', 'chui', 'không'))
for tw in (len_, xuong, chui): put(X, whoosh(.3, 400, 2500), tw - .2, -24)
for k in range(int((len_ - .1 - CS) * 12 / np.pi)): put(X, pawstep(), CS + k * np.pi / 12, -30, -.3 + k * .05)
put(X, whoosh(.5, 250, 1200), CS + .15, -28); put(X, thud_soft(), CS + .7, -24)
k = 0
while len_ + k * np.pi / 14 < xuong - .1: put(X, claw(.1), len_ + k * np.pi / 14, -26, -.5); k += 1
put(X, skid(chui - xuong - .1), xuong, -26, -.1)
k = 0
while xuong + k * np.pi / 30 < chui - .1: put(X, pawstep(), xuong + k * np.pi / 30, -35, -.1); k += 1
k = 0
while chui + k * np.pi / 14 < khong2 - .3: put(X, pawstep(), chui + k * np.pi / 14, -30, .2); k += 1
put(X, knock(), khong2 - .3, -18, .1); put(X, creak(.3, 80, 120, (700, 1500, 2900)), khong2 - .25, -28, .1)
put(X, pant(N - khong2 + .2), khong2 - .05, -25)

# 7. Tối: mở khoá, cửa kẽo kẹt, bước chân mệt mỏi, túi rơi xuống sofa, thở dài, điện thoại rung
mat, hinh, cham = at('night', 'mặt'), at('night', 'hình'), at('night', 'chấm')
put(X, sum([ping(f, .15, 45, .2) for f in (2900, 4100)]) + band(noise(.15), 800, 4000) * np.exp(-T(.15) * 80) * .5, N + .02, -26, .5)
put(X, creak(1.1, 30, 75, (380, 820, 1700)), N + .1, -24, .5)
put(X, whoosh(.9, 150, 600), N + .2, -36, .5)
for k in range(4):
    tl = (np.pi / 2 + k * np.pi) / 3.6
    if tl < mat - .15 - N: put(X, footstep('shoe'), N + tl, -29 + k * 2, .45 - k * .1)
put(X, whoosh(.45, 200, 900), mat - .15, -31, .1)
put(X, thud_soft(1, 48), mat + .3, -18, .1); put(X, buckle(), mat + .32, -28, .1); put(X, rustle(.5), mat + .3, -30, .1)
put(X, sigh(1.4), mat + .75, -30, .05)
put(X, rustle(.7), hinh - .3, -32)
put(X, buzz(2), hinh + .05, -25, .1)
put(UI, laser(.25), cham, -32, .1)

# 9. Lên đùi Sen: nhảy, đáp nhẹ, tay xoa lông, rừ rừ, tim bay
treo, ngoi9, ru = at('lap', 'trèo'), at('lap', 'ngồi'), at('lap', 'rừ')
put(X, whoosh(.4, 300, 1200), treo - .2, -30); put(X, pawstep(1, 'soft'), treo - .2, -32)
put(X, thud_soft(1, 70), treo + .7, -26); put(X, rustle(.5), treo + .72, -30)
put(X, stroke(E - ngoi9 - .2, ngoi9 + .2), ngoi9 + .2, -34, -.1)
ph_down = ngoi9 + .2 + (ru - .2 - ngoi9 - .2) * .5
put(X, thud_soft(1, 90), ph_down, -31, .3)
pr = purr(E + 3.0 - ngoi9); tp = np.arange(len(pr)) / SR + ngoi9; pr *= .5 + .5 * np.clip((tp - (ru - .6)) / .6, 0, 1)   # rừ to dần đúng chữ "Rừ rừ"
put(X, pr, ngoi9, -19)
for k in range(5): put(UI, pop(600 + k * 80, 1500 + k * 120, .045), ru - .15 + k * .32, -28, -.2 + k * .1)

# 10. Kết: nháy mắt "ting", máy lia về cái cốc mới, "cạch" cốc chạm bàn
thay, mai = at('end', 'thấy'), at('end', 'mai')
put(UI, sparkle(1, 103), thay + .3, -25, .25); put(UI, pop(700, 1600, .04), thay + .32, -28, .25)
put(X, whoosh(.55, 400, 3000), mai - .1, -20)
put(X, sum([ping(f, .5, dd, a) for f, dd, a in ((2150, 22, .35), (5300, 40, .2), (8600, 60, .1))]), at('end', 'cốc'), -24, -.2)
# 11. Bé Cam vẫy chân
for k in range(3): put(UI, pop(450, 1000, .05), O + .5 + k * .9, -30, .1)

X.x = reverb(X.x, make_ir(.55, .006, 8000, 21), .22)
UI.x = reverb(UI.x, make_ir(1.0, .01, 9000, 33), .12)
write('build/sfx.wav', (X.x + UI.x) * .5)   # lưu ở nửa mức để không bị cắt đỉnh; mix.py nhân lại 2
print('sfx ok', round(float(np.abs(X.x + UI.x).max()), 2))
