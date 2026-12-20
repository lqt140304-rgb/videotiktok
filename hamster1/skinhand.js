// Bàn tay người 5 ngón một lớp da liền (SDF + surface nets + skinning).
// Kỹ thuật lấy từ phiên Bé Cam tập 1 (meokechuyen/scene.js), vốn lấy từ bàn tay toon của dự án Phòng Lab.
import { THREE } from './common.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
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
export function skinHandLab(mat, s, ts) {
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
