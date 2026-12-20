"""Thư viện tổng hợp âm thanh nhỏ (chỉ dùng numpy): lọc, vang, nhạc cụ, tiếng động."""
import numpy as np, json, re, wave

SR = 48000
rng = np.random.default_rng(11)


def T(d): return np.arange(int(max(d, 0) * SR)) / SR
def noise(d): return rng.standard_normal(int(max(d, 0) * SR))
def mf(m): return 440.0 * 2 ** ((m - 69) / 12)
def db(x): return 10 ** (x / 20)


def _nfft(n): return 1 << int(np.ceil(np.log2(max(n, 2))))


def band(x, lo=None, hi=None, order=2):
    """Lọc dải mượt theo đáp ứng Butterworth, làm trong miền tần số."""
    n = len(x)
    if n == 0: return x
    N = _nfft(n + 256); X = np.fft.rfft(x, N); f = np.fft.rfftfreq(N, 1 / SR); H = np.ones_like(f)
    if lo: H *= 1 / np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** (2 * order))
    if hi: H *= 1 / np.sqrt(1 + (f / hi) ** (2 * order))
    return np.fft.irfft(X * H, N)[:n]


def reson(x, fc, q=8):
    """Cộng hưởng hẹp quanh fc (thân gỗ, sứ, kim loại)."""
    n = len(x); N = _nfft(n + 256); X = np.fft.rfft(x, N); f = np.fft.rfftfreq(N, 1 / SR)
    H = 1 / (1 + (q * (f / fc - fc / np.maximum(f, 1e-3))) ** 2)
    return np.fft.irfft(X * H, N)[:n]


def sweep(x, lo, hi, hop=480):
    """Lọc dải thay đổi theo thời gian: lo/hi là mảng (hoặc số) cùng độ dài x."""
    n = len(x); lo = np.broadcast_to(lo, n); hi = np.broadcast_to(hi, n)
    W = hop * 2; win = np.hanning(W); out = np.zeros(n + W); xp = np.concatenate([x, np.zeros(W)])
    f = np.fft.rfftfreq(W, 1 / SR)
    for i in range(0, n, hop):
        c = min(i + hop, n - 1); l, h = lo[c], hi[c]
        H = np.ones_like(f)
        if l: H *= 1 / np.sqrt(1 + (l / np.maximum(f, 1e-3)) ** 4)
        if h: H *= 1 / np.sqrt(1 + (f / h) ** 4)
        out[i:i + W] += np.fft.irfft(np.fft.rfft(xp[i:i + W] * win) * H, W)
    return out[:n] * (hop * 2 / W) / .5 * .5


def env(d, a=.005, r=8.0, hold=0.0):
    t = T(d); e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(t - a - hold, 0) * r); return t, e


def fade(x, fi=.005, fo=.02):
    n = len(x); a = min(n, int(fi * SR)); b = min(n, int(fo * SR)); y = x.copy()
    if a: y[:a] *= np.linspace(0, 1, a)
    if b: y[-b:] *= np.linspace(1, 0, b)
    return y


def conv(x, ir):
    n = len(x) + len(ir) - 1; N = _nfft(n)
    return np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(ir, N), N)[:n]


def make_ir(rt=1.6, pre=.012, bright=6000, seed=3):
    """Phản hồi xung vang tổng hợp, hai kênh lệch nhau; âm trầm tắt chậm hơn âm cao."""
    r = np.random.default_rng(seed); d = rt * 1.2; t = T(d); out = []
    for ch in range(2):
        nz = r.standard_normal(len(t)); y = np.zeros(len(t))
        for lo, hi, k in ((90, 700, 1.0), (700, 3000, .8), (3000, bright, .55)):
            y += band(nz, lo, hi) * np.exp(-6.9 * t / (rt * k))
        y[:int(pre * SR)] = 0
        er = int((pre + .004 * (ch + 1)) * SR); y[er] += .5; y[er + int(.011 * SR)] += .3
        out.append(y)
    out = np.array(out); return out / np.sqrt((out ** 2).sum() / 2)


def pan(x, p=0.0):
    a = (np.clip(p, -1, 1) + 1) * np.pi / 4; return np.array([x * np.cos(a), x * np.sin(a)])


class Bus:
    def __init__(self, dur):
        self.n = int(dur * SR); self.x = np.zeros((2, self.n))

    def add(self, sig, t, g=1.0, p=0.0):
        if sig.ndim == 1: sig = pan(sig, p)
        i = int(round(t * SR))
        if i < 0: sig = sig[:, -i:]; i = 0
        j = min(self.n, i + sig.shape[1])
        if j > i: self.x[:, i:j] += sig[:, :j - i] * g


def reverb(st, ir, wet):
    y = np.array([conv(st[0], ir[0]), conv(st[1], ir[1])])[:, :st.shape[1]]
    return st + y * wet


def write(path, st, peak=None):
    st = np.atleast_2d(st)
    if peak: st = st / max(1e-9, np.abs(st).max()) * peak
    st = np.clip(st, -1, 1)
    with wave.open(path, 'wb') as f:
        f.setnchannels(st.shape[0]); f.setsampwidth(2); f.setframerate(SR)
        f.writeframes((st.T * 32767).astype('<i2').tobytes())


def read(path):
    with wave.open(path) as f:
        sr, ch, n = f.getframerate(), f.getnchannels(), f.getnframes(); a = np.frombuffer(f.readframes(n), '<i2').astype(float) / 32768
    a = a.reshape(-1, ch).T
    if sr != SR:
        t0 = np.arange(a.shape[1]) / sr; t1 = np.arange(int(a.shape[1] * SR / sr)) / SR
        a = np.array([np.interp(t1, t0, c) for c in a])
    return a


# ---------------- nhạc cụ ----------------
def marimba(m, v=1.0, dur=1.2):
    f = mf(m); t = T(dur); s = np.zeros_like(t)
    for k, a, d in ((1, 1, 5 + f / 300), (3.93, .32 * v, 16 + f / 200), (9.2, .08 * v, 40)):
        if f * k < 16000: s += a * np.sin(2 * np.pi * f * k * t) * np.exp(-d * t)
    click = band(noise(.01), 1500, 8000) * np.exp(-T(.01) * 500) * .12 * v
    s[:len(click)] += click
    return fade(s * np.minimum(1, t / .0015) * v, 0, .05)


def glock(m, v=1.0, dur=2.0):
    f = mf(m); t = T(dur); s = np.zeros_like(t)
    for k, a, d in ((1, 1, 2.2), (2.76, .45, 5), (5.4, .25, 9), (8.9, .12, 14)):
        if f * k < 18000: s += a * np.sin(2 * np.pi * f * k * t + k) * np.exp(-d * t)
    return fade(s * np.minimum(1, t / .001) * v, 0, .1)


def ks(m, dur=1.0, damp=.996, bright=.5, v=1.0):
    """Gảy dây Karplus-Strong, chỉnh cao độ chính xác bằng nội suy."""
    f = mf(m); P = max(2, int(SR / f)); n = int(dur * SR * (SR / P) / f) + P + 2
    y = np.zeros(n); burst = rng.standard_normal(P)
    if bright < 1: burst = band(np.tile(burst, 3), None, 800 + bright * 9000)[P:2 * P]
    y[:P] = burst
    y[P] = damp * .5 * y[0]
    for i in range(P + 1, n, P):
        j = min(i + P, n); y[i:j] = damp * .5 * (y[i - P:j - P] + y[i - P - 1:j - P - 1])
    ratio = (SR / P) / f; src = np.arange(int(dur * SR)) * ratio
    s = np.interp(src, np.arange(n), y)
    return fade(s / max(1e-9, np.abs(s[:P * 4]).max()) * v, .001, .04)


def pizz(m, v=1.0, dur=.7):
    s = ks(m, dur, .985, .35, v); s = band(s, 70, 5000)
    return s * np.exp(-T(dur) * 3)


def bass(m, v=1.0, dur=.6):
    f = mf(m); t = T(dur); s = (np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t) * np.exp(-t * 8) + .15 * np.sin(6 * np.pi * f * t) * np.exp(-t * 14))
    return fade(s * np.minimum(1, t / .004) * np.exp(-t * 3.2) * v, 0, .06)


def piano(m, v=.7, dur=3.0, rel=.25):
    f0 = mf(m); t = T(dur + rel); s = np.zeros_like(t); B = .00025 * (f0 / 261) ** .5
    base = .5 + f0 / 900
    for n in range(1, 13):
        fn = n * f0 * np.sqrt(1 + B * n * n)
        if fn > 16000: break
        a = (1 / n ** 1.35) * (v ** (n * .18 + .4)); d = base * (1 + .28 * n)
        for det in (-.0004, .0004):
            s += a * .5 * np.sin(2 * np.pi * fn * (1 + det) * t + n) * (.72 * np.exp(-d * t) + .28 * np.exp(-d * t / 5))
    ham = band(noise(.03), 300, 3000) * np.exp(-T(.03) * 160) * .05 * v; s[:len(ham)] += ham
    s *= np.minimum(1, t / .002)
    k = int(dur * SR); s[k:] *= np.exp(-(t[k:] - dur) * 18)
    return s * v * .5


def additive_saw(f, t, cutoff, det=0.0):
    s = np.zeros_like(t); kmax = int(min(48, 9000 / f))
    for k in range(1, kmax + 1):
        w = 1 / k / np.sqrt(1 + (k * f / cutoff) ** 4)
        s += w * np.sin(2 * np.pi * k * f * (1 + det) * t + k * 1.7)
    return s


def pad(ms, dur, v=.3, att=.8, rel=1.2, cutoff=1800):
    t = T(dur + rel); L = np.zeros_like(t); R = np.zeros_like(t)
    for m in ms:
        f = mf(m)
        for det, side in ((-.003, 0), (0, 2), (.003, 1)):
            w = additive_saw(f, t, cutoff, det) * (1 + .15 * np.sin(2 * np.pi * (.2 + det * 30) * t))
            if side in (0, 2): L += w
            if side in (1, 2): R += w
    e = np.minimum(1, t / att) * np.where(t > dur, np.exp(-(t - dur) * 3 / rel), 1)
    st = np.array([L, R]) * e * v / (len(ms) * 2)
    return st


def kick(v=1.0):
    t = T(.35); f = 45 + 80 * np.exp(-t * 28); s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)
    c = band(noise(.006), 1500, 6000) * .2; s[:len(c)] += c; return s * v


def shaker(v=1.0):
    t = T(.06); return band(noise(.06), 5000, 12000) * np.minimum(1, t / .008) * np.exp(-t * 60) * v * .5


def snap(v=1.0):
    t = T(.12); s = band(noise(.12), 1200, 5000) * np.exp(-t * 45) + np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 90) * .3
    return s * v * .7


def snare(v=1.0):
    t = T(.25); return (band(noise(.25), 900, 8000) * np.exp(-t * 16) * .8 + np.sin(2 * np.pi * 185 * t) * np.exp(-t * 25)) * v * .7


def tom(m=43, v=1.0):
    t = T(.5); f = mf(m) * (1 + .5 * np.exp(-t * 20)); s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6)
    return (s + band(noise(.5), 200, 2000) * np.exp(-t * 30) * .3) * v


def boom(v=1.0):
    t = T(2.0); f = 38 + 30 * np.exp(-t * 6); s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2)
    return (s + band(noise(2.0), 40, 400) * np.exp(-t * 5) * .6) * v


def brass_wah(ms, durs, v=.5):
    """Kèn trombone "oa oa" chê cười: mỗi nốt trượt nhẹ, rung, lọc mở rồi đóng."""
    out = []
    for m, d in zip(ms, durs):
        t = T(d); f = mf(m) * (1 + .012 * np.sin(2 * np.pi * 5.5 * t) * np.minimum(1, t / .3)) * (1 - .03 * np.exp(-t * 12))
        ph = np.cumsum(f) / SR; cut = 300 + 1400 * np.sin(np.pi * np.minimum(t / d, 1)) ** .7
        s = np.zeros_like(t)
        for k in range(1, 30):
            s += np.sin(2 * np.pi * k * ph) / k / np.sqrt(1 + (k * f / cut) ** 4)
        out.append(fade(s * np.minimum(1, t / .03), .01, .08))
    return np.concatenate(out) * v


def stab(ms, v=1.0, dur=.5):
    """Cú đánh dàn nhạc: hợp âm kèn/dây ngắn + tiếng ồn."""
    t = T(dur); s = np.zeros_like(t)
    for m in ms: s += additive_saw(mf(m), t, 2600)
    s = s / len(ms) * np.exp(-t * 7) * np.minimum(1, t / .004)
    s += band(noise(dur), 800, 7000) * np.exp(-t * 30) * .4
    return s * v


def drone(m, dur, v=.3):
    t = T(dur); s = np.zeros_like(t)
    for mm, a in ((m, 1), (m + 7, .6), (m + 12, .35)):
        s += additive_saw(mf(mm), t, 700 + 500 * t / dur, 0) * a * (1 + .2 * np.sin(2 * np.pi * 4.5 * t))
    return s * np.minimum(1, t / 1.0) * v * .3


# ---------------- thời gian theo lời đọc ----------------
TL = json.load(open('build/timeline.json'))
BEAT = {b['id']: b for b in TL['beats']}
S0 = {b['id']: (0 if i == 0 else b['start'] - .22) for i, b in enumerate(TL['beats'])}
nw = lambda w: re.sub(r'[^\w]', '', w.lower())


def at(bid, word, k=0):
    return [w['s'] for w in BEAT[bid]['words'] if nw(w['w']) == word][k]


DUR = TL['total'] + 3
