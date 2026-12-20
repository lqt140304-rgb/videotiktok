// Mô hình Sen lấy từ phiên Bé Cam tập 2 (origin/claude/be-cam-tap2-chu-nha:meotap2/sen.js), giữ nguyên.
// Sen: chỉ thấy tay, chân, bóng. Bàn tay một lớp da liền (SDF + surface nets + skinning, lấy từ tập 1),
// thân là con rối dựng từ điểm khớp: tay/chân giải IK hai đốt, quần áo có texture len đan và vải dệt.
import { THREE, V, lerp, clamp } from './common.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as T from './tex.js';
const smooth3 = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
function coneSD(a, b, r1, r2) { const d = b.clone().sub(a), n = d.lengthSq(), q = V(); return p => { const t = Math.min(1, Math.max(0, q.subVectors(p, a).dot(d) / n)); return q.addScaledVector(d, -t).length() - r1 - (r2 - r1) * t; }; }
function isoMesh(f, min, max, cell) {
  const [nx, ny, nz] = [0, 1, 2].map(i => Math.ceil((max.getComponent(i) - min.getComponent(i)) / cell) + 2);
  const F = new Float32Array(nx * ny * nz), at = (x, y, z) => x + nx * (y + ny * z), p = V(), pos = [], nor = [], idx = [], vert = new Int32Array(F.length).fill(-1);
  const point = (x, y, z) => p.set(min.x + x * cell, min.y + y * cell, min.z + z * cell);
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) F[at(x, y, z)] = f(point(x, y, z)) || 1e-9;
  const grad = v => { const e = cell * .5, g = (x, y, z) => f(p.set(v.x + x, v.y + y, v.z + z)); return V(g(e, 0, 0) - g(-e, 0, 0), g(0, e, 0) - g(0, -e, 0), g(0, 0, e) - g(0, 0, -e)).normalize(); };
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const v = V(); let n = 0;
    for (let axis = 0; axis < 3; axis++) for (let k = 0; k < 4; k++) {
      const a = [x, y, z], u = (axis + 1) % 3, w = (axis + 2) % 3; a[u] += k & 1; a[w] += k >> 1;
      const b = a.slice(); b[axis]++;
      const fa = F[at(...a)], fb = F[at(...b)];
      if ((fa < 0) !== (fb < 0)) { const t = fa / (fa - fb); a[axis] += t; v.add(point(...a)); n++; }
    }
    if (!n) continue;
    v.divideScalar(n); v.addScaledVector(grad(v), -f(v));
    const g = grad(v); vert[at(x, y, z)] = pos.length / 3; pos.push(v.x, v.y, v.z); nor.push(g.x, g.y, g.z);
  }
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) for (let axis = 0; axis < 3; axis++) {
    const a = [x, y, z], b = a.slice(); b[axis]++;
    const inA = F[at(...a)] < 0; if (inA === F[at(...b)] < 0) continue;
    const u = (axis + 1) % 3, w = (axis + 2) % 3;
    const q = [[1, 1], [0, 1], [0, 0], [1, 0]].map(([i, j]) => { const c = a.slice(); c[u] -= i; c[w] -= j; return vert[at(...c)]; });
    if (!inA) q.reverse();
    idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setIndex(idx);
  return geo;
}
// toạ độ "lab": ngón theo +Y, lòng bàn tay hướng +Z, gốc ở cổ tay. ts = +1: ngón cái ở phía +X.
function skinHandLab(mat, s, ts) {
  const root = new THREE.Group();
  const digit = (pos, r, l1, l2) => { const a = new THREE.Group(); a.position.set(...pos); root.add(a); const b = new THREE.Group(); b.position.set(0, l1 + r * .5, 0); a.add(b); return { a, b, r, l1, l2 }; };
  const FX = [1.5, .5, -.5, -1.5], FL = [1, 1.08, 1.02, .84];   // ngón trỏ → ngón út
  const fingers = FX.map((k, i) => digit([ts * k * .0168 * s, (.083 - (i === 3 ? .005 : 0)) * s, 0], (i === 3 ? .0074 : .0081) * s, .033 * s * FL[i], .028 * s * FL[i]));
  const thumb = digit([ts * .032 * s, .028 * s, .004 * s], .0102 * s, .034 * s, .027 * s);
  const spread = FX.map(k => ts * k / 1.5);
  fingers.forEach((f, i) => f.a.rotation.z = -spread[i] * .16);
  thumb.a.rotation.set(.15, 0, -ts * .85);
  root.updateMatrixWorld(true);
  const digits = [...fingers, thumb];
  const bones = [root], chains = digits.map(d => {
    const at = (g, y) => V(0, y, 0).applyMatrix4(g.matrixWorld), base = at(d.a, 0), joint = at(d.b, 0), tip = at(d.b, d.l2), r = d.r * .93;
    const c1 = coneSD(base, joint, r * 1.06, r * .97), c2 = coneSD(joint, tip, r * .97, r * .92);
    bones.push(d.a, d.b);
    return { ...d, base, dir: joint.clone().sub(base).normalize(), dist: p => smin(c1(p), c2(p), .002 * s) };
  });
  const thumbD = chains.at(-1);
  const wrist = coneSD(V(0, -.05 * s, 0), V(0, .03 * s, 0), .023 * s, .019 * s);
  const rods = chains.map((ch, i) => i < 4 ? coneSD(V(ch.base.x * .4, .022 * s, 0), ch.base, .012 * s, ch.r) : coneSD(V(0, .012 * s, .002 * s), ch.base, .012 * s, ch.r * 1.05));
  const flatZ = V(), palm = p => {
    const ax = .033 * s, ay = .04 * s, az = .0145 * s;
    const x = p.x / ax, y = (p.y - .042 * s) / ay, z = p.z / az, k0 = Math.hypot(x, y, z), k1 = Math.hypot(x / ax, y / ay, z / az);
    let d = k0 * (k0 - 1) / (k1 || 1);
    d = smin(d, wrist(flatZ.set(p.x, p.y, p.z * 1.2)), .012 * s);
    for (const rod of rods) d = smin(d, rod(p), .007 * s);
    return d;
  };
  const field = p => { const d0 = palm(p); let d = d0; for (const ch of chains) d = Math.min(d, smin(d0, ch.dist(p), (ch === thumbD ? .009 : .0055) * s)); return d; };
  const box = new THREE.Box3(V(-.036 * s, -.055 * s, -.025 * s), V(.036 * s, .09 * s, .025 * s));
  chains.forEach(ch => [ch.base, ch.base.clone().addScaledVector(ch.dir, ch.l1 + ch.l2 + 2 * ch.r)].forEach(q => box.expandByPoint(q)));
  box.expandByScalar(.012 * s);
  const geo = isoMesh(field, box.min, box.max, .0013 * s), pos = geo.attributes.position, p = V(), rel = V(), ids = [], ws = [];
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    let best = 0, dist = 1e9; chains.forEach((ch, k) => { const d = ch.dist(p); if (d < dist) { dist = d; best = k; } });
    const ch = chains[best], t = rel.subVectors(p, ch.base).dot(ch.dir), th = ch === thumbD;
    const w = smooth3(-.008 * s, th ? .02 * s : .012 * s, t) * (1 - smooth3(.001 * s, (th ? .012 : .007) * s, dist)), wb = smooth3(-1.1 * ch.r, 1.1 * ch.r, t - ch.l1 - .5 * ch.r);
    ids.push(0, 1 + best * 2, 2 + best * 2, 0); ws.push(1 - w, w * (1 - wb), w * wb, 0);
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ids, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(ws, 4));
  const skeleton = new THREE.Skeleton(bones, bones.map(b => b.matrixWorld.clone().invert()));
  const m = new THREE.SkinnedMesh(geo, mat); m.frustumCulled = false; m.castShadow = true; root.add(m); m.bind(skeleton, new THREE.Matrix4());
  root.shape = (curl, th, fan = .07) => {
    fingers.forEach((f, i) => { f.a.rotation.set(curl[i] * 1.15, 0, -spread[i] * fan); f.b.rotation.x = curl[i] * 1.35; });
    thumb.a.rotation.set(.15 + th * .55, 0, -ts * (.75 - th * .3)); thumb.b.rotation.set(th * .7, 0, ts * th * .25);
  };
  return root;
}

// ---------- con rối Sen ----------
const UP = V(0, 1, 0);
const latheY = (prof, seg = 28) => new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg);
// ống thon theo trục Y từ 0 đến 1 (nhân chiều dài khi đặt), hai đầu bo tròn
function limbGeo(r0, r1, cap0 = true, cap1 = true, Ln = 1) {
  const P = []; const n = 10;
  if (cap0) for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI / 2; P.push([Math.max(.0001, r0 * Math.cos(a)), r0 * Math.sin(a) * .9]); } else P.push([r0, 0]);
  for (let i = 1; i < 12; i++) { const u = i / 12; P.push([lerp(r0, r1, u) * (1 + .03 * Math.sin(u * 9)), u * Ln]); }
  if (cap1) for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; P.push([Math.max(.0001, r1 * Math.cos(a)), Ln + r1 * Math.sin(a) * .9]); } else P.push([r1, Ln]);
  return P;
}
function ik(A, T, L1, L2, pole) {
  const d0 = T.clone().sub(A), dist = clamp(d0.length(), Math.abs(L1 - L2) + .01, L1 + L2 - .002), dir = d0.normalize();
  const a = (L1 * L1 - L2 * L2 + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const p = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
  return { mid: A.clone().addScaledVector(dir, a).addScaledVector(p, h), end: A.clone().addScaledVector(dir, dist) };
}
const _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
function placeSeg(m, a, b, side) {   // đặt đoạn chi: gốc ở a, trục Y hướng tới b, X theo hướng side
  const y = b.clone().sub(a), L = y.length(); y.normalize();
  let x = side ? side.clone().addScaledVector(y, -side.dot(y)) : null;
  if (!x || x.lengthSq() < 1e-6) x = Math.abs(y.y) < .9 ? V(0, 1, 0).cross(y) : V(1, 0, 0);
  x.normalize(); const z = x.clone().cross(y);
  _m.makeBasis(x, y, z); m.quaternion.setFromRotationMatrix(_m); m.position.copy(a);
}
function placeBasis(m, pos, y, z) {   // trục Y = y, trục Z ≈ z
  const Y = y.clone().normalize(), X = Y.clone().cross(z).normalize(), Z = X.clone().cross(Y);
  _m.makeBasis(X, Y, Z); m.quaternion.setFromRotationMatrix(_m); m.position.copy(pos);
}

// ---------- thân lồng (loft) theo các vòng elip: dáng người thật thay vì ống trụ ----------
// rings: [y, rx, rz, cz]; bump(x, y, front) cộng thêm vào z (ngực, nếp vải)
function loft(rings, seg = 40, bump = null, capTop = true, capBot = true) {
  const pos = [], uv = [], idx = [], R = [];
  const sub = 5; for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < sub; k++) { const t = k / sub, a = rings[Math.max(0, i - 1)], b = rings[i], c = rings[i + 1], d = rings[Math.min(rings.length - 1, i + 2)];
    const cr = j => .5 * ((2 * b[j]) + (-a[j] + c[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * t * t * t);
    R.push([lerp(b[0], c[0], t), Math.max(.001, cr(1)), Math.max(.001, cr(2)), cr(3)]); }
  R.push(rings.at(-1));
  R.forEach((r, i) => { for (let j = 0; j <= seg; j++) { const th = j / seg * Math.PI * 2, x = r[1] * Math.sin(th), fr = Math.cos(th); let z = r[3] + r[2] * Math.cos(th);
    if (bump) z += bump(x, r[0], fr); pos.push(x, r[0], z); uv.push(j / seg, i / (R.length - 1)); } });
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const cap = (ri, flip) => { const c = pos.length / 3, r = R[ri]; pos.push(0, r[0], r[3]); uv.push(.5, ri ? 1 : 0); for (let j = 0; j < seg; j++) { const a = ri * (seg + 1) + j; flip ? idx.push(c, a + 1, a) : idx.push(c, a, a + 1); } };
  if (capTop) cap(R.length - 1, false); if (capBot) cap(0, true);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// ống vải (tay áo, ống quần): nếp rủ dọc, nếp dồn ở khớp/gấu, đường ly
function tube(r0, r1, L, o = {}) {
  const seg = o.seg ?? 32, n = o.n ?? 30, rows = [], cN = 6;
  if (o.cap0 !== false) for (let i = 0; i < cN; i++) { const a = -Math.PI / 2 + i / cN * Math.PI / 2; rows.push([r0 * Math.sin(a) * .9, () => Math.max(.0001, r0 * Math.cos(a))]); }
  for (let i = 0; i <= n; i++) { const u = i / n, e = Math.min(1, o.cap0 !== false ? u / .07 : 1, o.cap1 !== false ? (1 - u) / .07 : 1);
    rows.push([u * L, ph => { let r = lerp(r0, r1, u), d = (o.fold ?? 0) * Math.sin((o.k ?? 4) * ph + u * 3 + (o.ph ?? 0)) * Math.sqrt(Math.sin(Math.PI * u) + .001);
      for (const [u0, am, w, f] of (o.wr || [])) d += am * Math.exp(-(((u - u0) / w) ** 2)) * Math.sin(u * f * Math.PI * 2 + 1.5 * Math.sin(2 * ph + (o.ph ?? 0)));
      if (o.crease) d += o.crease * Math.pow(Math.abs(Math.cos(ph)), 70);
      return r + d * e; }]); }
  if (o.cap1 !== false) for (let i = 1; i <= cN; i++) { const a = i / cN * Math.PI / 2; rows.push([L + r1 * Math.sin(a) * .9, () => Math.max(.0001, r1 * Math.cos(a))]); }
  const pos = [], uv = [], idx = [];
  rows.forEach(([y, rf], i) => { for (let j = 0; j <= seg; j++) { const ph = j / seg * Math.PI * 2, r = rf(ph); pos.push(r * Math.sin(ph), y, r * Math.cos(ph)); uv.push(j / seg, i / (rows.length - 1)); } });
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// cổ áo bẻ thật: chân cổ + hai lá cổ nhọn xoè ra hai bên
function collarGeo(w0, w1) {
  const pos = [], idx = [], n = 16, cz = -.03;
  for (const s of [1, -1]) { const base = pos.length / 3;
    for (let j = 0; j <= n; j++) { const t = j / n, a = lerp(.1, Math.PI, t), w = lerp(w0, w1, Math.min(1, t / .45) ** .8), a2 = a + .28 * (1 - t) ** 3, ro = .225 + w * .32;
      pos.push(s * .185 * Math.sin(a), 2.41, cz + .185 * Math.cos(a) * .9, s * .222 * Math.sin(a), 2.435, cz + .222 * Math.cos(a) * .9, s * ro * Math.sin(a2), 2.435 - w, cz + ro * Math.cos(a2) * .88);
      if (j < n) { const q = base + j * 3; for (const k of [0, 1]) s > 0 ? idx.push(q + k, q + k + 1, q + k + 3, q + k + 1, q + k + 4, q + k + 3) : idx.push(q + k, q + k + 3, q + k + 1, q + k + 1, q + k + 3, q + k + 4); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const hx = c => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
// vải dệt mịn có nếp nhăn nhẹ + hoạ tiết tuỳ chọn (chấm bi/sao cho đồ ngủ)
function cloth(col, rep, o = {}) {
  const W = 512, B = hx(col), N = o.N ?? 150, D = o.dots ? hx(o.dots) : null, cell = 64;
  return T.pbr(W, W, (x, y, c) => {
    const wv = o.twill ? Math.sin((x + y) / W * N * Math.PI * 2) * .5 + .5 : (Math.sin(x / W * N * Math.PI * 2) * Math.sin(y / W * N * Math.PI * 2)) * .5 + .5, wr = c.w[y * W + x], n = c.n[y * W + x];
    let k = .9 + wv * .06 + (wr - .5) * (o.wrinkle ?? .22) + (n - .5) * .05, C = B, bm = wv * .25 + wr * .9;
    if (o.stripe && (x % 16) < 2) { C = hx(o.stripe); bm += .05; }
    if (D) { const cx = Math.floor(x / cell), cy = Math.floor(y / cell), ox = ((cy % 2) * .5 + .5) * cell, dx = ((x + ox) % cell) - cell / 2, dy = (y % cell) - cell / 2, r = Math.hypot(dx, dy);
      if (r < 7.5) { C = D; k = 1; bm += .1; } }
    return [C[0] * k, C[1] * k, C[2] * k, bm, o.rough ?? .92];
  }, rep, (w, h) => ({ w: T.fbm(w, h, 5, 7, 4, o.seed ?? 5), n: T.fbm(w, h, 128, 128, 1, 3) }));
}

export const LEG = [1.62, 1.58], STAND = 3.6;   // dài đùi, ống chân; cao hông khi đứng thẳng
export function makeSen(scene, o = {}) {
  const g = new THREE.Group(); scene.add(g);
  const home = (o.outfit ?? 'home') === 'home';
  const PHY = p => new THREE.MeshPhysicalMaterial(p), DS = THREE.DoubleSide;
  const sheen = { sheen: .5, sheenColor: new THREE.Color(0xffffff), sheenRoughness: .6 };
  // vật liệu: công sở = sơ mi xanh nhạt + quần vải đen; ở nhà = pijama hồng chấm bi viền trắng
  const topC = home ? 0xF4C3CF : 0xBFD3EE, botC = home ? 0xF4C3CF : 0x1E1F25;
  const topT = cloth(topC, [2, 2], home ? { dots: 0xFFFFFF, seed: 4 } : { seed: 7, wrinkle: .1, stripe: 0xF4F8FF });
  const top = T.mat(topT, { bump: 2.2, extra: { ...sheen, side: DS } }), topArm = T.mat(T.retile(topT, 1, 1.5), { bump: 2.2, extra: sheen });
  const botT = home ? topT : cloth(botC, [2, 3], { seed: 11, wrinkle: .25, N: 120, twill: true });
  const pants = T.mat(botT, { bump: 2.4, extra: home ? sheen : { sheen: .8, sheenColor: new THREE.Color(0x8890a8), sheenRoughness: .5 } });
  const trim = PHY({ color: home ? 0xFFFFFF : 0xF4F7FC, roughness: .8, side: DS });
  const skin = PHY({ color: 0xF3C9A8, roughness: .6, sheen: 1, sheenColor: new THREE.Color(0xFFD2C0), sheenRoughness: .5 });
  const hairM = T.mat(T.pbr(256, 256, (x, y, c) => { const st = Math.sin(x / 256 * Math.PI * 2 * 90 + c.n[y * 256 + x] * 7) * .5 + .5, k = .97 + st * .05; return [46 * k, 31 * k, 25 * k, st, .5 - st * .1]; }, [1, 1], (w, h) => ({ n: T.fbm(w, h, 3, 24, 3, 9) })), { bump: .12, extra: { sheen: 1, sheenColor: new THREE.Color(0x8a6a55), sheenRoughness: .35 } });
  const dark = PHY({ color: 0x241a16, roughness: .3, clearcoat: 1 }), white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const shoe = T.mat(T.weave(home ? 0xF2B6A0 : 0xD9D2C6, [2, 2], 30, home ? 0xEAA38C : 0xCFC7BA), { bump: 3 });
  const add = (geo, mat, par = g, p = null, r = null) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; par.add(m); if (p) m.position.set(...p); if (r) m.rotation.set(...r); return m; };
  const sph = (r, sx = 1, sy = 1, sz = 1, a = 24, b = 16) => { const ge = new THREE.SphereGeometry(r, a, b); ge.scale(sx, sy, sz); return ge; };

  // ----- thân trên (áo) -----
  const K = home ? 1.04 : 1;   // đồ ngủ rộng hơn
  const TR = (home ? [[-.5, .62, .44, 0], [-.3, .615, .435, 0], [.2, .58, .41, 0], [.65, .54, .38, 0], [1.05, .55, .38, .02]] : [[-.2, .5, .36, 0], [.3, .49, .34, 0], [.45, .495, .345, 0], [.6, .55, .39, 0], [.78, .51, .35, 0], [1.02, .52, .35, .02]])
    .concat([[1.4, .58 * K, .37 * K, .04], [1.66, .61 * K, .37 * K, .04], [1.86, .66 * K, .33 * K, 0], [2.03, .63 * K, .28 * K, -.02], [2.14, .5, .24, -.03], [2.23, .3, .21, -.03], [2.3, .23, .2, -.03], [2.33, .19, .18, -.03]]);
  const bust0 = (x, y, fr) => fr > 0 ? fr * (home ? .08 : .11) * Math.exp(-(((Math.abs(x) - .25) / .2) ** 2)) * Math.exp(-(((y - 1.42) / .27) ** 2)) : 0;
  const bust = (x, y, fr) => { const m = Math.min(1, Math.abs(fr) * 3);
    const f = home ? .013 * Math.sin(x * 17 + 1) * Math.exp(-(((y + .2) / .45) ** 2)) + .007 * Math.sin(x * 8 + y * 4)
      : .014 * Math.sin(x * 24 + 2) * Math.exp(-(((y - .62) / .2) ** 2)) + .006 * Math.sin(x * 9 + y * 5) * Math.exp(-(((y - 1.0) / .4) ** 2));
    return bust0(x, y, fr) + f * m; };
  const torso = new THREE.Group(); g.add(torso);
  add(loft(TR, 44, bust, true, !home), top, torso);
  const frontZ = y => { let i = 0; while (i < TR.length - 2 && TR[i + 1][0] < y) i++; const a = TR[i], b = TR[i + 1], t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1); return lerp(a[3] + a[2], b[3] + b[2], t) + bust(0, y, 1); };
  // nẹp áo + cúc
  { const y0 = home ? -.5 : -.15, y1 = 2.1, n = 30, pos = [], idx = [], w = home ? .07 : .055;
    for (let i = 0; i <= n; i++) { const y = lerp(y0, y1, i / n), z = frontZ(y) + .012; pos.push(-w, y, z - .004, w, y, z - .004); if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pg.setIndex(idx); pg.computeVertexNormals(); add(pg, home ? trim : top, torso);
    const btn = PHY({ color: home ? 0xFFFFFF : 0xF2F4F8, roughness: .35, clearcoat: .6 });
    for (const y of (home ? [-.2, .3, .8, 1.3, 1.78] : [.2, .58, .96, 1.34, 1.72, 2.02])) add(new THREE.CylinderGeometry(home ? .045 : .03, home ? .045 : .03, .02, 14), btn, torso, [0, y, frontZ(y) + .022], [Math.PI / 2, 0, 0]); }
  // cổ áo bẻ (hở phía trước)
  { const pts = [[.2, .06], [.25, .04], [.33, -.05], [.4, -.2]].map(([r, y]) => new THREE.Vector2(r, y));
    add(new THREE.CylinderGeometry(.18, .19, .13, 28, 1, true), home ? trim : top, torso, [0, 2.36, -.03]).scale.set(1, 1, .9); add(collarGeo(home ? .3 : .25, home ? .17 : .13), home ? trim : top, torso);
    if (home) { const pk = add(new RoundedBoxGeometry(.3, .28, .02, 2, .01), top, torso, [.3, 1.05, frontZ(1.05) - .02]); pk.rotation.y = .25; add(new RoundedBoxGeometry(.3, .035, .025, 2, .01), trim, torso, [.3, 1.19, frontZ(1.05) - .015], [0, .25, 0]);
      const hm = add(loft([[-.52, .625, .445, 0], [-.46, .625, .445, 0]], 44, null, false, false), trim, torso); hm.material.side = DS; } }
  // ----- hông (quần) + thắt lưng -----
  const pelvis = new THREE.Group(); g.add(pelvis);
  const HK = home ? .85 : 1;
  add(loft([[-.64, .16, .2, 0], [-.55, .46 * HK, .35 * HK, -.01], [-.32, .63 * HK, .43 * HK, -.03], [-.06, .67 * HK, .45 * HK, -.03], [.2, .59 * HK, .4 * HK, -.01], [.4, .52 * HK, .36 * HK, 0]], 44, null, true, true), pants, pelvis);
  if (!home) { const belt = add(loft([[.3, .545, .375, 0], [.42, .52, .36, 0]], 44, null, false, false), PHY({ color: 0x15130f, roughness: .45, clearcoat: .4, side: DS }), pelvis);
    add(new RoundedBoxGeometry(.13, .11, .03, 2, .012), PHY({ color: 0xC9B37A, metalness: .9, roughness: .3 }), pelvis, [0, .36, .385]);
    for (const a of [.55, -.55, 1.9, -1.9, Math.PI]) add(new RoundedBoxGeometry(.045, .145, .02, 1, .008), pants, pelvis, [.54 * Math.sin(a), .36, .372 * Math.cos(a)], [0, a, 0]); }
  // ----- cổ, đầu, mặt, tóc -----
  const neck = add(latheY([[.16, 0], [.135, .12], [.128, .3], [.135, .45]], 20), skin);
  const head = new THREE.Group(); g.add(head);
  // đầu dạng lồng: trán tròn, gò má, hàm thon dần về cằm nhọn (mặt V-line)
  const HR = [[-.52, .035, .045, .135], [-.475, .105, .1, .115], [-.39, .195, .19, .08], [-.26, .285, .29, .04], [-.11, .35, .365, .015], [.05, .39, .41, 0], [.22, .4, .43, -.01], [.36, .36, .39, -.02], [.46, .27, .3, -.03], [.52, .12, .14, -.03]];
  const hz = (x, y) => { let k = 0; while (k < HR.length - 2 && HR[k + 1][0] < y) k++; const a = HR[k], b = HR[k + 1], t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1), rx = lerp(a[1], b[1], t); return lerp(a[3], b[3], t) + lerp(a[2], b[2], t) * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)); };
  add(loft(HR, 44, null, true, true), skin, head);
  const iris = PHY({ color: 0x3a2418, roughness: .25, clearcoat: 1 }), eyeW = PHY({ color: 0xFBF8F4, roughness: .35 }), lip = PHY({ color: 0xD0696F, roughness: .4, clearcoat: .3 });
  for (const s of [-1, 1]) {
    add(sph(.085, .45, 1, .75), skin, head, [s * .395, -.03, -.03]);   // tai
    const ex = s * .165, ey = .0, ez = hz(ex, ey);
    add(sph(.062, 1, .58, .3), eyeW, head, [ex, ey, ez - .004], [0, s * .3, 0]);
    add(sph(.034, 1, 1, .4), iris, head, [ex, ey, ez + .008], [0, s * .3, 0]);
    add(sph(.011), white, head, [ex + .012, ey + .012, ez + .022]);
    add(new THREE.TorusGeometry(.064, .009, 6, 14, Math.PI * .8), dark, head, [ex, ey - .012, ez + .008], [0, s * .3, Math.PI * .1]).scale.set(1, .62, 1);   // mí trên
    add(new THREE.TorusGeometry(.085, .011, 6, 14, Math.PI * .6), dark, head, [ex, ey + .075, hz(ex, .1) + .002], [0, s * .3, Math.PI * .2]).scale.set(1, .38, 1);   // lông mày
    const bl = add(new THREE.CircleGeometry(.07, 18), new THREE.MeshBasicMaterial({ color: 0xFF8FA0, transparent: true, opacity: .22, depthWrite: false }), head, [s * .24, -.15, hz(s * .24, -.15) + .006], [0, s * .6, 0]); bl.castShadow = false;
  }
  add(sph(.034, .8, 1.6, 1), PHY({ color: 0xEDBD9C, roughness: .6 }), head, [0, -.13, hz(0, -.13) + .004]);
  add(sph(.052, 1.25, .3, .45), lip, head, [0, -.268, hz(0, -.268) + .002]); add(sph(.046, 1.15, .36, .45), lip, head, [0, -.292, hz(0, -.292) + .001]);
  // tóc: mũ tóc + mái lệch + búi
  { // mũ tóc ôm theo đầu, đường chân tóc: mái lệch trước trán, vòng qua thái dương, sau tai xuống gáy
    const ring = y => { let k = 0; while (k < HR.length - 2 && HR[k + 1][0] < y) k++; const a = HR[k], b = HR[k + 1], t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1); return [lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)]; };
    const low = th => { const a = Math.abs(th); return a < 1.0 ? lerp(.2 + .09 * Math.sin(th * 1.6), .1, (a / 1.0) ** 2) : a < 1.35 ? lerp(.1, -.14, (a - 1) / .35) : a < 1.7 ? -.14 : lerp(-.14, -.26, Math.min(1, (a - 1.7) / .5)); };
    const sg = 56, rw = 16, pos = [], uv = [], idx = [];
    for (let r = 0; r <= rw; r++) for (let q = 0; q <= sg; q++) { const th = -Math.PI + q / sg * Math.PI * 2, v = r / rw, y = lerp(low(th), .52, v ** .85), [rx, rz, cz] = ring(y);
      const off = (.03 + .035 * clamp((y + .1) / .4, 0, 1)) * (v < .12 ? .25 + .75 * v / .12 : 1), bk = Math.cos(th) < 0 ? 1 + .1 * -Math.cos(th) : 1;
      pos.push((rx * 1.05 + off) * Math.sin(th), y + .05 * v, cz + (rz * 1.05 + off) * bk * Math.cos(th)); uv.push(q / sg * 2, v); }
    for (let r = 0; r < rw; r++) for (let q = 0; q < sg; q++) { const a = r * (sg + 1) + q, b = a + sg + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const c = pos.length / 3; pos.push(0, .62, -.03); uv.push(1, 1); for (let q = 0; q < sg; q++) { const a = rw * (sg + 1) + q; idx.push(c, a + 1, a); }
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); hg.setIndex(idx); hg.computeVertexNormals();
    hairM.side = DS; add(hg, hairM, head);
    if (home) { add(sph(.2, 1.1, .95, 1.1), hairM, head, [0, .6, -.16]); add(new THREE.TorusGeometry(.13, .045, 8, 20), PHY({ color: 0xF6E27A, roughness: .8 }), head, [0, .47, -.13], [Math.PI / 2 - .25, 0, 0]); }
    else { add(sph(.19, 1.15, 1, 1), hairM, head, [0, -.16, -.5]); add(new THREE.TorusGeometry(.1, .03, 8, 18), PHY({ color: 0x1b1b22, roughness: .6 }), head, [0, -.13, -.4], [.25, 0, 0]); } }
  const P = { torso, pelvis, neck, head };
  // ----- tay -----
  const aU = home ? [.2, .178] : [.19, .162], aL = home ? [.178, .14] : [.162, .118];
  const arms = [1, -1].map(side => ({   // side +1: bên trái của Sen
    side, sh: add(sph(aU[0], 1, 1, 1), topArm),
    up: add(tube(aU[0], aU[1], 1.25, { fold: .009, k: 4, ph: side, wr: [[.9, .016, .13, 6]] }), topArm), lo: add(tube(aL[0], aL[1], 1.1, { cap1: false, fold: .008, k: 3, ph: side * 2, wr: [[.1, .014, .12, 6], [.86, .014, .1, 7]] }), topArm),
    seam: add(new THREE.TorusGeometry(aU[0] + .012, .011, 6, 28), topArm),
    cuff: add(new THREE.CylinderGeometry(aL[1] + .012, home ? aL[1] + .004 : .112, home ? .07 : .17, 24, 1, true), home ? trim : top), wrist: add(latheY(limbGeo(.09, .094, true, true, .22), 16), skin),
    hand: (() => { const h = skinHandLab(skin, o.handS ?? 4.0, side > 0 ? -1 : 1); g.add(h); return h; })(),
  }));
  // ----- chân -----
  const lT = home ? [.33, .28] : [.32, .258], lS = home ? [.28, .268] : [.258, .238], crease = home ? 0 : .014;
  const legs = [1, -1].map(side => ({
    side, th: add(tube(lT[0], lT[1], LEG[0], { crease, fold: .008, k: 3, ph: side, wr: [[.15, .016, .1, 5], [.93, .013, .09, 6]] }), pants), sh: add(tube(lS[0], lS[1], LEG[1], { cap1: false, crease, fold: .007, k: 3, ph: side * 2, wr: [[.08, .012, .1, 6], [.9, .024, .1, 5]] }), pants),
    hemR: add(new THREE.CylinderGeometry(lS[1] + .012, lS[1] + .016, home ? .07 : .1, 24, 1, true), home ? trim : pants),
    ankle: add(latheY(limbGeo(.105, .095, true, true, .34), 16), skin),
    foot: add((() => { const ge = new THREE.SphereGeometry(1, 28, 18); ge.scale(.2, .14, .5); const p = ge.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < -.04) p.setY(i, -.04 - (p.getY(i) + .04) * .3); ge.computeVertexNormals(); return ge; })(), shoe),
    sole: add(new RoundedBoxGeometry(.4, .06, 1.04, 2, .025), PHY({ color: 0xEDE6DA, roughness: .8 })),
  }));
  const S = {
    group: g, arms, legs, parts: P,
    // tư thế: pelvis, h (hướng mặt), lean (cúi), hands [trái, phải] = {p, f (hướng ngón), n (pháp tuyến lòng bàn tay), curl, th}, feet [trái, phải] = {p, f}
    pose(Q) {
      const h = Q.h || 0, F = V(Math.sin(h), 0, Math.cos(h)), Sd = V(Math.cos(h), 0, -Math.sin(h)), pel = V(...Q.pelvis);
      const lean = Q.lean || 0, tw = Q.twist || 0, sp = UP.clone().multiplyScalar(Math.cos(lean)).addScaledVector(F, Math.sin(lean)).normalize();
      const chest = pel.clone().addScaledVector(sp, 2.2), sSide = Sd.clone().applyAxisAngle(sp, tw), tF = Sd.clone().cross(sp).normalize().applyAxisAngle(sp, tw);
      placeBasis(torso, pel, sp, tF);
      placeBasis(pelvis, pel, UP.clone().lerp(sp, .35).normalize(), F);
      const hd = Q.head || [0, 0], hdir = sp.clone().applyAxisAngle(Sd, -hd[0]).applyAxisAngle(UP, hd[1]);
      const neckB = chest.clone().addScaledVector(sp, .06).addScaledVector(tF, -.03), headC = neckB.clone().addScaledVector(hdir, .8);
      placeSeg(neck, neckB, neckB.clone().addScaledVector(hdir, .3)); placeBasis(head, headC, hdir, tF.clone().applyAxisAngle(UP, hd[1]));
      arms.forEach((A, i) => {
        const hq = Q.hands[i], shp = chest.clone().addScaledVector(sp, -.47).addScaledVector(sSide, A.side * .5);
        A.sh.position.copy(shp);
        const wr = V(...hq.p), pole = hq.pole ? V(...hq.pole) : Sd.clone().multiplyScalar(A.side * .5).addScaledVector(F, -.8).addScaledVector(UP, -.35);
        const { mid, end } = ik(shp, wr, 1.25, 1.1, pole);
        placeSeg(A.up, shp, mid, Sd); placeSeg(A.lo, mid, end, Sd);
        { const ud = mid.clone().sub(shp).normalize().lerp(sSide.clone().multiplyScalar(A.side), .55).normalize(); A.seam.position.copy(shp).addScaledVector(ud, .05); A.seam.quaternion.setFromUnitVectors(V(0, 0, 1), ud); }
        const ad = end.clone().sub(mid).normalize(), fd = V(...hq.f).normalize(); { const ang = ad.angleTo(fd), mx = hq.bend ?? .7; if (ang > mx) fd.lerp(ad, 1 - mx / ang).normalize(); }   // cổ tay không gập quá mức
        A.cuff.position.copy(end).addScaledVector(ad, -.1); A.cuff.quaternion.setFromUnitVectors(V(0, 1, 0), ad);
        placeBasis(A.hand, end.clone().addScaledVector(fd, .02), fd, V(...hq.n));
        A.wrist.position.copy(end).addScaledVector(ad, -.2); A.wrist.quaternion.setFromUnitVectors(V(0, 1, 0), ad);
        A.hand.shape([0, 1, 2, 3].map(k => clamp((hq.curl ?? .3) * (1 + k * .05), 0, 1.2)), hq.th ?? .3, .06);
        A.hand.visible = A.up.visible = A.lo.visible = A.cuff.visible = A.sh.visible = A.wrist.visible = A.seam.visible = hq.show !== false;
      });
      legs.forEach((L, i) => {
        const fq = Q.feet[i], hip = pel.clone().addScaledVector(Sd, L.side * .33).addScaledVector(UP, -.2), an = V(...fq.p), fd = fq.f ? V(...fq.f).normalize() : F;
        const { mid, end } = ik(hip, an.clone().addScaledVector(UP, .22), LEG[0], LEG[1], fq.pole ? V(...fq.pole) : F.clone().addScaledVector(UP, .2));
        placeSeg(L.th, hip, mid, Sd); placeSeg(L.sh, mid, end, Sd); placeSeg(L.ankle, end.clone().addScaledVector(UP, -.32), end.clone().addScaledVector(UP, .02));
        const sd = end.clone().sub(mid).normalize(); L.hemR.position.copy(end).addScaledVector(sd, -.04); L.hemR.quaternion.setFromUnitVectors(V(0, 1, 0), sd);
        const toe = fq.toe || 0, ax = fd.clone().cross(UP).normalize(), fdir = fd.clone().applyAxisAngle(ax, toe), up2 = UP.clone().applyAxisAngle(ax, toe);
        placeBasis(L.foot, an.clone().addScaledVector(fdir, .3).addScaledVector(up2, .08), up2, fdir);
        placeBasis(L.sole, an.clone().addScaledVector(fdir, .3).addScaledVector(up2, -.03), up2, fdir);
      });
    }
  };
  return S;
}
