"""Hiệu ứng âm thanh tự tổng hợp cho tập 2, đặt đúng lúc từ được nói -> build/sfx.wav"""
import json, wave, numpy as np, re
sr = 44100; tl = json.load(open('build/timeline.json')); n = int((tl['total'] + 3) * sr); out = np.zeros(n)
rng = np.random.default_rng(2)
def put(sig, t, g=1.0):
    i = int(t * sr); j = min(n, i + len(sig)); out[i:j] += sig[:j - i] * g
def env(d, a=.005, r=8): t = np.arange(int(d * sr)) / sr; return t, (1 - np.exp(-t / a)) * np.exp(-t * r)
def lp(x, k): return np.convolve(x, np.ones(k) / k, 'same')
def noise(d): return rng.standard_normal(int(d * sr))
def crash():   # choang: sứ vỡ
    t, e = env(1.2, .0005, 5); s = noise(1.2) * e * .7
    for f in (2300, 3100, 4200, 5300, 6900): s += np.sin(2 * np.pi * f * t + rng.random() * 6) * np.exp(-t * (6 + f / 900)) * .18
    t2, e2 = env(.15, .001, 30); s[:len(t2)] += np.sin(2 * np.pi * 90 * t2) * e2 * .8
    return s
def whoosh(d=.45, g=1.0):
    t = np.arange(int(d * sr)) / sr; return lp(noise(d), 25) * np.sin(np.pi * t / d) ** 2 * 3.0 * g
def scrape(d):
    t = np.arange(int(d * sr)) / sr; return (lp(noise(d), 6) * (.6 + .4 * np.sin(2 * np.pi * 37 * t))) * .35 * np.sin(np.pi * t / d)
def click():
    t, e = env(.04, .0003, 160); return (noise(.04) * .5 + np.sin(2 * np.pi * 2400 * t) * .4) * e * .35
def poweroff():
    t, e = env(.5, .002, 5); f = 900 * np.exp(-t * 6) + 80; return np.sin(2 * np.pi * np.cumsum(f) / sr) * e * .3
def boing(g=.35):
    t, e = env(.35, .003, 7); f = 300 + 500 * t / .35; return np.sin(2 * np.pi * np.cumsum(f) / sr) * e * g
def ding(g=.25):
    t, e = env(.7, .002, 5); return (np.sin(2 * np.pi * 1568 * t) + .4 * np.sin(2 * np.pi * 2349 * t)) * e * g
def zap():     # chấm đỏ xuất hiện
    t, e = env(.6, .01, 4); f = 600 + 300 * np.sin(2 * np.pi * 7 * t); return np.sin(2 * np.pi * np.cumsum(f) / sr) * e * .18
def creak(d=1.1):
    t = np.arange(int(d * sr)) / sr; f = 180 + 90 * np.sin(2 * np.pi * .9 * t) + 40 * t
    p = np.cumsum(f) / sr; s = np.sign(np.sin(2 * np.pi * p)) * (np.sin(2 * np.pi * p * 13) > .3)
    return lp(s.astype(float), 8) * np.sin(np.pi * t / d) * .14
def step():
    t, e = env(.12, .002, 40); return (lp(noise(.12), 30) * 4 + np.sin(2 * np.pi * 70 * t)) * e * .35
def thud():
    t, e = env(.35, .002, 14); return (np.sin(2 * np.pi * 65 * t) + lp(noise(.35), 40) * 3) * e * .7
def purr(d=2.6):
    t = np.arange(int(d * sr)) / sr; am = (.55 + .45 * np.sin(2 * np.pi * 24 * t)) * (.6 + .4 * np.sin(2 * np.pi * .8 * t))
    return lp(noise(d), 60) * 6 * am * np.minimum(1, np.minimum(t / .3, (d - t) / .5)) * .35
nw = lambda w: re.sub(r'[^\w]', '', w.lower())
W = {b['id']: b['words'] for b in tl['beats']}
def at(bid, word, k=0): return [w['s'] for w in W[bid] if nw(w['w']) == word][k]
# 1 hook
put(boing(.25), at('hook', 'chủ')); put(ding(.2), at('hook', 'sen'))
# 2 cốc: trượt -> rơi chậm -> choang
coc, trong = at('cup', 'cốc'), at('cup', 'trọng')
put(scrape(trong - coc - .2), coc + .2)
tFall = trong - .05; tHit = tFall + np.sqrt(2 * 3 / 39) / .32
put(whoosh(tHit - tFall, .6), tFall); put(crash(), tHit)
# 3 laptop: gõ phím, mèo dẫm phím, tắt máy
t0, nen, het = W['laptop'][0]['s'], at('laptop', 'nên'), at('laptop', 'hết')
t = t0
while t < nen - .2: put(click(), t, .7 + .3 * rng.random()); t += .07 + rng.random() * .09
for k in range(5): put(click(), nen + .9 + k * .13, 1.3)
put(poweroff(), het + .05)
# 4 ghế ấm
put(boing(.25), at('chair', 'còn') - .6); put(ding(.15), at('chair', 'còn'))
# 5 chấm đỏ
put(zap(), at('dot', 'cái'))
# 6 rượt đuổi
put(whoosh(.4), at('chase', 'tớ') + .1); put(boing(.3), at('chase', 'đuổi'))
for w in ('lên', 'xuống', 'chui'): put(whoosh(.35, .9), at('chase', w) - .1); put(boing(.22), at('chase', w))
# 7 tối: cửa kẽo kẹt, bước chân, túi rơi
n0 = W['night'][0]['s']; put(creak(), n0)
mat = at('night', 'mặt')
for k in range(int((mat - .15 - n0 - .5) / .55)): put(step(), n0 + .5 + k * .55, .8)
put(thud(), mat - .15 + .45)
# 9 lên đùi, rừ rừ
put(boing(.2), at('lap', 'trèo')); put(purr(3.0), at('lap', 'rừ'))
# 10 nháy mắt, cốc tiếp
put(ding(.2), at('end', 'kìa')); put(ding(.12), at('end', 'tiếp'))
put(boing(.2), at('outro', 'mèo'))
out = np.clip(out, -1, 1)
with wave.open('build/sfx.wav', 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(sr); f.writeframes((out * 32767).astype('<i2').tobytes())
print('sfx ok')
