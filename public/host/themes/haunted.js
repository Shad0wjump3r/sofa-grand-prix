import * as THREE from '/vendor/three/three.module.js';
import { Shapes, matte, texture } from '../shapes.js';
import { mountains, pineTree, random, scatterByArea, tuft, tuftMaterial } from '../scenery.js';
import { blades, blotches, kerbTexture, roadTexture, smooth, speckle, waterTexture } from '../textures.js';
import { along, basin, drifting, gates, hsl, lake, landmarks, lit, orb, over, skyWith } from './kit.js';

const HAZE = '#4a4280';
const grass = new THREE.Color('#3f6a58'); const dark = new THREE.Color('#2a4a4e'); const soil = new THREE.Color('#5a4a5e'); const pale = new THREE.Color('#7a9a7a');
const GLOW = ['#ff7a10', '#ffe060'];

function crooked(seed) { // a bare tree with a face in it
  const s = new Shapes(); const r = random(seed); const c = ['#2a2030', '#6a5468'];
  let x = 0; let y = 0;
  for (let i = 0; i < 5; i++) { const lean = (r() - 0.5) * 0.7; s.add(new THREE.CylinderGeometry(0.62 - i * 0.1, 0.78 - i * 0.1, 1.9, 8).translate(0, 0.9, 0), c, x, y, 0, 0, 0, lean); x -= Math.sin(lean) * 1.75; y += Math.cos(lean) * 1.7; }
  for (let i = 0; i < 9; i++) { const l = 1.6 + r() * 2.4; const a = i * 0.9; const at = 3 + r() * (y - 3); s.add(new THREE.CylinderGeometry(0.05, 0.17, l, 5).translate(0, l / 2, 0).rotateZ(0.6 + r() * 0.7).rotateY(a), c, x * (at / y), at, 0); s.add(new THREE.CylinderGeometry(0.03, 0.08, l * 0.6, 4).translate(0, l * 0.3, 0).rotateZ(0.1 + r() * 0.5).rotateY(a), c, x * (at / y) - Math.sin(0.95) * l * 0.6 * Math.cos(a), at + l * 0.5, Math.sin(0.95) * l * 0.6 * Math.sin(a)); }
  return s.geometry();
}
function grave(kind) {
  const s = new Shapes(); const c = ['#5a5a6e', '#b4b4c8'];
  if (kind) { s.box(0.5, 2.6, 0.4, c, 0, 1.3, 0); s.box(1.7, 0.5, 0.4, c, 0, 1.8, 0); } else { s.box(1.5, 1.5, 0.4, c, 0, 0.75, 0); s.add(new THREE.CylinderGeometry(0.75, 0.75, 0.4, 16).rotateX(Math.PI / 2), ['#8a8a9e', '#b4b4c8'], 0, 1.5, 0); s.box(0.9, 0.1, 0.46, '#4a4a5a', 0, 1.6, 0); s.box(0.7, 0.1, 0.46, '#4a4a5a', 0, 1.3, 0); }
  s.box(2, 0.3, 2.6, ['#3a3040', '#5a4a5e'], 0, 0.1, 1.2);
  return s.geometry();
}
function pumpkin() {
  const s = new Shapes(); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; s.ball(0.62, ['#b8480e', '#ff9a2a'], Math.cos(a) * 0.42, 0.66, Math.sin(a) * 0.42, { sy: 1.05, detail: 9 }); }
  s.add(new THREE.CylinderGeometry(0.08, 0.16, 0.5, 6), ['#3f5a2a', '#7a9a3f'], 0, 1.45, 0, 0.2);
  const f = new Shapes(); for (const x of [-0.34, 0.34]) f.add(new THREE.ConeGeometry(0.2, 0.3, 3), GLOW, x, 0.88, 0.99, -0.2); for (let i = -2; i <= 2; i++) f.box(0.17, 0.2, 0.12, GLOW, i * 0.18, 0.46 + Math.abs(i) * 0.05, 1.0);
  return [s.geometry(), f.geometry()];
}
function manor() {
  const s = new Shapes(); const wall = ['#3a3350', '#7a6e94']; const roof = ['#241a38', '#5a3f7a'];
  s.box(15, 9, 11, wall, 0, 4.5, 0); s.box(15.8, 0.5, 11.8, ['#5a4f70', '#a094b8'], 0, 9.1, 0); s.box(15, 5.4, 11, roof, 0, 11.8, 0, { topX: 0.55, topZ: 0.3 });
  s.box(5, 17, 5, wall, -6.4, 8.5, 4, { rz: 0.02 }); s.add(new THREE.ConeGeometry(4.3, 8, 4, 1).rotateY(Math.PI / 4), roof, -6.6, 20.8, 4); s.box(4, 12, 4, wall, 6.2, 6, 4.2); s.add(new THREE.ConeGeometry(3.5, 6, 4).rotateY(Math.PI / 4), roof, 6.2, 14.9, 4.2);
  s.box(1.4, 5, 1.4, ['#4a3a50', '#7a6480'], 3, 14.4, -2); s.box(6, 0.4, 3.4, ['#4a3a50', '#7a6480'], 0, 0.3, 7); for (const x of [-2.6, 2.6]) s.box(0.35, 4.2, 0.35, '#a094b8', x, 2.4, 8.3); s.box(6.4, 0.5, 3.6, roof, 0, 4.7, 7); s.box(2, 3.4, 0.3, '#1c1226', 0, 1.9, 5.6);
  const g = new THREE.Group(); g.add(s.mesh());
  const w = new Shapes(); for (const [x, y, z] of [[-3, 6.6, 5.56], [0, 6.6, 5.56], [3, 6.6, 5.56], [-6.4, 7, 6.56], [-6.5, 13, 6.56], [6.2, 5, 6.26], [6.2, 9, 6.26]]) { w.box(1.2, 1.8, 0.1, ['#ffb01f', '#fff08a'], x, y, z); }
  g.add(new THREE.Mesh(w.geometry(), lit())); const bars = new Shapes(); for (const [x, y, z] of [[-3, 6.6, 5.64], [0, 6.6, 5.64], [3, 6.6, 5.64], [-6.4, 7, 6.64], [-6.5, 13, 6.64], [6.2, 5, 6.34], [6.2, 9, 6.34]]) { bars.box(0.14, 1.9, 0.1, '#1c1226', x, y, z); bars.box(1.3, 0.14, 0.1, '#1c1226', x, y, z); } g.add(bars.mesh());
  return g;
}
function ghost() {
  const g = new THREE.SphereGeometry(1, 18, 16); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const a = Math.atan2(p.getZ(i), p.getX(i)); const k = 1 + p.getY(i) * -0.12; const q = Math.sqrt(Math.max(0.0001, p.getX(i) ** 2 + p.getZ(i) ** 2)); const wide = Math.max(q, 0.86 + 0.1 * Math.sin(a * 6)); p.setXYZ(i, (p.getX(i) / q) * wide * k, p.getY(i) * 1.5 - 0.14 * Math.sin(a * 6), (p.getZ(i) / q) * wide * k); }
  g.computeVertexNormals();
  const m = new THREE.Group();
  m.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#e8f0ff', emissive: '#8fa8ff', emissiveIntensity: 0.55, transparent: true, opacity: 0.8 })));
  const f = new Shapes(); for (const x of [-0.34, 0.34]) f.ball(0.17, '#1a1430', x, 0.24, 0.92, { sy: 1.5, detail: 8 }); f.ball(0.2, '#1a1430', 0, -0.3, 0.94, { sy: 1.2, detail: 8 }); for (const x of [-0.55, 0.55]) f.ball(0.12, '#ff9ac0', x, -0.02, 0.84, { sy: 0.6, detail: 7 });
  m.add(f.mesh());
  return m;
}

export const haunted = {
  haze: HAZE,
  fog: [55, 400],
  glow: 0.12,
  light: { sky: '#a8a4f0', ground: '#4a6a68', soft: 1.75, sun: '#c8d4ff', strong: 1.9, from: [0.5, 0.7, 0.5] },
  sky() {
    const moon = orb('#fff6d2', '220,210,255', 330, { edge: 0.22, add: false });
    return skyWith(moon, { stops: [[0, '#0e0a2a'], [0.55, '#241c58'], [1, HAZE]], below: HAZE, stars: 900, clouds: { n: 12, light: '92,84,150', shade: '40,34,88', low: 0.28, flat: 0.4 } });
  },
  walls: ['#6a4a8a', '#2a2238', '#ff8a1f', '#2a2238'],
  dust: ['#5a4a5e', '#3f6a58', '#8a7a90'],
  ramp: ['#3a2a58', '#ff9a2a', '#ffd88a', ['#3a2c3c', '#7a627a']],
  spots: { mud: 'swamp' },
  road: () => roadTexture({ base: '#5f5a74', marks: ['#555068', '#6c6782', '#4a465c', '#7a7590'], line: '#c8a8ff', cracks: 18, extra: blotches(9, 4, '60,80,80', 70) }),
  kerb: () => kerbTexture(['#ff8a1f', '#3a2c50']),
  verge: () => texture(256, 256, (g, w, h) => { speckle('#3f6256', ['#36564c', '#4a7062', '#4a4456', '#2c4840'], 2000, 7, 5)(g, w, h); blades(1500, 5, ['#2f5048', '#5a8a70', '#466e60'])(g, w, h); }),
  ground: {
    hills: (x, z) => (Math.sin(x * 0.023 + 1) + Math.sin(z * 0.027 + 2) + Math.sin((x + z) * 0.014)) * 5 + 8,
    shape: (x, z, y, d, track) => basin(track, x, z, y, { depth: 5, most: 48, smooth }),
    color(c, x, z, y) { c.copy(grass).lerp(dark, smooth(4, 20, y)).lerp(soil, 0.7 * smooth(0.1, 0.8, Math.sin(x * 0.034) * Math.sin(z * 0.03))).lerp(pale, 0.4 * smooth(0.4, 1, Math.sin(x * 0.05 + 2) * Math.sin(z * 0.046))); },
    map: () => texture(256, 256, (g, w, h) => { speckle('#eceef4', ['#dcdfe8', '#ffffff', '#ccd0dc'], 1600, 7, 5)(g, w, h); blades(1300, 3, ['#c4ccd4', '#ffffff', '#b0bac4'])(g, w, h); }),
  },
  ads: [['BOO HOTEL', ['#8a5ad8', '#3a1a78'], '#ffffff'], ['BAT WIFI', ['#5a6ad0', '#1c2058'], '#ffe36a'], ['PUMPKIN PIE', ['#ff9a2a', '#b84a08'], '#ffffff'], ['GHOST GUM', ['#7fe0b0', '#1f6a58'], '#ffffff']],

  decorate(ctx) {
    const { scene, track, land } = ctx; const { wall, half } = track;
    scene.add(mountains(land.cx, land.cz, HAZE, { rock: '#3a3468', meadow: '#3a4668', snowFrom: 2, glow: '#38346a' }));
    const water = waterTexture('#3f6a4a', ['rgba(150,230,140,.4)', 'rgba(200,255,190,.3)', 'rgba(20,50,40,.5)']); water.repeat.set(6, 6);
    const pond = lake(ctx, new THREE.MeshPhongMaterial({ map: water, emissive: '#1f4a30', specular: '#c8ffd0', shininess: 70, transparent: true, opacity: 0.93 }), { level: 2.6, most: 48 }); ctx.taken.push([pond.x, pond.z, pond.r]);
    landmarks(ctx, 4, 13, manor, { more: 24 });
    const lamps = [];
    for (const o of gates(ctx, 4, () => {
      const s = new Shapes(); const iron = ['#241c30', '#5a4c70'];
      for (const x of [-1, 1]) { s.box(2.6, 9, 2.6, ['#4a4260', '#9288ac'], x * (wall + 2.4), 4.5, 0); s.box(3.2, 0.7, 3.2, '#a89ec0', x * (wall + 2.4), 9.2, 0); }
      s.add(new THREE.TorusGeometry(wall + 2, 0.3, 6, 40, Math.PI).scale(1, 0.42, 1), iron, 0, 8.8, 0); s.add(new THREE.TorusGeometry(wall + 2, 0.3, 6, 40, Math.PI).scale(1, 0.3, 1), iron, 0, 8.8, 0);
      for (let i = -7; i <= 7; i++) { const x = (i / 8) * (wall + 1); const y = Math.sqrt(1 - (i / 8) ** 2) * (wall + 2); s.box(0.18, y * 0.13 + 1.4, 0.18, iron, x, 8.8 + y * 0.37, 0); }
      return s.mesh();
    })) for (const x of [-1, 1]) { const v = new THREE.Vector3(x * (wall + 2.4), 9.5, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), o.rotation.y).add(o.position); lamps.push({ x: v.x, y: v.y, z: v.z, size: 1.5, turn: o.rotation.y + Math.PI }); }
    const [body, face] = pumpkin();
    const trees = [[], []]; const pines = []; const graves = [[], []]; const plants = [];
    along(ctx, 150, 1.6, 6, (p, i) => { lamps.push({ ...p, y: p.y - 0.1, size: 0.8 + (i % 5) * 0.25, turn: Math.atan2(track.at(track.project(p.x, p.z).s).x - p.x, track.at(track.project(p.x, p.z).s).z - p.z) }); });
    along(ctx, 300, 3, 40, (p, i) => { trees[i % 2].push({ ...p, y: p.y - 0.2, size: 0.8 + (i % 7) * 0.14, tint: hsl(0.75, 0.15, 0.8) }); }, { gap: 3 });
    for (let i = 0; i < 9; i++) { // graveyards
      const s = ((i + 0.5) / 9) * track.length; const side = i % 2 ? 1 : -1;
      for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) { const q = track.at(s + a * 4.4, side * (wall + 6 + b * 5)); const h = land.height(q.x, q.z); if (h.d < wall + 4 || !ctx.free(q.x, q.z, 1.5)) continue; graves[(a * 3 + b) % 3 ? 0 : 1].push({ x: q.x, y: h.y - 0.15, z: q.z, size: 0.9 + ((a + b) % 3) * 0.14, turn: q.h + side * Math.PI / 2 * -1 + Math.sin(a * 7 + b) * 0.2 }); ctx.taken.push([q.x, q.z, 1.4]); }
    }
    over(ctx, 420, (p, i) => { (i % 4 ? pines : trees[i % 2]).push({ ...p, y: p.y - 0.3, size: 1.1 + (i % 8) * 0.12, tint: hsl(0.6 + (i % 5) * 0.02, 0.3, 0.72) }); }, { from: 12 });
    for (let i = 0; i < 3600; i++) { const side = i % 2 ? 1 : -1; const inside = i % 3 === 0; const q = track.at(ctx.r() * track.length, side * (inside ? half + 2 + ctx.r() * (wall - half - 3.2) : wall + 1.6 + ctx.r() ** 1.6 * 28)); const h = inside ? { d: 99, y: q.y } : land.height(q.x, q.z); if (h.d > wall + 1.4 && ctx.free(q.x, q.z, 0)) plants.push({ x: q.x, y: h.y - 0.05, z: q.z, size: (inside ? 0.5 : 0.8) + ctx.r() * 0.7, turn: i, tint: hsl(0.45, 0.4, 0.62) }); }
    scene.add(scatterByArea(crooked(3), matte, trees[0]), scatterByArea(crooked(11), matte, trees[1]), scatterByArea(pineTree(), matte, pines), scatterByArea(grave(0), matte, graves[0]), scatterByArea(grave(1), matte, graves[1]), scatterByArea(body, matte, lamps), scatterByArea(face, lit(), lamps, false), scatterByArea(tuft(), tuftMaterial(null), plants, false, 60));

    const ghosts = Array.from({ length: 13 }, (_, i) => { const m = ghost(); m.scale.setScalar(1.3 + (i % 3) * 0.45); scene.add(m); return [m, (i / 13) * track.length + 40, i]; });
    const bat = new Shapes().ball(0.35, '#1c1430', 0, 0, 0, { sz: 1.4, detail: 7 });
    const bats = Array.from({ length: 14 }, (_, i) => { const g = new THREE.Group(); g.add(bat.mesh()); const w = [-1, 1].map((k) => { const m = new Shapes().add(new THREE.ConeGeometry(0.7, 1.6, 3).rotateZ(k * -Math.PI / 2).scale(1, 0.1, 1), ['#2a1c44', '#4a3470'], k * 0.8, 0, 0).mesh(); g.add(m); return m; }); scene.add(g); return [g, w, i]; });
    const wisps = drifting(ctx, 260, { color: ['#a0ffb8', '#c8a0ff', '#ffe08a'], size: 0.55, far: 30, high: 7 }, (p, i, t) => [p.x + Math.sin(t * 0.5 + p.a) * 4, p.y + Math.sin(t * 0.9 + i) * 1.3, p.z + Math.cos(t * 0.42 + p.a) * 4]);
    return (time) => {
      water.offset.set(time * 0.006, time * 0.004); wisps(time);
      for (const [m, s, i] of ghosts) { const side = i % 2 ? 1 : -1; const p = track.at(s + Math.sin(time * 0.3 + i) * 9, i % 4 === 0 ? Math.sin(time * 0.5 + i) * (wall + 6) : side * (wall + 4 + Math.sin(time * 0.4 + i) * 2.5)); m.position.set(p.x, p.y + (i % 4 === 0 ? 7 : 3.4) + Math.sin(time * 1.6 + i) * 0.7, p.z); m.rotation.y = p.h + Math.PI + Math.sin(time * 0.7 + i) * 0.6; }
      for (const [g, w, i] of bats) { const p = track.at(time * 14 + (i % 4) * (track.length / 4) + i * 1.7, Math.sin(time * 0.9 + i * 2) * 11); g.position.set(p.x, p.y + 9 + Math.sin(time * 2.2 + i) * 2, p.z); g.rotation.y = p.h; w[0].rotation.z = Math.sin(time * 16 + i) * 0.8; w[1].rotation.z = -w[0].rotation.z; }
    };
  },
};
