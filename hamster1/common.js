import * as THREE from 'three';
export { THREE };
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = t => t * t * (3 - 2 * t);
export const sstep = (a, b, x) => ease(clamp((x - a) / (b - a)));
export const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .85, ...o });
export const soft = (c, r = .6) => std(c, { roughness: r });
export const FONT = '800 {S}px "Be Vietnam Pro","Nunito","DejaVu Sans",sans-serif';

export function noiseTex(size, seed, rep) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), d = g.createImageData(size, size); let s = seed;
  for (let i = 0; i < size * size; i++) { s = (s * 1664525 + 1013904223) >>> 0; const v = (s / 4294967296) * 255; d.data.set([v, v, v, 255], i * 4); }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); return t;
}
export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function sprite(draw, w = 256, h = 256, sc = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(w, h, draw), transparent: true, depthTest: false }));
  s.scale.set(sc * w / h, sc, 1); s.renderOrder = 10; return s;
}
export const sclamp = (x) => Math.min(1, Math.max(0, x));
// số ngẫu nhiên có hạt giống (để mọi khung hình giống nhau)
export function rng(seed = 1) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
