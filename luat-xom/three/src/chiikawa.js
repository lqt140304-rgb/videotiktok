import * as THREE from 'three';
import { part, sphere, capsule, checkerTexture } from './parts.js';

// Phong cách "mascot tròn": thân bầu, mắt chấm, má hồng, viền nâu mảnh, đổ bóng 2 nấc rất nhẹ.
const G2 = (() => {
  const c = document.createElement('canvas'); c.width = 2; c.height = 1;
  const g = c.getContext('2d'); g.fillStyle = '#d9d0e6'; g.fillRect(0, 0, 1, 1); g.fillStyle = '#ffffff'; g.fillRect(1, 0, 1, 1);
  const t = new THREE.CanvasTexture(c); t.minFilter = t.magFilter = THREE.NearestFilter; return t;
})();
const flat = (c, e = {}) => new THREE.MeshToonMaterial({ color: c, gradientMap: G2, ...e });
const P = (geo, color, pos, o = {}) => part(geo, color, pos, { outline: 0.022, material: flat(color), ...o });
const S = (r, color, pos, o) => P(new THREE.SphereGeometry(r, 40, 28), color, pos, o);

// Mặt: hai chấm đen, miệng nhỏ, má hồng.
function cuteFace(head, r, { mouth = 'w', cheek = '#ff9db0', eyeY = 332 } = {}) {
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.lineCap = g.lineJoin = 'round';
  for (const s of [-1, 1]) {
    const cx = W / 2 + s * 205;
    g.fillStyle = '#2a1a1c'; g.beginPath(); g.ellipse(cx, eyeY, 26, 32, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(cx - 8, eyeY - 12, 9, 0, 7); g.fill();
    g.beginPath(); g.arc(cx + 8, eyeY + 12, 4, 0, 7); g.fill();
    g.fillStyle = cheek; g.globalAlpha = 0.8; g.beginPath(); g.ellipse(cx + s * 70, eyeY + 52, 44, 26, 0, 0, 7); g.fill(); g.globalAlpha = 1;
  }
  g.strokeStyle = '#4a2a2a'; g.lineWidth = 8;
  const my = eyeY + 46;
  if (mouth === 'w') { g.beginPath(); g.moveTo(W / 2 - 34, my); g.quadraticCurveTo(W / 2 - 17, my + 26, W / 2, my + 2); g.quadraticCurveTo(W / 2 + 17, my + 26, W / 2 + 34, my); g.stroke(); }
  else if (mouth === 'open') { g.fillStyle = '#7a2e3a'; g.beginPath(); g.ellipse(W / 2, my + 14, 30, 34, 0, 0, 7); g.fill(); g.fillStyle = '#ff8a98'; g.beginPath(); g.ellipse(W / 2, my + 30, 18, 12, 0, 0, 7); g.fill(); }
  else { g.beginPath(); g.moveTo(W / 2 - 22, my + 6); g.lineTo(W / 2 + 22, my + 6); g.stroke(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const geo = new THREE.SphereGeometry(r * 1.006, 72, 48, Math.PI / 2 - 0.95, 1.9, 1.0, 1.0);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.renderOrder = 2; head.add(m);
}

function critter({ color, cheek, mouth, feet = [0x2f7cf0, 0x2f7cf0] }) {
  const g = new THREE.Group();
  for (const [i, s] of [[0, -1], [1, 1]]) {
    g.add(S(0.14, color, [s * 0.18, 0.1, 0.04], { scale: [1, 0.7, 1.35] }));
    g.add(P(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 20), feet[i], [s * 0.18, 0.02, 0.07], { scale: [0.9, 1, 1.45], outline: 0.03 })); // dép
  }
  g.add(S(0.38, color, [0, 0.45, 0], { scale: [1, 1, 0.9] }));
  for (const s of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(s * 0.36, 0.62, 0.02); a.rotation.z = s * 0.7;
    a.add(P(new THREE.CapsuleGeometry(0.095, 0.16, 8, 14), color, [0, -0.13, 0]));
    a.name = s > 0 ? 'armR' : 'armL'; a.userData.rest = s * 0.7; g.add(a);
  }
  const head = new THREE.Group(); head.position.set(0, 1.12, 0); head.scale.set(1.12, 0.95, 1); head.name = 'head';
  head.add(S(0.6, color, [0, 0, 0]));
  cuteFace(head, 0.6, { mouth, cheek });
  g.add(head);
  return { g, head };
}

// BIN: bé tròn kem, khăn rằn, dép tổ ong xanh, chỏm tóc.
export function makeBinC() {
  const { g, head } = critter({ color: 0xfff3df, cheek: '#ff9db0', mouth: 'w' });
  const tex = checkerTexture('#e03030', '#ffffff', 5); tex.repeat.set(5, 1);
  g.add(part(new THREE.TorusGeometry(0.42, 0.085, 14, 30), 0xffffff, [0, 0.6, 0.02], { rot: [Math.PI / 2, 0, 0], material: flat(0xffffff, { map: tex }), outline: 0.03 }));
  g.add(part(new THREE.CapsuleGeometry(0.06, 0.16, 6, 10), 0xffffff, [0.2, 0.42, 0.38], { rot: [0.1, 0, 0.1], material: flat(0xffffff, { map: tex }), outline: 0.03 }));
  for (const [x, r] of [[-0.1, 0.35], [0.03, 0.0], [0.14, -0.3]]) head.add(P(new THREE.CapsuleGeometry(0.045, 0.16, 6, 10), 0x4a3028, [x, 0.66, -0.02], { rot: [0, 0, r], outline: 0.04 }));
  return g;
}

// BÀ TƯ: bé tròn tím nhạt, búi tóc bạc, yếm hoa, quạt nan.
export function makeBaTuC() {
  const { g, head } = critter({ color: 0xf1ecf6, cheek: '#ff9db0', mouth: 'flat', feet: [0x9b6b46, 0x9b6b46] });
  head.add(S(0.22, 0xd0d0dc, [0, 0.64, -0.1]));
  head.add(P(new THREE.CylinderGeometry(0.012, 0.012, 0.4, 8), 0xefc95e, [0.08, 0.78, -0.08], { rot: [0, 0, 1.15], outline: 0.2 }));
  g.add(P(new THREE.TorusGeometry(0.385, 0.1, 12, 30), 0xf6b9cc, [0, 0.42, 0], { rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.9] }));
  const fan = new THREE.Group();
  fan.add(P(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 30), 0xf0b93a, [0, 0.14, 0]));
  fan.add(P(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 8), 0x8a5a3a, [0, -0.04, 0]));
  fan.position.set(0, -0.3, 0.08); fan.rotation.set(Math.PI / 2 - 0.4, 0.3, 0);
  g.getObjectByName('armR').add(fan);
  return g;
}

// ANH HAI: bé tròn màu đào, mũ bảo hiểm đen, gile cam, hai dép khác màu.
export function makeAnhHaiC() {
  const { g, head } = critter({ color: 0xffe3c6, cheek: '#ff8f86', mouth: 'open', feet: [0x2f7cf0, 0xe44a4a] });
  head.add(P(new THREE.SphereGeometry(0.66, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.4), 0x2a2a34, [0, 0.14, -0.04], { outline: 0.02 }));
  head.add(P(new THREE.BoxGeometry(0.4, 0.04, 0.2), 0x2a2a34, [0, 0.4, 0.58], { rot: [0.3, 0, 0], outline: 0.03 }));
  g.add(P(new THREE.TorusGeometry(0.385, 0.11, 12, 30), 0xff8a2a, [0, 0.45, 0], { rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.9] }));
  g.add(P(new THREE.TorusGeometry(0.386, 0.035, 8, 30), 0xf2f2ee, [0, 0.45, 0], { rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.9], outline: 0 }));
  return g;
}
