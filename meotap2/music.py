"""Nhạc nền tập 2, tự tổng hợp, đổi theo từng cảnh -> build/music.wav (stereo 48 kHz).
Vui nhộn (marimba + dây gảy) -> căng thẳng (chấm đỏ) -> rượt đuổi -> piano chậm (tối) -> ấm (đùi Sen) -> vui trở lại."""
import numpy as np
from snd import *

M = Bus(DUR)      # nhóm vui nhộn / rượt đuổi
Pn = Bus(DUR)     # piano đêm, vang nhiều hơn
ROOT = {'C': 48, 'Am': 45, 'F': 41, 'G': 43, 'Dm': 50, 'E': 40}
MEL = {'C': [76, 79, 84, 79, 81, 79, 76, None], 'Am': [72, 76, 81, 76, 79, 76, 72, None],
       'F': [77, 81, 84, 81, 79, 77, 76, None], 'G': [74, 79, 83, 86, 84, 83, 79, None]}
SPARSE = {k: [v[0], None, v[2], None, v[4], None, v[5], None] for k, v in MEL.items()}
CYC = ['C', 'Am', 'F', 'G']


def groove(bus, t0, t1, bpm=112, start_bar=0, last_hit=None):
    """Nhạc vui: marimba giai điệu, dây gảy làm bass, trống nhẹ. Dừng trước t1."""
    b = 60 / bpm; bar = 4 * b; k = start_bar; t = t0
    while t < t1 - 1e-6:
        ch = CYC[k % 4]; mel = MEL[ch] if (k // 4) % 2 == 0 else SPARSE[ch]; r = ROOT[ch]
        for j in range(8):
            tj = t + j * b / 2
            if tj >= t1: break
            if mel[j]: bus.add(marimba(mel[j], .8 if j % 2 == 0 else .6), tj, .32, ((mel[j] - 78) / 14))
            bus.add(shaker(1 if j % 2 else .55), tj, .22, .35)
            if j in (0, 4): bus.add(kick(.9), tj, .5); bus.add(pizz(r - 12 + (0 if j == 0 else 7), .9), tj, .55, -.1)
            if j in (2, 6): bus.add(snap(.8), tj, .22, -.25); bus.add(pizz(r + (12 if j == 2 else 7), .6), tj, .3, .15)
            if j in (3, 7): bus.add(pizz(r + 16 if ch in ('C', 'F', 'G') else r + 15, .45), tj, .2, .2)
        t += bar; k += 1


def tapestop(st, t0, d):
    """Đoạn nhạc chậm dần rồi tắt hẳn như băng cát-xét hết pin (cảnh quay chậm, laptop tắt)."""
    i0 = int(t0 * SR); n = int(d * SR); u = np.arange(n) / n
    pos = i0 + np.cumsum((1 - u) ** 1.6)
    for c in range(2):
        seg = np.interp(pos, np.arange(st.shape[1]), st[c]) * (1 - u ** 3); st[c, i0:i0 + n] = seg; st[c, i0 + n:] = 0
    return st


# ---------- 1–4: vui nhộn ----------
tFall = at('cup', 'trọng') - .05; tHit = tFall + np.sqrt(2 * 3 / 39) / .32
A = Bus(DUR); groove(A, 0, tFall + .6); A.x = tapestop(A.x, tFall, .55); M.x += A.x
# "Không phải tớ đâu": chuỗi chuông vô tội
for k, m in enumerate([88, 84, 81, 84, 79]): M.add(glock(m, .7), tHit + .25 + k * .16, .2, .3 - k * .12)
B = Bus(DUR); g0 = S0['laptop']; het = at('laptop', 'hết') + .05
groove(B, g0, het + .5, start_bar=0); B.x = tapestop(B.x, het, .45); M.x += B.x
groove(M, S0['chair'], S0['dot'] + .02, start_bar=2)
M.add(stab([60, 64, 67, 72], .6, .4), S0['dot'] - .05, .25)

# ---------- 5: chấm đỏ — trầm, căng ----------
d0, thu, cai = S0['dot'], at('dot', 'thù'), at('dot', 'cái')
M.add(pan(drone(33, S0['chase'] - d0 + .3, .9), 0), d0 + .1, .55)
M.add(boom(1.0), thu, .55); M.add(stab([33, 40, 45, 48], .7, 1.2), thu, .25)
for k in range(int((S0['chase'] - cai) / .2)):
    M.add(pizz(81 if k % 2 else 76, .5 + k * .04), cai + .05 + k * .2, .18 + k * .012, .35 * (-1) ** k)

# ---------- 6: rượt đuổi — 150 bpm, La thứ ----------
c0, khong = S0['chase'], at('chase', 'không')
b8 = .2; OST = [45, 45, 48, 45, 52, 45, 50, 48]; HI = [69, 72, 76, 72, 69, 72, 77, 76]
k = 0; t = c0
while t < khong - .02:
    j = k % 8
    M.add(pizz(OST[j] - 12 + 12, .95), t, .55, -.15); M.add(shaker(.8), t, .2, .3)
    if j % 2 == 0: M.add(pizz(HI[(k // 2) % 8] + 12, .6), t, .16, .4)
    if j in (0, 4): M.add(tom(40 if j == 0 else 43, 1), t, .45, -.2); M.add(kick(1), t, .45)
    if j in (2, 6): M.add(snare(1), t, .35, .1)
    t += b8; k += 1
for w, ch in (('tớ', [57, 60, 64, 69]), ('lên', [57, 60, 64, 69]), ('xuống', [53, 57, 60, 65]), ('chui', [52, 56, 59, 64])):
    tw = at('chase', w); M.add(stab(ch, 1, .45), tw, .42); M.add(boom(.6), tw, .25)
# "Không bao giờ bắt được!" — kèn chê "oa oa oa oaaa"
M.add(pan(brass_wah([58, 57, 56, 55], [.3, .3, .3, 1.0], .9), .1), khong + .05, .5)

# ---------- 7–8: tối — piano chậm, La thứ, ấm dần ----------
pb = 60 / 66; pbar = 4 * pb; n0 = S0['night'] + 1.1
PROG = [('Am', 45, [69, 72, 76], [76, None, 74, 72]), ('F', 41, [65, 69, 72], [72, None, 69, None]),
        ('C', 48, [67, 72, 76], [79, None, 76, 74]), ('G', 43, [67, 71, 74], [74, None, 71, None]),
        ('F', 41, [65, 69, 72, 76], [76, 77, 79, None])]
for i, (nm, r, chd, mel) in enumerate(PROG):
    tb = n0 + i * pbar; v = .42 + .06 * i
    Pn.add(piano(r - 12, v * .9, pbar * 1.2), tb, 1, -.2); Pn.add(piano(r, v * .7, pbar), tb, 1, -.1)
    for q, m in enumerate([chd[0], chd[1], chd[2], chd[1]]): Pn.add(piano(m, v * .55, pb * 2.2), tb + q * pb + pb * .5, 1, (m - 66) / 16)
    for q, m in enumerate(mel):
        if m and i > 0: Pn.add(piano(m + 12, v * .8, pb * 1.8), tb + q * pb, 1, .15)
warm = at('deep', 'còn')
Pn.add(pad([53, 57, 60, 64], S0['lap'] - warm, .5, 2.0, 1.5, 1400), warm, .55)

# ---------- 9: trên đùi Sen — Đô trưởng, ấm, chuông lấp lánh ----------
l0 = S0['lap']
for i, (r, chd) in enumerate([(48, [64, 67, 72]), (41, [65, 69, 72])]):
    tb = l0 + i * pbar
    if tb > S0['end'] - .3: break
    Pn.add(piano(r - 12, .5, pbar), tb, 1, -.2); Pn.add(piano(r, .38, pbar), tb, 1)
    for q, m in enumerate(chd + [chd[1]]): Pn.add(piano(m, .32, pb * 2), tb + q * pb + pb * .5, 1, (m - 66) / 16)
Pn.add(pad([48, 55, 64, 67], S0['end'] - l0 - .4, .5, 1.0, 1.0, 1300), l0, .5)
for k, m in enumerate([84, 88, 91, 96]): Pn.add(glock(m, .5), at('lap', 'ngồi') + k * .22, .14, -.3 + k * .2)
for k, m in enumerate([91, 88, 84]): Pn.add(glock(m, .45), at('lap', 'rừ') + .1 + k * .3, .12, .3 - k * .2)

# ---------- 10–11: vui trở lại ----------
e0 = S0['end']; bar = 4 * 60 / 112; final = e0 + 4 * bar
M.add(stab([48, 55, 64, 72], .5, .35), e0, .2)
groove(M, e0, final, start_bar=0)
t3 = e0 + .82 * (S0['outro'] - e0)   # chữ "TẬP 3: ???"
for k, m in enumerate([43, 42, 41]): M.add(stab([m, m + 7, m + 12], .9, .35), t3 + k * .22, .3)
M.add(glock(91, .8), t3 + .75, .25); M.add(glock(95, .8), t3 + .87, .25)
M.add(stab([48, 55, 60, 64, 72], 1, 1.4), final, .55); M.add(kick(1), final, .6); M.add(boom(.5), final, .3)
for k, m in enumerate([72, 76, 79, 84, 88, 91, 96]): M.add(glock(m, .6), final + k * .045, .16, -.5 + k * .16)

# ---------- vang + xuất ----------
M.x = reverb(M.x, make_ir(1.5, .01, 7000, 5), .18)
Pn.x = reverb(Pn.x, make_ir(2.6, .02, 5000, 9), .42)
out = M.x + Pn.x
fadeout = np.minimum(1, (DUR - np.arange(out.shape[1]) / SR) / 1.5); out *= np.clip(fadeout, 0, 1)
write('build/music.wav', out, .85)
print('music ok', round(DUR, 1), 's')
