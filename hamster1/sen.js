// SEN: cô chủ chibi tròn trịa, áo len hồng, quần ngủ kẻ caro, dép lê bông. Ghép từ khối bo tròn + texture vải.
import { THREE, lerp, clamp, sstep as ss } from './common.js';
import { skinHandLab } from './skinhand.js';
import { knit, fabric, hair, mat, cv, tex, speckle } from './tex.js';

const skinM = new THREE.MeshPhysicalMaterial({ color: 0xFFDCC6, roughness: .6, sheen: .4, sheenColor: new THREE.Color(0xFFB9A0) });
const [kc, kb] = knit('#F7B6C2'); const shirtM = mat(kc, kb, { rough: .95, bump: 1.2, physical: true, sheen: .8, sheenColor: 0xFFE4EA, sheenRoughness: .6 }, [3, 3]);
const [pc, pb] = fabric('#A9CBE0', 21, 5, 512, (g, w, h) => { g.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < w; i += 64) { g.fillRect(i, 0, 18, h); g.fillRect(0, i, w, 18); } g.fillStyle = 'rgba(90,130,170,.35)'; for (let i = 32; i < w; i += 64) { g.fillRect(i, 0, 6, h); g.fillRect(0, i, w, 6); } });
const pantsM = mat(pc, pb, { rough: .9, bump: .8, physical: true, sheen: .6, sheenColor: 0xE8F4FF }, [2, 2]);
const [hc, hb] = hair('#4B2E22'); const hairM = mat(hc, hb, { rough: .55, bump: 1.5, physical: true, sheen: 1, sheenColor: 0xA87A60, sheenRoughness: .35 }, [2, 1]);
const fluff = cv(256, 256, (g, w, h) => { g.fillStyle = '#FFF4EE'; g.fillRect(0, 0, w, h); speckle(g, w, h, 30000, .25, '230,190,190'); speckle(g, w, h, 20000, .3, '255,255,255'); });
const slipM = new THREE.MeshPhysicalMaterial({ map: tex(fluff, [2, 2]), bumpMap: tex(fluff, [2, 2], false), bumpScale: 3, roughness: 1, sheen: 1, sheenColor: new THREE.Color(0xFFD6E0), color: 0xFFE0E8 });
const eyeM = new THREE.MeshPhysicalMaterial({ color: 0x1d120e, roughness: .15, clearcoat: 1 });
const whiteM = new THREE.MeshBasicMaterial({ color: 0xffffff });
const lineM = new THREE.MeshStandardMaterial({ color: 0x4a2a20, roughness: .6 });
const mouthM = new THREE.MeshStandardMaterial({ color: 0x9a3a46, roughness: .5 });
const blushM = new THREE.MeshBasicMaterial({ color: 0xFF9AA8, transparent: true, opacity: .5, depthWrite: false });
const capsule = (r, l, m, seg = 16) => { const x = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 8, seg), m); x.castShadow = true; x.receiveShadow = true; return x; };
const sph = (r, m, ws = 28, hs = 20) => { const x = new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), m); x.castShadow = true; x.receiveShadow = true; return x; };
const G = () => new THREE.Group();

// thân áo: lathe bo tròn, gấu áo phồng
function torsoGeo() {
  const p = []; const N = 18;
  for (let i = 0; i <= N; i++) { const u = i / N, y = lerp(-.02, .42, u), r = .2 + .035 * Math.sin(u * Math.PI) - .06 * ss(.75, 1, u) + .02 * ss(.12, 0, u); p.push(new THREE.Vector2(Math.max(.02, r * (u > .97 ? .6 : 1)), y)); }
  const g = new THREE.LatheGeometry(p, 40); g.scale(1, 1, .78); return g;
}
export function makeSen() {
  const root = G(), hips = G(), torso = G(), neck = G(), head = G(); root.add(hips); hips.add(torso); torso.add(neck); neck.add(head);
  hips.position.y = .5; torso.position.y = .04; neck.position.y = .44; head.position.y = .2; head.scale.setScalar(1.15);
  const body = new THREE.Mesh(torsoGeo(), shirtM); body.castShadow = body.receiveShadow = true; torso.add(body);
  const waist = new THREE.Mesh(new THREE.TorusGeometry(.19, .035, 10, 32), shirtM); waist.rotation.x = Math.PI / 2; waist.scale.set(1, .8, 1); waist.position.y = .0; torso.add(waist);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(.085, .025, 10, 28), shirtM); collar.rotation.x = Math.PI / 2; collar.position.y = .42; torso.add(collar);
  const pelvis = sph(.19, pantsM); pelvis.scale.set(1.05, .7, .85); pelvis.position.y = -.02; hips.add(pelvis);
  neck.add(capsule(.05, .06, skinM));
  // đầu to tròn
  const skull = sph(.21, skinM, 40, 30); skull.scale.set(1, .96, .95); head.add(skull);
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(.228, 40, 30, 0, Math.PI * 2, 0, Math.PI * .62), hairM); hairBack.rotation.x = -.35; hairBack.position.set(0, .01, -.015); hairBack.castShadow = true; head.add(hairBack);
  const bobL = new THREE.Mesh(new THREE.SphereGeometry(.23, 32, 24, Math.PI * .1, Math.PI * .8, Math.PI * .3, Math.PI * .45), hairM); bobL.rotation.y = Math.PI * 1.0; bobL.position.set(0, -.02, -.01); head.add(bobL);
  for (let i = 0; i < 7; i++) { const a = (i - 3) * .23, bang = capsule(.045, .07, hairM, 10); bang.position.set(Math.sin(a) * .19, .1 - Math.abs(i - 3) * .008, Math.cos(a) * .17); bang.rotation.set(.55, 0, -a * .7); bang.scale.set(1, 1, .6); head.add(bang); }
  for (const s of [-1, 1]) { const side = capsule(.06, .13, hairM, 12); side.position.set(s * .2, -.04, .03); side.rotation.z = s * .12; side.scale.set(.7, 1, 1); head.add(side); }
  const bun = sph(.085, hairM); bun.position.set(0, .23, -.06); head.add(bun);
  const scrunchie = new THREE.Mesh(new THREE.TorusGeometry(.055, .022, 10, 24), mat(...fabric('#F28FA8', 31, 4, 128), { rough: .9 }, [2, 1])); scrunchie.position.set(0, .18, -.045); scrunchie.rotation.x = 1.3; head.add(scrunchie);
  // mặt
  const face = G(); face.position.set(0, -.02, .19); head.add(face);
  const eyes = [], lids = [], happy = [];
  for (const s of [-1, 1]) {
    const e = G(); e.position.set(s * .075, .0, .005); e.rotation.y = s * .3;
    const b = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), eyeM); b.scale.set(.028, .038, .012); e.add(b);
    const h1 = new THREE.Mesh(new THREE.SphereGeometry(.009, 8, 6), whiteM); h1.position.set(s * .008, .014, .012); e.add(h1);
    face.add(e); eyes.push(e);
    const lid = new THREE.Mesh(new THREE.CapsuleGeometry(.006, .045, 4, 8), lineM); lid.rotation.z = Math.PI / 2; lid.position.set(s * .075, -.005, .02); lid.visible = false; face.add(lid); lids.push(lid);
    const hp = new THREE.Mesh(new THREE.TorusGeometry(.024, .006, 6, 14, Math.PI), lineM); hp.position.set(s * .075, -.01, .02); hp.visible = false; face.add(hp); happy.push(hp);
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(.005, .03, 4, 8), lineM); brow.rotation.z = Math.PI / 2; brow.position.set(s * .075, .06, .0); brow.name = 'brow' + s; face.add(brow);
    const bl = new THREE.Mesh(new THREE.CircleGeometry(.032, 20), blushM); bl.position.set(s * .115, -.05, -.02); bl.rotation.y = s * .55; bl.scale.set(1.2, .7, 1); face.add(bl);
  }
  const darkC = []; for (const s of [-1, 1]) { const dc = new THREE.Mesh(new THREE.TorusGeometry(.024, .006, 6, 14, Math.PI * .8), new THREE.MeshBasicMaterial({ color: 0x9b7f9a, transparent: true, opacity: .55 })); dc.position.set(s * .075, -.022, .012); dc.rotation.z = Math.PI * 1.1; dc.visible = false; face.add(dc); darkC.push(dc); }
  const nose = sph(.009, skinM, 10, 8); nose.position.set(0, -.04, .02); face.add(nose);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(.022, .005, 6, 14, Math.PI), lineM); smile.rotation.z = Math.PI; smile.position.set(0, -.07, .0); face.add(smile);
  const mouthO = new THREE.Mesh(new THREE.SphereGeometry(.022, 14, 10), mouthM); mouthO.scale.set(1, 1.2, .4); mouthO.position.set(0, -.08, -.005); face.add(mouthO);
  const wavy = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-.03, -.01, .01, .03].map((x, i) => new THREE.Vector3(x, (i % 2 ? .006 : -.006), 0))), 16, .004, 6), lineM); wavy.position.set(0, -.075, .0); face.add(wavy);
  // tay: ống tay áo len phồng liền mạch (vai → khuỷu → cổ tay bo gấu), bàn tay mũm mĩm có ngón
  const lathe = (pts, m, seg = 28) => { const x = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)).reverse(), seg), m); x.castShadow = x.receiveShadow = true; return x; };
  const arms = {};
  for (const [k, s] of [['L', -1], ['R', 1]]) {
    const sh = G(); sh.position.set(s * .2, .37, 0); torso.add(sh);
    const puffS = sph(.072, shirtM); puffS.scale.set(1, 1, .95); sh.add(puffS);
    // bắp tay: thuôn dần từ vai xuống khuỷu
    sh.add(lathe([[.0, .0], [.064, -.01], [.066, -.06], [.06, -.13], [.052, -.19], [.0, -.21]], shirtM));
    const el = G(); el.position.y = -.2; sh.add(el);
    el.add(sph(.051, shirtM, 20, 14));                       // khuỷu tay tròn, che khe hở khi gập
    // cẳng tay: ống tay áo + gấu tay bo len (dính liền, không còn vòng nổi)
    el.add(lathe([[.0, .0], [.05, -.005], [.048, -.06], [.046, -.1], [.0, -.105]], shirtM));
    el.add(lathe([[.044, -.085], [.053, -.09], [.055, -.115], [.05, -.128], [.036, -.13]], shirtM));
    const wrist = capsule(.028, .02, skinM, 10); wrist.position.y = -.135; el.add(wrist);
    const hand = G(); hand.position.y = -.175; el.add(hand);
    // bàn tay da liền 5 ngón (ngón hướng xuống, lòng bàn tay quay vào thân, ngón cái ra trước)
    const lab = skinHandLab(skinM, .82, -s); const wrap = G(); wrap.add(lab); wrap.rotation.set(0, -s * Math.PI / 2, Math.PI); wrap.position.y = .03; wrap.scale.set(1.38, 1, 1.38); hand.add(wrap);
    arms[k] = { sh, el, hand, lab };
  }
  // chân: ống quần thuôn, đầu gối tròn, gấu quần loe nhẹ phủ cổ chân
  const legs = {};
  for (const [k, s] of [['L', -1], ['R', 1]]) {
    const hp = G(); hp.position.set(s * .1, -.02, 0); hips.add(hp);
    hp.add(sph(.092, pantsM, 24, 18));                        // khớp hông tròn
    hp.add(lathe([[.0, .0], [.092, -.01], [.09, -.08], [.082, -.17], [.075, -.245], [.0, -.26]], pantsM));
    const kn = G(); kn.position.y = -.24; hp.add(kn);
    const kneeB = sph(.069, pantsM, 22, 16); kneeB.rotation.z = Math.PI / 2; kn.add(kneeB);                        // đầu gối
    kn.add(lathe([[.0, .0], [.07, -.005], [.07, -.08], [.068, -.14], [.077, -.175], [.079, -.19], [.0, -.195]], pantsM));
    const ft = G(); ft.position.y = -.2; kn.add(ft);
    const ankle = capsule(.036, .02, skinM, 8); ankle.position.y = .025; ft.add(ankle);
    const slip = sph(.085, slipM); slip.scale.set(.85, .55, 1.35); slip.position.set(0, -.02, .05); ft.add(slip);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(.06, .028, 8, 18, Math.PI), slipM); strap.position.set(0, .0, .07); strap.rotation.set(0, Math.PI / 2, 0); strap.scale.set(1, 1, 1.1); ft.add(strap);
    legs[k] = { hp, kn, ft };
  }
  // đạo cụ
  const props = {};
  const bagM = mat(...fabric('#C98B5A', 41, 3, 256), { rough: .7, bump: .6 }, [2, 2]);
  props.bag = G(); { const bg = new THREE.Mesh(new THREE.BoxGeometry(.22, .2, .08, 2, 2, 2), bagM); bg.geometry = roundBox(.22, .2, .08, .03); bg.castShadow = true; props.bag.add(bg); const strap = new THREE.Mesh(new THREE.TorusGeometry(.2, .012, 6, 40, Math.PI * 1.1), bagM); strap.position.y = .12; strap.rotation.z = -.05; props.bag.add(strap); props.bag.position.set(.22, .02, .03); props.bag.rotation.set(0, 0, -.15); torso.add(props.bag); }
  props.phone = G(); { const ph = new THREE.Mesh(roundBox(.05, .1, .008, .008), new THREE.MeshPhysicalMaterial({ color: 0x8FB7E8, roughness: .3, clearcoat: 1 })); props.phone.add(ph); const scr = new THREE.Mesh(new THREE.PlaneGeometry(.042, .088), new THREE.MeshBasicMaterial({ color: 0xEAF6FF })); scr.position.z = .0045; props.phone.add(scr); props.phone.position.set(0, -.05, .03); props.phone.rotation.set(-.4, 0, 0); arms.R.hand.add(props.phone); props.phoneScreen = scr; }
  props.mug = G(); { const mg = new THREE.Mesh(new THREE.CylinderGeometry(.04, .036, .09, 24), new THREE.MeshPhysicalMaterial({ color: 0xFFF2D8, roughness: .3, clearcoat: .8 })); props.mug.add(mg); const hd = new THREE.Mesh(new THREE.TorusGeometry(.025, .007, 8, 16), mg.material); hd.position.x = .045; props.mug.add(hd); const cof = new THREE.Mesh(new THREE.CircleGeometry(.036, 20), new THREE.MeshStandardMaterial({ color: 0x5a3420, roughness: .2 })); cof.rotation.x = -Math.PI / 2; cof.position.y = .04; props.mug.add(cof); props.mug.position.set(0, -.06, .05); arms.L.hand.add(props.mug); }
  props.bandaid = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .03, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xE8B48A, roughness: .7, side: THREE.DoubleSide })); props.bandaid.position.set(0, -.055, 0); props.bandaid.scale.set(1, 1, .8); arms.L.hand.add(props.bandaid);
  props.seed = sph(.012, new THREE.MeshStandardMaterial({ color: 0x2b2420, roughness: .5 }), 10, 8); props.seed.scale.set(1, .6, 1.8); props.seed.position.set(0, -.06, .02); arms.R.hand.add(props.seed);
  props.note = new THREE.Mesh(new THREE.PlaneGeometry(.07, .07), new THREE.MeshStandardMaterial({ color: 0xFFE96B, roughness: .8, side: THREE.DoubleSide })); props.note.position.set(0, -.06, .05); arms.R.hand.add(props.note);
  props.tissue = sph(.03, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), 10, 8); props.tissue.scale.set(1, .8, 1.2); props.tissue.position.set(0, -.065, .02); arms.R.hand.add(props.tissue);
  props.carrier = G(); { const cm = new THREE.MeshPhysicalMaterial({ color: 0xF4A9B8, roughness: .5, clearcoat: .4 }); const c = new THREE.Mesh(roundBox(.26, .32, .2, .06), cm); c.castShadow = true; props.carrier.add(c); const bub = new THREE.Mesh(new THREE.SphereGeometry(.09, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xDDF2FF, roughness: .05, transparent: true, opacity: .4, clearcoat: 1 })); bub.rotation.x = Math.PI / 2; bub.position.set(0, .02, .1); props.carrier.add(bub); const hd = new THREE.Mesh(new THREE.TorusGeometry(.06, .012, 8, 20, Math.PI), cm); hd.position.y = .16; props.carrier.add(hd); props.carrier.position.set(0, -.2, .02); arms.L.hand.add(props.carrier); }
  Object.values(props).forEach(p => { if (p && p.isObject3D) p.visible = false; });
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const setArm = (a, p) => { a.sh.rotation.set(p[0] || 0, p[1] || 0, p[2] || 0); a.el.rotation.set(p[3] || 0, 0, 0); a.hand.rotation.set(p[4] || 0, 0, 0); };

  return {
    root, head, arms, legs, props, torso,
    // o: x z y h walk ph sit bend crouch look[yaw,pitch,roll] armL[] armR[] expr eye mouth props{}
    animate(t, o = {}) {
      const w = o.walk || 0, ph = o.ph ?? t * 7, sit = o.sit || 0, bend = o.bend || 0, crouch = o.crouch || 0, lie = o.lie || 0;
      root.position.set(o.x || 0, o.y || 0, o.z || 0); root.rotation.set(0, o.h || 0, 0); root.scale.setScalar(o.scale ?? 1);
      const bob = Math.abs(Math.sin(ph)) * .025 * w;
      hips.position.y = lerp(lerp(.5, .14, sit), .3, crouch * (1 - sit)) + bob;
      hips.rotation.set(-.08 * sit, 0, Math.sin(ph) * .04 * w);
      torso.rotation.set(bend * .7 + crouch * .2 + .06 * w + Math.sin(t * 1.4) * .015, Math.sin(ph) * .08 * w, 0);
      torso.scale.set(1, 1 + Math.sin(t * 2.2) * .008, 1);
      const lk = o.look || [0, 0, 0]; head.rotation.set(lk[1] - bend * .35, lk[0], lk[2]);
      // chân
      for (const [k, s] of [['L', -1], ['R', 1]]) {
        const L = legs[k], sw = Math.sin(ph + (k === 'L' ? 0 : Math.PI)) * w;
        const sitTh = -1.45, sitSplay = s * .55;
        L.hp.rotation.set(lerp(sw * .55 - crouch * 1.3, sitTh, sit), lerp(0, -s * .2, sit), lerp(0, sitSplay * .55, sit) * 1);
        L.kn.rotation.set(lerp(Math.max(0, -sw) * .9 + crouch * 2.1 + .05, 2.2, sit), 0, lerp(0, -s * .9, sit));
        L.ft.rotation.set(lerp(-crouch * .8, -.6, sit), 0, 0);
      }
      // tay: mặc định buông, đi thì vung
      const def = s => [Math.sin(ph + (s < 0 ? Math.PI : 0)) * .5 * w, 0, s * (.12 + .02 * Math.sin(t)), -.2 - .3 * w, 0];
      setArm(arms.L, o.armL || def(-1)); setArm(arms.R, o.armR || def(1));
      // ngón tay: thả lỏng hơi co; cầm đồ thì nắm lại
      const PP = o.props || {}, holdR = PP.phone || PP.seed || PP.note || PP.tissue, holdL = PP.mug || PP.carrier || PP.bandaid;
      for (const [k, hold] of [['L', holdL], ['R', holdR]]) { const c = hold ? .85 : (o['grip' + k] ?? .28); arms[k].lab.shape([c, c * 1.05, c * 1.1, c * 1.15].map(v => Math.min(1.2, v)), hold ? .6 : .25, .07 * (1 - Math.min(1, c))); }
      // mặt
      const ex = o.expr || 'smile', blink = ((t + .7) % 3.1) < .11, eo = o.eye ?? 1;
      const closed = o.eyesClosed || blink || eo < .2;
      eyes.forEach((e, i) => { e.visible = !closed && ex !== 'happy'; e.scale.set(1, eo * (ex === 'shock' ? 1.25 : 1), 1); lids[i].visible = closed && ex !== 'happy'; happy[i].visible = ex === 'happy'; });
      smile.visible = ex === 'smile' || ex === 'happy'; mouthO.visible = ex === 'open' || ex === 'shock' || ex === 'pain'; wavy.visible = ex === 'worried' || ex === 'sleepy';
      mouthO.scale.set(ex === 'pain' ? 1.3 : 1, ex === 'shock' ? 1.6 : (ex === 'pain' ? .7 : 1.1 + Math.sin(t * 18) * .25 * (o.talk || 0)), .4);
      face.children.forEach(c => { if (c.name.startsWith('brow')) { const s = c.name === 'brow1' ? 1 : -1; c.rotation.z = Math.PI / 2 + s * ({ worried: -.35, shock: -.2, pain: -.4, sleepy: -.25, angry: .4 }[ex] || 0); c.position.y = .06 + (ex === 'shock' ? .012 : 0); } });
      darkC.forEach(d => d.visible = !!o.tired);
      const P = o.props || {}; for (const k in props) if (props[k] && props[k].isObject3D) props[k].visible = !!P[k];
      root.updateMatrixWorld(true);
      if (o.ikL || o.ikR) { for (const [k, tg] of [['L', o.ikL], ['R', o.ikR]]) if (tg) ik(arms[k], tg, o['wrist' + k] || 0); root.updateMatrixWorld(true); }
    },
    handPos(k, out = new THREE.Vector3()) { return arms[k].hand.getWorldPosition(out); }
  };
}
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), DOWN = new THREE.Vector3(0, -1, 0), AX = new THREE.Vector3(1, 0, 0);
function ik(a, target, wrist) {
  const A = .2, Bl = .19, par = a.sh.parent; _v.copy(target); par.worldToLocal(_v); _v.sub(a.sh.position);
  const d = clamp(_v.length(), .05, A + Bl - .002), dir = _v.normalize();
  const bend = Math.PI - Math.acos(clamp((A * A + Bl * Bl - d * d) / (2 * A * Bl), -1, 1)), al = Math.acos(clamp((A * A + d * d - Bl * Bl) / (2 * A * d), -1, 1));
  _q.setFromUnitVectors(DOWN, dir); _q2.setFromAxisAngle(AX, al); a.sh.quaternion.copy(_q).multiply(_q2);
  a.el.rotation.set(-bend, 0, 0); a.hand.rotation.set(wrist, 0, 0);
}
export function roundBox(w, h, d, r, seg = 4) {
  const shape = new THREE.Shape(), x = -w / 2 + r, y = -h / 2 + r, W = w - 2 * r, Hh = h - 2 * r;
  shape.moveTo(x, y - r); shape.lineTo(x + W, y - r); shape.quadraticCurveTo(x + W + r, y - r, x + W + r, y); shape.lineTo(x + W + r, y + Hh); shape.quadraticCurveTo(x + W + r, y + Hh + r, x + W, y + Hh + r); shape.lineTo(x, y + Hh + r); shape.quadraticCurveTo(x - r, y + Hh + r, x - r, y + Hh); shape.lineTo(x - r, y); shape.quadraticCurveTo(x - r, y - r, x, y - r);
  const g = new THREE.ExtrudeGeometry(shape, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r * .98, bevelSegments: seg, curveSegments: seg * 2 }); g.translate(0, 0, -(d - 2 * r) / 2); g.computeVertexNormals();
  // uv theo hình chiếu để texture không méo
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); if (az >= ax && az >= ay) uv.setXY(i, p.getX(i) + .5, p.getY(i) + .5); else if (ax >= ay) uv.setXY(i, p.getZ(i) + .5, p.getY(i) + .5); else uv.setXY(i, p.getX(i) + .5, p.getZ(i) + .5); }
  return g;
}
