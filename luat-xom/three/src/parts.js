import * as THREE from 'three';

// Vật liệu hoạt hình (toon) và viền đen kiểu "inverted hull".
const gradient = (() => {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 1;
  const g = c.getContext('2d');
  ['#777', '#aaa', '#ddd', '#fff'].forEach((col, i) => { g.fillStyle = col; g.fillRect(i, 0, 1, 1); });
  const t = new THREE.CanvasTexture(c);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  return t;
})();

export const toon = (color, extra = {}) =>
  new THREE.MeshToonMaterial({ color, gradientMap: gradient, ...extra });

const OUTLINE = new THREE.MeshBasicMaterial({ color: 0x1a1020, side: THREE.BackSide });

export function part(geo, color, pos = [0, 0, 0], { rot, scale, outline = 0.045, material } = {}) {
  const m = new THREE.Mesh(geo, material || toon(color));
  m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  if (scale) m.scale.set(...scale);
  m.castShadow = true;
  if (outline) {
    const o = new THREE.Mesh(geo, OUTLINE);
    o.scale.setScalar(1 + outline);
    m.add(o);
  }
  return m;
}

export const sphere = (r, color, pos, o) => part(new THREE.SphereGeometry(r, 32, 24), color, pos, o);
export const capsule = (r, len, color, pos, o) => part(new THREE.CapsuleGeometry(r, len, 8, 16), color, pos, o);
export const box = (w, h, d, color, pos, o) => part(new THREE.BoxGeometry(w, h, d), color, pos, o);
export const cyl = (rt, rb, h, color, pos, o) => part(new THREE.CylinderGeometry(rt, rb, h, 24), color, pos, o);

// Họa tiết bằng canvas
export function checkerTexture(a, b, cells = 6) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const s = 128 / cells;
  for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++) {
    g.fillStyle = (x + y) % 2 ? b : a;
    g.fillRect(x * s, y * s, s, s);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function floralTexture(base, dot) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  g.fillStyle = dot;
  for (let i = 0; i < 18; i++) {
    const x = (i * 53) % 128, y = (i * 37 + 11) % 128;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      g.beginPath(); g.arc(x + Math.cos(a) * 5, y + Math.sin(a) * 5, 3.2, 0, 7); g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Mắt + mày + miệng dùng chung cho mọi nhân vật.
export function face(head, { r, eyeY = 0, eyeX = 0.2, eyeR = 0.085, brow = 0, mouth = 'smile', cheek = true }) {
  const z = Math.sqrt(r * r - eyeX * eyeX) - 0.02;
  for (const s of [-1, 1]) {
    head.add(sphere(eyeR, 0xffffff, [s * eyeX, eyeY, z], { outline: 0.02 }));
    head.add(sphere(eyeR * 0.55, 0x1a1020, [s * eyeX, eyeY, z + eyeR * 0.6], { outline: 0 }));
    head.add(box(0.19, 0.04, 0.04, 0x1a1020, [s * eyeX, eyeY + eyeR + 0.09, z - 0.01],
      { rot: [0, 0, -s * brow], outline: 0 }));
    if (cheek) head.add(sphere(0.07, 0xf08a7a, [s * (eyeX + 0.14), eyeY - 0.16, z - 0.12], { scale: [1, 0.6, 0.4], outline: 0 }));
  }
  const my = eyeY - 0.26;
  if (mouth === 'smile' || mouth === 'grin') {
    const w = mouth === 'grin' ? 0.17 : 0.11;
    const t = part(new THREE.TorusGeometry(w, 0.022, 8, 20, Math.PI), 0x4a1d1d,
      [0, my + w * 0.6, Math.sqrt(r * r - 0.04) - 0.03], { rot: [0, 0, Math.PI], outline: 0 });
    head.add(t);
  } else if (mouth === 'flat') {
    head.add(box(0.16, 0.035, 0.04, 0x4a1d1d, [0, my + 0.03, Math.sqrt(r * r - 0.03) - 0.02], { outline: 0 }));
  }
}

export function sandal(color, strapColor = 0xffffff) {
  const g = new THREE.Group();
  g.add(part(new THREE.CylinderGeometry(0.19, 0.19, 0.07, 24), color, [0, 0.035, 0.04], { scale: [0.85, 1, 1.45] }));
  g.add(box(0.32, 0.05, 0.1, strapColor, [0, 0.1, 0.0], { outline: 0.03 }));
  return g;
}
