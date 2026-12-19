import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Phong cách "3D mềm": vật liệu mờ như đất nặn/nhung, không viền đen,
// ánh sáng môi trường dịu, hình khối tròn.
export const soft = (color, extra = {}) =>
  new THREE.MeshPhysicalMaterial({
    color, roughness: 0.62, metalness: 0,
    sheen: 0.7, sheenRoughness: 0.55, sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.5),
    ...extra,
  });
export const toon = soft; // tên cũ, giữ để tương thích

export function part(geo, color, pos = [0, 0, 0], { rot, scale, material } = {}) {
  const m = new THREE.Mesh(geo, material || soft(color));
  m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  if (scale) m.scale.set(...scale);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export const sphere = (r, color, pos, o) => part(new THREE.SphereGeometry(r, 48, 32), color, pos, o);
export const capsule = (r, len, color, pos, o) => part(new THREE.CapsuleGeometry(r, len, 12, 24), color, pos, o);
export const rbox = (w, h, d, color, pos, o = {}, rad = 0.08) =>
  part(new RoundedBoxGeometry(w, h, d, 6, Math.min(rad, w / 2.2, h / 2.2, d / 2.2)), color, pos, o);
export const box = rbox;
export const cyl = (rt, rb, h, color, pos, o) => part(new THREE.CylinderGeometry(rt, rb, h, 32), color, pos, o);

export function checkerTexture(a, b, cells = 6) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), s = 128 / cells;
  for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++) {
    g.fillStyle = (x + y) % 2 ? b : a; g.fillRect(x * s, y * s, s, s);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function floralTexture(base, dot) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  g.fillStyle = dot;
  for (let i = 0; i < 16; i++) {
    const x = (i * 97) % 256, y = (i * 61 + 23) % 256;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      g.beginPath(); g.arc(x + Math.cos(a) * 9, y + Math.sin(a) * 9, 6, 0, 7); g.fill();
    }
    g.fillStyle = '#f2c14e'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); g.fillStyle = dot;
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

const INK = 0x2a1a1c;
// Mắt to có điểm sáng, má hồng, mũi nhỏ, miệng cười, tai.
export function face(head, { r, skin, eyeY = 0, eyeX = 0.2, eyeR = 0.11, brow = 0, browColor = INK, mouth = 'smile', cheek = true }) {
  const zAt = (x, y, rr = r) => Math.sqrt(Math.max(rr * rr - x * x - y * y, 0.001));
  for (const s of [-1, 1]) {
    const z = zAt(eyeX, eyeY);
    head.add(sphere(eyeR, 0xffffff, [s * eyeX, eyeY, z - eyeR * 0.35], { scale: [1, 1.12, 0.7], material: soft(0xffffff, { roughness: 0.2, clearcoat: 1, sheen: 0 }) }));
    head.add(sphere(eyeR * 0.68, 0x2b1b16, [s * eyeX, eyeY - 0.005, z - eyeR * 0.35 + eyeR * 0.5], { scale: [1, 1.15, 0.6], material: soft(0x2b1b16, { roughness: 0.15, clearcoat: 1, sheen: 0 }) }));
    head.add(sphere(eyeR * 0.24, 0xffffff, [s * eyeX + eyeR * 0.25, eyeY + eyeR * 0.3, z - eyeR * 0.35 + eyeR * 0.9], { material: new THREE.MeshBasicMaterial({ color: 0xffffff }) }));
    head.add(rbox(0.2, 0.05, 0.05, browColor, [s * eyeX, eyeY + eyeR + 0.1, zAt(eyeX, eyeY + eyeR + 0.1) - 0.01], { rot: [0, 0, -s * brow] }, 0.02));
    if (cheek) head.add(sphere(0.085, 0xff8f86, [s * (eyeX + 0.17), eyeY - 0.2, zAt(eyeX + 0.17, eyeY - 0.2) - 0.03], { scale: [1.1, 0.7, 0.35], material: soft(0xff8f86, { transparent: true, opacity: 0.75, sheen: 0 }) }));
    head.add(sphere(0.11, skin, [s * (r - 0.02), -0.02, 0], { scale: [0.5, 1, 0.8] })); // tai
  }
  head.add(sphere(0.055, new THREE.Color(skin).multiplyScalar(0.93).getHex(), [0, eyeY - 0.13, zAt(0, eyeY - 0.13) + 0.005])); // mũi
  const my = eyeY - 0.28;
  if (mouth === 'smile' || mouth === 'grin') {
    const w = mouth === 'grin' ? 0.17 : 0.11;
    head.add(part(new THREE.TorusGeometry(w, 0.026, 12, 28, Math.PI), 0x6b2b2b,
      [0, my + w * 0.55, zAt(0, my) - 0.01], { rot: [0, 0, Math.PI], material: soft(0x6b2b2b, { sheen: 0 }) }));
  } else {
    head.add(rbox(0.15, 0.035, 0.04, 0x6b2b2b, [0, my + 0.04, zAt(0, my) - 0.005], {}, 0.015));
  }
}

// Dép tổ ong: đế dày bo tròn + quai.
export function sandal(color, strapColor = 0xffffff) {
  const g = new THREE.Group();
  g.add(rbox(0.34, 0.09, 0.6, color, [0, 0.045, 0.06], {}, 0.045));
  g.add(rbox(0.32, 0.07, 0.13, strapColor, [0, 0.12, 0.0], {}, 0.03));
  return g;
}

// Bóng tiếp xúc mềm dưới chân.
export function contactShadow(w = 1.4, d = 0.8) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grd.addColorStop(0, 'rgba(20,10,35,0.55)'); grd.addColorStop(1, 'rgba(20,10,35,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.01;
  return m;
}
