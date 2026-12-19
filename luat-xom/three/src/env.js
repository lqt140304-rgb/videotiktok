import * as THREE from 'three';
import { cel, part, sphere, rbox, cyl } from './parts.js';

// Hẻm phố Việt: nhà màu pastel, ban công, bảng hiệu chữ đỏ, dây điện, cờ tam giác, đèn dây, ghế nhựa.
const PAL = ['#f2b95c', '#5fb7c9', '#e8806a', '#f0e3c4', '#8fb4e8', '#d9a0c0', '#b8d68a'];

function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

function facadeTexture(base, seed, signText, signBg) {
  const W = 512, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.05})`; g.fillRect(r() * W, r() * H, 30 + r() * 60, 4 + r() * 10); } // vết bẩn
  const floors = 5, fh = (H - 230) / floors;
  for (let f = 0; f < floors; f++) {
    const y = 20 + f * fh;
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, y + fh - 14, W, 14);                  // ban công
    g.fillStyle = 'rgba(30,25,35,.55)'; for (let k = 0; k < 24; k++) g.fillRect(8 + k * 21, y + fh - 52, 4, 38); // lan can
    g.fillRect(0, y + fh - 54, W, 5);
    for (let k = 0; k < 2; k++) {
      const x = 70 + k * 210;
      const lit = r() > 0.55;
      g.fillStyle = lit ? '#ffd98a' : ['#2f4d7a', '#3a6a8a', '#27405f'][Math.floor(r() * 3)];
      g.fillRect(x, y + 16, 120, fh - 80);
      g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x, y + 16, 120, 14);
      g.strokeStyle = '#2a1e26'; g.lineWidth = 6; g.strokeRect(x, y + 16, 120, fh - 80);
      g.beginPath(); g.moveTo(x + 60, y + 16); g.lineTo(x + 60, y + fh - 64); g.stroke();
      if (r() > 0.6) { g.fillStyle = ['#e5484d', '#4fa3e0', '#f2c14e'][Math.floor(r() * 3)]; g.fillRect(x + 8, y + 40, 40, 70); } // đồ phơi
    }
    if (r() > 0.5) { g.fillStyle = '#4b5563'; g.fillRect(430, y + fh - 130, 56, 44); g.fillStyle = '#9ca3af'; g.fillRect(436, y + fh - 124, 44, 32); } // máy lạnh
    if (r() > 0.5) { g.fillStyle = '#3f9d55'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(20 + k * 14, y + fh - 62 - r() * 12, 12, 0, 7); g.fill(); } } // cây
  }
  const gy = H - 200;                                                    // tầng trệt: cửa cuốn + bảng hiệu
  g.fillStyle = '#c9d3df'; g.fillRect(0, gy + 50, W, 150);
  for (let k = 0; k < 14; k++) { g.fillStyle = k % 2 ? '#aab7c6' : '#d4dde8'; g.fillRect(0, gy + 60 + k * 10, W, 6); }
  g.fillStyle = signBg; g.fillRect(24, gy - 4, W - 48, 64);
  g.fillStyle = '#fff'; g.font = '900 46px system-ui, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(signText, W / 2, gy + 30);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function makeAlley() {
  const root = new THREE.Group();
  const signs = [['CÀ PHÊ', '#d93a3a'], ['SỬA XE', '#2b6cb0'], ['TẠP HÓA', '#e05a2a'], ['BÁNH MÌ', '#c2352f'], ['GIẶT ỦI', '#2f855a'], ['PHỞ BÒ', '#b83280']];
  const L = 34;
  for (const side of [-1, 1]) {
    let z = 4;
    for (let i = 0; i < 7; i++) {
      const w = 3.6 + (i * 37 % 5) * 0.35, h = 9 + (i * 53 % 4) * 1.6;
      const [txt, bg] = signs[(i + (side > 0 ? 2 : 0)) % signs.length];
      const tex = facadeTexture(PAL[(i * 3 + (side > 0 ? 2 : 0)) % PAL.length], i * 13 + (side > 0 ? 7 : 1), txt, bg);
      const m = new THREE.Mesh(new THREE.BoxGeometry(5, h, w), [
        cel(0xcdb89a), cel(0xcdb89a), cel(0xe8dcc4), cel(0xe8dcc4), cel(0xffffff, { map: null }), cel(0xcdb89a)]);
      // mặt hướng vào hẻm dùng texture: tạo thêm một tấm phẳng
      m.position.set(side * (3.5 + 2.5), h / 2, z - w / 2);
      m.castShadow = true; m.receiveShadow = true; root.add(m);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshToonMaterial({ map: tex, gradientMap: m.material[0].gradientMap }));
      face.rotation.y = -side * Math.PI / 2; face.position.set(side * 3.49, h / 2, z - w / 2); face.receiveShadow = true; root.add(face);
      // mái hiên tầng trệt
      const aw = rbox(0.9, 0.1, w * 0.92, bg, [side * 3.05, 2.45, z - w / 2], { rot: [0, 0, side * 0.35] }, 0.03); root.add(aw);
      z -= w;
    }
  }
  // mặt đường
  const roadC = document.createElement('canvas'); roadC.width = 256; roadC.height = 1024;
  const rg = roadC.getContext('2d'); rg.fillStyle = '#5b5b6b'; rg.fillRect(0, 0, 256, 1024);
  for (let i = 0; i < 600; i++) { rg.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; rg.fillRect(Math.random() * 256, Math.random() * 1024, 8, 4); }
  rg.fillStyle = '#f2ede0'; for (let i = 0; i < 8; i++) rg.fillRect(122, i * 128 + 10, 12, 70);
  const rt = new THREE.CanvasTexture(roadC); rt.colorSpace = THREE.SRGBColorSpace; rt.wrapS = rt.wrapT = THREE.RepeatWrapping; rt.repeat.set(1, 2);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(7, L + 12), cel(0xffffff, { map: rt }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0, -L / 2 + 6); road.receiveShadow = true; root.add(road);
  for (const s of [-1, 1]) {                                          // vỉa hè
    const sw = rbox(1.0, 0.18, L + 12, 0xd8cdbb, [s * 3.5, 0.09, -L / 2 + 6], {}, 0.04); sw.castShadow = false; root.add(sw);
  }
  // ghế nhựa, bàn
  const stoolCols = [0xe5484d, 0x3b82d6, 0xf2c14e, 0x3fae6b];
  for (let i = 0; i < 12; i++) {
    const s = i % 2 ? 1 : -1, c = stoolCols[i % 4], z = 2.5 - i * 1.7, x = s * (2.7 + (i % 3) * 0.12);
    root.add(cyl(0.2, 0.17, 0.3, c, [x, 0.33, z], { outline: 0.03 }));
    root.add(cyl(0.22, 0.22, 0.04, c, [x, 0.5, z], { outline: 0.03 }));
  }
  // dây điện, cờ tam giác, đèn dây
  const wireMat = new THREE.LineBasicMaterial({ color: 0x1b1520 });
  const rand = rng(5);
  for (let i = 0; i < 16; i++) {
    const z = 3 - i * 2, y0 = 6 + rand() * 4, sag = 0.5 + rand() * 0.6, pts = [];
    for (let k = 0; k <= 16; k++) { const t = k / 16; pts.push(new THREE.Vector3(-3.2 + 6.4 * t, y0 - Math.sin(Math.PI * t) * sag, z - rand() * 0.1)); }
    root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
  }
  const flagCols = [0xe5484d, 0xf2c14e, 0x3fae6b, 0x3b82d6, 0xf08a1a];
  for (let row = 0; row < 3; row++) {
    const z = -1.5 - row * 7, y0 = 5.2 - row * 0.3, n = 18;
    const tri = new THREE.ConeGeometry(0.2, 0.42, 3);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n, x = -3.2 + 6.4 * t, y = y0 - Math.sin(Math.PI * t) * 0.7;
      const f = new THREE.Mesh(tri, new THREE.MeshBasicMaterial({ color: flagCols[k % 5] }));
      f.position.set(x, y - 0.2, z); f.rotation.set(0, Math.PI / 2, Math.PI); root.add(f);
    }
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff1b8 });
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n; const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), bulbMat);
      b.position.set(-3.2 + 6.4 * t, y0 - 0.9 - Math.sin(Math.PI * t) * 0.9, z + 0.4); root.add(b);
    }
  }
  return root;
}

// Trời xanh có mây
export function skyTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 1024);
  gr.addColorStop(0, '#2f7fe0'); gr.addColorStop(0.55, '#7fc0f5'); gr.addColorStop(1, '#fbe2bb');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 1024);
  const r = rng(11);
  for (let i = 0; i < 14; i++) {
    const x = r() * 512, y = 120 + r() * 520, s = 60 + r() * 90;
    for (let k = 0; k < 9; k++) {
      const cg = g.createRadialGradient(x + (k - 4) * s * 0.35, y + r() * 24, 2, x + (k - 4) * s * 0.35, y, s * 0.6);
      cg.addColorStop(0, 'rgba(255,255,255,.95)'); cg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = cg; g.fillRect(0, 0, 512, 1024);
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
