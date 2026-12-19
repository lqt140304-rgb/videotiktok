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
  [[.3, 3.0, 1.0, 1.25, 0], [1.45, 3.3, .8, .8, 1]].forEach(([x, y, w, h, k], i) => {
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
  const motes = Array.from({ length: 30 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.035, 6, 5), new THREE.MeshBasicMaterial({ color: 0xFFF2CC, transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false })); decor.add(m); return m; });

  return {
    decor, win, rug, nest, box, shelf, plant, lamp, toys,
    update(t) {
      win.userData.curt.forEach((c, i) => { c.rotation.y = Math.sin(t * .6 + i) * .018; });
      plant.userData.leaves.forEach((l, i) => { l.rotation.z += Math.sin(t * .9 + i) * .0006; });
      lamp.rotation.z = Math.sin(t * .5) * .02;
      motes.forEach((m, i) => { const u = (t * .03 + hash(i)) % 1; m.position.set(lerp(-3.1, -.4, u) + Math.sin(t * .5 + i) * .5, lerp(3.0, .2, u) + Math.sin(t * .7 + i * 2) * .3, lerp(-5.3, -1.2, u) + Math.cos(t * .4 + i) * .4); m.scale.setScalar(.6 + hash(i + 7)); });
    }
  };
}
