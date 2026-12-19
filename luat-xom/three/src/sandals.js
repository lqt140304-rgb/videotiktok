import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

// ===== Hệ thống dép (InstancedMesh) + Thần Dép. Hoàn toàn xác định theo thời gian t. =====
export const N = 500, YARD_N = 60;
const T = { show: 4, trem: 14, lift: 17, form0: 22, form1: 31, walk0: 32, walk1: 52, pair0: 62, diss0: 76, home: 83 };
const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const clamp01 = (x) => Math.max(0, Math.min(1, x));
let seed = 12345; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// hình dép: đế dày bo tròn (đậm hơn) + quai vòm (sáng hơn) bằng màu đỉnh
function sandalGeometry() {
  const sole = new RoundedBoxGeometry(0.34, 0.07, 0.6, 2, 0.03).toNonIndexed();
  const strap = new THREE.TorusGeometry(0.115, 0.027, 6, 10, Math.PI); strap.translate(0, 0.045, 0.02);
  const strap2 = strap.toNonIndexed();
  const paint = (g, v) => { const a = new Float32Array(g.attributes.position.count * 3).fill(v); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); };
  [sole, strap2].forEach((g, i) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); });
  paint(sole, 0.78); paint(strap2, 1.0);
  return mergeGeometries([sole, strap2]);
}
const HULL = new THREE.MeshBasicMaterial({ color: 0x2a1c26, side: THREE.BackSide });
HULL.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'float dH = -(modelViewMatrix * vec4(position, 1.0)).z; vec3 transformed = position + normal * (0.0022 * dH);'); };
const G2 = (() => { const c = document.createElement('canvas'); c.width = 2; c.height = 1; const g = c.getContext('2d'); g.fillStyle = '#c8c0dc'; g.fillRect(0, 0, 1, 1); g.fillStyle = '#fff'; g.fillRect(1, 0, 1, 1); const t = new THREE.CanvasTexture(c); t.minFilter = t.magFilter = THREE.NearestFilter; return t; })();

export function createSandals(scene) {
  const geo = sandalGeometry();
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: G2 }), N);
  mesh.castShadow = true; mesh.receiveShadow = false; mesh.frustumCulled = false;
  const hullGeo = toCreasedNormals(geo.clone(), Math.PI); hullGeo.deleteAttribute('color');
  const hull = new THREE.InstancedMesh(hullGeo, HULL, N); hull.instanceMatrix = mesh.instanceMatrix; hull.frustumCulled = false;
  scene.add(mesh, hull);
  const PAL = [0x2f7cf0, 0x2f7cf0, 0xe44a4a, 0xf08a1a, 0x2fb7a8, 0xf4d03f, 0x8a5ad9].map((c) => new THREE.Color(c));

  // vị trí nhà: 3 hàng ở thềm nhà bà Tư (60 chiếc = 30 đôi), còn lại thành đôi ở chân tường hai bên hẻm
  const home = []; // {p: Vector3, yaw}
  for (let k = 0; k < YARD_N / 2; k++) {
    const row = Math.floor(k / 10), col = k % 10, cx = -4.0 + col * 0.88 + (row % 2) * 0.2, cz = -8.45 + row * 0.62;
    for (const s of [-1, 1]) home.push({ p: new THREE.Vector3(cx + s * 0.2, 0.2, cz), yaw: Math.PI + (rnd() - 0.5) * 0.12 });
  }
  const pairsLeft = (N - YARD_N) / 2; let placed = 0;
  for (let side of [-1, 1]) for (let row = 0; row < 3 && placed < pairsLeft; row++) for (let z = 1.6; z < 41 && placed < pairsLeft; z += 1.0 + rnd() * 0.5) {
    const cx = side * (2.75 - row * 0.6), cz = z; placed++;
    for (const s of [-1, 1]) home.push({ p: new THREE.Vector3(cx, 0.17 + 0.0, cz + s * 0.2), yaw: Math.PI / 2 * side * -1 + (rnd() - 0.5) * 0.1 + Math.PI / 2 * 0 });
  }
  while (home.length < N) home.push({ p: new THREE.Vector3(0, 0.1, 40), yaw: 0 });
  home.length = N;

  // các bộ phận của Thần Dép (đơn vị mét; chân chạm đất tại y=0, nhìn về +z)
  const parts = [
    { n: 'torso', c: [0, 3.3, 0], r: [1.45, 1.55, 1.0], piv: [0, 2.2, 0] },
    { n: 'head',  c: [0, 5.45, 0.1], r: [0.95, 1.0, 0.9], piv: [0, 4.6, 0] },
    { n: 'armL',  c: [-2.05, 3.5, 0.1], r: [0.5, 1.3, 0.5], piv: [-1.8, 4.7, 0] },
    { n: 'armR',  c: [2.05, 3.5, 0.1], r: [0.5, 1.3, 0.5], piv: [1.8, 4.7, 0] },
    { n: 'legL',  c: [-0.7, 1.0, 0], r: [0.65, 1.1, 0.65], piv: [-0.7, 2.1, 0] },
    { n: 'legR',  c: [0.7, 1.0, 0], r: [0.65, 1.1, 0.65], piv: [0.7, 2.1, 0] },
  ];
  const vol = parts.map((p) => p.r[0] * p.r[1] * p.r[2]), tot = vol.reduce((a, b) => a + b);
  const S = [];
  for (let i = 0; i < N; i++) {
    let t = rnd() * tot, pi = 0; while (t > vol[pi]) { t -= vol[pi]; pi++; }
    const p = parts[pi], u = rnd() * Math.PI * 2, v = Math.acos(2 * rnd() - 1), rr = Math.cbrt(rnd());
    const L = new THREE.Vector3(Math.sin(v) * Math.cos(u) * p.r[0], Math.cos(v) * p.r[1], Math.sin(v) * Math.sin(u) * p.r[2]).multiplyScalar(0.55 + 0.45 * rr).add(new THREE.Vector3(...p.c));
    const dropped = rnd() < 0.42;
    S.push({
      part: pi, L, color: PAL[Math.floor(rnd() * PAL.length)].clone(),
      delay: rnd() * 3, lift: 1.2 + rnd() * 2.8, spin: (rnd() - 0.5) * 6, orbit: 0.8 + rnd() * 1.8, tilt: new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6),
      dropT: dropped ? 33 + rnd() * 18 : Infinity, g: new THREE.Vector3((rnd() - 0.5) * 4.6, 0.04, (rnd() - 0.5) * 3 - 1.5), gyaw: rnd() * 6.28,
      pairT: T.pair0 + rnd() * 6, dissT: T.diss0 + rnd() * 3.5,
    });
  }
  // sandal 0 ở đôi 'bị chéo' của Bin (đôi cặp 24..25 ở hàng đầu)
  const CROSS = [8, 9];

  // ---------- tư thế Thần Dép theo thời gian ----------
  function colossus(t) {
    const w = clamp01((t - T.walk0) / (T.walk1 - T.walk0)), z = -4.5 + 17.5 * (t < 50 ? w * 0.95 : 0.95 + 0.05 * ease((t - 50) / 2)), form = ease((t - T.form1 + 4) / 4);
    const walking = (t >= T.walk0 && t < T.walk1) ? 1 : 0, ph = t * 3.2;
    const kneel = ease((t - 52.5) / 2.5) * (t < T.diss0 ? 1 : 1 - ease((t - T.diss0) / 4)), raise = ease((t - 54) / 2.5) * (t < T.diss0 ? 1 : 0);
    return { x: 0, z, yaw: 0, ph, walking, kneel, raise, vis: t >= T.form0 && t < T.home, form };
  }
  const tmpV = new THREE.Vector3(), tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpS = new THREE.Vector3();
  function partWorld(c, pi, L, out) {
    const p = parts[pi]; out.copy(L);
    const piv = tmpV.set(...p.piv); let ang = 0;
    const sw = Math.sin(c.ph) * 0.55 * c.walking;
    if (p.n === 'legL') ang = sw - c.kneel * 0.9; if (p.n === 'legR') ang = -sw - c.kneel * 0.9;
    if (p.n === 'armL') ang = -sw * 0.8; if (p.n === 'armR') ang = sw * 0.8 - c.raise * 1.5;
    if (ang) { out.sub(piv).applyAxisAngle(new THREE.Vector3(1, 0, 0), ang).add(piv); }
    if (p.n !== 'legL' && p.n !== 'legR') out.y -= 1.3 * c.kneel;
    out.y += Math.abs(Math.sin(c.ph)) * 0.18 * c.walking;
    out.applyAxisAngle(new THREE.Vector3(0, 1, 0), c.yaw).add(new THREE.Vector3(c.x, 0, c.z));
    return out;
  }
  function handPos(c) { const o = new THREE.Vector3(1.9, 2.0, 0.5); return partWorld(c, 3, o, new THREE.Vector3()); }
  function headPos(c) { return partWorld(c, 1, new THREE.Vector3(0, 5.45, 0.95), new THREE.Vector3()); }

  // ---------- cập nhật mọi chiếc dép ----------
  const P = new THREE.Vector3(), Pa = new THREE.Vector3(), Pb = new THREE.Vector3(), col = new THREE.Color();
  function update(t, crossedAt = 6.2) {
    const c = colossus(t);
    for (let i = 0; i < N; i++) {
      const s = S[i], h = home[i]; let sc = 1, yaw = h.yaw, glow = 0; P.copy(h.p); tmpE.set(0, 0, 0);
      const isYard = i < YARD_N;
      let hidden = false, tilt = null;
      if (t < T.show) hidden = true;
      else if (t < T.trem) { if (!isYard) hidden = true; if (CROSS.includes(i) && t >= crossedAt) yaw = h.yaw + (i === CROSS[0] ? 0.9 : -0.9); }
      else {
        if (CROSS.includes(i)) yaw = h.yaw + (i === CROSS[0] ? 0.9 : -0.9);
        if (t < T.form0) {
          if (!isYard) sc = ease((t - T.trem) / 2);
          const k = ease((t - T.trem) / 3), j = 0.028 * k;
          P.x += Math.sin(t * 38 + i * 1.7) * j; P.z += Math.cos(t * 41 + i) * j; P.y += Math.abs(Math.sin(t * 29 + i)) * j * 1.5;
          const lf = ease((t - T.lift - s.delay * 0.3) / 4); P.y += lf * s.lift; yaw += lf * s.spin * 0.4; tilt = [lf * Math.sin(t + i) * 0.5, 0, lf * Math.cos(t * 1.3 + i) * 0.5];
        } else if (t < T.home) {
          const attached = t < s.dropT;
          const flyEnd = T.form1 - 1 + s.delay * 0.3;
          const Pl = h.p.clone(); Pl.y += s.lift;                               // điểm nhấc lên tại nhà
          if (t < T.form1) {
            const k = ease((t - T.form0 - s.delay) / (T.form1 - T.form0 - s.delay - 0.8));
            partWorld(c, s.part, s.L, Pb); P.lerpVectors(Pl, Pb, k);
            const ar = Math.sin(k * Math.PI) * s.orbit; P.x += Math.cos(t * 4 + i) * ar; P.y += Math.sin(t * 5 + i) * ar * 0.6; P.z += Math.sin(t * 4 + i) * ar;
            yaw += s.spin * k; sc = 1 + 0.5 * k; tilt = [t * 2 + i, t * 1.5, t];
          } else if (attached) {
            partWorld(c, s.part, s.L, P); sc = 1.5; yaw = s.tilt.y + c.yaw; tilt = [s.tilt.x * 0.4, 0, s.tilt.z * 0.4];
            if (t >= T.diss0 && s.dropT === Infinity) {                               // tan thành ánh sáng, bay về nhà
              const k = ease((t - s.dissT) / (T.home - s.dissT - 0.3)); partWorld(c, s.part, s.L, Pa); Pb.copy(h.p);
              P.lerpVectors(Pa, Pb, k); P.y += Math.sin(k * Math.PI) * 3.5; sc = 1.5 - 0.5 * k; glow = Math.sin(k * Math.PI) * 1.2 + (k > 0.9 ? (1 - k) * 8 : 0); yaw = h.yaw * k + yaw * (1 - k); tilt = [(1 - k) * 0.6, 0, (1 - k) * 0.6];
            }
          } else {
            // rơi khỏi Thần Dép xuống đất, nằm đó đến lúc xếp đôi
            const cd = colossus(s.dropT); const A = new THREE.Vector3(); partWorld(cd, s.part, s.L, A);
            const G = new THREE.Vector3(cd.x + s.g.x, 0.1, cd.z + s.g.z - 1.0), fall = clamp01((t - s.dropT) / 0.9);
            P.lerpVectors(A, G, fall * fall); P.y = G.y + (A.y - G.y) * (1 - fall * fall) + Math.sin(fall * Math.PI) * 0.6;
            sc = 1.5 - 0.5 * fall; yaw = s.gyaw; tilt = [(1 - fall) * 3 + 0.02, 0, (1 - fall) * 2];
            if (t >= s.pairT) {                                                          // bay về nhà, xếp thành đôi ngay ngắn
              const k = ease((t - s.pairT) / 3.2); P.lerpVectors(G, h.p, k); P.y += Math.sin(k * Math.PI) * 1.6; yaw = s.gyaw * (1 - k) + h.yaw * k; tilt = [0, 0, 0];
              glow = k < 1 ? Math.sin(k * Math.PI) * 0.8 : Math.max(0, 1.6 - (t - s.pairT - 3.2) * 1.5);
            }
          }
        } else { /* về nhà */ }
      }
      if (hidden) sc = 0;
      tmpQ.setFromEuler(tilt ? tmpE.set(tilt[0], 0, tilt[2]) : tmpE.set(0, 0, 0));
      const qy = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw); qy.multiply(tmpQ);
      tmpM.compose(P, qy, tmpS.set(sc, sc, sc)); mesh.setMatrixAt(i, tmpM);
      col.copy(s.color).multiplyScalar(1 + glow * 1.6); if (glow > 0) col.lerp(new THREE.Color(1, 0.95, 0.6), Math.min(0.55, glow * 0.4)); mesh.setColorAt(i, col);
    }
    mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    return c;
  }
  return { update, colossus, handPos, headPos, mesh, geo, home, CROSS, T };
}
