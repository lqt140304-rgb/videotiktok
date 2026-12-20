// Ánh sáng theo giờ: hoàng hôn, trưa, đêm trăng, sáng sớm, chạng vạng, tối đèn vàng.
import { THREE, lerp } from './common.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
export function makeLights(scene, renderer, W) {
  const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture; scene.environment = env;
  const hemi = new THREE.HemisphereLight(0xfff1dd, 0x8a6a50, 1); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe2b8, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .01; sun.shadow.radius = 3; scene.add(sun); scene.add(sun.target);
  const fill = new THREE.DirectionalLight(0xffffff, .5); scene.add(fill); scene.add(fill.target);
  const P = {
    dusk: { sky: 'sunset', sun: [0xFFB070, 4.2], sunDir: [-.25, .32, -1], hemi: [0xFFD8B8, 0x5A3A2A, .42], pend: 5, lamp: 3.5, fill: .25, env: .3, exp: .95, bg: 0x2a1a14 },
    day: { sky: 'day', sun: [0xFFF1D8, 6.5], sunDir: [.15, .55, -1], hemi: [0xEAF4FF, 0x9A7A5A, .7], pend: 0, lamp: 0, fill: .3, env: .45, exp: 1.0, bg: 0xbad7ee },
    night: { sky: 'night', sun: [0x8FA8F0, 2.2], sunDir: [.2, .55, -1], hemi: [0x2A3A6A, 0x10101A, .3], pend: 0, lamp: 0, fill: .1, env: .1, exp: 1.0, bg: 0x0b1330, fillC: 0x7a8ad0 },
    morning: { sky: 'morning', sun: [0xFFE8D0, 3.2], sunDir: [-.4, .5, -1], hemi: [0xF2F0FF, 0x8A7A6A, .65], pend: 0, lamp: 0, fill: .3, env: .4, exp: 1.0, bg: 0xdde8f2 },
    sunset: { sky: 'dusk', sun: [0xFF9A5A, 4.0], sunDir: [-.35, .22, -1], hemi: [0xE8C2E0, 0x5A3A4A, .4], pend: 0, lamp: 2.5, fill: .2, env: .3, exp: 1.05, bg: 0x2a1a24 },
    evening: { sky: 'evening', sun: [0x8090D0, .5], sunDir: [.2, .5, -1], hemi: [0xFFD6A8, 0x4A3020, .3], pend: 7, lamp: 4.5, fill: .2, env: .25, exp: 1.05, bg: 0x1a1020, fillC: 0xFFD0A0 },
  };
  let cur = null;
  return {
    sun, hemi, fill, presets: P,
    // focus: điểm cần bóng đổ nét; rad: bán kính vùng bóng
    set(name, focus = new THREE.Vector3(0, .5, -1.5), rad = 3, camPos = null, blend = null) {
      const p = P[name]; cur = name;
      sun.color.set(p.sun[0]); sun.intensity = p.sun[1];
      const d = new THREE.Vector3(...p.sunDir).normalize();
      sun.target.position.copy(focus); sun.position.copy(focus).addScaledVector(d, -1 * -8).setY(focus.y + d.y * 8); sun.position.set(focus.x - d.x * 8 * -1, focus.y + d.y * 8, focus.z + d.z * 8);
      const c = sun.shadow.camera; c.left = -rad; c.right = rad; c.top = rad; c.bottom = -rad; c.near = .5; c.far = 20; c.updateProjectionMatrix();
      hemi.color.set(p.hemi[0]); hemi.groundColor.set(p.hemi[1]); hemi.intensity = p.hemi[2];
      W.pendant.light.intensity = p.pend; W.pendant.bulb.material.emissiveIntensity = p.pend ? 2 : 0;
      W.floorLamp.light.intensity = p.lamp; W.floorLamp.shade.material.emissiveIntensity = p.lamp ? .9 : 0;
      W.bedLamp.intensity = 0;
      fill.intensity = p.fill; fill.color.set(p.fillC || 0xffffff);
      if (camPos) { fill.position.copy(camPos).add(new THREE.Vector3(0, 1, 0)); fill.target.position.copy(focus); }
      renderer.toneMappingExposure = p.exp; scene.environmentIntensity = p.env; W.sky.material.map = W.skyTex[p.sky]; W.sky.material.needsUpdate = true;
      return p;
    },
    get cur() { return cur; }
  };
}
