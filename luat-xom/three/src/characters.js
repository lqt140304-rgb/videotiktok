import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { soft, part, sphere, capsule, rbox, cyl, checkerTexture, floralTexture, face, sandal } from './parts.js';

const SKIN = 0xf0b088;
const HAIR = 0x2a1c1a;

// Tay có khớp vai (pivot) để vẫy được; rest = góc nghỉ.
function arm(side, sleeve, y, len = 0.35, r = 0.11, skin = SKIN, x = 0.55, rest = 0.25) {
  const g = new THREE.Group();
  g.position.set(side * x, y, 0);
  g.rotation.z = side * rest;
  g.add(capsule(r, len, sleeve, [0, -len / 2 - r * 0.6, 0]));
  g.add(sphere(r * 1.18, skin, [0, -len - r * 1.5, 0]));
  g.name = side > 0 ? 'armR' : 'armL';
  g.userData.rest = side * rest;
  return g;
}

// BIN: cậu bé 10 tuổi, đầu to, dép tổ ong xanh, khăn rằn.
export function makeBin() {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    g.add(capsule(0.15, 0.28, SKIN, [s * 0.2, 0.5, 0]));
    const sd = sandal(0x2f7cf0, 0xffffff); sd.position.set(s * 0.2, 0, 0); g.add(sd);
  }
  g.add(rbox(0.82, 0.5, 0.62, 0xe3cfa5, [0, 0.92, 0], {}, 0.22));                 // quần soóc
  g.add(part(new THREE.CapsuleGeometry(0.4, 0.34, 12, 28), 0xfaf0d8, [0, 1.38, 0], { scale: [1, 1, 0.88] })); // áo thun kem
  g.add(arm(-1, 0xfaf0d8, 1.62)); g.add(arm(1, 0xfaf0d8, 1.62));
  const tex = checkerTexture('#e03030', '#ffffff', 5); tex.repeat.set(5, 1);
  const scarfMat = soft(0xffffff, { map: tex, sheen: 0.4 });
  g.add(part(new THREE.TorusGeometry(0.4, 0.13, 20, 40), 0xffffff, [0, 1.84, 0], { rot: [Math.PI / 2, 0, 0], material: scarfMat }));
  g.add(part(new RoundedTail(), 0xffffff, [0.22, 1.58, 0.36], { rot: [0.1, 0, 0.12], material: scarfMat }));

  const head = new THREE.Group(); head.position.set(0, 2.55, 0); head.name = 'head';
  head.add(sphere(0.72, SKIN, [0, 0, 0]));
  head.add(sphere(0.78, HAIR, [0, 0.3, -0.08], { scale: [1, 0.7, 1] }));                        // tóc
  for (const [x, z] of [[-0.3, 0.58], [0, 0.63], [0.3, 0.58]]) head.add(sphere(0.17, HAIR, [x, 0.34, z], { scale: [1, 0.8, 0.8] })); // mái
  head.add(capsule(0.12, 0.2, HAIR, [-0.22, 0.88, -0.05], { rot: [0, 0, 0.5] }));
  head.add(capsule(0.12, 0.22, HAIR, [0.2, 0.92, 0.0], { rot: [0, 0, -0.4] }));
  head.add(capsule(0.1, 0.18, HAIR, [0, 0.94, 0.12], { rot: [0.5, 0, 0] }));
  face(head, { r: 0.72, skin: SKIN, eyeY: -0.04, eyeX: 0.26, eyeR: 0.13, brow: 0.15, mouth: 'smile' });
  g.add(head);
  return g;
}

class RoundedTail extends THREE.BufferGeometry {
  constructor() { super(); const g = new THREE.CapsuleGeometry(0.1, 0.34, 8, 16); this.copy(g); }
}

// BÀ TƯ: bà bán nước, búi tóc bạc, áo bà ba hoa, quạt nan.
export function makeBaTu() {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    g.add(capsule(0.15, 0.2, 0x6a4632, [s * 0.22, 0.42, 0]));
    const sd = sandal(0x9b6b46, 0xe0bd93); sd.position.set(s * 0.22, 0, 0); g.add(sd);
  }
  g.add(part(new THREE.CylinderGeometry(0.5, 0.6, 0.62, 40), 0x6a4632, [0, 0.82, 0]));          // quần nâu
  const tex = floralTexture('#f6b9cc', '#ffffff'); tex.repeat.set(2.5, 1.5);
  g.add(part(new THREE.CapsuleGeometry(0.52, 0.42, 12, 32), 0xffffff, [0, 1.38, 0],
    { material: soft(0xffffff, { map: tex }), scale: [1, 1, 0.88] }));
  g.add(arm(-1, 0xf6b9cc, 1.72, 0.3, 0.12, SKIN, 0.62, 0.3));
  const armR = arm(1, 0xf6b9cc, 1.72, 0.3, 0.12, SKIN, 0.62, 0.55); g.add(armR);
  const fan = new THREE.Group();
  fan.add(part(new THREE.CylinderGeometry(0.37, 0.37, 0.05, 40), 0xa8661f, [0, 0.25, -0.02]));
  fan.add(part(new THREE.CylinderGeometry(0.31, 0.31, 0.06, 40), 0xf0b93a, [0, 0.25, 0.0]));
  fan.add(part(new THREE.CylinderGeometry(0.035, 0.035, 0.4, 12), 0x8a5a3a, [0, -0.12, 0]));
  fan.position.set(0.05, -0.62, 0.05); fan.rotation.set(Math.PI / 2 - 0.5, 0.5, 0.2);
  armR.add(fan);

  const head = new THREE.Group(); head.position.set(0, 2.3, 0); head.name = 'head';
  head.add(sphere(0.64, SKIN, [0, 0, 0]));
  head.add(sphere(0.69, 0xd9dae3, [0, 0.27, -0.08], { scale: [1, 0.7, 1] }));                  // tóc bạc
  head.add(sphere(0.31, 0xd9dae3, [0, 0.78, -0.06]));                                           // búi tóc
  head.add(part(new THREE.CylinderGeometry(0.018, 0.018, 0.7, 10), 0xefc95e, [0.12, 0.88, 0.0], { rot: [0, 0, 1.15] })); // trâm
  face(head, { r: 0.64, skin: SKIN, eyeY: -0.04, eyeX: 0.24, eyeR: 0.1, brow: -0.22, browColor: 0x8d8e98, mouth: 'flat' });
  g.add(head);
  g.scale.setScalar(0.92);
  return g;
}

// ANH HAI: xe ôm, mũ bảo hiểm nửa đầu, gile cam, hai dép khác màu.
export function makeAnhHai() {
  const g = new THREE.Group();
  const sdL = sandal(0x2f7cf0, 0xffffff); sdL.position.set(-0.26, 0, 0);
  const sdR = sandal(0xe44a4a, 0xffffff); sdR.position.set(0.26, 0, 0);
  g.add(sdL, sdR);
  for (const s of [-1, 1]) g.add(capsule(0.15, 0.95, 0x34364a, [s * 0.26, 0.85, 0]));
  g.add(part(new THREE.CapsuleGeometry(0.4, 0.8, 12, 28), 0x34364a, [0, 1.85, 0], { scale: [1, 1, 0.82] }));
  g.add(part(new THREE.CapsuleGeometry(0.43, 0.66, 12, 28), 0xff8a2a, [0, 1.9, 0.04], { scale: [1.04, 1, 0.84] })); // gile
  g.add(rbox(0.6, 0.07, 0.05, 0xf2f2ee, [0, 1.9, 0.38], {}, 0.025));                           // vạch phản quang
  g.add(arm(-1, 0x34364a, 2.2, 0.7, 0.12, SKIN, 0.56, 0.18)); g.add(arm(1, 0x34364a, 2.2, 0.7, 0.12, SKIN, 0.56, 0.18));

  const head = new THREE.Group(); head.position.set(0, 3.15, 0.04); head.name = 'head';
  head.add(sphere(0.62, SKIN, [0, 0, 0]));
  head.add(part(new THREE.SphereGeometry(0.7, 48, 28, 0, Math.PI * 2, 0, Math.PI * 0.43), 0x23242e, [0, 0.14, -0.06],
    { material: soft(0x23242e, { roughness: 0.3, clearcoat: 0.8, sheen: 0 }) }));            // mũ nửa đầu bóng
  head.add(rbox(0.56, 0.06, 0.3, 0x23242e, [0, 0.4, 0.55], { rot: [0.3, 0, 0] }, 0.03));
  face(head, { r: 0.62, skin: SKIN, eyeY: -0.08, eyeX: 0.22, eyeR: 0.1, brow: 0.05, mouth: 'grin' });
  g.add(head);
  g.rotation.x = 0.05;
  return g;
}

// THẦN DÉP: hàng nghìn chiếc dép xếp thành hình người khổng lồ.
export function makeThanDep(count = 4200) {
  const g = new THREE.Group();
  // bộ phận cơ thể = các ellipsoid; dép rải đều trên bề mặt
  const blobs = [
    { c: [0, 3.2, 0], r: [1.5, 1.7, 1.0] },     // thân
    { c: [0, 5.3, 0.1], r: [0.9, 0.95, 0.85] },  // đầu
    { c: [-1.9, 3.6, 0.2], r: [0.5, 1.4, 0.5], rz: 0.35 },
    { c: [1.9, 3.6, 0.2], r: [0.5, 1.4, 0.5], rz: -0.35 },
    { c: [-0.7, 1.0, 0], r: [0.6, 1.3, 0.6] },
    { c: [0.7, 1.0, 0], r: [0.6, 1.3, 0.6] },
  ];
  const geo = new RoundedBoxGeometry(0.34, 0.09, 0.62, 3, 0.04);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0 }), count);
  mesh.castShadow = true;
  const palette = [0x1e6fe0, 0x1e6fe0, 0x2a8ae0, 0xf08a1a, 0xf08a1a, 0x2fb7a8].map((h) => new THREE.Color(h));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const vol = blobs.map((b) => b.r[0] * b.r[1] * b.r[2]); const tot = vol.reduce((a, b) => a + b);
  for (let i = 0; i < count; i++) {
    let t = rnd() * tot, bi = 0; while (t > vol[bi]) { t -= vol[bi]; bi++; }
    const b = blobs[bi];
    const u = rnd() * Math.PI * 2, v = Math.acos(2 * rnd() - 1);
    const n = new THREE.Vector3(Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u));
    p.set(n.x * b.r[0], n.y * b.r[1], n.z * b.r[2]);
    if (b.rz) p.applyAxisAngle(new THREE.Vector3(0, 0, 1), b.rz);
    p.add(new THREE.Vector3(...b.c));
    e.set(rnd() * 3, rnd() * 6, rnd() * 3); q.setFromEuler(e);
    const s = 0.7 + rnd() * 0.6; sc.set(s, s, s);
    m.compose(p, q, sc); mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, palette[Math.floor(rnd() * palette.length)]);
  }
  g.add(mesh);
  // mắt = hai chiếc dép đỏ phát sáng, đặt nhô ra phía trước đầu
  for (const s of [-1, 1]) {
    const eye = part(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 20), 0xff2a2a, [s * 0.42, 5.4, 1.12],
      { rot: [Math.PI / 2, 0, 0], scale: [0.8, 1, 1.5], material: new THREE.MeshBasicMaterial({ color: 0xff4a3a }), outline: 0.12 });
    g.add(eye);
  }
  const glow = new THREE.PointLight(0xff3a2a, 6, 6);
  glow.position.set(0, 5.4, 1.8);
  g.add(glow);
  return g;
}
