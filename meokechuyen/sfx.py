"""Hiệu ứng âm thanh tự tổng hợp, đặt đúng lúc từ được nói -> build/sfx.wav"""
import json, wave, numpy as np, re
sr = 44100; tl = json.load(open('build/timeline.json')); n = int((tl['total'] + 3) * sr); out = np.zeros(n)
rng = np.random.default_rng(1)
def put(sig, t):
    i = int(t * sr); j = min(n, i + len(sig)); out[i:j] += sig[:j - i]
def env(d, a=.005, r=8): t = np.arange(int(d * sr)) / sr; return t, (1 - np.exp(-t / a)) * np.exp(-t * r)
def clack():  # cạch: tiếng chốt nhựa
    t, e = env(.25, .001, 30); return (rng.standard_normal(len(t)) * .6 + np.sin(2 * np.pi * 900 * t)) * e * .9
def pop():    # tách
    t, e = env(.18, .001, 25); f = 1400 * np.exp(-t * 18) + 300; return np.sin(2 * np.pi * np.cumsum(f) / sr) * e * .8
def horn():   # bin bin
    t, e = env(.22, .01, 2); s = np.sign(np.sin(2 * np.pi * 440 * t)) * .3 + np.sin(2 * np.pi * 554 * t) * .3; return s * e * .45
def wind():
    t = np.arange(int(1.4 * sr)) / sr; w = np.convolve(rng.standard_normal(len(t)), np.ones(60) / 60, 'same'); return w * np.sin(np.pi * t / 1.4) * 2.2
def boing():
    t, e = env(.35, .003, 7); f = 300 + 500 * t / .35; return np.sin(2 * np.pi * np.cumsum(f) / sr) * e * .35
def ding():
    t, e = env(.6, .002, 5); return (np.sin(2 * np.pi * 1568 * t) + .4 * np.sin(2 * np.pi * 2349 * t)) * e * .25
nw = lambda w: re.sub(r'[^\w]', '', w.lower())
W = {b['id']: b['words'] for b in tl['beats']}
def at(bid, word, k=0): return [w['s'] for w in W[bid] if nw(w['w']) == word][k]
put(clack(), at('box', 'cạch'))
put(pop(), at('poke', 'tách'))
for k in (0, 1): put(horn(), at('street', 'bin', k) + .05); put(horn(), at('street', 'bin', k) + .3)
put(wind(), at('street', 'vù') - .3)
put(boing(), at('yarn', 'vồ'))
for w in ('tám', 'mũi', 'nhắc'): put(ding() * .7, at('vet', w))
put(ding(), at('pate', 'pate'))
put(boing(), at('hook', 'xin'))
out = np.clip(out, -1, 1)
with wave.open('build/sfx.wav', 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(sr); f.writeframes((out * 32767).astype('<i2').tobytes())
print('sfx ok')
