// Texture procedural kiểu PBR: mỗi vật liệu có map (màu), bump (gồ ghề), rough (độ nhám). Vẽ bằng canvas, lặp liền mạch.
import { THREE, hash } from './common.js';

// ---------- nhiễu giá trị lặp liền mạch (fbm) ----------
function grid(n, seed) { const a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = hash(i * 1.37 + seed * 91.3); return a; }
export function fbm(w, h, sx, sy, oct = 4, seed = 1, gain = .5) {
  const out = new Float32Array(w * h); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) {
    const nx = Math.max(1, Math.round(sx * 2 ** o)), ny = Math.max(1, Math.round(sy * 2 ** o)), n = Math.max(nx, ny), G = grid(n, seed + o * 7);
    for (let y = 0; y < h; y++) {
      const fy = y / h * ny, y0 = Math.floor(fy), ty = fy - y0, uy = ty * ty * (3 - 2 * ty), r0 = (y0 % ny) * n, r1 = ((y0 + 1) % ny) * n;
      for (let x = 0; x < w; x++) {
        const fx = x / w * nx, x0 = Math.floor(fx), tx = fx - x0, ux = tx * tx * (3 - 2 * tx), c0 = x0 % nx, c1 = (x0 + 1) % nx;
        const a = G[r0 + c0] + (G[r0 + c1] - G[r0 + c0]) * ux, b = G[r1 + c0] + (G[r1 + c1] - G[r1 + c0]) * ux;
        out[y * w + x] += (a + (b - a) * uy) * amp;
      }
    }
    tot += amp; amp *= gain;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function toTex(c, srgb, rep) {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) t.repeat.set(rep[0], rep[1]); return t;
}
// vẽ 3 lớp cùng lúc: hàm px(x, y) trả [r,g,b, bump(0..1), rough(0..1)]
export function pbr(w, h, px, rep, pre) {
  const cm = mkCanvas(w, h), cb = mkCanvas(w, h), cr = mkCanvas(w, h);
  const gm = cm.getContext('2d'), gb = cb.getContext('2d'), gr = cr.getContext('2d');
  const dm = gm.createImageData(w, h), db = gb.createImageData(w, h), dr = gr.createImageData(w, h);
  const ctx = pre ? pre(w, h) : null;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, v = px(x, y, ctx);
    dm.data[i] = v[0]; dm.data[i + 1] = v[1]; dm.data[i + 2] = v[2]; dm.data[i + 3] = 255;
    const b = Math.max(0, Math.min(255, v[3] * 255)), r = Math.max(0, Math.min(255, v[4] * 255));
    db.data[i] = db.data[i + 1] = db.data[i + 2] = b; db.data[i + 3] = 255; dr.data[i] = dr.data[i + 1] = dr.data[i + 2] = r; dr.data[i + 3] = 255;
  }
  gm.putImageData(dm, 0, 0); gb.putImageData(db, 0, 0); gr.putImageData(dr, 0, 0);
  return { map: toTex(cm, true, rep), bumpMap: toTex(cb, false, rep), roughnessMap: toTex(cr, false, rep), canvas: cm };
}
const mix = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hex = c => [(c >> 16) & 255, (c >> 8) & 255, c & 255];

// ---------- sàn gỗ: ván so le, khe, vân, mắt gỗ, vết xước ----------
export function floorWood(rep = [3, 3]) {
  const W = 1024, H = 1024, rows = 8, PL = H / rows;
  return pbr(W, H, (x, y, c) => {
    const r = Math.floor(y / PL), off = hash(r * 3.1) * W, xx = (x + off) % W, plank = Math.floor(xx / (W / 2)), id = r * 2 + plank;
    const lx = xx % (W / 2), ly = y % PL, tone = hash(id * 5.7), hue = hash(id * 2.3);
    const gr = c.grain[y * W + ((x + Math.floor(hash(id) * 500)) % W)], fine = c.fine[y * W + x];
    const ring = Math.sin((ly / PL * 9 + gr * 7 + hash(id * 9) * 6) * Math.PI) * .5 + .5;
    let k = .72 + tone * .18 - ring * .12 - fine * .08;
    let base = [mix(178, 196, hue) * k, mix(120, 138, hue) * k, mix(72, 84, hue) * k];
    const kx = hash(id * 13) * W / 2, ky = PL * (.3 + hash(id * 17) * .4), kd = Math.hypot((lx - kx) * .35, ly - ky);
    if (hash(id * 19) > .55 && kd < 22) { const kk = ss(22, 4, kd); base = base.map(v => v * (1 - kk * .45)); }
    const seam = Math.min(ly, PL - ly), seamE = Math.min(lx, W / 2 - lx), gap = Math.min(seam, seamE);
    const groove = ss(0, 3.5, gap);
    base = base.map(v => v * (.45 + .55 * groove));
    const scr = c.scr[y * W + x];
    base = base.map(v => v + scr * 26);
    return [base[0], base[1], base[2], .55 * groove + ring * .12 + fine * .1 - scr * .25, .52 + fine * .2 + (1 - groove) * .3 - ring * .06 + scr * .1];
  }, rep, (w, h) => {
    const sc = new Float32Array(w * h);
    for (let s = 0; s < 70; s++) { let x = hash(s * 3) * w, y = hash(s * 7) * h; const a = (hash(s * 11) - .5) * .6, L = 30 + hash(s * 13) * 140; for (let t = 0; t < L; t++) { const xi = Math.floor(x + Math.cos(a) * t) % w, yi = Math.floor(y + Math.sin(a) * t); if (yi >= 0 && yi < h) sc[yi * w + (xi + w) % w] = .35 + hash(s) * .3; } }
    return { grain: fbm(w, h, 2, 40, 3, 4), fine: fbm(w, h, 64, 256, 2, 9), scr: sc };
  });
}
// ---------- mặt bàn gỗ sồi: vân liền, vài vết xước, một vết cốc ----------
export function deskWood(rep = [1, 1], base = [196, 150, 104]) {
  const W = 1024, H = 512;
  return pbr(W, H, (x, y, c) => {
    const g = c.g[y * W + x], f = c.f[y * W + x];
    const ring = Math.sin((y / H * 26 + g * 16) * Math.PI); const r2 = ring * .5 + .5;
    const k = .86 - r2 * .14 - f * .1 + c.s[y * W + x] * .1;
    let col = base.map(v => v * k);
    const rd = Math.abs(Math.hypot(x - 760, (y - 300) * 1.0) - 48); const stain = ss(6, 0, rd) * .25;
    col = col.map(v => v * (1 - stain * .4));
    const scr = c.scr[y * W + x]; col = col.map(v => v + scr * 30);
    return [col[0], col[1], col[2], .5 + r2 * .25 + f * .15 - scr * .3, .38 + f * .18 + stain * .3 - r2 * .06 + scr * .15];
  }, rep, (w, h) => {
    const sc = new Float32Array(w * h);
    for (let s = 0; s < 40; s++) { const x = hash(s * 3 + 1) * w, y = hash(s * 7 + 2) * h, a = (hash(s * 11) - .5) * 1.2, L = 20 + hash(s * 13) * 90; for (let t = 0; t < L; t++) { const xi = Math.floor(x + Math.cos(a) * t), yi = Math.floor(y + Math.sin(a) * t); if (xi >= 0 && xi < w && yi >= 0 && yi < h) sc[yi * w + xi] = .3 + hash(s) * .3; } }
    return { g: fbm(w, h, 2, 6, 4, 21), f: fbm(w, h, 128, 8, 2, 5), s: fbm(w, h, 8, 8, 3, 33), scr: sc };
  });
}
// ---------- tường vữa sơn: loang nhẹ, hạt cát nhỏ ----------
export function plaster(col = 0xEFE4D2, rep = [4, 3]) {
  const W = 512, H = 512, B = hex(col);
  return pbr(W, H, (x, y, c) => {
    const a = c.a[y * W + x], b = c.b[y * W + x], sand = c.s[y * W + x];
    const k = .94 + (a - .5) * .1 + (sand - .5) * .05;
    return [B[0] * k, B[1] * k, B[2] * k * (1 - (b - .5) * .03), a * .5 + sand * .5, .85 + sand * .1];
  }, rep, (w, h) => ({ a: fbm(w, h, 4, 4, 5, 3), b: fbm(w, h, 2, 2, 3, 7), s: fbm(w, h, 128, 128, 1, 11) }));
}
// ---------- vải dệt (nệm ghế, sofa): sợi ngang dọc đan xen ----------
export function weave(col = 0x5C6E7E, rep = [6, 6], N = 48, alt = null) {
  const W = 512, H = 512, B = hex(col), A = alt ? hex(alt) : B;
  return pbr(W, H, (x, y, c) => {
    const u = x / W * N, v = y / H * N, iu = Math.floor(u), iv = Math.floor(v), fu = u - iu, fv = v - iv;
    const over = (iu + iv) % 2 === 0;
    const th = over ? Math.sin(fv * Math.PI) : Math.sin(fu * Math.PI);
    const yarn = over ? Math.sin(fu * Math.PI * 4 + hash(iv) * 6) * .1 : Math.sin(fv * Math.PI * 4 + hash(iu) * 6) * .1;
    const n = c.n[y * W + x], fz = c.f[y * W + x];
    const k = .72 + th * .3 + yarn + (n - .5) * .16 + (fz - .5) * .08;
    const C = over ? B : A;
    return [C[0] * k, C[1] * k, C[2] * k, th * .8 + yarn + fz * .2, .9 - th * .05];
  }, rep, (w, h) => ({ n: fbm(w, h, 6, 6, 3, 17), f: fbm(w, h, 256, 256, 1, 2) }));
}
// ---------- len đan (áo len của Sen) ----------
export function knit(col = 0x8E9DB5, rep = [6, 8]) {
  const W = 256, H = 256, B = hex(col), N = 16;
  return pbr(W, H, (x, y, c) => {
    const u = x / W * N, v = y / H * N * 1.3, iu = Math.floor(u), fu = u - iu, s = fu < .5 ? 1 : -1, fv = (v + (fu - .5) * s * 1.1) % 1;
    const vv = Math.sin(fv * Math.PI), edge = Math.sin(fu * Math.PI);
    const k = .6 + vv * .32 * edge + .1 * edge + (c.n[y * W + x] - .5) * .12;
    return [B[0] * k, B[1] * k, B[2] * k, vv * edge, .95];
  }, rep, (w, h) => ({ n: fbm(w, h, 64, 64, 2, 8) }));
}
// ---------- thảm sợi: hoa văn viền + sợi xù ----------
export function rugTex() {
  const W = 1024, H = 640;
  return pbr(W, H, (x, y, c) => {
    const u = x / W, v = y / H, d = Math.min(u, 1 - u, v * H / W, (1 - v) * H / W);
    let col = [232, 214, 188];
    if (d < .045) col = [176, 84, 64]; else if (d < .055) col = [244, 230, 205]; else if (d < .08) {
      const t = (u + v) * 60; col = (Math.floor(t) % 2) ? [70, 110, 120] : [222, 160, 92];
    } else if (d < .09) col = [244, 230, 205];
    else {
      const cx = u - .5, cy = (v - .5) * H / W, r = Math.hypot(cx * 1.0, cy * 1.6), a = Math.atan2(cy, cx);
      const med = Math.cos(a * 8) * .02 + .17;
      if (r < med) col = r < .07 ? [176, 84, 64] : (r < .1 ? [244, 230, 205] : [70, 110, 120]);
      const dia = Math.abs((u * 12) % 1 - .5) + Math.abs(((v * H / W) * 12) % 1 - .5);
      if (r >= med && dia < .12) col = [214, 150, 104];
    }
    const pile = c.p[y * W + x], tuft = c.t[y * W + x];
    const k = .78 + pile * .32 + (tuft - .5) * .14;
    return [col[0] * k, col[1] * k, col[2] * k, pile * .7 + tuft * .3, .97];
  }, [1, 1], (w, h) => ({ p: fbm(w, h, 400, 260, 1, 3), t: fbm(w, h, 20, 12, 3, 5) }));
}
// ---------- da thuộc (túi xách): hạt da sần + đường chỉ ----------
export function leather(col = 0x8A4B2E, rep = [2, 2]) {
  const W = 512, H = 512, B = hex(col);
  return pbr(W, H, (x, y, c) => {
    const n = c.cell[y * W + x], m = c.m[y * W + x];
    const k = .78 + n * .22 + (m - .5) * .18;
    return [B[0] * k, B[1] * k, B[2] * k, n, .55 - n * .15 + (m - .5) * .2];
  }, rep, (w, h) => {
    // nhiễu ô (Worley) cho hạt da
    const P = 260, pts = Array.from({ length: P }, (_, i) => [hash(i * 3.3) * w, hash(i * 7.7) * h]), out = new Float32Array(w * h), cs = 32, G = new Map();
    pts.forEach((p, i) => { const k = Math.floor(p[0] / cs) + ',' + Math.floor(p[1] / cs); (G.get(k) || G.set(k, []).get(k)).push(p); });
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let d1 = 1e9, d2 = 1e9; const gx = Math.floor(x / cs), gy = Math.floor(y / cs);
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const ax = (gx + i + w / cs) % (w / cs), ay = (gy + j + h / cs) % (h / cs), L = G.get(ax + ',' + ay); if (!L) continue; for (const p of L) { let dx = Math.abs(p[0] - x), dy = Math.abs(p[1] - y); dx = Math.min(dx, w - dx); dy = Math.min(dy, h - dy); const d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } }
      out[y * w + x] = cl((Math.sqrt(d2) - Math.sqrt(d1)) / 9);
    }
    return { cell: out, m: fbm(w, h, 4, 4, 3, 41) };
  });
}
// ---------- nhôm xước (laptop) ----------
export function brushed(col = 0xC9CDD2, rep = [1, 1]) {
  const W = 512, H = 512, B = hex(col);
  return pbr(W, H, (x, y, c) => { const s = c.s[y * W + x], k = .92 + s * .1; return [B[0] * k, B[1] * k, B[2] * k, s, .32 + s * .14]; }, rep, (w, h) => ({ s: fbm(w, h, 1, 256, 2, 13) }));
}
// ---------- sơn gỗ cửa: vệt cọ nhẹ ----------
export function paintWood(col = 0xF4EEE2, rep = [1, 1]) {
  const W = 512, H = 1024, B = hex(col);
  return pbr(W, H, (x, y, c) => { const g = c.g[y * W + x], f = c.f[y * W + x], k = .95 + g * .06 + f * .03; return [B[0] * k, B[1] * k, B[2] * k, g * .6 + f * .4, .45 + f * .15]; }, rep, (w, h) => ({ g: fbm(w, h, 3, 40, 3, 61), f: fbm(w, h, 64, 64, 1, 62) }));
}
// ---------- vải lanh rèm ----------
export function linen(col = 0xE9C9A8, rep = [4, 4]) { return weave(col, rep, 120, col - 0x080808); }
// ---------- đất trong chậu ----------
export function soil() {
  const W = 256, H = 256;
  return pbr(W, H, (x, y, c) => { const n = c.n[y * W + x], p = c.p[y * W + x]; const k = .5 + n * .5 + (p > .8 ? .4 : 0); return [74 * k, 52 * k, 36 * k, n * .5 + (p > .8 ? .5 : 0), .95]; }, [1, 1], (w, h) => ({ n: fbm(w, h, 32, 32, 3, 3), p: fbm(w, h, 64, 64, 1, 9) }));
}
// ---------- gốm men đất nung (chậu) ----------
export function terracotta(col = 0xC4704A) {
  const W = 256, H = 256, B = hex(col);
  return pbr(W, H, (x, y, c) => { const n = c.n[y * W + x], k = .85 + n * .25; return [B[0] * k, B[1] * k, B[2] * k, n, .8]; }, [2, 1], (w, h) => ({ n: fbm(w, h, 24, 24, 4, 77) }));
}
// ---------- giấy (sổ tay) ----------
export function paperLines() {
  const W = 512, H = 512;
  return pbr(W, H, (x, y, c) => {
    const n = c.n[y * W + x]; let col = [250 - n * 10, 246 - n * 10, 236 - n * 12];
    if (y % 28 === 0 && y > 40) col = [170, 196, 225]; if (Math.abs(x - 64) < 1) col = [236, 140, 140];
    return [col[0], col[1], col[2], n * .3, .9];
  }, [1, 1], (w, h) => ({ n: fbm(w, h, 64, 64, 2, 5) }));
}
// lá cây có gân
export function leafTex(col = [70, 140, 72]) {
  return pbr(256, 256, (x, y, c) => {
    const u = x / 256 - .5, v = y / 256, mid = ss(.012, 0, Math.abs(u)), side = ss(.01, 0, Math.abs(((Math.abs(u) * 1.0 + v * .6) * 9) % 1 - .5) * .12) * (Math.abs(u) < .45 ? 1 : 0);
    const n = c.n[y * 256 + x], k = .85 + n * .2 + mid * .35 + side * .15;
    return [col[0] * k, col[1] * k * 1.02, col[2] * k, .5 - mid * .5 - side * .25 + n * .2, .45 + n * .2];
  }, [1, 1], (w, h) => ({ n: fbm(w, h, 16, 16, 3, 88) }));
}
// ---------- vật liệu tiện dụng ----------
export function mat(tex, o = {}) {
  return new THREE.MeshPhysicalMaterial({ map: tex.map, bumpMap: tex.bumpMap, roughnessMap: tex.roughnessMap, bumpScale: o.bump ?? 1, roughness: o.rough ?? 1, ...o.extra, color: o.color ?? 0xffffff });
}
// sao chép texture với lặp khác (dùng chung canvas)
export function retile(tex, rx, ry) {
  const o = {}; for (const k of ['map', 'bumpMap', 'roughnessMap']) { o[k] = tex[k].clone(); o[k].needsUpdate = true; o[k].repeat.set(rx, ry); }
  return o;
}
