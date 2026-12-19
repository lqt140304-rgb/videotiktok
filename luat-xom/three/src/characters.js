import * as THREE from 'three';
import { toon, part, sphere, capsule, box, cyl, checkerTexture, floralTexture, face, sandal } from './parts.js';

const SKIN = 0xe3a977;
const INK = 0x1a1020;

// BIN: cậu bé 10 tuổi, dép tổ ong xanh, khăn rằn.
export function makeBin() {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    g.add(capsule(0.13, 0.4, SKIN, [s * 0.19, 0.6, 0]));
    const sd = sandal(0x1e6fe0, 0xffffff); sd.position.set(s * 0.19, 0, 0); g.add(sd);
  }
  g.add(cyl(0.34, 0.38, 0.4, 0xd9c7a0, [0, 1.02, 0]));            // quần soóc
  g.add(capsule(0.34, 0.45, 0xf3e6c8, [0, 1.52, 0]));              // áo thun kem
  for (const s of [-1, 1]) {
    const arm = capsule(0.1, 0.42, SKIN, [s * 0.5, 1.55, 0], { rot: [0, 0, s * 0.35] });
    arm.name = s > 0 ? 'armR' : 'armL';
    g.add(arm);
  }
  // khăn rằn đỏ
  const tex = checkerTexture('#d62a2a', '#ffffff', 5); tex.repeat.set(4, 1);
  const scarf = part(new THREE.TorusGeometry(0.34, 0.1, 14, 28), 0xffffff, [0, 1.93, 0],
    { rot: [Math.PI / 2, 0, 0], material: toon(0xffffff, { map: tex }) });
  g.add(scarf);
  const tail = part(new THREE.BoxGeometry(0.16, 0.4, 0.05), 0xffffff, [0.18, 1.7, 0.34],
    { rot: [0, 0, 0.15], material: toon(0xffffff, { map: tex }) });
  g.add(tail);

  const head = new THREE.Group(); head.position.set(0, 2.5, 0); head.name = 'head';
  head.add(sphere(0.56, SKIN, [0, 0, 0]));
  head.add(sphere(0.6, INK, [0, 0.1, -0.06], { scale: [1, 0.78, 1] }));          // tóc
  for (let i = 0; i < 7; i++) {                                                   // tóc rối
    const a = (i / 7) * Math.PI * 2;
    head.add(part(new THREE.ConeGeometry(0.13, 0.34, 10), INK,
      [Math.cos(a) * 0.38, 0.42, Math.sin(a) * 0.3 - 0.05], { rot: [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.6] }));
  }
  head.add(part(new THREE.ConeGeometry(0.16, 0.4, 10), INK, [0, 0.62, -0.05], { rot: [0.2, 0, 0.15] }));
  head.add(sphere(0.34, SKIN, [0, 0.12, 0.34], { scale: [1.25, 0.5, 0.5], outline: 0 })); // trán (che tóc phía trước)
  face(head, { r: 0.56, eyeY: -0.02, eyeX: 0.21, eyeR: 0.09, brow: 0.2, mouth: 'smile' });
  g.add(head);
  return g;
}

// BÀ TƯ: bà bán nước, búi tóc, áo bà ba hoa, quạt nan.
export function makeBaTu() {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    g.add(capsule(0.14, 0.3, 0x5b3a29, [s * 0.2, 0.5, 0]));
    const sd = sandal(0x8a5a3a, 0xd9b38c); sd.position.set(s * 0.2, 0, 0); g.add(sd);
  }
  const tex = floralTexture('#f4b6c8', '#ffffff'); tex.repeat.set(3, 2);
  g.add(part(new THREE.CapsuleGeometry(0.5, 0.45, 8, 20), 0xffffff, [0, 1.25, 0],
    { material: toon(0xffffff, { map: tex }), scale: [1, 1, 0.9] }));
  g.add(cyl(0.5, 0.56, 0.3, 0x5b3a29, [0, 0.82, 0]));              // quần nâu
  for (const s of [-1, 1]) {
    const arm = capsule(0.11, 0.4, 0xf4b6c8, [s * 0.58, 1.3, 0.05], { rot: [0, 0, s * 0.3] });
    arm.name = s > 0 ? 'armR' : 'armL';
    g.add(arm);
    g.add(sphere(0.1, SKIN, [s * 0.68, 1.02, 0.05], { outline: 0.04 }));
  }
  // quạt nan cầm tay phải
  const fan = new THREE.Group();
  fan.add(cyl(0.3, 0.3, 0.03, 0xe8c25a, [0, 0.3, 0], { rot: [Math.PI / 2, 0, 0] }));
  fan.add(cyl(0.025, 0.025, 0.34, 0x8a5a3a, [0, 0.0, 0]));
  fan.position.set(0.68, 1.02, 0.25); fan.rotation.z = -0.3; g.add(fan);

  const head = new THREE.Group(); head.position.set(0, 2.15, 0); head.name = 'head';
  head.add(sphere(0.5, SKIN, [0, 0, 0]));
  head.add(sphere(0.53, 0xcfcfd6, [0, 0.12, -0.07], { scale: [1, 0.7, 1] }));      // tóc bạc
  head.add(sphere(0.3, 0xcfcfd6, [0, 0.58, -0.05]));                                // búi tóc
  head.add(part(new THREE.CylinderGeometry(0.014, 0.014, 0.6, 8), 0xe8c25a, [0.1, 0.66, 0.0], { rot: [0, 0, 1.2], outline: 0.2 })); // trâm cài
  head.add(sphere(0.32, SKIN, [0, 0.1, 0.3], { scale: [1.25, 0.5, 0.5], outline: 0 }));
  face(head, { r: 0.5, eyeY: -0.03, eyeX: 0.19, eyeR: 0.07, brow: -0.25, mouth: 'flat' });
  g.add(head);
  g.scale.setScalar(0.92);
  return g;
}

// ANH HAI: xe ôm, mũ bảo hiểm nửa đầu, áo gile cam, hai dép khác màu.
export function makeAnhHai() {
  const g = new THREE.Group();
  const sdL = sandal(0x1e6fe0, 0xffffff); sdL.position.set(-0.24, 0, 0);
  const sdR = sandal(0xe03a3a, 0xffffff); sdR.position.set(0.24, 0, 0);
  g.add(sdL, sdR);
  for (const s of [-1, 1]) g.add(capsule(0.13, 0.85, 0x2a2a35, [s * 0.24, 0.8, 0]));
  g.add(capsule(0.34, 0.75, 0x2a2a35, [0, 1.65, 0], { scale: [1, 1, 0.8] }));      // áo đen
  g.add(part(new THREE.CapsuleGeometry(0.37, 0.6, 8, 20), 0xff7a1a, [0, 1.7, 0.02],
    { scale: [1.05, 1, 0.85] }));                                                  // gile cam
  g.add(box(0.5, 0.06, 0.04, 0xe8e8e8, [0, 1.7, 0.33], { outline: 0.03 }));       // vạch phản quang
  for (const s of [-1, 1]) {
    const arm = capsule(0.1, 0.75, 0x2a2a35, [s * 0.5, 1.6, 0], { rot: [0, 0, s * 0.2] });
    arm.name = s > 0 ? 'armR' : 'armL';
    g.add(arm);
  }
  const head = new THREE.Group(); head.position.set(0, 2.75, 0.05); head.name = 'head';
  head.add(sphere(0.5, SKIN, [0, 0, 0]));
  // mũ bảo hiểm nửa đầu
  head.add(part(new THREE.SphereGeometry(0.58, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.46), 0x15151c, [0, 0.12, -0.03]));
  head.add(box(0.5, 0.05, 0.24, 0x15151c, [0, 0.32, 0.5], { rot: [0.4, 0, 0] }));  // lưỡi trai
  face(head, { r: 0.5, eyeY: -0.04, eyeX: 0.19, eyeR: 0.075, brow: 0.05, mouth: 'grin' });
  g.add(head);
  g.rotation.x = 0.06;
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
  const geo = new THREE.CylinderGeometry(0.2, 0.2, 0.05, 12);
  geo.scale(0.8, 1, 1.5);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshToonMaterial(), count);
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
