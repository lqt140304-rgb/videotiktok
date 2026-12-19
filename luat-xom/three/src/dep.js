import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { part } from './parts.js';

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
