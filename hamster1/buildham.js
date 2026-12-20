// node buildham.js -> build/ham.json : da liền khối (surface nets từ SDF) + trọng số xương (má có xương riêng để phồng)
import fs from 'fs'; import { H, hamBones } from './hamrig.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, len3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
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
const sdf = (X, y, z) => {
  const px = Math.abs(X);
  let d = smin(ell(px, y, z, H.body.c, H.body.r), ell(px, y, z, H.head.c, H.head.r), H.k);
  d = smin(d, ell(px, y, z, H.cheek.c, H.cheek.r), .12);
  d = smin(d, ell(px, y, z, H.muzzle.c, H.muzzle.r), .1);
  d = smin(d, ell(px, y, z, H.ear.c, H.ear.r), .06);
  d = smin(d, cap(px, y, z, H.fore.a, H.fore.b, H.fore.ra, H.fore.rb), .1); // chân trước liền thân, cùng cách với chân sau
  d = smin(d, cap(px, y, z, H.hind.a, H.hind.b, H.hind.ra, H.hind.rb), .1);
  d = smin(d, cap(px, y, z, H.tail.a, H.tail.b, H.tail.r, H.tail.r * .8), .06);
  return Math.max(d, -y); // đáy phẳng
};
const BONES = hamBones(), S = .022, MIN = [-1.0, -.05, -1.05], MAX = [1.0, 1.55, 1.2];
const nx = Math.ceil((MAX[0] - MIN[0]) / S) + 1, ny = Math.ceil((MAX[1] - MIN[1]) / S) + 1, nz = Math.ceil((MAX[2] - MIN[2]) / S) + 1;
const F = new Float32Array(nx * ny * nz), nid = (x, y, z) => x + nx * (y + ny * z);
for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) F[nid(x, y, z)] = sdf(MIN[0] + x * S, MIN[1] + y * S, MIN[2] + z * S);
const cx = nx - 1, cy = ny - 1, cz = nz - 1, cid = (x, y, z) => x + cx * (y + cy * z), CV = new Int32Array(cx * cy * cz).fill(-1), P = [];
const corner = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
for (let z = 0; z < cz; z++) for (let y = 0; y < cy; y++) for (let x = 0; x < cx; x++) {
  const v = corner.map(c => F[nid(x + c[0], y + c[1], z + c[2])]), neg = v.filter(a => a < 0).length; if (neg === 0 || neg === 8) continue;
  let sx = 0, sy = 0, sz = 0, n = 0;
  for (const [a, b] of edges) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); sx += corner[a][0] + (corner[b][0] - corner[a][0]) * t; sy += corner[a][1] + (corner[b][1] - corner[a][1]) * t; sz += corner[a][2] + (corner[b][2] - corner[a][2]) * t; n++; }
  CV[cid(x, y, z)] = P.length / 3; P.push(MIN[0] + (x + sx / n) * S, MIN[1] + (y + sy / n) * S, MIN[2] + (z + sz / n) * S);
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
for (let t = 0; t < I.length; t += 3) {
  const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
  const gx = uy * vz - uz * vy, gy = uz * vx - ux * vz, gz = ux * vy - uy * vx;
  if (gx * (N[a] + N[b] + N[c]) + gy * (N[a + 1] + N[b + 1] + N[c + 1]) + gz * (N[a + 2] + N[b + 2] + N[c + 2]) < 0) { const q = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = q; }
}
// trọng số xương: thân/đầu mềm, má/tai/tay/chân bám chặt vùng của nó
const idx = n => BONES.findIndex(b => b.n === n);
const SI = new Uint16Array(nV * 4), SW = new Float32Array(nV * 4);
for (let i = 0; i < nV; i++) {
  const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], ax = Math.abs(x), sd = x < 0 ? 'L' : 'R';
  const w = {};
  const head = ss(.05, .45, z - (.12 - (y - .7) * .3)) , body = 1 - head;
  w.body = body; w.head = head;
  const ch = ss(.34, .12, len3(ax - H.cheek.c[0] - .02, (y - H.cheek.c[1]) * 1.1, z - H.cheek.c[2] + .04)) * ss(.08, .2, ax);
  const er = ss(.2, .08, len3(ax - H.ear.c[0], y - H.ear.c[1], (z - H.ear.c[2]) * .7));
  const fo = ss(.17, .07, (() => { const a = H.fore.a, b = H.fore.b, bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = ax - a[0], py = y - a[1], pz = z - a[2], h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return len3(px - bx * h, py - by * h, pz - bz * h); })()) * ss(.5, .38, y);
  const hi = ss(.22, .1, (() => { const a = H.hind.a, b = H.hind.b, bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = ax - a[0], py = y - a[1], pz = z - a[2], h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return len3(px - bx * h, py - by * h, pz - bz * h); })()) * ss(.3, .15, y);
  // chỉ phần tay/chân thò ra khỏi thân mới đi theo xương tay/chân -> giơ tay không kéo da bụng/má xuyên qua
  const ell = (c, r) => { const px = (x - c[0]) / r[0], py = (y - c[1]) / r[1], pz = (z - c[2]) / r[2], k0 = Math.hypot(px, py, pz), k1 = Math.hypot(px / r[0], py / r[1], pz / r[2]); return k0 * (k0 - 1) / (k1 || 1); };
  const core = Math.min(ell(H.body.c, H.body.r), ell(H.head.c, H.head.r));
  const foO = fo * ss(-.05, .03, core), hiO = hi * ss(-.05, .03, core);
  const ta = ss(.16, .06, len3(x, y - .4, z + .88));
  const rest = 1 - Math.max(ch, er, foO, hiO, ta);
  const ws = [['body', w.body * rest], ['head', w.head * rest], ['cheek' + sd, ch], ['ear' + sd, er], ['f' + sd, foO], ['h' + sd, hiO], ['tail', ta]].filter(p => p[1] > 1e-4).sort((p, q) => q[1] - p[1]).slice(0, 4);
  let tot = ws.reduce((s, p) => s + p[1], 0) || 1;
  for (let k = 0; k < 4; k++) { SI[i * 4 + k] = ws[k] ? idx(ws[k][0]) : 0; SW[i * 4 + k] = ws[k] ? ws[k][1] / tot : 0; }
}
const r4 = a => Array.from(a, v => Math.round(v * 10000) / 10000);
fs.mkdirSync('build', { recursive: true });
fs.writeFileSync('build/ham.json', JSON.stringify({ pos: r4(P), nor: r4(N), idx: Array.from(I), si: Array.from(SI), sw: r4(SW) }));
console.log('ham verts', nV, 'tris', I.length / 3);
