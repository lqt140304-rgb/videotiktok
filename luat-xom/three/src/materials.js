import * as THREE from 'three';

// ===== Chất liệu thật bằng thủ tục: màu + bản đồ lồi lõm (bump) + độ nhám, lặp liền mạch =====
const lerp = (a, b, t) => a + (b - a) * t;
const hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const sm = (a) => a * a * (3 - 2 * a);
// nhiễu giá trị tuần hoàn, tần số riêng cho x và y để tạo vệt dọc/ngang
function vn(u, v, fx, fy, s) {
  const x = u * fx, y = v * fy, x0 = Math.floor(x), y0 = Math.floor(y), a = sm(x - x0), b = sm(y - y0);
  const X0 = ((x0 % fx) + fx) % fx, X1 = (X0 + 1) % fx, Y0 = ((y0 % fy) + fy) % fy, Y1 = (Y0 + 1) % fy;
  return lerp(lerp(hash(X0, Y0, s), hash(X1, Y0, s), a), lerp(hash(X0, Y1, s), hash(X1, Y1, s), a), b);
}
export function fbm(u, v, f, oct = 5, s = 1, fy = f) {
  let amp = 0.5, sum = 0, norm = 0, fx = f, gy = fy;
  for (let i = 0; i < oct; i++) { sum += amp * vn(u, v, fx, gy, s + i * 7); norm += amp; amp *= 0.5; fx *= 2; gy *= 2; }
  return sum / norm;
}

// pix(u, v, x, y) -> [r, g, b, height(0..1), rough(0..1)]
function build(size, pix, { srgb = true } = {}) {
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = size; return c; };
  const cc = mk(), ch = mk(), cr = mk();
  const ic = cc.getContext('2d').createImageData(size, size), ih = ch.getContext('2d').createImageData(size, size), ir = cr.getContext('2d').createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const [r, g, b, h, ro] = pix(x / size, y / size, x, y), i = (y * size + x) * 4;
    ic.data[i] = Math.max(0, Math.min(255, r)); ic.data[i + 1] = Math.max(0, Math.min(255, g)); ic.data[i + 2] = Math.max(0, Math.min(255, b)); ic.data[i + 3] = 255;
    const hv = Math.max(0, Math.min(255, h * 255)); ih.data[i] = ih.data[i + 1] = ih.data[i + 2] = hv; ih.data[i + 3] = 255;
    const rv = Math.max(0, Math.min(255, (ro ?? 0.8) * 255)); ir.data[i] = ir.data[i + 1] = ir.data[i + 2] = rv; ir.data[i + 3] = 255;
  }
  cc.getContext('2d').putImageData(ic, 0, 0); ch.getContext('2d').putImageData(ih, 0, 0); cr.getContext('2d').putImageData(ir, 0, 0);
  const tex = (c, s) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (s) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: tex(cc, true), bump: tex(ch, false), rough: tex(cr, false) };
}

const T = {};
function cached(key, fn) { return T[key] ?? (T[key] = fn()); }

// Tường vữa cũ: bẩn, vệt nước chảy dọc, bong tróc lộ gạch, nứt
export function plaster(rgb = [226, 205, 170], seed = 1) {
  return cached('plaster' + rgb + seed, () => build(512, (u, v) => {
    const n = fbm(u, v, 4, 6, seed), fine = fbm(u, v, 64, 3, seed + 3), streak = vn(u, v, 14, 2, seed + 9) * fbm(u, v, 3, 4, seed + 5);
    const peel = fbm(u, v, 3, 5, seed + 11), crack = Math.abs(fbm(u, v, 6, 4, seed + 21) - 0.5);
    let k = 0.78 + 0.34 * n - 0.22 * streak * (1 - v * 0.4), h = 0.55 + 0.25 * n + 0.2 * fine, rough = 0.9;
    let r = rgb[0] * k, g = rgb[1] * k, b = rgb[2] * k;
    if (peel > 0.8) { const t = Math.min(1, (peel - 0.8) * 10) * 0.6; r = lerp(r, 170 * k, t); g = lerp(g, 96 * k, t); b = lerp(b, 78 * k, t); h = lerp(h, 0.18, t); }  // lộ gạch đỏ
    if (crack < 0.0018) { r *= 0.6; g *= 0.55; b *= 0.55; h = 0.25; }
    return [r, g, b, h, rough];
  }));
}
// Gạch bông (sàn sân nhà): viền ron lõm, hoa văn thoi và góc
export function cementTiles() {
  return cached('tiles', () => build(1024, (u, v) => {
    const N = 4, tu = (u * N) % 1, tv = (v * N) % 1, wear = fbm(u, v, 24, 4, 5), dirt = fbm(u, v, 6, 5, 9);
    const edge = Math.min(tu, 1 - tu, tv, 1 - tv);
    if (edge < 0.018) { const k = 0.55 + 0.2 * dirt; return [120 * k, 116 * k, 108 * k, 0.05, 0.95]; }   // ron
    const dx = tu - 0.5, dy = tv - 0.5, d = Math.abs(dx) + Math.abs(dy), q = Math.hypot(Math.min(tu, 1 - tu), Math.min(tv, 1 - tv));
    let c = [236, 224, 196];
    if (d > 0.27 && d < 0.34) c = [158, 58, 48];
    else if (d < 0.1) c = [40, 110, 118];
    else if (q < 0.26 && q > 0.2) c = [40, 110, 118];
    else if (q < 0.12) c = [158, 58, 48];
    const k = (0.82 + 0.25 * wear) * (0.9 + 0.12 * dirt);
    return [c[0] * k, c[1] * k, c[2] * k, 0.6 + 0.08 * wear, 0.55 + 0.35 * dirt];
  }));
}
// Nhựa đường: hạt đá, vá, nứt, vũng ướt (độ nhám thấp)
export function asphalt() {
  return cached('asphalt', () => build(1024, (u, v, x, y) => {
    const patch = fbm(u, v, 5, 5, 3), grain = hash(x, y, 4), grain2 = hash(x >> 1, y >> 1, 8), wet = fbm(u, v, 3, 5, 17), crack = Math.abs(fbm(u, v, 7, 4, 31) - 0.5);
    let k = 52 + 26 * patch + 34 * (grain * 0.6 + grain2 * 0.4), h = 0.4 + 0.3 * grain + 0.2 * patch, rough = 0.88 - 0.1 * grain;
    if (wet > 0.68) { const t = Math.min(1, (wet - 0.68) * 8); k *= 1 - 0.3 * t; rough = lerp(rough, 0.3, t); h = lerp(h, 0.35, t); }
    if (crack < 0.003) { k *= 0.55; h = 0.15; }
    return [k, k * 1.01, k * 1.06, h, rough];
  }));
}
export function brick() {
  return cached('brick', () => build(512, (u, v) => {
    const rows = 12, cols = 5, ry = v * rows, row = Math.floor(ry), fy = ry - row, ru = (u * cols + (row % 2) * 0.5) % cols, col = Math.floor(ru), fx = ru - col;
    const mortar = fy < 0.1 || fx < 0.05, bv = hash(col, row, 3), dirt = fbm(u, v, 8, 4, 6);
    if (mortar) return [168 * (0.8 + 0.2 * dirt), 160 * (0.8 + 0.2 * dirt), 148 * (0.8 + 0.2 * dirt), 0.08, 0.95];
    const k = 0.7 + 0.5 * bv; return [178 * k * (0.8 + 0.2 * dirt), 86 * k * (0.8 + 0.2 * dirt), 64 * k * (0.8 + 0.2 * dirt), 0.62 + 0.2 * hash(col, row, 9), 0.9];
  }));
}
// Cửa cuốn / tôn múi: gân ngang + gỉ + bẩn
export function shutter(rgb = [168, 180, 196]) {
  return cached('shutter' + rgb, () => build(512, (u, v) => {
    const rib = 0.5 + 0.5 * Math.sin(v * Math.PI * 2 * 22), rust = fbm(u, v, 4, 5, 13, 1) * vn(u, v, 10, 1, 19), dirt = fbm(u, v, 5, 5, 23);
    const k = (0.65 + 0.4 * rib) * (0.8 + 0.25 * dirt);
    let r = rgb[0] * k, g = rgb[1] * k, b = rgb[2] * k;
    if (rust > 0.42) { const t = Math.min(1, (rust - 0.42) * 5); r = lerp(r, 140 * k, t); g = lerp(g, 78 * k, t); b = lerp(b, 48 * k, t); }
    return [r, g, b, 0.3 + 0.7 * rib, 0.45 + 0.4 * dirt];
  }));
}
export function wood(rgb = [128, 84, 52], planks = 6) {
  return cached('wood' + rgb + planks, () => build(512, (u, v) => {
    const p = Math.floor(v * planks), fy = v * planks - p, grain = fbm(u, v + p * 0.37, 3, 6, 7 + p, 28) * 0.7 + fbm(u, v, 90, 2, 5, 6) * 0.3;
    const gap = fy < 0.03 || fy > 0.97, k = (0.65 + 0.6 * grain) * (0.85 + 0.2 * hash(p, 1, 3));
    if (gap) return [30, 20, 14, 0.05, 0.9];
    return [rgb[0] * k, rgb[1] * k, rgb[2] * k, 0.5 + 0.35 * grain, 0.6 + 0.3 * grain];
  }));
}
export function concrete() {
  return cached('concrete', () => build(512, (u, v, x, y) => {
    const n = fbm(u, v, 6, 6, 41), sp = hash(x, y, 9), dirt = fbm(u, v, 3, 5, 43), k = 150 + 55 * n + 28 * sp - 38 * dirt;
    return [k, k * 0.98, k * 0.94, 0.5 + 0.3 * n + 0.2 * sp, 0.92];
  }));
}
// Vải bàn: dệt + nếp gấp mờ
export function cloth(rgb = [240, 236, 228]) {
  return cached('cloth' + rgb, () => build(512, (u, v) => {
    const w = 0.5 + 0.25 * Math.sin(u * Math.PI * 2 * 90) + 0.25 * Math.sin(v * Math.PI * 2 * 90), fold = fbm(u, v, 3, 4, 51, 9), k = 0.85 + 0.12 * w - 0.2 * Math.abs(fold - 0.5);
    return [rgb[0] * k, rgb[1] * k, rgb[2] * k, 0.5 + 0.2 * w + 0.3 * fold, 0.95];
  }));
}
// Bạt rạp: sọc xanh trắng, nhựa bóng
export function tarp() {
  return cached('tarp', () => build(512, (u, v) => {
    const s = Math.floor(u * 10) % 2, w = 0.5 + 0.5 * Math.sin(u * Math.PI * 2 * 140), dirt = fbm(u, v, 6, 5, 61);
    const c = s ? [235, 235, 232] : [38, 94, 170], k = (0.85 + 0.1 * w) * (0.85 + 0.2 * dirt);
    return [c[0] * k, c[1] * k, c[2] * k, 0.5 + 0.3 * w, 0.45];
  }));
}

// Vật liệu PBR chuẩn từ một bộ texture; repeat theo kích thước mặt (đơn vị mét / kích thước lặp)
export function pbr(set, { rx = 1, ry = 1, bump = 1.5, rough = 1, color = 0xffffff, metal = 0, emissive } = {}) {
  const c = (t) => { const k = t.clone(); k.needsUpdate = true; k.repeat.set(rx, ry); return k; };
  const m = new THREE.MeshStandardMaterial({ map: c(set.map), bumpMap: c(set.bump), bumpScale: bump, roughnessMap: c(set.rough), roughness: rough, metalness: metal, color });
  if (emissive) { m.emissive = new THREE.Color(emissive); }
  return m;
}
