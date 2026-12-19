import * as THREE from 'three';
import { cel, part, sphere, capsule, rbox, cyl, cone, checkerTexture, floralTexture, animeFace, animeHair, sandal } from './parts.js';

const SKIN = 0xf0b088, SKIN_CSS = '#f0b088';
const R = 0.34; // bán kính đầu: tỉ lệ khoảng 6 đầu

function makeArm(side, sleeve, skin, { len = 0.8, r = 0.108, y = 2.45, x = 0.37, rest = 0.12, handR = 0.1 } = {}) {
  const g = new THREE.Group(); g.position.set(side * x, y, 0); g.rotation.z = side * rest;
  g.add(capsule(r, len - 0.2, sleeve, [0, -len / 2, 0]));
  g.add(sphere(handR, skin, [0, -len - 0.02, 0]));
  g.name = side > 0 ? 'armR' : 'armL'; g.userData.rest = side * rest;
  return g;
}

// Thân người tỉ lệ anime, dùng chung.
function humanoid(o) {
  const g = new THREE.Group();
  const { top, pants, shoeL, shoeR, skin = SKIN, torso = [0.35, 0.31], hood = false, sleeveLen = 0.8 } = o;
  for (const [s, sc] of [[-1, shoeL], [1, shoeR]]) {
    g.add(capsule(0.125, 1.2, pants, [s * 0.14, 0.84, 0]));
    const sd = sandal(sc, 0xffffff); sd.position.set(s * 0.14, 0, 0); g.add(sd);
  }
  g.add(part(new THREE.CylinderGeometry(0.29, 0.29, 0.34, 28), pants, [0, 1.52, 0], { scale: [1, 1, 0.75] }));
  g.add(part(new THREE.CylinderGeometry(torso[0], torso[1], 0.95, 32), o.torsoColor ?? top, [0, 2.0, 0], { scale: [1, 1, 0.72], material: o.torsoMat }));
  for (const s of [-1, 1]) g.add(sphere(0.135, top, [s * 0.31, 2.42, 0]));
  g.add(cyl(0.075, 0.085, 0.2, skin, [0, 2.6, 0]));
  if (hood) {
    g.add(part(new THREE.SphereGeometry(0.21, 28, 18), top, [0, 2.5, -0.15], { scale: [1.35, 0.75, 0.85] }));
    g.add(rbox(0.36, 0.2, 0.06, top, [0, 1.68, 0.2], {}, 0.04));
  }
  const rest = o.rest ?? 0.12;
  g.add(makeArm(-1, o.sleeve ?? top, skin, { len: sleeveLen, rest }));
  g.add(makeArm(1, o.sleeve ?? top, skin, { len: sleeveLen, rest }));
  const head = new THREE.Group(); head.position.set(0, 3.05, 0); head.scale.setScalar(1.22); head.name = 'head';
  head.add(sphere(R, skin, [0, 0, 0], { outline: 0.02 }));
  g.add(head);
  return { g, head };
}

// BIN: thiếu niên, hoodie kem, khăn rằn, dép tổ ong xanh.
export function makeBin() {
  const { g, head } = humanoid({ top: 0xe6d6b4, pants: 0x25253f, shoeL: 0x2f7cf0, shoeR: 0x2f7cf0, hood: true });
  const tex = checkerTexture('#e03030', '#ffffff', 5); tex.repeat.set(6, 1);
  const sm = cel(0xffffff, { map: tex });
  g.add(part(new THREE.TorusGeometry(0.2, 0.075, 14, 32), 0xffffff, [0, 2.6, 0], { rot: [Math.PI / 2, 0, 0], material: sm }));
  g.add(part(new THREE.CapsuleGeometry(0.06, 0.4, 6, 12), 0xffffff, [0.16, 2.35, 0.2], { rot: [0.1, 0, 0.15], material: sm }));
  animeHair(head, R, 0x2a1c1a, { bangs: 9, spiky: 3 });
  animeFace(head, R, { iris: '#e8902c', browColor: '#2a1c1a', brow: 0.15, mouth: 'smile', skin: SKIN_CSS });
  return g;
}

// BÀ TƯ: bà bán nước, búi tóc bạc, áo bà ba hoa, quạt nan.
export function makeBaTu() {
  const tex = floralTexture('#f6b9cc', '#ffffff'); tex.repeat.set(2.5, 1.5);
  const { g, head } = humanoid({
    top: 0xf6b9cc, pants: 0x6a4632, shoeL: 0x9b6b46, shoeR: 0x9b6b46, torso: [0.3, 0.4], sleeveLen: 0.7, rest: 0.3,
    torsoMat: cel(0xffffff, { map: tex }),
  });
  animeHair(head, R, 0xd9dae3, { bangs: 5, spiky: 0, sideLocks: false });
  head.add(sphere(R * 0.62, 0xd9dae3, [0, R * 1.25, -R * 0.25]));
  head.add(part(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 8), 0xefc95e, [0.1, R * 1.35, -R * 0.2], { rot: [0, 0, 1.15], outline: 0.2 }));
  animeFace(head, R, { iris: '#7a4a2a', browColor: '#8d8e98', brow: -0.5, mouth: 'flat', blush: false, eye: 0.85, skin: SKIN_CSS });
  const armR = g.getObjectByName('armR'); armR.rotation.z = 0.7;
  const fan = new THREE.Group();
  fan.add(part(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 36), 0xa8661f, [0, 0.2, -0.015]));
  fan.add(part(new THREE.CylinderGeometry(0.255, 0.255, 0.04, 36), 0xf0b93a, [0, 0.2, 0]));
  fan.add(part(new THREE.CylinderGeometry(0.025, 0.025, 0.3, 10), 0x8a5a3a, [0, -0.05, 0]));
  fan.position.set(0, -0.72, 0.05); fan.rotation.set(Math.PI / 2 - 0.5, 0.4, 0);
  armR.add(fan);
  g.scale.setScalar(0.86);
  return g;
}

// ANH HAI: xe ôm, mũ bảo hiểm nửa đầu, gile cam, hai dép khác màu.
export function makeAnhHai() {
  const { g, head } = humanoid({ top: 0x34364a, torsoColor: 0xff8a2a, pants: 0x34364a, shoeL: 0x2f7cf0, shoeR: 0xe44a4a, torso: [0.33, 0.29], sleeveLen: 0.85 });
  g.add(rbox(0.5, 0.06, 0.04, 0xf2f2ee, [0, 2.0, 0.24], { outline: 0 }, 0.02));
  head.add(part(new THREE.SphereGeometry(R * 1.12, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.46), 0x23242e, [0, R * 0.12, -R * 0.05],
    { material: cel(0x23242e) }));
  head.add(rbox(0.3, 0.04, 0.2, 0x23242e, [0, R * 0.62, R * 0.95], { rot: [0.3, 0, 0] }, 0.02));
  animeFace(head, R, { iris: '#5a3a22', browColor: '#2a1a1c', brow: 0.05, mouth: 'grin', skin: SKIN_CSS, yOff: 6 });
  g.scale.setScalar(1.06);
  return g;
}
