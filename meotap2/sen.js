// Sen: chỉ thấy tay, chân, bóng. Bàn tay một lớp da liền (SDF + surface nets + skinning, lấy từ tập 1),
// thân là con rối dựng từ điểm khớp: tay/chân giải IK hai đốt, quần áo có texture len đan và vải dệt.
import { THREE, V, lerp, clamp } from './common.js';
import { RoundedBoxGeometry } from './node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js';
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

export function makeSen(scene, o = {}) {
  const g = new THREE.Group(); scene.add(g);
  const PHY = p => new THREE.MeshPhysicalMaterial(p);
  const knitT = T.knit(o.sweater ?? 0xB9A7D6, [10, 12]), knit = T.mat(knitT, { bump: 1.6, extra: { sheen: .6, sheenColor: new THREE.Color(0xffffff), sheenRoughness: .6 } });
  const knitArm = T.mat(T.knit(o.sweater ?? 0xB9A7D6, [6, 10]), { bump: 1.6, extra: { sheen: .6, sheenColor: new THREE.Color(0xffffff), sheenRoughness: .6 } });
  const pants = T.mat(T.weave(o.pants ?? 0x39465C, [4, 8], 90, (o.pants ?? 0x39465C) - 0x070707), { bump: 1.5 });
  const skin = PHY({ color: 0xF1C4A0, roughness: .62, sheen: 1, sheenColor: new THREE.Color(0xFFD2C0), sheenRoughness: .5 });
  const shoe = o.shoes ? PHY({ color: 0x1e1b1a, roughness: .3, clearcoat: .9, clearcoatRoughness: .15 }) : T.mat(T.weave(0xF2B6A0, [2, 2], 30, 0xEAA38C), { bump: 3 });
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  const P = {
    torso: add(latheY([[.0001, -.05], [.6, .02], [.6, .5], [.64, 1.2], [.7, 1.7], [.66, 2.0], [.45, 2.2], [.2, 2.3], [.0001, 2.31]].map(([r, y]) => [r, y / 2.2]), 36), knit),
    hem: add(new THREE.TorusGeometry(.6, .05, 10, 40), knit),
    pelvis: add(new THREE.SphereGeometry(1, 32, 20), pants),
    neck: add(latheY(limbGeo(.17, .16, false, false, .3), 16), skin), head: add(new THREE.SphereGeometry(.46, 28, 20), skin),
    hair: add(new THREE.SphereGeometry(.5, 28, 20, 0, Math.PI * 2, 0, Math.PI * .62), PHY({ color: 0x2a1d17, roughness: .7 })),
  };
  P.torso.scale.z = 1;
  const arms = [1, -1].map(side => ({   // side +1: bên trái của Sen
    side, sh: add(new THREE.SphereGeometry(.23, 20, 14), knitArm),
    up: add(latheY(limbGeo(.25, .2, true, true, 1.25), 24), knitArm), lo: add(latheY(limbGeo(.2, .16, true, false, 1.1), 24), knitArm),
    cuff: add(new THREE.TorusGeometry(.15, .045, 10, 28), knitArm),
    hand: (() => { const h = skinHandLab(skin, o.handS ?? 4.6, side > 0 ? -1 : 1); g.add(h); return h; })(),
  }));
  const legs = [1, -1].map(side => ({
    side, th: add(latheY(limbGeo(.36, .25, true, true, 1.75), 24), pants), sh: add(latheY(limbGeo(.25, .19, true, false, 1.72), 24), pants),
    hemR: add(latheY([[.2, 0], [.215, .1], [.2, .12]], 24), pants),
    ankle: add(latheY(limbGeo(.11, .1, true, true, .34), 16), o.shoes ? PHY({ color: 0x2b2b30, roughness: .9 }) : skin),
    foot: add((() => { const ge = new THREE.SphereGeometry(1, 28, 18); ge.scale(.2, .14, .52); const p = ge.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < -.04) p.setY(i, -.04 - (p.getY(i) + .04) * .3); ge.computeVertexNormals(); return ge; })(), shoe),
    sole: add(new RoundedBoxGeometry(.4, .06, 1.08, 2, .025), PHY({ color: o.shoes ? 0x111111 : 0xEDE6DA, roughness: .8 })),
  }));
  const S = {
    group: g, arms, legs, parts: P,
    // tư thế: pelvis, h (hướng mặt), lean (cúi), hands [trái, phải] = {p, f (hướng ngón), n (pháp tuyến lòng bàn tay), curl, th}, feet [trái, phải] = {p, f}
    pose(Q) {
      const h = Q.h || 0, F = V(Math.sin(h), 0, Math.cos(h)), Sd = V(Math.cos(h), 0, -Math.sin(h)), pel = V(...Q.pelvis);
      const lean = Q.lean || 0, tw = Q.twist || 0, sp = UP.clone().multiplyScalar(Math.cos(lean)).addScaledVector(F, Math.sin(lean)).normalize();
      const chest = pel.clone().addScaledVector(sp, 2.2), sSide = Sd.clone().applyAxisAngle(sp, tw);
      placeBasis(P.torso, pel.clone().addScaledVector(sp, -.05), sp, F.clone().applyAxisAngle(sp, tw)); P.torso.scale.set(1, 2.2, .66);
      P.hem.position.copy(pel).addScaledVector(sp, .02); P.hem.quaternion.setFromUnitVectors(V(0, 0, 1), sp); P.hem.scale.set(1, .66, 1);
      placeBasis(P.pelvis, pel.clone().addScaledVector(UP, -.1), UP, F); P.pelvis.scale.set(.7, .42, .55);
      const hd = Q.head || [0, 0], hdir = sp.clone().applyAxisAngle(Sd, -hd[0]).applyAxisAngle(UP, hd[1]);
      const neckB = chest.clone().addScaledVector(sp, .05), headC = neckB.clone().addScaledVector(hdir, .62);
      placeSeg(P.neck, neckB, neckB.clone().addScaledVector(hdir, .3)); placeBasis(P.head, headC, hdir, F); placeBasis(P.hair, headC.clone().addScaledVector(hdir, .03).addScaledVector(F, -.05), hdir, F);
      arms.forEach((A, i) => {
        const hq = Q.hands[i], shp = chest.clone().addScaledVector(sp, -.25).addScaledVector(sSide, A.side * .62);
        A.sh.position.copy(shp);
        const wr = V(...hq.p), pole = hq.pole ? V(...hq.pole) : Sd.clone().multiplyScalar(A.side * .6).addScaledVector(F, -.6).addScaledVector(UP, -.4);
        const { mid, end } = ik(shp, wr, 1.25, 1.1, pole);
        placeSeg(A.up, shp, mid, Sd); placeSeg(A.lo, mid, end, Sd);
        const fd = V(...hq.f).normalize();
        A.cuff.position.copy(end).addScaledVector(end.clone().sub(mid).normalize(), -.05); A.cuff.quaternion.setFromUnitVectors(V(0, 0, 1), end.clone().sub(mid).normalize());
        placeBasis(A.hand, end.clone().addScaledVector(fd, -.03), fd, V(...hq.n));
        A.hand.shape([0, 1, 2, 3].map(k => clamp((hq.curl ?? .3) * (1 + k * .05), 0, 1.2)), hq.th ?? .3, .06);
        A.hand.visible = A.up.visible = A.lo.visible = A.cuff.visible = A.sh.visible = hq.show !== false;
      });
      legs.forEach((L, i) => {
        const fq = Q.feet[i], hip = pel.clone().addScaledVector(Sd, L.side * .36).addScaledVector(UP, -.15), an = V(...fq.p), fd = fq.f ? V(...fq.f).normalize() : F;
        const { mid, end } = ik(hip, an.clone().addScaledVector(UP, .22), 1.75, 1.72, fq.pole ? V(...fq.pole) : F.clone().addScaledVector(UP, .2));
        placeSeg(L.th, hip, mid, Sd); placeSeg(L.sh, mid, end, Sd); placeSeg(L.ankle, end.clone().addScaledVector(UP, -.32), end.clone().addScaledVector(UP, .02));
        placeSeg(L.hemR, end.clone().addScaledVector(UP, -.06), end.clone().addScaledVector(UP, .06), Sd);
        const toe = fq.toe || 0, ax = fd.clone().cross(UP).normalize(), fdir = fd.clone().applyAxisAngle(ax, toe), up2 = UP.clone().applyAxisAngle(ax, toe);
        placeBasis(L.foot, an.clone().addScaledVector(fdir, .32).addScaledVector(up2, .08), up2, fdir);
        placeBasis(L.sole, an.clone().addScaledVector(fdir, .32).addScaledVector(up2, -.03), up2, fdir);
      });
    }
  };
  return S;
}
