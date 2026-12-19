import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Đổ bóng kiểu cel/game: 4 nấc sáng, viền mảnh màu nâu đậm.
export const GRAD = (() => {
  const c = document.createElement('canvas'); c.width = 4; c.height = 1;
  const g = c.getContext('2d');
  ['#6b6a86', '#a9a8c4', '#e4e2f2', '#ffffff'].forEach((col, i) => { g.fillStyle = col; g.fillRect(i, 0, 1, 1); });
  const t = new THREE.CanvasTexture(c); t.minFilter = t.magFilter = THREE.NearestFilter; return t;
})();
export const cel = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: GRAD, ...extra });
export const soft = cel; export const toon = cel;
const LINE = new THREE.MeshBasicMaterial({ color: 0x2a1418, side: THREE.BackSide });

export function part(geo, color, pos = [0, 0, 0], { rot, scale, material, outline = 0.025 } = {}) {
  const m = new THREE.Mesh(geo, material || cel(color));
  m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  if (scale) m.scale.set(...scale);
  m.castShadow = true; m.receiveShadow = true;
  if (outline) { const o = new THREE.Mesh(geo, LINE); o.scale.setScalar(1 + outline); m.add(o); }
  return m;
}
export const sphere = (r, color, pos, o) => part(new THREE.SphereGeometry(r, 40, 28), color, pos, o);
export const capsule = (r, len, color, pos, o) => part(new THREE.CapsuleGeometry(r, len, 10, 20), color, pos, o);
export const rbox = (w, h, d, color, pos, o = {}, rad = 0.05) =>
  part(new RoundedBoxGeometry(w, h, d, 4, Math.min(rad, w / 2.2, h / 2.2, d / 2.2)), color, pos, o);
export const box = rbox;
export const cyl = (rt, rb, h, color, pos, o) => part(new THREE.CylinderGeometry(rt, rb, h, 28), color, pos, o);
export const cone = (r, h, color, pos, o) => part(new THREE.ConeGeometry(r, h, 14), color, pos, o);

export function checkerTexture(a, b, cells = 6) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), s = 128 / cells;
  for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++) { g.fillStyle = (x + y) % 2 ? b : a; g.fillRect(x * s, y * s, s, s); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function floralTexture(base, dot) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 16; i++) {
    const x = (i * 97) % 256, y = (i * 61 + 23) % 256;
    g.fillStyle = dot;
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; g.beginPath(); g.arc(x + Math.cos(a) * 9, y + Math.sin(a) * 9, 6, 0, 7); g.fill(); }
    g.fillStyle = '#f2c14e'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---- MẶT ANIME vẽ bằng canvas, dán lên một mảnh cầu phủ phía trước đầu ----
export function animeFace(head, r, o = {}) {
  const { iris = '#ffa83c', browColor = '#2a1a1c', brow = 0, mouth = 'smile', blush = true, eye = 1, glasses = false, skin = '#f0b088', yOff = 0 } = o;
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.lineCap = g.lineJoin = 'round';
  const ex = 215, ey = 300 + yOff;
  const eyeDraw = (s) => {
    const cx = W / 2 + s * ex, rx = 104 * eye, ry = 98 * eye;
    g.save();
    g.beginPath(); g.ellipse(cx, ey, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); g.clip();
    const gr = g.createLinearGradient(0, ey - ry, 0, ey + ry);
    gr.addColorStop(0, '#6b2f0d'); gr.addColorStop(0.45, iris); gr.addColorStop(1, '#ffe29a');
    g.fillStyle = gr; g.beginPath(); g.ellipse(cx + s * -4, ey + 6, rx * 0.62, ry * 0.9, 0, 0, 7); g.fill();
    g.fillStyle = '#26130d'; g.beginPath(); g.ellipse(cx + s * -4, ey + 4, rx * 0.28, ry * 0.42, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(40,20,10,.35)'; g.beginPath(); g.ellipse(cx, ey - ry * 0.75, rx * 1.1, ry * 0.4, 0, 0, 7); g.fill(); // bóng mi
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(cx - 26, ey - 26, 17 * eye, 0, 7); g.fill();
    g.beginPath(); g.arc(cx + 24, ey + 30, 8 * eye, 0, 7); g.fill();
    g.restore();
    g.strokeStyle = '#26130d'; g.lineWidth = 12;                       // mi trên đậm
    g.beginPath(); g.ellipse(cx, ey, rx + 2, ry + 2, 0, Math.PI * 1.04, Math.PI * 1.96); g.stroke();
    g.lineWidth = 9; g.beginPath(); g.moveTo(cx + s * (rx - 4), ey - ry * 0.45); g.quadraticCurveTo(cx + s * (rx + 24), ey - ry * 0.55, cx + s * (rx + 34), ey - ry * 0.85); g.stroke();
    g.strokeStyle = 'rgba(38,19,13,.55)'; g.lineWidth = 5;              // mi dưới mảnh
    g.beginPath(); g.ellipse(cx, ey, rx, ry, 0, Math.PI * 0.12, Math.PI * 0.88); g.stroke();
    // lông mày
    g.strokeStyle = browColor; g.lineWidth = 14;
    const by = ey - ry - 52, a = brow * 40 * s;
    g.beginPath(); g.moveTo(cx - 64, by + a); g.quadraticCurveTo(cx, by - 14, cx + 64, by - a); g.stroke();
    if (blush) { g.fillStyle = 'rgba(255,110,110,.28)'; g.beginPath(); g.ellipse(cx + s * 36, ey + 120, 64, 30, 0, 0, 7); g.fill(); }
    if (glasses) { g.strokeStyle = '#1c1c28'; g.lineWidth = 10; g.beginPath(); g.ellipse(cx, ey, rx + 26, ry + 22, 0, 0, 7); g.stroke(); }
  };
  eyeDraw(-1); eyeDraw(1);
  if (glasses) { g.strokeStyle = '#1c1c28'; g.lineWidth = 10; g.beginPath(); g.moveTo(W / 2 - 80, ey); g.lineTo(W / 2 + 80, ey); g.stroke(); }
  g.strokeStyle = 'rgba(150,80,50,.75)'; g.lineWidth = 7;               // mũi
  g.beginPath(); g.moveTo(W / 2 - 8, ey + 96); g.quadraticCurveTo(W / 2 + 10, ey + 118, W / 2 + 4, ey + 124); g.stroke();
  const my = ey + 175;                                                  // miệng
  g.strokeStyle = '#7a2e2e'; g.lineWidth = 9;
  if (mouth === 'smile') { g.beginPath(); g.moveTo(W / 2 - 40, my); g.quadraticCurveTo(W / 2, my + 28, W / 2 + 40, my); g.stroke(); }
  else if (mouth === 'grin') { g.fillStyle = '#7a2e2e'; g.beginPath(); g.moveTo(W / 2 - 62, my - 6); g.quadraticCurveTo(W / 2, my + 78, W / 2 + 62, my - 6); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.fillRect(W / 2 - 46, my - 3, 92, 14); }
  else if (mouth === 'open') { g.fillStyle = '#6a1f24'; g.beginPath(); g.ellipse(W / 2, my + 12, 34, 40, 0, 0, 7); g.fill(); g.fillStyle = '#e8707a'; g.beginPath(); g.ellipse(W / 2, my + 30, 22, 14, 0, 0, 7); g.fill(); }
  else { g.beginPath(); g.moveTo(W / 2 - 30, my); g.lineTo(W / 2 + 30, my); g.stroke(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const geo = new THREE.SphereGeometry(r * 1.006, 72, 48, Math.PI / 2 - 0.95, 1.9, 1.0, 1.0);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.renderOrder = 2; head.add(m);
}

// Tóc anime: nắp tóc + mái thành từng lọn nhọn + tóc mai.
export function animeHair(head, r, color, { bangs = 9, spiky = 3, sideLocks = true } = {}) {
  head.add(sphere(r * 1.08, color, [0, r * 0.1, -r * 0.1], { scale: [1, 0.95, 1.02], outline: 0.02 }));
  for (let i = 0; i < bangs; i++) {
    const f = bangs === 1 ? 0 : i / (bangs - 1) * 2 - 1, phi = f * 0.95, th = 0.98 + Math.abs(f) * 0.14;
    const R = r * 1.07, y = R * Math.cos(th), z = R * Math.sin(th) * Math.cos(phi), x = R * Math.sin(th) * Math.sin(phi);
    const h = r * (0.4 + (i % 3) * 0.1);
    head.add(part(new THREE.ConeGeometry(r * 0.2, h, 10), color, [x, y - h * 0.3, z],
      { rot: [Math.PI - 0.35, -phi * 0.5, f * 0.35 + (i % 2 ? 0.12 : -0.1)], outline: 0.03 }));
  }
  for (let i = 0; i < spiky; i++) {
    const a = (i - (spiky - 1) / 2) * 0.55;
    head.add(part(new THREE.ConeGeometry(r * 0.2, r * 0.7, 10), color, [Math.sin(a) * r * 0.7, r * 1.12, -r * 0.1],
      { rot: [-0.15, 0, -a * 0.9], outline: 0.03 }));
  }
  if (sideLocks) for (const s of [-1, 1])
    head.add(part(new THREE.ConeGeometry(r * 0.2, r * 1.2, 10), color, [s * r * 0.98, -r * 0.1, r * 0.08], { rot: [Math.PI, 0, s * 0.12], outline: 0.03 }));
}

export function sandal(color, strapColor = 0xffffff) {
  const g = new THREE.Group();
  g.add(rbox(0.26, 0.07, 0.5, color, [0, 0.035, 0.07], {}, 0.035));
  g.add(rbox(0.25, 0.06, 0.1, strapColor, [0, 0.095, 0.02], {}, 0.025));
  return g;
}
