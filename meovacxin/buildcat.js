// node buildcat.js -> build/cat_kitten.json, build/cat_mama.json : một tấm da liền khối (surface nets từ hàm khoảng cách) + trọng số xương
import fs from 'fs'; import { VARIANTS, bonesFor } from './rig.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, len3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
const smin = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k, 0, 1); return lerp(b, a, h) - k * h * (1 - h); };
function cap(px, py, pz, a, b, ra, rb) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], ax = px - a[0], ay = py - a[1], az = pz - a[2];
  const h = clamp((ax * bx + ay * by + az * bz) / (bx * bx + by * by + bz * bz), 0, 1);
  return len3(ax - bx * h, ay - by * h, az - bz * h) - lerp(ra, rb, h);
}
function ell(px, py, pz, c, r) {
  const x = px - c[0], y = py - c[1], z = pz - c[2], k0 = len3(x / r[0], y / r[1], z / r[2]), k1 = len3(x / (r[0] * r[0]), y / (r[1] * r[1]), z / (r[2] * r[2]));
  return k1 < 1e-9 ? -Math.min(...r) : k0 * (k0 - 1) / k1;
}
const makeSdf = S => (X, y, z) => {
  const px = Math.abs(X);
  let d = smin(ell(px, y, z, S.body.c, S.body.r), ell(px, y, z, S.head.c, S.head.r), S.k);
  const ez = (z - S.ear.b[2]) * 1.15; d = smin(d, cap(px, y, ez, [S.ear.b[0], S.ear.b[1], 0], [S.ear.t[0], S.ear.t[1], (S.ear.t[2] - S.ear.b[2]) * 1.15], S.ear.ra, S.ear.rb) / 1.1, .1);
  d = smin(d, cap(px, y, z, S.fore.a, S.fore.b, S.fore.ra, S.fore.rb), .12);
  d = smin(d, cap(px, y, z, S.hind.a, S.hind.b, S.hind.ra, S.hind.rb), .12);
  d = smin(d, cap(px, y, z, S.tail[0], S.tail[1], S.tailR[0], S.tailR[1]), .1);
  d = smin(d, cap(px, y, z, S.tail[1], S.tail[2], S.tailR[1], S.tailR[2]), .1);
  return d;
};
function build(name) {
  const S = VARIANTS[name], sdf = makeSdf(S), BONES = bonesFor(name), H = .03;
  const MIN = [-1.15, -.04, -2.0], MAX = [1.15, 2.4, 1.6];
  const nx = Math.ceil((MAX[0] - MIN[0]) / H) + 1, ny = Math.ceil((MAX[1] - MIN[1]) / H) + 1, nz = Math.ceil((MAX[2] - MIN[2]) / H) + 1;
  const F = new Float32Array(nx * ny * nz), nid = (x, y, z) => x + nx * (y + ny * z);
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) F[nid(x, y, z)] = sdf(MIN[0] + x * H, MIN[1] + y * H, MIN[2] + z * H);
  const cx = nx - 1, cy = ny - 1, cz = nz - 1, cid = (x, y, z) => x + cx * (y + cy * z), CV = new Int32Array(cx * cy * cz).fill(-1), P = [];
  const corner = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let z = 0; z < cz; z++) for (let y = 0; y < cy; y++) for (let x = 0; x < cx; x++) {
    const v = corner.map(c => F[nid(x + c[0], y + c[1], z + c[2])]), neg = v.filter(a => a < 0).length; if (neg === 0 || neg === 8) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of edges) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); sx += corner[a][0] + (corner[b][0] - corner[a][0]) * t; sy += corner[a][1] + (corner[b][1] - corner[a][1]) * t; sz += corner[a][2] + (corner[b][2] - corner[a][2]) * t; n++; }
    CV[cid(x, y, z)] = P.length / 3; P.push(MIN[0] + (x + sx / n) * H, MIN[1] + (y + sy / n) * H, MIN[2] + (z + sz / n) * H);
  }
  const I = [], quad = (a, b, c, d) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; I.push(a, b, c, a, c, d); };
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const f0 = F[nid(x, y, z)] < 0;
    if (f0 !== (F[nid(x + 1, y, z)] < 0)) quad(CV[cid(x, y - 1, z - 1)], CV[cid(x, y, z - 1)], CV[cid(x, y, z)], CV[cid(x, y - 1, z)]);
    if (f0 !== (F[nid(x, y + 1, z)] < 0)) quad(CV[cid(x - 1, y, z - 1)], CV[cid(x, y, z - 1)], CV[cid(x, y, z)], CV[cid(x - 1, y, z)]);
    if (f0 !== (F[nid(x, y, z + 1)] < 0)) quad(CV[cid(x - 1, y - 1, z)], CV[cid(x, y - 1, z)], CV[cid(x, y, z)], CV[cid(x - 1, y, z)]);
  }
  const grad = (x, y, z, e = .01) => [sdf(x + e, y, z) - sdf(x - e, y, z), sdf(x, y + e, z) - sdf(x, y - e, z), sdf(x, y, z + e) - sdf(x, y, z - e)];
  const nV = P.length / 3, N = new Float32Array(nV * 3);
  for (let i = 0; i < nV; i++) {
    let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    for (let it = 0; it < 3; it++) { const d = sdf(x, y, z), g = grad(x, y, z), gl = len3(...g) + 1e-9, s = d * .02 / gl; x -= g[0] / gl * s; y -= g[1] / gl * s; z -= g[2] / gl * s; }
    P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; const g = grad(x, y, z, .02), gl = len3(...g) + 1e-9; N[i * 3] = g[0] / gl; N[i * 3 + 1] = g[1] / gl; N[i * 3 + 2] = g[2] / gl;
  }
  let bad = 0;
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const gx = uy * vz - uz * vy, gy = uz * vx - ux * vz, gz = ux * vy - uy * vx;
    if (gx * (N[a] + N[b] + N[c]) + gy * (N[a + 1] + N[b + 1] + N[c + 1]) + gz * (N[a + 2] + N[b + 2] + N[c + 2]) < 0) { const q = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = q; bad++; }
  }
  const SI = new Uint16Array(nV * 4), SW = new Float32Array(nV * 4);
  const segd = (px, py, pz, a, b) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], ax = px - a[0], ay = py - a[1], az = pz - a[2], h = clamp((ax * bx + ay * by + az * bz) / (bx * bx + by * by + bz * bz), 0, 1); return len3(ax - bx * h, ay - by * h, az - bz * h); };
  for (let i = 0; i < nV; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    const de = BONES.map((b, k) => [Math.max(0, segd(x, y, z, b.j, b.e) - b.r), k]).sort((p, q) => p[0] - q[0]), d0 = de[0][0]; let tot = 0; const w = [];
    for (let k = 0; k < 4; k++) { const wv = Math.exp(-(de[k][0] - d0) / .07); w.push(wv); tot += wv; }
    for (let k = 0; k < 4; k++) { SI[i * 4 + k] = de[k][1]; SW[i * 4 + k] = w[k] / tot; }
  }
  const r4 = a => Array.from(a, v => Math.round(v * 10000) / 10000);
  fs.mkdirSync('build', { recursive: true });
  fs.writeFileSync(`build/cat_${name}.json`, JSON.stringify({ pos: r4(P), nor: r4(N), idx: Array.from(I), si: Array.from(SI), sw: r4(SW) }));
  console.log(name, 'verts', nV, 'tris', I.length / 3, 'flipped', bad);
}
for (const n of Object.keys(VARIANTS)) build(n);
