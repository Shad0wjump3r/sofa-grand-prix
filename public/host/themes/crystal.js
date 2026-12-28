import * as THREE from '/vendor/three/three.module.js';
import { Shapes, matte, texture } from '../shapes.js';
import { random, scatterByArea } from '../scenery.js';
import { blotches, kerbTexture, roadTexture, smooth, speckle, waterTexture } from '../textures.js';
import { along, basin, dome, drifting, gates, lake, landmarks, lit, over } from './kit.js';

const HAZE = '#241a52';
const GEMS = ['#2fe0ff', '#c05aff', '#ff5ac0', '#5fffb0', '#5a7aff'];
const rock = new THREE.Color('#4a4080'); const dark = new THREE.Color('#2c2456'); const teal = new THREE.Color('#2f7a90'); const violet = new THREE.Color('#7a4ab0');

function gem(n, seed) { // white, coloured by the tint of each copy
  const s = new Shapes(); const r = random(seed);
  for (let i = 0; i < n; i++) { const a = i * 2.4; const h = (i ? 2.2 : 4.6) + r() * 1.8; const w = 0.4 + r() * 0.3 + (i ? 0 : 0.25); const lean = i ? 0.35 + r() * 0.4 : 0.06; const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(a) * lean, 0, -Math.cos(a) * lean)); const put = (g, c) => { g.applyQuaternion(q); s.add(g, c, Math.cos(a) * 0.5 * !!i, 0, Math.sin(a) * 0.5 * !!i); }; put(new THREE.CylinderGeometry(w, w * 0.8, h, 6).translate(0, h / 2, 0), ['#3a3a4a', '#c8c8d0']); put(new THREE.ConeGeometry(w, w * 2, 6).translate(0, h + w, 0), ['#c8c8d0', '#ffffff']); }
  return s.geometry();
}
function mushroom() { const s = new Shapes(); const g = new Shapes(); for (const [x, z, h, q] of [[0, 0, 3.4, 1.7], [1.5, 0.6, 2, 1], [-1.2, 0.9, 1.5, 0.8]]) { s.add(new THREE.CylinderGeometry(q * 0.17, q * 0.27, h, 9), ['#6a5a90', '#e8e0ff'], x, h / 2, z); g.ball(q, ['#8a8a8a', '#ffffff'], x, h - q * 0.1, z, { sy: 0.62, detail: 14, part: Math.PI / 2 }); s.add(new THREE.CircleGeometry(q * 0.99, 14).rotateX(Math.PI / 2), '#8a78b8', x, h - q * 0.1, z); } for (let i = 0; i < 9; i++) { const a = i * 2.4; const t = 0.3 + (i % 4) * 0.27; g.ball(0.17, '#ffffff', Math.cos(a) * Math.sin(t) * 1.68, 3.23 + Math.cos(t) * 1.05, Math.sin(a) * Math.sin(t) * 1.68, { detail: 6 }); } return [s.geometry(), g.geometry()]; }
function cone(seed) { const g = new THREE.ConeGeometry(1.9, 9, 9, 7).toNonIndexed(); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.2 * Math.sin(p.getY(i) * 2.1 + seed) + 0.15 * Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 3 + p.getY(i)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); return new Shapes().add(g, ['#3a3068', '#8a7ac0'], 0, 4.4, 0).geometry(); }
function hut(i) { // miners' hut with a cart
  const s = new Shapes(); const w = ['#5a3a28', '#b07a4a']; s.box(7, 5, 6, w, 0, 2.5, 0); for (const k of [-1, 1]) s.box(4.9, 0.4, 7.4, ['#3a3450', '#6a6288'], k * 1.9, 6, 0, { rz: -k * 0.6 }); s.box(1.7, 3.2, 0.3, '#2c1c14', 0, 1.6, 3.05);
  s.round(2.6, 1.6, 3.4, 0.3, ['#4a4a5e', '#9a9ab4'], 6.4, 1.5, 1, { topX: 1.2 }); for (const x of [5.4, 7.4]) for (const z of [0, 2]) s.add(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 12).rotateZ(Math.PI / 2), '#26242e', x, 0.5, z);
  const g = new THREE.Group(); g.add(s.mesh()); const l = new Shapes(); for (const x of [-2.2, 2.2]) l.box(1.2, 1.2, 0.2, ['#ffb84a', '#fff2b0'], x, 3, 3.06); for (let k = 0; k < 7; k++) l.add(new THREE.OctahedronGeometry(0.5), GEMS[(k + i) % 5], 5.8 + (k % 3) * 0.6, 2.5 + (k % 2) * 0.3, 0.1 + (k % 4) * 0.6); g.add(new THREE.Mesh(l.geometry(), lit())); return g;
}

export const crystal = {
  haze: HAZE,
  fog: [70, 420],
  glow: 0.22,
  light: { sky: '#a8a0ff', ground: '#4a8ab0', soft: 1.65, sun: '#c8e0ff', strong: 1.6, from: [-0.3, 0.9, 0.35] },
  sky: () => ({ dome: dome({ stops: [[0, '#0c0826'], [0.6, '#1c1446'], [1, HAZE]], below: HAZE, paint(g, w, h, r) { // the roof of the cave
    for (let i = 0; i < 220; i++) { const x = r() * w; const l = 20 + r() * 90; const q = 6 + r() * 16; const y = h * (0.1 + r() * 0.24); g.fillStyle = ['#16103a', '#201850', '#2a2064'][i % 3]; for (const o of [-w, 0, w]) { g.beginPath(); g.moveTo(x + o - q, 0); g.lineTo(x + o - q, y - l * 0.4); g.lineTo(x + o, y + l * 0.5); g.lineTo(x + o + q, y - l * 0.4); g.lineTo(x + o + q, 0); g.fill(); } }
    for (let i = 0; i < 260; i++) { g.fillStyle = GEMS[i % 5]; g.globalAlpha = 0.35 + r() * 0.65; const q = 1 + r() * 2.4; g.beginPath(); const x = r() * w; const y = r() * h * 0.42; g.moveTo(x, y - q * 2); g.lineTo(x + q, y); g.lineTo(x, y + q * 2); g.lineTo(x - q, y); g.fill(); } g.globalAlpha = 1;
  } }) }),
  walls: ['#2fd0e8', '#2a2058', '#c05aff', '#2a2058'],
  dust: ['#6a5ab0', '#8af6ff', '#d0b8ff'],
  ramp: ['#2a2058', '#5ff0ff', '#c8faff', ['#4a3a80', '#a08ae0']],
  spots: { ice: 'frost' },
  road: () => roadTexture({ base: '#5c5888', marks: ['#535080', '#676394', '#4a4674', '#747099'], line: '#5ff0ff', cracks: 8, extra(g, w, h) { const r = random(6); for (let i = 0; i < 46; i++) { const x = r() * w; const y = r() * h; const q = 3 + r() * 8; g.fillStyle = GEMS[i % 5]; g.globalAlpha = 0.55; g.beginPath(); g.moveTo(x, y - q); g.lineTo(x + q * 0.7, y); g.lineTo(x, y + q); g.lineTo(x - q * 0.7, y); g.fill(); } g.globalAlpha = 1; } }),
  kerb: () => kerbTexture(['#2fd0e8', '#6a3ac0']),
  verge: () => texture(256, 256, (g, w, h) => { speckle('#4c4484', ['#443c78', '#565094', '#3a3368', '#645ca4'], 2200, 7, 5)(g, w, h); blotches(6, 3, '60,210,230', 24)(g, w, h); }),
  ground: {
    hills: (x, z) => (Math.sin(x * 0.027 + 1) + Math.sin(z * 0.024 + 2) + Math.sin((x + z) * 0.018)) * 6 + 11 + Math.sin(x * 0.1) * Math.sin(z * 0.09) * 2.4,
    // The land rises to the walls of the cave
    shape: (x, z, y, d, track) => basin(track, x, z, y + 95 * smooth(track.wall + 90, track.wall + 210, d), { depth: 5, most: 60, smooth }),
    color(c, x, z, y) { c.copy(rock).lerp(dark, 0.5 + 0.5 * Math.sin(x * 0.05) * Math.sin(z * 0.045)).lerp(teal, 0.75 * smooth(0.3, 0.8, Math.sin(x * 0.03 + 1) * Math.sin(z * 0.034))).lerp(violet, 0.6 * smooth(20, 70, y)); },
    map: () => texture(256, 256, (g, w, h) => { speckle('#eeecf6', ['#dedaec', '#ffffff', '#ccc8e0'], 2400, 7, 5)(g, w, h); }),
  },
  ads: [['GEM CAFE', ['#5fe0ff', '#2a5ad0'], '#ffffff'], ['PICK & SHOVEL', ['#ffb84a', '#c8641e'], '#ffffff'], ['ECHO FM', ['#c08aff', '#5a2aa8'], '#ffe36a'], ['GLOW SHROOM', ['#7fffc0', '#1f9a7a'], '#ffffff']],

  decorate(ctx) {
    const { scene, track, land } = ctx; const { wall } = track;
    const water = waterTexture('#1fa0c0', ['rgba(170,255,255,.7)', 'rgba(200,150,255,.6)', 'rgba(10,60,120,.5)']); water.repeat.set(6, 6);
    const pond = lake(ctx, new THREE.MeshBasicMaterial({ map: water, transparent: true, opacity: 0.9 }), { level: 2.6, most: 60 }); ctx.taken.push([pond.x, pond.z, pond.r]);
    // A giant crystal in the lake
    const heart = gem(9, 5); const giant = new THREE.Mesh(heart, new THREE.MeshPhongMaterial({ vertexColors: true, color: '#7af0ff', emissive: '#1f7ab0', shininess: 120, specular: '#ffffff' })); giant.scale.setScalar(6.5); giant.position.set(pond.x, pond.y - 4, pond.z); scene.add(giant);
    landmarks(ctx, 5, 7, hut, { more: 14 });
    // Stone arches with crystals growing from them
    const jewels = [];
    for (const o of gates(ctx, 6, () => { const g = new THREE.TorusGeometry(wall + 5, 3.2, 10, 36, Math.PI); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const n = Math.sin(p.getX(i) * 0.9 + p.getY(i) * 0.7) * Math.cos(p.getZ(i) * 1.3 + p.getX(i) * 0.4); p.setXYZ(i, p.getX(i) + n * 0.8, p.getY(i) + n * 0.7, p.getZ(i) + n); } g.computeVertexNormals(); const m = new Shapes().add(g, ['#3a3068', '#8a7ac0'], 0, -1, 0).mesh(); return m; })) for (let k = 0; k < 9; k++) { const a = 0.35 + (k / 8) * 2.45; const v = new THREE.Vector3(Math.cos(a) * (wall + 2.6), Math.sin(a) * (wall + 2.6) - 1, (k % 3 - 1) * 1.6).applyAxisAngle(new THREE.Vector3(0, 1, 0), o.rotation.y).add(o.position); const m = new THREE.Mesh(gem(4, k), new THREE.MeshPhongMaterial({ vertexColors: true, color: GEMS[k % 5], emissive: GEMS[k % 5], emissiveIntensity: 0.4, shininess: 120, specular: '#ffffff' })); m.scale.setScalar(0.62); m.position.copy(v); m.rotation.set(0, 0, 0); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(o.position.x - v.x, o.position.y + 1 - v.y, o.position.z - v.z).normalize()); scene.add(m); jewels.push(m); }

    const gems = [[], []]; const caps = []; const spikes = [[], []];
    along(ctx, 760, 2.4, 60, (p, i) => { const tint = new THREE.Color(GEMS[(i + (i >> 3)) % 5]); if (i % 5 < 2) gems[i % 2].push({ ...p, y: p.y - 0.3, size: 0.55 + (i % 9) * 0.13, tint }); else if (i % 5 < 4) caps.push({ ...p, y: p.y - 0.1, size: 0.6 + (i % 8) * 0.16, tint }); else spikes[i % 2].push({ ...p, y: p.y - 0.4, size: 0.5 + (i % 6) * 0.16 }); }, { gap: 1.8 });
    over(ctx, 420, (p, i) => { if (i % 2) spikes[(i >> 1) % 2].push({ ...p, y: p.y - 0.8, size: 1.2 + (i % 9) * 0.36 }); else gems[(i >> 1) % 2].push({ ...p, y: p.y - 0.5, size: 1.4 + (i % 8) * 0.4, tint: new THREE.Color(GEMS[(i >> 1) % 5]) }); }, { from: 24, size: 780 });
    const shine = new THREE.MeshPhongMaterial({ vertexColors: true, emissive: '#3a3a5a', shininess: 120, specular: '#ffffff' });
    const [stem, hat] = mushroom();
    scene.add(scatterByArea(gem(6, 3), shine, gems[0]), scatterByArea(gem(8, 12), shine, gems[1]), scatterByArea(stem, matte, caps.map((q) => ({ ...q, tint: undefined }))), scatterByArea(hat, lit(), caps), scatterByArea(cone(1), matte, spikes[0]), scatterByArea(cone(4), matte, spikes[1]));
    // Stalactites from a roof that stays in the dark
    const hanging = []; const drops = cone(2).rotateX(Math.PI); for (let i = 0; i < 260; i++) { const q = track.at(ctx.r() * track.length, (ctx.r() - 0.5) * 190); hanging.push({ x: q.x, y: q.y + 36 + ctx.r() * 14, z: q.z, size: 1 + ctx.r() * 2, turn: i }); }
    scene.add(scatterByArea(drops, matte, hanging, false));

    // Glowing lamps along the barrier
    const lamps = []; for (let s = 25; s < track.length - 15; s += 22) for (const side of [-1, 1]) { const q = track.at(s, side * (wall + 1.2)); lamps.push({ x: q.x, y: q.y, z: q.z, size: 0.36, turn: s, tint: new THREE.Color(GEMS[Math.round(s / 22) % 5]) }); }
    scene.add(scatterByArea(gem(5, 7), lit(), lamps, false));
    const flies = drifting(ctx, 520, { color: GEMS, size: 0.5, far: 46, high: 18 }, (p, i, t) => [p.x + Math.sin(t * 0.5 + p.a) * 3.4, p.y + Math.sin(t * 0.8 + i) * 1.8, p.z + Math.cos(t * 0.4 + p.a) * 3.4]);
    return (time) => {
      water.offset.set(time * 0.01, time * 0.006); flies(time); giant.material.emissive.setHSL(0.55 + 0.12 * Math.sin(time * 0.4), 0.8, 0.3 + 0.08 * Math.sin(time * 1.4));
      jewels.forEach((m, i) => { m.material.emissiveIntensity = 0.35 + 0.3 * Math.sin(time * 2 + i * 0.8); });
    };
  },
};
