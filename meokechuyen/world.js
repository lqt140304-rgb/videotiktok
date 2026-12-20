import { THREE, lerp, clamp, hash, V, std, soft, canvasTex, noiseTex, sprite } from './common.js';

const rep = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };
const woodTex = () => canvasTex(1024, 1024, (g, w, h) => {
  const n = 8;
  for (let i = 0; i < n; i++) {
    const y = i * h / n; g.fillStyle = `hsl(${30 + hash(i) * 8},${40 + hash(i + 3) * 12}%,${66 + hash(i + 7) * 9}%)`; g.fillRect(0, y, w, h / n);
    for (let k = 0; k < 46; k++) {
      g.strokeStyle = `rgba(120,78,38,${.04 + .08 * hash(i * 50 + k)})`; g.lineWidth = .8 + hash(k + i) * 2.2; const yy = y + hash(i * 13 + k) * h / n;
      g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(w * .3, yy + hash(k) * 8 - 4, w * .6, yy + hash(k + 9) * 8 - 4, w, yy); g.stroke();
    }
    for (let k = 0; k < 3; k++) { const jx = hash(i * 7 + k) * w; g.fillStyle = 'rgba(80,50,25,.35)'; g.fillRect(jx, y, 3, h / n); }
    g.fillStyle = 'rgba(70,44,22,.4)'; g.fillRect(0, y, w, 2.5); g.fillStyle = 'rgba(255,240,210,.18)'; g.fillRect(0, y + 2.5, w, 2);
  }
});
const wallTex = () => canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#BFDCCB'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x, 0, 32, h); }
  for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) {
    const ox = (y / 64) % 2 ? 32 : 0; g.fillStyle = 'rgba(255,250,235,.55)';
    for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; g.beginPath(); g.arc(x + 16 + ox + Math.cos(a) * 5, y + 32 + Math.sin(a) * 5, 3.2, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(235,190,120,.9)'; g.beginPath(); g.arc(x + 16 + ox, y + 32, 3, 0, 7); g.fill();
  }
});
const rugTex = () => canvasTex(512, 512, (g, w, h) => {
  const cols = ['#F6E3CB', '#F2B8A8', '#F6E3CB', '#8DC3BC', '#F6E3CB', '#F2B8A8', '#F6E3CB'];
  for (let i = 0; i < cols.length; i++) { g.fillStyle = cols[i]; g.beginPath(); g.arc(w / 2, h / 2, w / 2 * (1 - i / cols.length), 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.setLineDash([10, 10]); for (let i = 1; i < cols.length; i += 2) { g.beginPath(); g.arc(w / 2, h / 2, w / 2 * (1 - i / cols.length) - 8, 0, 7); g.stroke(); }
  const nz = noiseTex; for (let k = 0; k < 2600; k++) { g.fillStyle = `rgba(120,80,40,${.04 + hash(k) * .05})`; g.fillRect(hash(k * 3) * w, hash(k * 5) * h, 2, 2); }
});
const skyTex = () => canvasTex(256, 256, (g, w, h) => {
  const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, '#8ED0F0'); r.addColorStop(1, '#DFF3FA'); g.fillStyle = r; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,.9)'; for (const [x, y, s] of [[60, 60, 1], [180, 40, .8], [140, 100, .7]]) { for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + k * 16 * s, y + (k % 2) * -6, 18 * s, 0, 7); g.fill(); } }
  g.fillStyle = '#8CCB8A'; g.beginPath(); g.moveTo(0, 200); g.quadraticCurveTo(80, 150, 160, 190); g.quadraticCurveTo(220, 170, 256, 195); g.lineTo(256, 256); g.lineTo(0, 256); g.fill();
  g.fillStyle = '#5FA86B'; for (const x of [40, 200]) { g.beginPath(); g.arc(x, 170, 30, 0, 7); g.fill(); g.fillStyle = '#6B4A2B'; g.fillRect(x - 4, 190, 8, 50); g.fillStyle = '#5FA86B'; }
});
const beamTex = () => canvasTex(64, 256, (g, w, h) => {
  const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, 'rgba(255,240,200,.9)'); r.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h);
  const s = g.createLinearGradient(0, 0, w, 0); s.addColorStop(0, 'rgba(0,0,0,1)'); s.addColorStop(.2, 'rgba(0,0,0,0)'); s.addColorStop(.8, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = s; g.fillRect(0, 0, w, h);
});
const patchTex = () => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = 'rgba(255,238,190,.9)'; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) g.fillRect(14 + i * 120, 14 + j * 120, 108, 108);
});
const frameArt = (kind) => canvasTex(128, 160, (g, w, h) => {
  g.fillStyle = '#FFF6E6'; g.fillRect(0, 0, w, h);
  if (kind == 0) { g.fillStyle = '#F6C177'; g.beginPath(); g.arc(64, 60, 28, 0, 7); g.fill(); g.fillStyle = '#8CCB8A'; g.beginPath(); g.moveTo(0, 130); g.quadraticCurveTo(60, 80, 128, 120); g.lineTo(128, 160); g.lineTo(0, 160); g.fill(); }
  else if (kind == 1) { g.fillStyle = '#E58F7B'; for (const [x, y, r] of [[64, 100, 22], [34, 62, 11], [58, 46, 11], [82, 46, 11], [96, 62, 11]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }
  else if (kind == 3) { g.fillStyle = '#DFF1EC'; g.fillRect(0, 0, w, h); g.fillStyle = '#5BBFA7'; g.beginPath(); g.moveTo(64, 18); g.lineTo(108, 34); g.lineTo(104, 84); g.quadraticCurveTo(100, 112, 64, 130); g.quadraticCurveTo(28, 112, 24, 84); g.lineTo(20, 34); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.fillRect(56, 46, 16, 52); g.fillRect(38, 64, 52, 16); g.fillStyle = '#E58F7B'; g.font = '800 16px sans-serif'; g.textAlign = 'center'; g.fillText('TIÊM PHÒNG', 64, 150); }
  else { g.fillStyle = '#8DC3BC'; g.fillRect(20, 30, 88, 100); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 80, 26, 0, 7); g.fill(); g.fillStyle = '#F4A24C'; g.beginPath(); g.arc(64, 82, 18, 0, 7); g.fill(); }
});

export function buildWorld(scene) {
  const decor = new THREE.Group(); scene.add(decor);
  const add = (o, parent = decor) => { parent.add(o); return o; };
  const shadowy = o => { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };

  // floor + wall
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(50, 36), new THREE.MeshStandardMaterial({ map: rep(woodTex(), 9, 7), roughness: .7 }));
  floor.rotation.x = -Math.PI / 2; floor.position.z = 4; floor.receiveShadow = true; add(floor);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(50, 22), new THREE.MeshStandardMaterial({ map: rep(wallTex(), 14, 6), roughness: 1 })); wall.position.set(0, 11, -5.8); wall.receiveShadow = true; add(wall);
  const wain = new THREE.Mesh(new THREE.BoxGeometry(50, 1.9, .14), soft(0xF6EBD6, .9)); wain.position.set(0, .95, -5.72); wain.receiveShadow = true; add(wain);
  for (let i = -12; i < 12; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.2, .05), soft(0xEDE0C6, .9)); p.position.set(i * 2.1, 1.05, -5.64); add(p); }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(50, .14, .24), soft(0xFFF8EA, .8)); rail.position.set(0, 1.95, -5.66); add(rail);
  const base = new THREE.Mesh(new THREE.BoxGeometry(50, .32, .2), soft(0xFFF8EA, .8)); base.position.set(0, .16, -5.64); add(base);

  // window with curtains
  const win = new THREE.Group(); {
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(5, 4), new THREE.MeshBasicMaterial({ map: skyTex() })); sky.position.z = -.03; win.add(sky);
    const fm = soft(0xFBF3E4, .7);
    for (const [w, h, x, y] of [[5.5, .28, 0, 2.14], [5.5, .28, 0, -2.14], [.28, 4.5, 2.64, 0], [.28, 4.5, -2.64, 0], [.14, 4, 0, 0], [5, .14, 0, 0]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, .3), fm); f.position.set(x, y, .05); win.add(f); }
    const sill = new THREE.Mesh(new THREE.BoxGeometry(6.2, .22, .75), fm); sill.position.set(0, -2.38, .3); win.add(sill);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 8, 10), soft(0x7a4b25, .5)); rod.rotation.z = Math.PI / 2; rod.position.set(0, 2.75, .6); win.add(rod);
    win.userData.curt = [];
    for (const s of [-1, 1]) {
      const geo = new THREE.PlaneGeometry(1.7, 5.4, 28, 1); const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin(x * 7.5) * .16 + (s * x) * 0); }
      geo.computeVertexNormals();
      const c = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xE9A78F, roughness: .95, side: THREE.DoubleSide })); c.position.set(s * 3.2, .15, .62); c.castShadow = true; win.add(c); win.userData.curt.push(c);
      const tie = new THREE.Mesh(new THREE.TorusGeometry(.5, .06, 8, 20), soft(0xF5E3B8, .7)); tie.position.set(s * 3.2, -.6, .7); tie.rotation.y = Math.PI / 2 * 0; win.add(tie);
    }
    win.position.set(-3.1, 3.05, -5.7); win.scale.setScalar(.52); decor.add(win);
  }
  // sunbeams
  const beamM = new THREE.MeshBasicMaterial({ map: beamTex(), transparent: true, opacity: .24, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const beams = new THREE.Group(); {
    const a = V(-3.1, 3.0, -5.3), b = V(-.4, .04, -1.2), d = b.clone().sub(a), len = d.length();
    for (const rz of [0, Math.PI / 2]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, len), beamM); m.position.copy(a).add(b).multiplyScalar(.5);
      m.quaternion.setFromUnitVectors(V(0, -1, 0), d.clone().normalize()); const q = new THREE.Quaternion().setFromAxisAngle(d.clone().normalize(), rz); m.quaternion.premultiply(q); beams.add(m);
    }
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.8), new THREE.MeshBasicMaterial({ map: patchTex(), transparent: true, opacity: .22, blending: THREE.AdditiveBlending, depthWrite: false }));
    patch.rotation.x = -Math.PI / 2; patch.rotation.z = .35; patch.position.set(-.8, .03, -1.6); beams.add(patch); decor.add(beams);
  }
  // bookshelf
  const shelf = new THREE.Group(); {
    const wood = soft(0xC9935C, .7); const W = 2.3, Hh = 4.7;
    for (const s of [-1, 1]) { const side = new THREE.Mesh(new THREE.BoxGeometry(.12, Hh, .62), wood); side.position.set(s * W / 2, Hh / 2, 0); shelf.add(side); }
    for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(W, .12, .62), wood); b.position.y = i * 1.14 + .06; shelf.add(b); }
    const back = new THREE.Mesh(new THREE.BoxGeometry(W, Hh, .05), soft(0xB07B47, .9)); back.position.set(0, Hh / 2, -.28); shelf.add(back);
    const cols = [0xE58F7B, 0x8DC3BC, 0xF2C46D, 0x9D8CC8, 0x7FB77E, 0xD96C6C, 0xFFF1D6, 0x5B8FB9];
    for (let s = 0; s < 4; s++) {
      let x = -W / 2 + .2; const y0 = s * 1.14 + .12; let i = 0;
      while (x < W / 2 - .45) {
        const bw = .1 + hash(s * 31 + i) * .12, bh = .55 + hash(s * 17 + i * 3) * .35; const bk = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, .38), soft(cols[Math.floor(hash(s * 7 + i * 5) * cols.length)], .8));
        const lean = (s == 1 && i == 4) ? .25 : 0; bk.position.set(x + bw / 2, y0 + bh / 2, 0); bk.rotation.z = -lean; shelf.add(bk); x += bw + .01; i++;
      }
      if (s == 0) { const pot = new THREE.Mesh(new THREE.CylinderGeometry(.18, .13, .28, 16), soft(0xC9714A)); pot.position.set(.78, y0 + .14, 0); shelf.add(pot); for (let k = 0; k < 6; k++) { const l = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 8), soft(0x6FAE72)); l.scale.set(.5, 1.5, .3); l.position.set(.78 + Math.sin(k) * .1, y0 + .45, Math.cos(k) * .05); l.rotation.z = Math.sin(k * 2) * .6; shelf.add(l); } }
      if (s == 2) { const fig = new THREE.Mesh(new THREE.SphereGeometry(.2, 14, 12), soft(0xF4A24C, .7)); fig.position.set(.7, y0 + .2, 0); shelf.add(fig); for (const e of [-1, 1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(.07, .14, 8), soft(0xF4A24C, .7)); ear.position.set(.7 + e * .1, y0 + .38, 0); shelf.add(ear); } }
    }
    shelf.position.set(3.55, 0, -5.4); shadowy(shelf); decor.add(shelf);
  }
  // wall frames
  [[.95, 3.05, 1.0, 1.25, 3], [2.05, 3.4, .8, .8, 1]].forEach(([x, y, w, h, k], i) => {
    const fr = new THREE.Group(); const f = new THREE.Mesh(new THREE.BoxGeometry(w + .16, h + .16, .1), soft(i ? 0x7a4b25 : 0xF3E2C0, .6)); fr.add(f);
    const art = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: frameArt(k) })); art.position.z = .06; fr.add(art); fr.position.set(x, y, -5.7); decor.add(fr);
  });
  // pendant lamp
  const lamp = new THREE.Group(); {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, 3.4, 6), soft(0x333333)); cord.position.y = 1.7; lamp.add(cord);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(.8, .7, 28, 1, true), new THREE.MeshStandardMaterial({ color: 0xFFE3B0, roughness: .8, side: THREE.DoubleSide, emissive: 0xFFC770, emissiveIntensity: .35 })); lamp.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 12), new THREE.MeshBasicMaterial({ color: 0xFFF4D0 })); bulb.position.y = -.2; lamp.add(bulb);
    const glow = sprite((g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(255,230,160,.85)'); r.addColorStop(1, 'rgba(255,230,160,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }, 256, 256, 3); glow.position.y = -.2; lamp.add(glow);
    lamp.position.set(.6, 6.6, -3.2); decor.add(lamp);
  }
  // big plant
  const plant = new THREE.Group(); {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(.55, .4, .8, 24), soft(0xC9714A)); pot.position.y = .4; plant.add(pot);
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .06, 20), soft(0x4a3322)); soil.position.y = .8; plant.add(soil);
    for (let i = 0; i < 14; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(.34, 14, 10), soft(i % 3 ? 0x5FA86B : 0x7BC47F, .7)); l.scale.set(.42, 1.9, .14); const a = i * 2.4; l.position.set(Math.sin(a) * .35, 1.7 + hash(i) * .5, Math.cos(a) * .25); l.rotation.set(Math.cos(a) * .35, 0, -Math.sin(a) * .5); plant.add(l); }
    plant.position.set(1.7, 0, -4.4); shadowy(plant); decor.add(plant); plant.userData.leaves = plant.children.slice(2);
  }
  // rug, nest, box
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, .03, 72), new THREE.MeshStandardMaterial({ map: rugTex(), roughness: 1 })); rug.position.set(0, .016, .4); rug.receiveShadow = true;
  const nest = new THREE.Group(); {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.5, .38, 20, 64), new THREE.MeshStandardMaterial({ color: 0xF8DFC2, roughness: 1, bumpMap: noiseTex(128, 3, 8), bumpScale: 2 })); ring.rotation.x = Math.PI / 2; ring.position.y = .38;
    const cush = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, .3, 56), new THREE.MeshStandardMaterial({ color: 0xF6C9B5, roughness: 1, bumpMap: noiseTex(128, 9, 10), bumpScale: 2 })); cush.position.y = .16;
    for (let i = 0; i < 24; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(.04, .02, .3), soft(0xE5A98F, 1)); const a = i / 24 * 6.283; st.position.set(Math.cos(a) * 2.5, .76, Math.sin(a) * 2.5); st.rotation.y = -a; nest.add(st); }
    nest.add(ring, cush); shadowy(nest);
  }
  const box = new THREE.Group(); {
    const m = new THREE.MeshStandardMaterial({ color: 0xC99A62, roughness: 1, bumpMap: noiseTex(128, 5, 6), bumpScale: 2 });
    const parts = [[4.4, .15, 4, 0, .08, 0], [4.4, 1.6, .15, 0, .8, -2], [.15, 1.6, 4, -2.2, .8, 0], [.15, 1.6, 4, 2.2, .8, 0], [4.4, .9, .15, 0, .45, 2]];
    parts.forEach(([w, h, d, x, y, z]) => { const p = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); p.position.set(x, y, z); p.castShadow = p.receiveShadow = true; box.add(p); });
    const tape = new THREE.Mesh(new THREE.BoxGeometry(1, .02, 3.9), soft(0xE6D3A8, .6)); tape.position.set(0, .17, 0); box.add(tape);
  }
  scene.add(rug, nest, box);
  // props on the floor
  const toys = new THREE.Group(); {
    const yarn = new THREE.Group(); const ym = soft(0xE5574F, .9); const ball = new THREE.Mesh(new THREE.SphereGeometry(.45, 24, 18), ym); yarn.add(ball);
    for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(.455, .025, 6, 32), soft(0xC9413A, .9)); t.rotation.set(i * .8, i * .5, i * .3); yarn.add(t); }
    yarn.position.set(-3.1, .45, 2.2); yarn.userData.base = yarn.position.clone(); toys.add(yarn); toys.userData.yarn = yarn;
    const curve = new THREE.CatmullRomCurve3([V(-2.7, .04, 2.0), V(-2.0, .04, 1.4), V(-1.6, .04, 2.0), V(-.9, .04, 2.8), V(-.6, .04, 2.2)]); const th = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, .035, 6), ym); toys.add(th);
    const fb = new THREE.Mesh(new THREE.CylinderGeometry(.55, .45, .22, 24), soft(0xE4F0F5, .4)); fb.position.set(3.1, .11, 2.0); toys.add(fb);
    const fs = new THREE.Mesh(new THREE.CylinderGeometry(.46, .46, .06, 24), soft(0xA8D8F0, .2)); fs.position.set(3.1, .22, 2.0); toys.add(fs);
    const fb2 = new THREE.Mesh(new THREE.CylinderGeometry(.55, .45, .22, 24), soft(0xF2B8A8, .4)); fb2.position.set(4.0, .11, 1.2); toys.add(fb2);
    for (let i = 0; i < 18; i++) { const k = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), soft(0xB5763C, .8)); const a = hash(i) * 6.28, r = hash(i + 4) * .36; k.position.set(4.0 + Math.cos(a) * r, .26, 1.2 + Math.sin(a) * r); toys.add(k); }
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, 2.4, 20), soft(0xD9B882, 1)); post.position.set(-5.0, 1.3, -2.5); toys.add(post);
    const pb = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, .15, 24), soft(0xE9E0C9, 1)); pb.position.set(-5.0, .08, -2.5); toys.add(pb); const pt = new THREE.Mesh(new THREE.CylinderGeometry(.7, .7, .15, 24), soft(0xE9E0C9, 1)); pt.position.set(-5.0, 2.55, -2.5); toys.add(pt);
    shadowy(toys); decor.add(toys);
  }
  // dust motes
  const motes = Array.from({ length: 30 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.035, 6, 5), new THREE.MeshBasicMaterial({ color: 0xFFF2CC, transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false })); return m; });   // bỏ hạt bụi tròn lơ lửng (người dùng không thích)


  // ================= bối cảnh chi tiết thêm =================
  const mk = (geo, mat, x = 0, y = 0, z = 0, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); (parent || decor).add(m); return m; };
  const glowTex = canvasTex(128, 128, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(255,240,190,1)'); r.addColorStop(1, 'rgba(255,240,190,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  // đèn dây nhấp nháy
  const fairy = []; {
    const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push(V(lerp(-4.6, 4.6, u), 6.55 - Math.sin(u * Math.PI) * .55 + Math.sin(u * 18) * .03, -5.55)); }
    const curve = new THREE.CatmullRomCurve3(pts); mk(new THREE.TubeGeometry(curve, 80, .012, 5), soft(0x3a3a3a, .8));
    const cols = [0xFFD27A, 0xFF9FB0, 0xA8E0C8, 0xFFE9A8, 0x9FC8FF];
    for (let i = 0; i < 26; i++) {
      const p = curve.getPoint((i + .5) / 26), c = cols[i % cols.length];
      const bulb = mk(new THREE.SphereGeometry(.075, 12, 10), new THREE.MeshBasicMaterial({ color: c }), p.x, p.y - .09, p.z);
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); gl.scale.set(.55, .55, 1); gl.position.copy(bulb.position); decor.add(gl); fairy.push([bulb, gl, i]);
    }
  }
  // đồng hồ mèo (đuôi lắc làm con lắc)
  const clock = new THREE.Group(); let clockTail, hourH, minH; {
    const face = mk(new THREE.CylinderGeometry(.5, .5, .1, 36), soft(0xFFF8EA, .5), 0, 0, 0, clock); face.rotation.x = Math.PI / 2;
    const rim = mk(new THREE.TorusGeometry(.5, .045, 10, 36), soft(0xF4A24C, .6), 0, 0, .04, clock);
    for (const s of [-1, 1]) { const e = mk(new THREE.ConeGeometry(.2, .35, 4), soft(0xF4A24C, .6), s * .32, .55, 0, clock); e.rotation.z = -s * .3; const e2 = mk(new THREE.ConeGeometry(.1, .2, 4), soft(0xF7A8B8, .6), s * .32, .53, .03, clock); e2.rotation.z = -s * .3; }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; mk(new THREE.SphereGeometry(i % 3 ? .02 : .035, 6, 5), soft(0x6b4a2b, .6), Math.sin(a) * .4, Math.cos(a) * .4, .07, clock); }
    for (const s of [-1, 1]) { mk(new THREE.SphereGeometry(.05, 10, 8), soft(0x1c1411, .3), s * .17, .12, .075, clock); }
    mk(new THREE.SphereGeometry(.04, 10, 8), soft(0xF28FA0, .4), 0, .02, .08, clock);
    hourH = mk(new THREE.BoxGeometry(.04, .22, .02), soft(0x3a2a1a, .5), 0, 0, .09, clock); hourH.geometry.translate(0, .1, 0);
    minH = mk(new THREE.BoxGeometry(.03, .32, .02), soft(0x3a2a1a, .5), 0, 0, .1, clock); minH.geometry.translate(0, .14, 0);
    clockTail = new THREE.Group(); clockTail.position.set(0, -.5, -.02); clock.add(clockTail);
    mk(new THREE.CylinderGeometry(.015, .015, .7, 6), soft(0x6b4a2b, .6), 0, -.35, 0, clockTail); mk(new THREE.SphereGeometry(.14, 14, 10), soft(0xF4A24C, .6), 0, -.72, 0, clockTail);
    clock.position.set(-.6, 3.4, -5.62); decor.add(clock);
  }
  // cây leo trèo cho mèo
  const tree = new THREE.Group(); {
    const sisal = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#D9B882'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,80,40,.5)'; g.lineWidth = 2; for (let y = 0; y < h; y += 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 3); g.stroke(); } }); sisal.wrapS = sisal.wrapT = THREE.RepeatWrapping; sisal.repeat.set(1, 6);
    const post = (x, z, h) => { const p = mk(new THREE.CylinderGeometry(.2, .2, h, 20), new THREE.MeshStandardMaterial({ map: sisal, roughness: 1 }), x, h / 2, z, tree); return p; };
    mk(new THREE.BoxGeometry(2.2, .22, 1.8), soft(0xEADFC8, 1), 0, .11, 0, tree); post(-.5, -.2, 4.4); post(.6, .2, 2.4);
    const plat = (x, y, z, w, c) => mk(new THREE.BoxGeometry(w, .2, w * .85), soft(c, 1), x, y, z, tree);
    plat(-.5, 4.4, -.2, 1.6, 0xF2B8A8); plat(.8, 2.4, .2, 1.4, 0x8DC3BC); plat(-.9, 3.2, .5, 1.1, 0xF6E3CB);
    const house = new THREE.Group(); mk(new THREE.BoxGeometry(1.2, 1.0, 1.1), soft(0xF3E2C0, 1), 0, .5, 0, house); mk(new THREE.ConeGeometry(.95, .6, 4), soft(0xE58F7B, 1), 0, 1.3, 0, house).rotation.y = Math.PI / 4;
    mk(new THREE.CircleGeometry(.3, 20), soft(0x3a2a1a, 1), 0, .4, .56, house); house.position.set(.6, 0, .2); house.scale.setScalar(.9); tree.add(house);
    mk(new THREE.CylinderGeometry(.03, .03, .9, 6), soft(0x555555), -.6, 3.9, .5, tree); mk(new THREE.SphereGeometry(.14, 12, 10), soft(0xFFD27A, .5), -.6, 3.4, .5, tree);
    tree.position.set(-4.3, 0, -3.6); shadowy(tree); decor.add(tree);
  }
  // lồng vận chuyển mèo
  const carrier = new THREE.Group(); {
    const body = mk(new THREE.BoxGeometry(2.0, 1.2, 1.3), soft(0x9CCBE8, .5), 0, .65, 0, carrier);
    mk(new THREE.BoxGeometry(2.05, .1, 1.35), soft(0x6FA6CC, .5), 0, 1.28, 0, carrier);
    mk(new THREE.TorusGeometry(.35, .05, 8, 20, Math.PI), soft(0x35556e, .5), 0, 1.32, 0, carrier);
    const door = new THREE.Group(); door.position.set(0, .65, .67); carrier.add(door); mk(new THREE.BoxGeometry(1.7, 1.0, .04), new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: .6 }), 0, 0, -.02, door);
    for (let i = -5; i <= 5; i++) mk(new THREE.CylinderGeometry(.018, .018, .95, 6), soft(0xDDE6EE, .4), i * .15, 0, .02, door);
    const stripe = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 36, 12, 0, 7); g.fill(); for (const [x, y] of [[14, 20], [26, 10], [38, 10], [50, 20]]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } });
    mk(new THREE.PlaneGeometry(.5, .5), new THREE.MeshBasicMaterial({ map: stripe, transparent: true }), 1.01, .7, 0, carrier).rotation.y = Math.PI / 2;
    carrier.position.set(3.4, 0, -1.2); carrier.rotation.y = -.35; shadowy(carrier); decor.add(carrier);
  }
  // góc bác sĩ: ghế đẩu + khay + lọ vắc-xin + ống nghe + bông + băng dán
  const vet = new THREE.Group(); {
    mk(new THREE.CylinderGeometry(.55, .5, .12, 24), soft(0xD9A066, .7), 0, .95, 0, vet);
    for (const [x, z] of [[-.35, -.25], [.35, -.25], [0, .38]]) mk(new THREE.CylinderGeometry(.05, .04, .95, 8), soft(0xB07B47, .7), x, .47, z, vet);
    const tray = mk(new THREE.CylinderGeometry(.46, .44, .05, 24), soft(0xF7F7F7, .4), 0, 1.04, 0, vet);
    for (let i = 0; i < 3; i++) { const x = -.22 + i * .2; mk(new THREE.CylinderGeometry(.06, .06, .22, 14), new THREE.MeshPhysicalMaterial({ color: 0xE8F6FF, transparent: true, opacity: .55, roughness: .1 }), x, 1.17, .08, vet); mk(new THREE.CylinderGeometry(.045, .045, .12, 12), new THREE.MeshStandardMaterial({ color: 0xFFA23A, emissive: 0xFF8A00, emissiveIntensity: .45 }), x, 1.13, .08, vet); mk(new THREE.CylinderGeometry(.062, .062, .05, 14), soft(i == 1 ? 0xE5484D : 0x4C9AD9, .4), x, 1.3, .08, vet); }
    for (let i = 0; i < 5; i++) mk(new THREE.SphereGeometry(.055, 10, 8), soft(0xFFFFFF, 1), .1 + (i % 3) * .07, 1.09, -.2 + Math.floor(i / 3) * .08, vet);
    const bandA = canvasTex(64, 32, (g, w, h) => { g.fillStyle = '#F2C6A8'; g.fillRect(0, 0, w, h); g.fillStyle = '#E58F7B'; g.beginPath(); g.arc(32, 18, 6, 0, 7); g.fill(); for (const x of [22, 30, 38, 46]) { g.beginPath(); g.arc(x - 6, 8, 3, 0, 7); g.fill(); } });
    mk(new THREE.BoxGeometry(.3, .012, .14), new THREE.MeshStandardMaterial({ map: bandA, roughness: .8 }), -.15, 1.07, -.2, vet);
    const st = mk(new THREE.TorusGeometry(.14, .012, 6, 24), soft(0x2b2f36, .5), -.05, 1.08, .28, vet); st.rotation.x = Math.PI / 2; mk(new THREE.SphereGeometry(.05, 10, 8), soft(0xC0C6CC, .3), .12, 1.09, .28, vet);
    vet.position.set(2.5, 0, -1.4); vet.scale.setScalar(1.1); shadowy(vet); decor.add(vet);
  }
  // đồ chơi trên thảm (gần máy quay)
  const toys2 = new THREE.Group(); {
    const mouse = new THREE.Group(); mk(new THREE.SphereGeometry(.28, 16, 12), soft(0xB4BCC6, .8), 0, .2, 0, mouse).scale.set(1, .75, 1.4);
    for (const s of [-1, 1]) { mk(new THREE.SphereGeometry(.1, 10, 8), soft(0xF7A8B8, .8), s * .13, .38, .1, mouse); mk(new THREE.SphereGeometry(.028, 8, 6), soft(0x1c1411, .3), s * .1, .26, .36, mouse); }
    mk(new THREE.SphereGeometry(.03, 8, 6), soft(0xF28FA0, .4), 0, .22, .4, mouse); mk(new THREE.TorusGeometry(.25, .012, 6, 20, 3.8), soft(0xF7A8B8, .8), -.1, .03, -.3, mouse).rotation.x = Math.PI / 2;
    mouse.position.set(-3.3, 0, 2.8); mouse.rotation.y = .6; toys2.add(mouse);
    const ball = mk(new THREE.SphereGeometry(.26, 18, 14), soft(0xFFD27A, .5), 3.3, .26, 3.0, toys2); for (let i = 0; i < 3; i++) { const t = mk(new THREE.TorusGeometry(.262, .02, 6, 24), soft(i % 2 ? 0xE5484D : 0x4C9AD9, .5), 3.3, .26, 3.0, toys2); t.rotation.set(i * 1.1, i * .7, 0); }
    mk(new THREE.SphereGeometry(.07, 10, 8), soft(0xE6C34A, .25), 3.3, .52, 3.0, toys2);
    const fish = new THREE.Group(); mk(new THREE.SphereGeometry(.3, 16, 12), soft(0xF4A24C, .8), 0, .16, 0, fish).scale.set(1.5, .6, .7); const tl = mk(new THREE.ConeGeometry(.2, .3, 3), soft(0xE58F7B, .8), -.55, .16, 0, fish); tl.rotation.z = Math.PI / 2;
    mk(new THREE.SphereGeometry(.035, 8, 6), soft(0x1c1411, .3), .3, .22, .17, fish); fish.position.set(2.6, 0, 3.9); fish.rotation.y = -.5; toys2.add(fish);
    const wand = new THREE.Group(); mk(new THREE.CylinderGeometry(.03, .03, 1.6, 8), soft(0x8a5a30, .6), 0, 0, 0, wand).rotation.z = Math.PI / 2; for (let i = 0; i < 5; i++) { const f = mk(new THREE.SphereGeometry(.12, 8, 6), soft([0xF7A8B8, 0x8DC3BC, 0xFFD27A][i % 3], .8), .85 + i * .05, .02, (i - 2) * .1, wand); f.scale.set(1.4, .25, .45); }
    wand.position.set(-3.0, .05, 3.9); wand.rotation.y = .3; toys2.add(wand);
    const tun = mk(new THREE.TorusGeometry(.6, .32, 12, 28, Math.PI), new THREE.MeshStandardMaterial({ color: 0x8DC3BC, roughness: 1, bumpMap: noiseTex(64, 4, 6), bumpScale: 2 }), 4.4, 0, 1.8, toys2); tun.rotation.set(0, .5, 0);
    shadowy(toys2); decor.add(toys2);
  }
  // cây treo dây leo
  const hang = []; for (const [x, y] of [[2.55, 5.85], [-4.2, 5.9]]) {
    const g = new THREE.Group(); mk(new THREE.CylinderGeometry(.01, .01, .8, 4), soft(0x6b4a2b, .8), 0, .4, 0, g); mk(new THREE.CylinderGeometry(.22, .16, .3, 16), soft(0xE9D4B8, .8), 0, -.1, 0, g);
    for (let k = 0; k < 4; k++) { const vine = new THREE.Group(); vine.position.set((k - 1.5) * .08, -.2, 0); for (let i = 0; i < 6; i++) { const lf = mk(new THREE.SphereGeometry(.1, 10, 8), soft(i % 2 ? 0x5FA86B : 0x7BC47F, .7), 0, -i * .22 - .1, Math.sin(i + k) * .04, vine); lf.scale.set(1, .6, .35); lf.rotation.z = Math.sin(i * 2 + k) * .6; } g.add(vine); g.userData.v = (g.userData.v || []).concat(vine); }
    g.position.set(x, y, -5.55); decor.add(g); hang.push(g);
  }
  // dấu chân mèo trên sàn
  for (let i = 0; i < 8; i++) { const p = new THREE.Group(); mk(new THREE.CircleGeometry(.09, 12), new THREE.MeshBasicMaterial({ color: 0xB89A72, transparent: true, opacity: .55 }), 0, 0, 0, p); for (let k = 0; k < 3; k++) mk(new THREE.CircleGeometry(.04, 8), new THREE.MeshBasicMaterial({ color: 0xB89A72, transparent: true, opacity: .55 }), (k - 1) * .09, .12, 0, p); p.rotation.x = -Math.PI / 2; p.rotation.z = (i % 2 ? .15 : -.15); p.position.set(-2.8 + i * .22 + (i % 2) * .22, .03, 5.2 - i * .45); decor.add(p); }
  // xương rồng + bát cá trên bệ cửa sổ
  { const cp = new THREE.Group(); mk(new THREE.CylinderGeometry(.25, .2, .3, 14), soft(0xE58F7B, .7), 0, .15, 0, cp); mk(new THREE.CapsuleGeometry(.14, .35, 6, 12), soft(0x5FA86B, .7), 0, .5, 0, cp); mk(new THREE.CapsuleGeometry(.07, .2, 6, 10), soft(0x5FA86B, .7), .2, .55, 0, cp); cp.position.set(-1.5, -2.2, .4); win.add(cp);
    const fb = mk(new THREE.SphereGeometry(.38, 20, 16), new THREE.MeshPhysicalMaterial({ color: 0xBFE8FF, transparent: true, opacity: .4, roughness: .05 }), 1.5, -1.95, .4, win); const gf = mk(new THREE.SphereGeometry(.07, 10, 8), soft(0xFF8A3A, .5), 1.5, -1.95, .4, win); gf.scale.set(1.6, 1, .8); win.userData.fish = gf; }
  const warm = new THREE.PointLight(0xFFD9A0, 9, 14, 1.6); warm.position.set(.6, 5.6, -2.4); decor.add(warm);

  return {
    decor, win, rug, nest, box, shelf, plant, lamp, toys, vet, carrier, tree,
    update(t) {
      win.userData.curt.forEach((c, i) => { c.rotation.y = Math.sin(t * .6 + i) * .018; });
      plant.userData.leaves.forEach((l, i) => { l.rotation.z += Math.sin(t * .9 + i) * .0006; });
      lamp.rotation.z = Math.sin(t * .5) * .02;
      fairy.forEach(([bu, gl, i]) => { const k = .6 + .4 * Math.sin(t * 2.2 + i * 1.3); gl.material.opacity = .5 + .5 * k; gl.scale.setScalar(.45 + .2 * k); });
      clockTail.rotation.z = Math.sin(t * 2.6) * .35; hourH.rotation.z = -t * .002; minH.rotation.z = -t * .04;
      hang.forEach((g, i) => g.userData.v.forEach((v, k) => { v.rotation.z = Math.sin(t * .9 + i + k) * .06; v.rotation.x = Math.sin(t * .7 + k) * .05; }));
      win.userData.fish.position.x = 1.5 + Math.sin(t * 1.4) * .15; win.userData.fish.rotation.y = Math.cos(t * 1.4) > 0 ? 0 : Math.PI;
      motes.forEach((m, i) => { const u = (t * .03 + hash(i)) % 1; m.position.set(lerp(-3.1, -.4, u) + Math.sin(t * .5 + i) * .5, lerp(3.0, .2, u) + Math.sin(t * .7 + i * 2) * .3, lerp(-5.3, -1.2, u) + Math.cos(t * .4 + i) * .4); m.scale.setScalar(.6 + hash(i + 7)); });
    }
  };
}
