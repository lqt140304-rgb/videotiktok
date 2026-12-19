import * as THREE from 'three';
import { part, checkerTexture, floralTexture } from './parts.js';

// Nhân vật kiểu mascot tròn, mỗi nhân vật là một loài, đúng tuổi và vóc dáng.
const G2 = (() => {
  const c = document.createElement('canvas'); c.width = 2; c.height = 1;
  const g = c.getContext('2d'); g.fillStyle = '#d9d0e6'; g.fillRect(0, 0, 1, 1); g.fillStyle = '#ffffff'; g.fillRect(1, 0, 1, 1);
  const t = new THREE.CanvasTexture(c); t.minFilter = t.magFilter = THREE.NearestFilter; return t;
})();
const flat = (c, e = {}) => new THREE.MeshToonMaterial({ color: c, gradientMap: G2, ...e });
const P = (geo, color, pos = [0, 0, 0], o = {}) => part(geo, color, pos, { outline: 0.022, material: flat(color), ...o });
const S = (r, color, pos, o) => P(new THREE.SphereGeometry(r, 40, 28), color, pos, o);
const C = (r, len, color, pos, o) => P(new THREE.CapsuleGeometry(r, len, 8, 16), color, pos, o);

// ---- Mặt vẽ bằng canvas, theo tuổi và loài ----
function drawFace(o) {
  const { age = 'kid', cheek = '#ff9db0', brow = '#2a1a1c', species = 'rabbit', teeth = false, glasses = false, stubble = false, muzzle = '#f6e6d0', stripes = false } = o;
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.lineCap = g.lineJoin = 'round';
  const cfg = {
    kid:   { gap: 215, y: 350, rx: 30, ry: 38, hl: 11 },
    elder: { gap: 190, y: 322, rx: 15, ry: 17, hl: 5 },
    adult: { gap: 165, y: 318, rx: 19, ry: 23, hl: 6 },
  }[age];
  const ey = cfg.y, mx = W / 2;
  if (species === 'dog') {                                          // mõm sáng màu
    g.fillStyle = muzzle; g.strokeStyle = '#6b4a3a'; g.lineWidth = 7;
    g.beginPath(); g.ellipse(mx, ey + 104, 150, 92, 0, 0, 7); g.fill(); g.stroke();
  }
  if (stripes) { g.strokeStyle = 'rgba(70,75,90,.75)'; g.lineWidth = 11; for (const x of [-34, 0, 34]) { g.beginPath(); g.moveTo(mx + x, ey - 215); g.lineTo(mx + x * 0.8, ey - 160); g.stroke(); } }
  for (const s of [-1, 1]) {
    const cx = mx + s * cfg.gap;
    g.fillStyle = '#2a1a1c'; g.beginPath(); g.ellipse(cx, ey, cfg.rx, cfg.ry, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(cx - cfg.rx * 0.3, ey - cfg.ry * 0.35, cfg.hl, 0, 7); g.fill();
    if (age !== 'elder') { g.beginPath(); g.arc(cx + cfg.rx * 0.3, ey + cfg.ry * 0.35, cfg.hl * 0.45, 0, 7); g.fill(); }
    g.strokeStyle = brow;
    if (age === 'kid') {                                              // mày mảnh, cong lên vô tư
      g.lineWidth = 8; g.beginPath(); g.moveTo(cx - 28, ey - 66); g.quadraticCurveTo(cx, ey - 82, cx + 28, ey - 66); g.stroke();
    } else if (age === 'elder') {                                     // mày rủ hiền, mi mắt sụp, vết chân chim
      g.lineWidth = 8; g.beginPath(); g.moveTo(cx - 34 * s, ey - 52); g.quadraticCurveTo(cx, ey - 66, cx + 34 * s, ey - 40); g.stroke();
      g.strokeStyle = '#2a1a1c'; g.lineWidth = 6; g.beginPath(); g.arc(cx, ey - 2, cfg.rx + 5, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
      g.strokeStyle = 'rgba(90,60,50,.55)'; g.lineWidth = 4;
      for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(cx + s * 40, ey - 8 + k * 14); g.lineTo(cx + s * (66 + k * 4), ey - 20 + k * 22); g.stroke(); }
    } else {                                                          // mày dày, hạ xuống ở đầu mày
      g.lineWidth = 20; g.beginPath(); g.moveTo(cx - 34 * s, ey - 44); g.lineTo(cx + 36 * s, ey - 62); g.stroke();
    }
    if (cheek) { g.fillStyle = cheek; g.globalAlpha = age === 'adult' ? 0.4 : age === 'elder' ? 0.55 : 0.85; g.beginPath(); g.ellipse(cx + s * 78, ey + 52, age === 'kid' ? 48 : 38, age === 'kid' ? 28 : 22, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
    if (glasses) { g.strokeStyle = '#3a3a48'; g.lineWidth = 6; g.beginPath(); g.arc(cx, ey, 50, 0, 7); g.stroke(); }
  }
  if (glasses) { g.strokeStyle = '#3a3a48'; g.lineWidth = 6; g.beginPath(); g.moveTo(mx - cfg.gap + 50, ey); g.quadraticCurveTo(mx, ey - 18, mx + cfg.gap - 50, ey); g.stroke(); }
  if (age === 'elder') {                                              // nếp nhăn trán và rãnh má
    g.strokeStyle = 'rgba(90,60,50,.4)'; g.lineWidth = 5;
    for (const y of [-126, -104]) { g.beginPath(); g.moveTo(mx - 70, ey + y); g.quadraticCurveTo(mx, ey + y - 14, mx + 70, ey + y); g.stroke(); }
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(mx + s * 48, ey + 78); g.quadraticCurveTo(mx + s * 66, ey + 112, mx + s * 50, ey + 138); g.stroke(); }
  }
  // mũi và miệng
  const ny = species === 'dog' ? ey + 62 : ey + 44;
  if (species === 'dog') {
    g.fillStyle = '#2a1a1c'; g.beginPath(); g.ellipse(mx, ny, 40, 28, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(mx - 12, ny - 8, 10, 6, 0, 0, 7); g.fill();
  } else {
    g.fillStyle = species === 'cat' ? '#e8808c' : '#f08a9a';
    g.beginPath(); g.moveTo(mx - 15, ny); g.lineTo(mx + 15, ny); g.lineTo(mx, ny + 16); g.closePath(); g.fill();
  }
  g.strokeStyle = '#4a2a2a'; g.lineWidth = 8;
  const my = ny + (species === 'dog' ? 60 : 30);
  if (age === 'kid') {
    g.beginPath(); g.moveTo(mx - 34, my); g.quadraticCurveTo(mx - 17, my + 26, mx, my + 2); g.quadraticCurveTo(mx + 17, my + 26, mx + 34, my); g.stroke();
    if (teeth) { g.fillStyle = '#fff'; g.strokeStyle = '#6b4a4a'; g.lineWidth = 4; for (const dx of [-11, 11]) { g.beginPath(); g.roundRect(mx + dx - 10, my + 8, 20, 30, 5); g.fill(); g.stroke(); } }
  } else if (age === 'elder') {
    g.beginPath(); g.moveTo(mx - 36, my); g.quadraticCurveTo(mx, my + 26, mx + 36, my); g.stroke();
  } else {
    g.fillStyle = '#7a2e3a'; g.beginPath(); g.moveTo(mx - 70, my - 6); g.quadraticCurveTo(mx, my + 64, mx + 70, my - 6); g.closePath(); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(mx - 50, my - 6, 28, 22, 4); g.fill(); g.beginPath(); g.roundRect(mx + 22, my - 6, 28, 22, 4); g.fill();
  }
  if (species === 'cat') { g.strokeStyle = 'rgba(80,80,90,.8)'; g.lineWidth = 5; for (const s of [-1, 1]) for (const dy of [-8, 12]) { g.beginPath(); g.moveTo(mx + s * 150, ny + dy); g.lineTo(mx + s * 235, ny + dy * 2.2); g.stroke(); } }
  if (stubble) { g.fillStyle = 'rgba(60,40,35,.5)'; for (let i = 0; i < 160; i++) { const a = Math.random() * Math.PI, rr = 110 + Math.random() * 140; g.beginPath(); g.arc(mx + Math.cos(a) * rr * 1.5, ey + 120 + Math.sin(a) * rr * 0.55, 2.4, 0, 7); g.fill(); } }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; return tex;
}
function facePatch(head, r, opts) {
  const geo = new THREE.SphereGeometry(r * 1.006, 72, 48, Math.PI / 2 - 0.95, 1.9, 1.0, 1.0);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: drawFace(opts), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.renderOrder = 2; head.add(m);
}

function arm(side, color, { x, y, rest = 0.7, r = 0.09, len = 0.16, hand = 0 } = {}) {
  const a = new THREE.Group(); a.position.set(side * x, y, 0.02); a.rotation.z = side * rest;
  a.add(C(r, len, color, [0, -len / 2 - r * 0.5, 0]));
  if (hand) a.add(S(hand, color, [0, -len - r * 1.1, 0]));
  a.name = side > 0 ? 'armR' : 'armL'; a.userData.rest = side * rest; return a;
}
function feet(g, color, shoes, { gap = 0.18, r = 0.14, sc = 1 } = {}) {
  [[0, -1], [1, 1]].forEach(([i, s]) => {
    g.add(S(r, color, [s * gap, 0.1 * sc, 0.04], { scale: [1, 0.7, 1.35] }));
    g.add(P(new THREE.CylinderGeometry(r * 1.2, r * 1.2, 0.04, 20), shoes[i], [s * gap, 0.02, 0.07 * sc], { scale: [0.9, 1, 1.45], outline: 0.03 }));
  });
}

// ============ BIN: bé thỏ ============
export function makeBinC() {
  const g = new THREE.Group(), fur = 0xf3e3c6, pink = 0xf6a8b8;
  feet(g, fur, [0x2f7cf0, 0x2f7cf0], { gap: 0.15, r: 0.12 });
  g.add(S(0.3, fur, [0, 0.38, 0], { scale: [1, 1.05, 0.9] }));                // thân nhỏ
  g.add(arm(-1, fur, { x: 0.28, y: 0.5, r: 0.08, len: 0.1 })); g.add(arm(1, fur, { x: 0.28, y: 0.5, r: 0.08, len: 0.1 }));
  g.add(S(0.1, 0xffffff, [0, 0.32, -0.28]));                                   // đuôi bông
  const tex = checkerTexture('#e03030', '#ffffff', 5); tex.repeat.set(5, 1);
  const sm = flat(0xffffff, { map: tex });
  g.add(part(new THREE.TorusGeometry(0.36, 0.085, 14, 30), 0xffffff, [0, 0.6, 0.03], { rot: [Math.PI / 2, 0, 0], material: sm, outline: 0.03 }));
  g.add(part(new THREE.CapsuleGeometry(0.05, 0.14, 6, 10), 0xffffff, [0.13, 0.5, 0.26], { rot: [0.1, 0, 0.1], material: sm, outline: 0.03 }));
  const head = new THREE.Group(); head.position.set(0, 1.0, 0); head.scale.set(1.12, 0.95, 1); head.name = 'head';
  head.add(S(0.62, fur, [0, 0, 0]));
  for (const s of [-1, 1]) {                                                   // tai thỏ dài, tai phải gập
    const ear = new THREE.Group(); ear.position.set(s * 0.24, 0.5, -0.02); ear.rotation.z = -s * 0.16;
    ear.add(C(0.12, 0.5, fur, [0, 0.3, 0])); ear.add(C(0.07, 0.4, pink, [0, 0.3, 0.07], { outline: 0 }));
    if (s > 0) { ear.rotation.z = -0.55; const tip = new THREE.Group(); tip.position.set(0, 0.6, 0); tip.rotation.z = -0.9; tip.add(C(0.1, 0.2, fur, [0, 0.12, 0])); ear.add(tip); }
    head.add(ear);
  }
  head.add(C(0.05, 0.14, 0x6a4a38, [0.02, 0.66, 0.04], { rot: [0, 0, -0.3] }));   // chỏm tóc
  facePatch(head, 0.62, { age: 'kid', species: 'rabbit', teeth: true });
  g.add(head);
  g.scale.setScalar(0.88);
  return g;
}

// ============ BÀ TƯ: bà mèo xám ============
export function makeBaTuC() {
  const g = new THREE.Group(), fur = 0xaeb3c0, pink = 0xf0a4b0;
  feet(g, fur, [0x9b6b46, 0x9b6b46], { gap: 0.2, r: 0.13 });
  g.add(S(0.43, fur, [0, 0.5, 0], { scale: [1.08, 1, 0.98] }));               // bụng tròn, dáng lùn
  const tex = floralTexture('#f6b9cc', '#ffffff'); tex.repeat.set(3, 1.2);
  g.add(part(new THREE.TorusGeometry(0.43, 0.15, 14, 34), 0xffffff, [0, 0.47, 0], { rot: [Math.PI / 2, 0, 0], scale: [1.08, 1, 0.98], material: flat(0xffffff, { map: tex }) }));
  g.add(arm(-1, fur, { x: 0.42, y: 0.62, r: 0.09, len: 0.14, rest: 0.5 }));
  const aR = arm(1, fur, { x: 0.42, y: 0.62, r: 0.09, len: 0.14, rest: 0.95 }); g.add(aR);
  const fan = new THREE.Group();
  fan.add(P(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 30), 0xf0b93a, [0, 0.14, 0]));
  fan.add(P(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 8), 0x8a5a3a, [0, -0.04, 0]));
  fan.position.set(0, -0.3, 0.08); fan.rotation.set(Math.PI / 2 - 0.4, 0.3, 0); aR.add(fan);
  g.add(C(0.065, 0.36, fur, [0.36, 0.34, -0.36], { rot: [0.9, 0, 0.5] }));    // đuôi mèo
  const head = new THREE.Group(); head.position.set(0, 1.1, 0.07); head.rotation.x = 0.1; head.scale.set(1.12, 0.92, 1); head.name = 'head';
  head.add(S(0.52, fur, [0, 0, 0]));
  for (const s of [-1, 1]) {                                                   // tai mèo tam giác
    head.add(P(new THREE.ConeGeometry(0.17, 0.3, 4), fur, [s * 0.32, 0.46, 0], { rot: [0, Math.PI / 4, -s * 0.4] }));
    head.add(P(new THREE.ConeGeometry(0.1, 0.2, 4), pink, [s * 0.32, 0.45, 0.06], { rot: [0, Math.PI / 4, -s * 0.4], outline: 0 }));
  }
  head.add(S(0.17, 0xe6e8ee, [0, 0.5, -0.12]));                                // búi tóc bạc
  head.add(P(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 8), 0xefc95e, [0.1, 0.62, -0.1], { rot: [0, 0, 1.15], outline: 0.2 }));
  for (const s of [-1, 1]) head.add(P(new THREE.ConeGeometry(0.05, 0.22, 8), 0xe6e8ee, [s * 0.5, -0.02, 0.1], { rot: [Math.PI, 0, s * 0.2], outline: 0.03 })); // tóc mai
  facePatch(head, 0.52, { age: 'elder', species: 'cat', glasses: true, brow: '#6a6a78', cheek: '#f0a4b0', stripes: true });
  g.add(head);
  return g;
}

// ============ ANH HAI: chú chó bull lực lưỡng ============
export function makeAnhHaiC() {
  const g = new THREE.Group(), fur = 0xecc99e, dark = 0xd0a572;
  feet(g, fur, [0x2f7cf0, 0xe44a4a], { gap: 0.22, r: 0.17 });
  for (const s of [-1, 1]) g.add(C(0.17, 0.14, fur, [s * 0.22, 0.32, 0]));      // chân ngắn dày
  g.add(S(0.34, 0x34364a, [0, 0.62, 0], { scale: [1.05, 0.85, 0.85] }));       // hông/quần
  g.add(P(new THREE.SphereGeometry(0.5, 36, 24), fur, [0, 1.08, 0], { scale: [1.32, 0.95, 0.85] })); // ngực nở
  g.add(P(new THREE.SphereGeometry(0.505, 36, 24, 0, Math.PI * 2, Math.PI * 0.3, Math.PI * 0.7), 0xff8a2a, [0, 1.06, 0.02], { scale: [1.34, 0.95, 0.87], outline: 0 })); // gile cam
  g.add(P(new THREE.BoxGeometry(0.6, 0.06, 0.05), 0xf2f2ee, [0, 0.95, 0.43], { outline: 0 }));
  for (const s of [-1, 1]) {                                                    // tay cơ bắp: vai, bắp tay, cẳng tay, nắm đấm
    const a = new THREE.Group(); a.position.set(s * 0.68, 1.28, 0.02); a.rotation.z = s * 0.35; a.name = s > 0 ? 'armR' : 'armL'; a.userData.rest = s * 0.35;
    a.add(S(0.19, fur, [0, 0, 0]));
    a.add(C(0.17, 0.2, fur, [0, -0.28, 0]));
    a.add(S(0.16, fur, [s * 0.05, -0.3, 0.06], { scale: [1, 1.15, 1] }));        // bắp tay nổi
    a.add(C(0.145, 0.14, fur, [0, -0.62, 0.02]));
    a.add(S(0.15, dark, [0, -0.82, 0.03]));
    g.add(a);
  }
  const head = new THREE.Group(); head.position.set(0, 1.78, 0.02); head.scale.set(1.12, 0.94, 1); head.name = 'head';
  g.add(C(0.2, 0.1, fur, [0, 1.5, 0]));                                         // cổ to
  head.add(S(0.5, fur, [0, 0, 0]));
  for (const s of [-1, 1]) head.add(P(new THREE.CapsuleGeometry(0.1, 0.26, 8, 14), dark, [s * 0.55, -0.12, 0.02], { rot: [0, 0, s * 0.25] })); // tai cụp
  head.add(P(new THREE.SphereGeometry(0.58, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.4), 0x2a2a34, [0, 0.14, -0.03], { outline: 0.02 }));  // mũ bảo hiểm
  head.add(P(new THREE.BoxGeometry(0.4, 0.04, 0.2), 0x2a2a34, [0, 0.36, 0.52], { rot: [0.3, 0, 0], outline: 0.03 }));
  facePatch(head, 0.5, { age: 'adult', species: 'dog', stubble: true, cheek: '#d9806a', muzzle: '#f6e6d0' });
  g.add(head);
  return g;
}
