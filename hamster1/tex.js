// Texture vẽ tay bằng canvas: màu + bump (+ roughness) để bề mặt không bị nhẵn trơn.
import { THREE, rng } from './common.js';
const R = rng(777);
export function cv(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
export function tex(c, rep = [1, 1], srgb = true) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
export function speckle(g, w, h, n, a, col) { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${col},${R() * a})`; const s = 1 + R() * 2; g.fillRect(R() * w, R() * h, s, s); } }
const hex = (c, k = 0) => { const n = parseInt(c.slice(1), 16), r = Math.max(0, Math.min(255, (n >> 16) + k)), g = Math.max(0, Math.min(255, ((n >> 8) & 255) + k)), b = Math.max(0, Math.min(255, (n & 255) + k)); return `rgb(${r},${g},${b})`; };
// vật liệu từ một cặp canvas màu + độ cao
export function mat(colorC, bumpC, o = {}, rep = [1, 1]) {
  const m = new (o.physical ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ map: tex(colorC, rep), bumpMap: bumpC ? tex(bumpC, rep, false) : null, bumpScale: o.bump ?? 1, roughness: o.rough ?? .8, metalness: o.metal ?? 0 });
  if (o.roughC) m.roughnessMap = tex(o.roughC, rep, false);
  for (const k of ['sheen', 'sheenRoughness', 'clearcoat', 'clearcoatRoughness', 'transparent', 'opacity', 'side']) if (o[k] !== undefined) m[k] = o[k];
  if (o.sheenColor) m.sheenColor = new THREE.Color(o.sheenColor);
  return m;
}
// ---- gỗ: vân chạy dọc, có mắt gỗ ----
function woodDraw(g, w, h, base, dark, seed, planks = 0) {
  const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, w, h);
  const ph = planks ? h / planks : h;
  for (let p = 0; p < (planks || 1); p++) {
    const y0 = p * ph, tint = (r() - .5) * 26; g.fillStyle = hex(base, tint); g.fillRect(0, y0, w, ph);
    for (let i = 0; i < 70; i++) {
      const yy = y0 + r() * ph, amp = 1 + r() * 3, fr = .004 + r() * .01, ph0 = r() * 9; g.strokeStyle = `rgba(${dark},${.05 + r() * .18})`; g.lineWidth = .6 + r() * 2.2; g.beginPath();
      for (let x = 0; x <= w; x += 8) g.lineTo(x, yy + Math.sin(x * fr + ph0) * amp * 3 + Math.sin(x * fr * 3.1) * amp); g.stroke();
    }
    if (r() < .6) { const kx = r() * w, ky = y0 + ph * (.3 + r() * .4); for (let k = 0; k < 7; k++) { g.strokeStyle = `rgba(${dark},${.25 - k * .03})`; g.lineWidth = 1.5; g.beginPath(); g.ellipse(kx, ky, 6 + k * 5, 3 + k * 2, 0, 0, 7); g.stroke(); } }
    if (planks) { g.fillStyle = `rgba(${dark},.55)`; g.fillRect(0, y0, w, 2.5); const cut = r() * w; g.fillRect(cut, y0, 2.5, ph); }
  }
  speckle(g, w, h, 4000, .06, dark);
}
export function wood(base = '#B07A4C', dark = '60,30,10', seed = 1, planks = 0, size = 512) {
  const c = cv(size, size, (g, w, h) => woodDraw(g, w, h, base, dark, seed, planks));
  const b = cv(size, size, (g, w, h) => { g.drawImage(c, 0, 0); const d = g.getImageData(0, 0, w, h); for (let i = 0; i < d.data.length; i += 4) { const v = (d.data[i] + d.data[i + 1] + d.data[i + 2]) / 3; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; } g.putImageData(d, 0, 0); });
  return [c, b];
}
// ---- vải dệt: sợi ngang dọc ----
export function fabric(base = '#8FA9A0', seed = 2, cell = 6, size = 512, pattern = null) {
  const r = rng(seed);
  const c = cv(size, size, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    if (pattern) pattern(g, w, h);
    for (let y = 0; y < h; y += cell) for (let x = 0; x < w; x += cell) { const k = ((x / cell + y / cell) % 2) ? 14 : -10; g.fillStyle = `rgba(${k > 0 ? '255,255,255' : '0,0,0'},${Math.abs(k) / 255 * 2.2})`; g.fillRect(x, y, cell, cell * .5); }
    speckle(g, w, h, 9000, .08, '0,0,0'); speckle(g, w, h, 3000, .08, '255,255,255');
    for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(0,0,0,${.03 + r() * .04})`; g.lineWidth = 1; const y = r() * h; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (r() - .5) * 6); g.stroke(); }
  });
  const b = cv(size, size, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += cell) for (let x = 0; x < w; x += cell) { const on = (x / cell + y / cell) % 2; const gr = g.createLinearGradient(x, y, x + (on ? cell : 0), y + (on ? 0 : cell)); gr.addColorStop(0, '#5a5a5a'); gr.addColorStop(.5, '#d0d0d0'); gr.addColorStop(1, '#5a5a5a'); g.fillStyle = gr; g.fillRect(x + .5, y + .5, cell - 1, cell - 1); } speckle(g, w, h, 6000, .2, '0,0,0'); });
  return [c, b];
}
// ---- đan len (áo) ----
export function knit(base = '#F6B9C8', size = 256, stitch = 16) {
  const c = cv(size, size, (g, w, h) => {
    g.fillStyle = hex(base, -18); g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += stitch) for (let x = 0; x < w; x += stitch) for (const s of [-1, 1]) {
      g.save(); g.translate(x + stitch / 2 + s * stitch * .22, y + stitch / 2); g.rotate(s * .5);
      const gr = g.createLinearGradient(0, -stitch * .5, 0, stitch * .5); gr.addColorStop(0, hex(base, 18)); gr.addColorStop(1, hex(base, -8)); g.fillStyle = gr;
      g.beginPath(); g.ellipse(0, 0, stitch * .2, stitch * .55, 0, 0, 7); g.fill(); g.restore();
    }
    speckle(g, w, h, 2000, .08, '0,0,0');
  });
  const b = cv(size, size, (g, w, h) => { g.fillStyle = '#333'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += stitch) for (let x = 0; x < w; x += stitch) for (const s of [-1, 1]) { g.save(); g.translate(x + stitch / 2 + s * stitch * .22, y + stitch / 2); g.rotate(s * .5); const gr = g.createRadialGradient(0, 0, 0, 0, 0, stitch * .55); gr.addColorStop(0, '#eee'); gr.addColorStop(1, '#333'); g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, stitch * .22, stitch * .55, 0, 0, 7); g.fill(); g.restore(); } });
  return [c, b];
}
// ---- tường sơn: có vệt lăn sơn, đốm, hơi ố ----
export function paint(base = '#F1E4CF', seed = 3, size = 1024) {
  const r = rng(seed);
  const c = cv(size, size, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h, rr = 40 + r() * 160, gr = g.createRadialGradient(x, y, 0, x, y, rr); const k = r() < .5 ? '255,255,255' : '120,90,60'; gr.addColorStop(0, `rgba(${k},${.04 + r() * .05})`); gr.addColorStop(1, `rgba(${k},0)`); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(110,80,50,${.02 + r() * .03})`; g.fillRect(r() * w, 0, 30 + r() * 60, h); }
    speckle(g, w, h, 30000, .07, '80,60,40'); speckle(g, w, h, 8000, .1, '255,255,255');
  });
  const b = cv(size, size, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); speckle(g, w, h, 60000, .35, '0,0,0'); speckle(g, w, h, 40000, .35, '255,255,255'); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(0,0,0,${r() * .05})`; g.fillRect(r() * w, 0, 30 + r() * 60, h); } });
  return [c, b];
}
// ---- thảm: hoa văn + sợi xù ----
export function rug(size = 1024) {
  const c = cv(size, size, (g, w, h) => {
    g.fillStyle = '#E9D6B8'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#C9755B'; g.lineWidth = 26; g.strokeRect(50, 50, w - 100, h - 100);
    g.strokeStyle = '#6E8F86'; g.lineWidth = 10; g.strokeRect(100, 100, w - 200, h - 200);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const x = 180 + i * (w - 360) / 5, y = 180 + j * (h - 360) / 5; g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillStyle = (i + j) % 2 ? '#D99A6C' : '#7FA39A'; g.fillRect(-26, -26, 52, 52); g.fillStyle = '#F4E8D2'; g.fillRect(-10, -10, 20, 20); g.restore(); }
    speckle(g, w, h, 90000, .12, '60,40,20'); speckle(g, w, h, 40000, .12, '255,250,240');
  });
  const b = cv(size, size, (g, w, h) => { g.fillStyle = '#777'; g.fillRect(0, 0, w, h); speckle(g, w, h, 150000, .5, '255,255,255'); speckle(g, w, h, 100000, .4, '0,0,0'); });
  return [c, b];
}
// ---- giấy vụn lót chuồng ----
export function paperBed(size = 512) {
  const r = rng(9);
  const c = cv(size, size, (g, w, h) => { g.fillStyle = '#EFE6D6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 6.3); const k = r(); g.fillStyle = k < .5 ? '#F8F3EA' : k < .8 ? '#E2D3B9' : '#D7C2A0'; g.fillRect(-14, -2, 20 + r() * 16, 3 + r() * 2); g.restore(); } speckle(g, w, h, 6000, .2, '90,70,40'); });
  const b = cv(size, size, (g, w, h) => { g.fillStyle = '#555'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 6.3); g.fillStyle = `rgb(${120 + r() * 135 | 0},${120 + r() * 135 | 0},${120 + r() * 135 | 0})`; g.fillRect(-14, -2, 20 + r() * 16, 3 + r() * 2); g.restore(); } });
  return [c, b];
}
// ---- gốm men: nền + hoa văn chấm + vết men loang ----
export function ceramic(base = '#F4EDE2', accent = '#E98E8E', size = 512) {
  const r = rng(5);
  const c = cv(size, size, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); g.fillStyle = accent; g.fillRect(0, h * .78, w, h * .06); for (let i = 0; i < 14; i++) { const x = (i + .5) * w / 14; g.beginPath(); g.arc(x, h * .55, 12, 0, 7); g.fill(); g.beginPath(); g.arc(x + w / 28, h * .4, 6, 0, 7); g.fill(); } for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(150,110,80,${r() * .06})`; g.beginPath(); g.arc(r() * w, r() * h, 10 + r() * 40, 0, 7); g.fill(); } speckle(g, w, h, 3000, .15, '120,90,70'); });
  const b = cv(size, size, (g, w, h) => { g.fillStyle = '#888'; g.fillRect(0, 0, w, h); speckle(g, w, h, 5000, .3, '0,0,0'); });
  return [c, b];
}
// ---- tóc: sợi chạy dọc ----
export function hair(base = '#4A2F24', size = 512) {
  const r = rng(6);
  const c = cv(size, size, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const x = r() * w; g.strokeStyle = r() < .5 ? `rgba(140,95,70,${.15 + r() * .25})` : `rgba(20,10,8,${.15 + r() * .3})`; g.lineWidth = .8 + r() * 1.6; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + (r() - .5) * 20, h * .3, x + (r() - .5) * 20, h * .7, x + (r() - .5) * 14, h); g.stroke(); } });
  const b = cv(size, size, (g, w, h) => { g.fillStyle = '#777'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1200; i++) { const x = r() * w; g.strokeStyle = r() < .5 ? '#ddd' : '#222'; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - .5) * 10, h); g.stroke(); } });
  return [c, b];
}
// ---- kim loại xước (song lồng) ----
export function brushed(size = 256) {
  const c = cv(size, size, (g, w, h) => { g.fillStyle = '#C9CDD2'; g.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { g.strokeStyle = `rgba(${R() < .5 ? '255,255,255' : '90,95,100'},${R() * .25})`; g.beginPath(); const y = R() * h; g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });
  return c;
}
export function noiseCanvas(size = 256, a = .5, base = 128) { return cv(size, size, (g, w, h) => { g.fillStyle = `rgb(${base},${base},${base})`; g.fillRect(0, 0, w, h); speckle(g, w, h, size * size * .6, a, '0,0,0'); speckle(g, w, h, size * size * .6, a, '255,255,255'); }); }
export function label(text, w, h, o = {}) {
  return cv(w, h, (g) => {
    g.fillStyle = o.bg || '#fff'; g.fillRect(0, 0, w, h);
    g.fillStyle = o.fg || '#333'; g.font = o.font || `800 ${h * .5}px "Baloo 2", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    String(text).split('\n').forEach((ln, i, a) => g.fillText(ln, w / 2, h / 2 + (i - (a.length - 1) / 2) * h * (o.lh || .5)));
    if (o.after) o.after(g, w, h);
  });
}
