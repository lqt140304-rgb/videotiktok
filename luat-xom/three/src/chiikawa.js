import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { checkerTexture, floralTexture } from './parts.js';

// ===== Vật liệu: đổ bóng 2 nấc + viền ngoài duy nhất đẩy theo pháp tuyến =====
const G2 = (() => {
  const c = document.createElement('canvas'); c.width = 2; c.height = 1;
  const g = c.getContext('2d'); g.fillStyle = '#d6cde4'; g.fillRect(0, 0, 1, 1); g.fillStyle = '#ffffff'; g.fillRect(1, 0, 1, 1);
  const t = new THREE.CanvasTexture(c); t.minFilter = t.magFilter = THREE.NearestFilter; return t;
})();
const flat = (c, e = {}) => new THREE.MeshToonMaterial({ color: c, gradientMap: G2, ...e });
const HULL = new THREE.MeshBasicMaterial({ color: 0x3b2424, side: THREE.BackSide });
// Viền dày đều theo màn hình (không đổi khi xa/gần): đẩy đỉnh theo pháp tuyến, tỉ lệ với độ sâu.
HULL.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace('#include <begin_vertex>',
    'float dH = -(modelViewMatrix * vec4(position, 1.0)).z; vec3 transformed = position + normal * (0.0030 * dH);');
};

// ===== Khối cơ bản. userData.k = màu: các khối cùng màu trong một nhóm sẽ được gộp liền mạch =====
const mk = (geo, color, pos = [0, 0, 0], { rot, scale } = {}) => {
  const m = new THREE.Mesh(geo, flat(color)); m.userData.k = color;
  m.position.set(...pos); if (rot) m.rotation.set(...rot); if (scale) m.scale.set(...scale); return m;
};
const S = (r, c, p, o) => mk(new THREE.SphereGeometry(r, 32, 22), c, p, o);
const C = (r, len, c, p, o) => mk(new THREE.CapsuleGeometry(r, len, 6,14), c, p, o);
const RB = (w, h, d, c, p, o, rad = 0.04) => mk(new RoundedBoxGeometry(w, h, d, 4, rad), c, p, o);
const CONE = (r, h, c, p, o) => mk(new THREE.ConeGeometry(r, h, 20), c, p, o);

// Pháp tuyến mượt tuyệt đối cho viền: nối mọi đỉnh trùng vị trí, nên viền không bị nứt ở cạnh/đáy nón/mép.
function hull(m) { const g = toCreasedNormals(m.geometry.clone(), Math.PI); m.add(new THREE.Mesh(g, HULL)); }
function inScope(o, group) { for (let p = o.parent; p && p !== group; p = p.parent) if (p.userData.bake) return false; return true; }

// Gộp mọi mesh có userData.k trong nhóm thành mỗi màu một khối, thêm viền ngoài.
function bake(group) {
  group.updateMatrixWorld(true);
  const inv = group.matrixWorld.clone().invert();
  const buckets = new Map(), remove = [];
  group.traverse((o) => {
    if (o === group || !o.isMesh || o.userData.k === undefined || !inScope(o, group)) return;
    const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone());
    geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    for (const n of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(n)) geo.deleteAttribute(n);
    if (!buckets.has(o.userData.k)) buckets.set(o.userData.k, []);
    buckets.get(o.userData.k).push(geo); remove.push(o);
  });
  remove.forEach((o) => o.parent.remove(o));
  for (const [k, geos] of buckets) {
    const m = new THREE.Mesh(mergeGeometries(geos), flat(k)); m.castShadow = m.receiveShadow = true; hull(m); group.add(m);
  }
}
function finish(root) {
  const gs = []; root.traverse((o) => { if (o.userData.bake) gs.push(o); });
  gs.reverse().forEach(bake);
  root.userData.bake = true; bake(root); root.userData.bake = false;
}
function textured(geo, map, pos, o = {}) {
  const m = new THREE.Mesh(geo, flat(0xffffff, { map })); m.castShadow = true;
  m.position.set(...pos); if (o.rot) m.rotation.set(...o.rot); if (o.scale) m.scale.set(...o.scale); hull(m); return m;
}

// ===== Chi tiết khuôn mặt 3D =====
const inkMat = new THREE.MeshPhysicalMaterial({ color: 0x1d1216, roughness: 0.22, clearcoat: 1 });
const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const lineMat = new THREE.MeshToonMaterial({ color: 0x4a2c2c, gradientMap: G2 });
const fm = (c) => new THREE.MeshToonMaterial({ color: c, gradientMap: G2 });
const FZ = new THREE.Vector3(0, 0, 1);

// Đặt vật lên mặt cầu đầu: theta từ đỉnh, phi quanh trục (0 = chính diện, + sang phải)
function place(head, r, m, theta, phi, lift = 0, roll = 0) {
  const n = new THREE.Vector3(Math.sin(theta) * Math.sin(phi), Math.cos(theta), Math.sin(theta) * Math.cos(phi));
  m.position.copy(n).multiplyScalar(r + lift); m.quaternion.setFromUnitVectors(FZ, n); m.rotateZ(roll); head.add(m); return m;
}
function eye(head, r, theta, phi, size) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.SphereGeometry(size, 20, 16), inkMat); b.scale.set(1, 1.2, 0.5); g.add(b);
  const h = new THREE.Mesh(new THREE.SphereGeometry(size * 0.3, 10, 8), whiteMat); h.position.set(-size * 0.28, size * 0.4, size * 0.4); g.add(h);
  const h2 = new THREE.Mesh(new THREE.SphereGeometry(size * 0.14, 8, 6), whiteMat); h2.position.set(size * 0.3, -size * 0.35, size * 0.38); g.add(h2);
  place(head, r, g, theta, phi, -size * 0.1);
}
const bar = (len, rad, mat = lineMat) => new THREE.Mesh(new THREE.CapsuleGeometry(rad, len, 4, 8), mat);
function brow(head, r, theta, phi, len, rad, roll, mat) { const m = bar(len, rad, mat); place(head, r, m, theta, phi, 0.004, roll + Math.PI / 2); }
function arc(head, r, theta, phi, rr, tube, arcLen, roll = 0, lift = 0.004, mat = lineMat) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(rr, tube, 6, 18, arcLen), mat);
  place(head, r, m, theta, phi, lift, roll + (Math.PI - arcLen) / 2);
}
const blob = (head, r, theta, phi, rad, sc, color, lift = 0) => place(head, r, Object.assign(new THREE.Mesh(new THREE.SphereGeometry(rad, 16, 12), fm(color)), {}).translateZ(0), theta, phi, lift) && 0;
function cheek(head, r, theta, phi, rad, color) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(rad, 16, 12), fm(color)); m.scale.set(1.25, 0.8, 0.22); place(head, r, m, theta, phi, -rad * 0.05);
}


// ===== Tóc, lông nhiều lớp =====
const YV = new THREE.Vector3(0, 1, 0);
const sph = (r, theta, phi) => new THREE.Vector3(Math.sin(theta) * Math.sin(phi), Math.cos(theta), Math.sin(theta) * Math.cos(phi)).multiplyScalar(r);
// Lọn lông/tóc hình nón, đáy ở base, hướng dir; k=true thì gộp vào khối cùng màu (có viền).
function tuft(parent, color, base, dir, len, rad, k = true) {
  const d = dir.clone().normalize();
  const m = k ? CONE(rad, len, color, [0, 0, 0]) : new THREE.Mesh(new THREE.ConeGeometry(rad, len, 10), fm(color));
  m.quaternion.setFromUnitVectors(YV, d); m.position.copy(base).addScaledVector(d, len * 0.5); parent.add(m); return m;
}
// Sợi tóc mảnh từ A đến B (không viền, mềm).
function strand(parent, A, B, rad, color) {
  const d = B.clone().sub(A), len = d.length();
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(rad, len, 3, 6), fm(color));
  m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(YV, d.normalize()); parent.add(m);
}

function arm(side, { x, y, rest = 0.7 }) {
  const a = new THREE.Group(); a.position.set(side * x, y, 0.02); a.rotation.z = side * rest;
  a.name = side > 0 ? 'armR' : 'armL'; a.userData.rest = side * rest; a.userData.bake = true; return a;
}

// Dép tổ ong: đế dày bo tròn + quai vòm trắng; chân thú nằm trong quai. Chân và dép là nhóm riêng để diễn hoạt.
function foot(g, furColor, sole, { x, r = 0.13 }) {
  const f = new THREE.Group(); f.position.set(x, 0, 0); f.name = x < 0 ? 'footL' : 'footR'; f.userData.bake = true;
  f.add(S(r, furColor, [0, 0.11, 0.04], { scale: [1, 0.72, 1.3] }));
  const shoe = new THREE.Group(); shoe.name = 'shoe'; shoe.userData.bake = true; shoe.userData.soleColor = sole;
  shoe.add(RB(r * 2.5, 0.075, r * 4.2, sole, [0, 0.04, 0.07], {}, 0.036));
  shoe.add(mk(new THREE.TorusGeometry(r * 0.95, 0.03, 8, 20, Math.PI), 0xffffff, [0, 0.075, 0.03]));
  shoe.add(S(0.03, 0xffffff, [0, 0.08, 0.23]));
  f.add(shoe); g.add(f);
}
export function setSole(actor, side, hex) {
  const shoe = actor.getObjectByName(side < 0 ? 'footL' : 'footR').getObjectByName('shoe');
  shoe.children.forEach((m) => { if (m.isMesh && m.material.color.getHex() === shoe.userData.soleColor) m.material.color.setHex(hex); });
  shoe.userData.soleColor = hex;
}

// ============ BIN: bé thỏ ============
export function makeBinC() {
  const root = new THREE.Group(), fur = 0xf3e3c6, belly = 0xfff6e6, pink = 0xf6a8b8;
  foot(root, fur, 0x2f7cf0, { x: -0.15, r: 0.115 }); foot(root, fur, 0x2f7cf0, { x: 0.15, r: 0.115 });
  root.add(S(0.3, fur, [0, 0.38, 0], { scale: [1, 1.05, 0.9] }));
  root.add(S(0.22, belly, [0, 0.36, 0.16], { scale: [1, 1.1, 0.55] }));            // bụng sáng
  root.add(S(0.1, 0xffffff, [0, 0.3, -0.27]));
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; tuft(root, 0xffffff, new THREE.Vector3(Math.cos(a) * 0.08, 0.3 + Math.sin(a) * 0.08, -0.3), new THREE.Vector3(Math.cos(a), Math.sin(a), -0.7), 0.09, 0.04); }   // đuôi xù
  for (const s of [-1, 1]) { const a = arm(s, { x: 0.27, y: 0.5, rest: 0.75 }); a.add(C(0.08, 0.1, fur, [0, -0.1, 0])); a.add(S(0.09, fur, [0, -0.2, 0.01])); root.add(a); }
  const tex = checkerTexture('#e03030', '#ffffff', 5); tex.repeat.set(6, 1);
  root.add(textured(new THREE.TorusGeometry(0.34, 0.085, 14, 32), tex, [0, 0.6, 0.02], { rot: [Math.PI / 2, 0, 0] }));
  root.add(textured(new THREE.CapsuleGeometry(0.055, 0.16, 6, 10), tex, [0.14, 0.47, 0.3], { rot: [0.1, 0, 0.12] }));

  const head = new THREE.Group(); head.position.set(0, 1.0, 0); head.scale.set(1.12, 0.95, 1); head.name = 'head'; head.userData.bake = true;
  head.add(S(0.62, fur, [0, 0, 0]));
  for (const s of [-1, 1]) {                                                       // tai thỏ: tai phải gập
    const ear = new THREE.Group(); ear.position.set(s * 0.24, 0.5, -0.02); ear.rotation.z = -s * 0.14;
    ear.add(C(0.12, 0.5, fur, [0, 0.3, 0])); ear.add(C(0.075, 0.42, pink, [0, 0.3, 0.075]));
    if (s > 0) { ear.rotation.z = -0.5; const tip = new THREE.Group(); tip.position.set(0, 0.62, 0); tip.rotation.z = -1.0; tip.add(C(0.105, 0.18, fur, [0, 0.1, 0])); tip.add(C(0.065, 0.12, pink, [0, 0.1, 0.07])); ear.add(tip); }
    head.add(ear);
  }
  for (const [x, z, len, rad] of [[-0.3, 0.08, 0.26, 0.05], [-0.15, 0.1, 0.3, 0.055], [0, 0.12, 0.34, 0.06], [0.15, 0.1, 0.28, 0.05], [0.28, 0.06, 0.22, 0.045], [-0.05, -0.05, 0.22, 0.05]])
    tuft(head, 0x6a4a38, sph(0.6, 0.22, 0).add(new THREE.Vector3(x * 0.4, 0, z * 0.5)), new THREE.Vector3(x * 1.4, 1, z), len, rad);   // chỏm tóc nhiều lọn
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++)                                                                                  // lông má xù
    tuft(head, fur, sph(0.6, 1.78 + k * 0.13, s * (1.12 + k * 0.05)), new THREE.Vector3(s * 0.9, -0.15 - k * 0.2, 0.35), 0.15, 0.06);
  const r = 0.62;
  for (const s of [-1, 1]) {
    eye(head, r, 1.72, s * 0.45, 0.07); brow(head, r, 1.5, s * 0.45, 0.04, 0.011, s * 0.1);
    cheek(head, r, 1.92, s * 0.82, 0.095, 0xff9db0);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), fm(0xf08a9a)); nose.scale.set(1.3, 0.85, 0.8); place(head, r, nose, 1.88, 0, 0.0);
  for (const s of [-1, 1]) arc(head, r, 1.99, s * 0.045, 0.032, 0.0075, Math.PI, Math.PI);
  for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.045, 0.012), fm(0xffffff)); place(head, r, t, 2.1, s * 0.03, 0.0); }
  root.add(head);
  finish(root); root.scale.setScalar(0.88); return root;
}

// ============ BÀ TƯ: bà mèo xám ============
export function makeBaTuC() {
  const root = new THREE.Group(), fur = 0xaeb3c0, belly = 0xdfe2ea, pink = 0xf0a4b0, hair = 0xe6e8ee;
  foot(root, fur, 0x9b6b46, { x: -0.2, r: 0.125 }); foot(root, fur, 0x9b6b46, { x: 0.2, r: 0.125 });
  root.add(S(0.43, fur, [0, 0.5, 0], { scale: [1.08, 1, 0.98] }));
  root.add(S(0.3, belly, [0, 0.5, 0.26], { scale: [1.05, 1.05, 0.5] }));
  const tex = floralTexture('#f6b9cc', '#ffffff'); tex.repeat.set(3, 1.2);
  root.add(textured(new THREE.TorusGeometry(0.44, 0.15, 14, 34), tex, [0, 0.45, 0], { rot: [Math.PI / 2, 0, 0], scale: [1.08, 1, 0.98] }));
  root.add(C(0.065, 0.2, fur, [0.36, 0.3, -0.36], { rot: [0.9, 0, 0.5] })); root.add(C(0.065, 0.2, fur, [0.52, 0.5, -0.4], { rot: [0.4, 0, 0.9] }));
  { const a = arm(-1, { x: 0.43, y: 0.62, rest: 0.5 }); a.add(C(0.09, 0.12, fur, [0, -0.12, 0])); a.add(S(0.1, fur, [0, -0.24, 0.01])); root.add(a); }
  { const a = arm(1, { x: 0.43, y: 0.62, rest: 0.95 }); a.add(C(0.09, 0.12, fur, [0, -0.12, 0])); a.add(S(0.1, fur, [0, -0.24, 0.01]));
    const fan = new THREE.Group(); fan.add(mk(new THREE.CylinderGeometry(0.22, 0.22, 0.035, 32), 0xf0b93a, [0, 0.16, 0])); fan.add(mk(new THREE.CylinderGeometry(0.026, 0.026, 0.22, 10), 0x8a5a3a, [0, -0.04, 0]));
    fan.position.set(0, -0.3, 0.08); fan.rotation.set(Math.PI / 2 - 0.4, 0.3, 0); a.add(fan); root.add(a); }

  const head = new THREE.Group(); head.position.set(0, 1.1, 0.07); head.rotation.x = 0.1; head.scale.set(1.12, 0.92, 1); head.name = 'head'; head.userData.bake = true;
  head.add(S(0.52, fur, [0, 0, 0]));
  for (const s of [-1, 1]) {
    head.add(CONE(0.17, 0.3, fur, [s * 0.32, 0.46, 0], { rot: [0, 0, -s * 0.4] })); head.add(CONE(0.1, 0.2, pink, [s * 0.32, 0.45, 0.06], { rot: [0, 0, -s * 0.4] }));
  }
  head.add(mk(new THREE.SphereGeometry(0.545, 40, 24, 0, Math.PI * 2, 0, 0.9), hair, [0, 0.035, -0.02]));                 // nắp tóc
  head.add(mk(new THREE.SphereGeometry(0.55, 40, 24, Math.PI, Math.PI, 0, 1.75), hair, [0, 0.02, -0.03]));                 // tóc sau gáy
  head.add(S(0.19, hair, [0, 0.52, -0.13]));                                                                                // búi tóc
  { const R = 0.565, bun = new THREE.Vector3(0, 0.5, -0.14);                                                                // sợi tóc chải từ chân tóc về búi
    for (let i = 0; i < 17; i++) { const ph = -0.95 + i * 0.119, A = sph(R, 0.99 + Math.abs(ph) * 0.1, ph);
      const B = bun.clone().add(new THREE.Vector3(ph * 0.12, -0.02, 0.04)); const M = A.clone().lerp(B, 0.5).multiplyScalar(1.02);
      strand(head, A, M, 0.0085, i % 2 ? 0xd2d5e0 : 0xf4f5f9); strand(head, M, B, 0.0085, i % 2 ? 0xd2d5e0 : 0xf4f5f9); }
    for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.01, 6, 24), fm(0xb9bccb)); t.position.copy(bun); t.rotation.set(0.5 + i * 0.5, i * 0.6, i); head.add(t); }   // dây quấn búi
    for (let i = 0; i < 6; i++) { const ph = -0.9 + i * 0.36, A = sph(0.55, 0.78 + (i % 3) * 0.05, ph); strand(head, A, A.clone().add(new THREE.Vector3(ph * 0.07, 0.07 + (i % 2) * 0.03, -0.03)), 0.005, 0xffffff); }   // tóc con bay
  }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) tuft(head, hair, sph(0.52, 1.45 + k * 0.1, s * (1.0 + k * 0.05)), new THREE.Vector3(s * 0.25, -1, 0.1), 0.24 - k * 0.04, 0.045);   // tóc mai nhiều lớp
  head.add(mk(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 8), 0xefc95e, [0.1, 0.62, -0.1], { rot: [0, 0, 1.15] }));
  const r = 0.52, glass = fm(0x3a3a48);
  for (const s of [-1, 1]) {
    eye(head, r, 1.62, s * 0.38, 0.036);
    arc(head, r, 1.6, s * 0.38, 0.048, 0.007, Math.PI * 0.95, 0, 0.006);                          // mí sụp
    brow(head, r, 1.45, s * 0.4, 0.05, 0.008, -s * 0.28, fm(0x6a6a78));
    const g = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.01, 8, 28), glass); place(head, r, g, 1.62, s * 0.38, 0.01);   // kính tròn
    for (let k = 0; k < 3; k++) { const m = bar(0.03, 0.005); place(head, r, m, 1.55 + k * 0.07, s * 0.67, 0.004, s * (0.6 - k * 0.5) + Math.PI / 2); }  // chân chim
    arc(head, r, 2.0, s * 0.32, 0.1, 0.006, 1.1, s * 0.3 + Math.PI * 0.35, 0.004);                  // rãnh má
    cheek(head, r, 1.9, s * 0.7, 0.07, 0xf0a4b0);
    for (const st of [-1, 0, 1]) { const m = bar(0.045, 0.009, fm(0x5a5f70)); place(head, r, m, 1.0, st * 0.11, 0.002, st * 0.15); }  // vằn mèo
  }
  { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.004, 0.1, 4, 8), glass); place(head, r, b, 1.58, 0, 0.012, Math.PI / 2); }
  for (const y of [1.18, 1.3]) arc(head, r, y, 0, 0.16, 0.005, 1.0, 0, 0.003);                       // nếp trán
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), fm(0xe8808c)); nose.scale.set(1.3, 0.85, 0.8); place(head, r, nose, 1.82, 0, 0.0);
  arc(head, r, 1.97, 0, 0.05, 0.008, Math.PI * 0.9, Math.PI, 0.002);
  for (const s of [-1, 1]) for (const k of [-1, 1]) { const m = bar(0.1, 0.0035, fm(0x6a6a78)); place(head, r, m, 1.9 + k * 0.05, s * 1.08, 0.015, Math.PI / 2 + s * k * 0.28); }  // râu mèo
  root.add(head);
  finish(root); return root;
}

// ============ ANH HAI: chú chó bull lực lưỡng ============
export function makeAnhHaiC() {
  const root = new THREE.Group(), fur = 0xecc99e, dark = 0xd0a572, light = 0xf6e6d0, pants = 0x34364a, vest = 0xff8a2a;
  foot(root, fur, 0x2f7cf0, { x: -0.22, r: 0.15 }); foot(root, fur, 0xe44a4a, { x: 0.22, r: 0.15 });
  for (const s of [-1, 1]) root.add(C(0.17, 0.16, fur, [s * 0.22, 0.34, 0]));
  root.add(S(0.34, pants, [0, 0.64, 0], { scale: [1.12, 0.85, 0.85] }));
  for (const s of [-1, 1]) root.add(C(0.19, 0.16, pants, [s * 0.22, 0.44, 0]));      // ống quần
  root.add(S(0.5, fur, [0, 1.08, 0], { scale: [1.3, 0.95, 0.85] }));                // ngực
  for (const s of [-1, 1]) root.add(S(0.21, fur, [s * 0.25, 1.17, 0.31], { scale: [1.05, 0.8, 0.6] }));   // cơ ngực
  for (let row = 0; row < 3; row++) for (const s of [-1, 1]) root.add(S(0.075, fur, [s * 0.09, 0.96 - row * 0.12, 0.4 - row * 0.012], { scale: [1.05, 0.8, 0.55] })); // múi bụng
  root.add(mk(new THREE.SphereGeometry(0.515, 36, 24, Math.PI / 2 + 0.62, Math.PI * 2 - 1.24, Math.PI * 0.12, Math.PI * 0.72), vest, [0, 1.07, -0.005], { scale: [1.3, 0.95, 0.86] })); // gile hở ngực
  root.add(C(0.2, 0.08, fur, [0, 1.5, 0]));
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; tuft(root, fur, new THREE.Vector3(Math.cos(a) * 0.2, 1.52, Math.sin(a) * 0.18), new THREE.Vector3(Math.cos(a), -0.6, Math.sin(a)), 0.15, 0.065); }   // lông cổ xù
  for (const s of [-1, 1]) {
    const a = arm(s, { x: 0.7, y: 1.3, rest: 0.32 });
    a.add(S(0.21, fur, [0, 0, 0])); a.add(C(0.17, 0.2, fur, [0, -0.28, 0])); a.add(S(0.17, fur, [s * 0.05, -0.3, 0.07], { scale: [1, 1.2, 1] }));
    a.add(C(0.145, 0.13, fur, [0, -0.62, 0.02])); a.add(S(0.15, dark, [0, -0.82, 0.03])); root.add(a);
  }
  const head = new THREE.Group(); head.position.set(0, 1.8, 0.02); head.scale.set(1.12, 0.94, 1); head.name = 'head'; head.userData.bake = true;
  head.add(S(0.5, fur, [0, 0, 0]));
  for (const s of [-1, 1]) head.add(C(0.1, 0.26, dark, [s * 0.52, -0.12, 0.02], { rot: [0, 0, s * 0.25] }));
  head.add(mk(new THREE.SphereGeometry(0.58, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.4), 0x2a2a34, [0, 0.14, -0.03]));
  head.add(RB(0.4, 0.04, 0.2, 0x2a2a34, [0, 0.36, 0.52], { rot: [0.3, 0, 0] }, 0.015));
  head.add(S(0.22, light, [0, -0.17, 0.36], { scale: [1.2, 0.8, 0.95] }));         // mõm
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) tuft(head, 0x4a3426, sph(0.5, 1.2 + k * 0.1, s * (1.15 + k * 0.03)), new THREE.Vector3(s * 0.5, -0.8, 0.1), 0.14, 0.05);   // tóc mai ngắn dưới mũ
    for (let k = 0; k < 3; k++) tuft(head, fur, sph(0.5, 1.8 + k * 0.12, s * (1.1 + k * 0.06)), new THREE.Vector3(s * 0.9, -0.2 - k * 0.2, 0.3), 0.12, 0.055);  // lông má
  }
  for (let i = 0; i < 12; i++) { const ph = 2.3 + i * 0.2; tuft(head, 0x4a3426, sph(0.55, 1.18, ph), new THREE.Vector3(Math.sin(ph), -0.6, Math.cos(ph)), 0.12, 0.045); }   // tóc lòi ra dưới viền mũ phía sau
  const r = 0.5;
  for (const s of [-1, 1]) { eye(head, r, 1.52, s * 0.3, 0.048); brow(head, r, 1.36, s * 0.3, 0.07, 0.022, s * 0.38, lineMat); cheek(head, r, 1.85, s * 0.75, 0.07, 0xd9806a); }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), inkMat); nose.scale.set(1.3, 0.85, 0.8); nose.position.set(0, -0.06, 0.55); head.add(nose);
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.075, 20, Math.PI, Math.PI), new THREE.MeshBasicMaterial({ color: 0x7a2e3a, side: THREE.DoubleSide })); mouth.position.set(0, -0.2, 0.566); head.add(mouth);
  for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 0.01), whiteMat); t.position.set(s * 0.03, -0.205, 0.568); head.add(t); }
  const sg = []; let sd = 3; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 46; i++) { const th = 1.95 + rnd() * 0.5, ph = (rnd() < 0.5 ? -1 : 1) * (0.55 + rnd() * 0.65);
    const g = new THREE.SphereGeometry(0.011, 6, 5); g.translate(Math.sin(th) * Math.sin(ph) * (r + 0.002), Math.cos(th) * (r + 0.002), Math.sin(th) * Math.cos(ph) * (r + 0.002)); sg.push(g); }
  head.add(new THREE.Mesh(mergeGeometries(sg), fm(0x5a3d33)));
  root.add(head);
  finish(root); return root;
}

// ============ DÂN XÓM PHỤ: chuột, mèo, chó, gấu, thỏ với màu lông và áo khác nhau ============
const FURS = [0xf3e3c6, 0xd9c2a3, 0xb7b0a8, 0xe8d2b0, 0x9a8a7a, 0xf0d9d4, 0xc8b8d8, 0xe2c48a];
const SHIRTS = [0xe05a4a, 0x4a90d9, 0x5cb85c, 0xf0ad4e, 0x9b6ad9, 0xd96aa0, 0x4ab8b0];
export function makeVillager(i) {
  const rnd = (() => { let s = 97 + i * 131; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  const kinds = ['mouse', 'cat', 'dog', 'bear', 'rabbit'], kind = kinds[i % kinds.length];
  const fur = FURS[Math.floor(rnd() * FURS.length)], shirt = SHIRTS[Math.floor(rnd() * SHIRTS.length)], pink = 0xf0a4b0;
  const big = 0.9 + rnd() * 0.3, root = new THREE.Group();
  foot(root, fur, 0x2f7cf0, { x: -0.16, r: 0.12 }); foot(root, fur, 0xe44a4a, { x: 0.16, r: 0.12 });
  root.add(S(0.33, fur, [0, 0.4, 0], { scale: [1, 1.05, 0.92] }));
  root.add(S(0.34, shirt, [0, 0.36, 0], { scale: [1.02, 0.6, 0.95] }));
  for (const s of [-1, 1]) { const a = arm(s, { x: 0.3, y: 0.52, rest: 0.7 }); a.add(C(0.085, 0.1, fur, [0, -0.1, 0])); a.add(S(0.09, fur, [0, -0.2, 0.01])); root.add(a); }
  const head = new THREE.Group(); head.position.set(0, 1.0, 0); head.scale.set(1.1, 0.95, 1); head.name = 'head'; head.userData.bake = true;
  const r = 0.58; head.add(S(r, fur, [0, 0, 0]));
  for (const s of [-1, 1]) {
    if (kind === 'mouse') { head.add(S(0.2, fur, [s * 0.4, 0.45, -0.04], { scale: [1, 1, 0.35] })); head.add(S(0.13, pink, [s * 0.4, 0.45, 0.0], { scale: [1, 1, 0.3] })); }
    if (kind === 'cat') head.add(CONE(0.16, 0.28, fur, [s * 0.3, 0.46, 0], { rot: [0, 0, -s * 0.4] }));
    if (kind === 'dog') head.add(C(0.1, 0.24, 0xa08060, [s * 0.5, -0.05, 0.02], { rot: [0, 0, s * 0.25] }));
    if (kind === 'bear') head.add(S(0.15, fur, [s * 0.36, 0.42, -0.02]));
    if (kind === 'rabbit') { head.add(C(0.1, 0.4, fur, [s * 0.22, 0.7, -0.02], { rot: [0, 0, -s * 0.12] })); head.add(C(0.06, 0.3, pink, [s * 0.22, 0.7, 0.05], { rot: [0, 0, -s * 0.12] })); }
    eye(head, r, 1.7, s * 0.42, 0.062); cheek(head, r, 1.9, s * 0.8, 0.085, 0xff9db0);
    brow(head, r, 1.5, s * 0.42, 0.04, 0.01, s * 0.1);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), fm(kind === 'dog' || kind === 'bear' ? 0x2a1a1c : 0xf08a9a)); nose.scale.set(1.3, 0.85, 0.8); place(head, r, nose, 1.88, 0, 0);
  for (const s of [-1, 1]) arc(head, r, 1.99, s * 0.045, 0.03, 0.007, Math.PI, Math.PI);
  root.add(head); finish(root); root.scale.setScalar(0.8 * big);
  return root;
}
