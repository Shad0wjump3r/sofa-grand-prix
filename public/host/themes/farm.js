import * as THREE from '/vendor/three/three.module.js';
import { Shapes, glossy, matte, texture } from '../shapes.js';
import { bush, mountains, roundTree, scatterByArea, tuft, tuftMaterial, windmill, balloon } from '../scenery.js';
import { blades, kerbTexture, roadTexture, smooth, speckle, waterTexture } from '../textures.js';
import { along, basin, drifting, gates, hsl, lake, landmarks, orb, over, skyWith } from './kit.js';

const HAZE = '#fbe2b8';
const straw = new THREE.Color('#e6c05a'); const green = new THREE.Color('#a8b84a'); const soil = new THREE.Color('#9a6a3c'); const gold = new THREE.Color('#f0a838');
// Fields of about 70 m, each with its own crop and direction of the rows
const field = (x, z) => { const a = Math.floor((x + Math.sin(z * 0.02) * 12) / 72); const b = Math.floor((z + Math.sin(x * 0.017) * 12) / 64); return Math.abs((a * 7 + b * 13) % 5); };

function barn() {
  const s = new Shapes(); const red = ['#8a2018', '#d8402a'];
  s.box(14, 8, 18, red, 0, 4, 0); for (const k of [-1, 1]) { s.box(5.4, 0.5, 19.4, ['#5a5f6e', '#a8b0c0'], k * 5.7, 9.6, 0, { rz: k * -0.95 }); s.box(5.2, 0.5, 19.4, ['#6a7080', '#c0c8d6'], k * 2.2, 12.5, 0, { rz: k * -0.42 }); }
  for (const z of [-8.9, 8.9]) { s.box(12.5, 3.2, 0.3, red, 0, 9.4, z); s.box(7.6, 2.2, 0.3, red, 0, 11.9, z); }
  for (const x of [-1, 1]) { s.box(3, 5.6, 0.3, ['#a83020', '#e85a3a'], x * 1.65, 2.8, 9.1); for (const [w, h, y, z] of [[3, 0.3, 0.3, 0], [3, 0.3, 5.5, 0], [0.3, 5.6, 2.8, 1.35], [0.3, 5.6, 2.8, -1.35]]) s.box(w, h, 0.4, '#fff6e6', x * 1.65 + z, y, 9.15); s.box(0.3, 6, 0.35, '#fff6e6', x * 1.65, 2.8, 9.16, { rz: x * 0.48 }); }
  s.box(2.8, 2.6, 0.4, '#fff6e6', 0, 9.6, 9.05); s.box(2.2, 2, 0.5, '#4a2a1c', 0, 9.6, 9.08); for (const x of [-7.05, 7.05]) for (const z of [-6, -2, 2, 6]) { s.box(0.2, 1.8, 1.8, '#fff6e6', x, 4.4, z); s.box(0.26, 1.4, 1.4, ['#5f8fb8', '#c0e4f8'], x, 4.4, z); }
  s.add(new THREE.CylinderGeometry(3, 3, 17, 20), ['#a8b0bc', '#eef2f8'], 12, 8.5, -3); s.ball(3, ['#c0c8d4', '#ffffff'], 12, 17, -3, { part: Math.PI / 2, detail: 18 }); for (let y = 2; y < 17; y += 2.5) s.add(new THREE.CylinderGeometry(3.06, 3.06, 0.2, 20), '#7f8896', 12, y, -3);
  return s.mesh();
}
function tractor(i) {
  const s = new Shapes(); const c = [['#1f7a34', '#5fd060'], ['#b8281c', '#ff6a4a'], ['#1f5fb0', '#5fa8f0']][i % 3];
  s.round(1.8, 1.4, 3.6, 0.3, c, 0, 1.9, 1.1); s.round(2.2, 0.5, 2, 0.2, c, 0, 1.6, -1.2); for (const x of [-0.95, 0.95]) for (const z of [-2, -0.3]) s.box(0.14, 2.1, 0.14, '#2c2c38', x, 3, z); s.round(2.4, 0.25, 2.3, 0.1, c, 0, 4.1, -1.15); s.round(0.9, 0.3, 0.9, 0.1, '#2c2c38', 0, 2.2, -1.3);
  s.add(new THREE.CylinderGeometry(0.12, 0.12, 1.5, 8), '#4a4a58', 0.4, 3.2, 1.6);
  for (const x of [-1.35, 1.35]) { s.add(new THREE.CylinderGeometry(1.35, 1.35, 0.7, 18).rotateZ(Math.PI / 2), '#26242e', x, 1.35, -1.3); s.add(new THREE.CylinderGeometry(0.7, 0.7, 0.75, 14).rotateZ(Math.PI / 2), '#ffc928', x, 1.35, -1.3); s.add(new THREE.CylinderGeometry(0.75, 0.75, 0.5, 14).rotateZ(Math.PI / 2), '#26242e', x * 0.9, 0.75, 2.1); s.add(new THREE.CylinderGeometry(0.36, 0.36, 0.55, 12).rotateZ(Math.PI / 2), '#ffc928', x * 0.9, 0.75, 2.1); }
  return s.mesh(glossy);
}
function scarecrow() {
  const s = new Shapes(); s.box(0.22, 4.6, 0.22, '#6d4326', 0, 2.3, 0); s.box(3.4, 0.2, 0.2, '#6d4326', 0, 3.2, 0);
  s.round(1.2, 1.7, 0.7, 0.25, ['#2b5fa8', '#5f98e0'], 0, 2.9, 0); s.round(3, 0.5, 0.55, 0.2, ['#b8281c', '#e85a3a'], 0, 3.3, 0); s.ball(0.55, ['#d8a850', '#ffe0a0'], 0, 4.3, 0, { detail: 10 }); s.add(new THREE.CylinderGeometry(0.95, 1, 0.12, 14), '#8a5a2a', 0, 4.65, 0); s.add(new THREE.ConeGeometry(0.6, 0.9, 12), ['#8a5a2a', '#c08a48'], 0, 5.1, 0);
  for (const x of [-0.2, 0.2]) s.ball(0.08, '#26242e', x, 4.4, 0.5, { detail: 6 }); for (const x of [-1.6, 1.6]) s.add(new THREE.ConeGeometry(0.25, 0.7, 6), '#f0d070', x, 3.1, 0, 0, 0, x > 0 ? 1.9 : -1.9);
  return s.geometry();
}
function bale() {
  const s = new Shapes(); s.add(new THREE.CylinderGeometry(1.35, 1.35, 1.9, 20).rotateZ(Math.PI / 2), ['#c08a30', '#ffdf80'], 0, 1.3, 0);
  for (const x of [-0.96, 0.96]) for (const q of [0.4, 0.8, 1.15]) s.add(new THREE.TorusGeometry(q, 0.05, 4, 18).rotateY(Math.PI / 2), '#a87420', x, 1.3, 0); return s.geometry();
}
const corn = () => texture(64, 128, (g) => { for (const [x, l] of [[18, 0], [34, 8], [48, 3]]) { g.strokeStyle = '#a8923a'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, 128); g.lineTo(x, 14 + l); g.stroke(); g.lineWidth = 3.4; for (let y = 30 + l; y < 118; y += 17) { g.strokeStyle = y % 2 ? '#c8b04a' : '#8f9a3a'; const d = (y * 7 + x) % 2 ? 1 : -1; g.beginPath(); g.moveTo(x, y + 12); g.quadraticCurveTo(x + d * 9, y - 7, x + d * 16, y + 9); g.stroke(); } g.fillStyle = '#ffd040'; g.beginPath(); g.ellipse(x + 3, 52 + l, 4.6, 10, 0.25, 0, 7); g.fill(); g.strokeStyle = '#e0b050'; g.lineWidth = 2; for (const d of [-6, 0, 6]) { g.beginPath(); g.moveTo(x, 17 + l); g.lineTo(x + d, 3 + l); g.stroke(); } } }, { repeat: false });

export const farm = {
  haze: HAZE,
  fog: [130, 560],
  light: { sky: '#fff0d8', ground: '#b08a4a', soft: 1.65, sun: '#ffe0a0', strong: 2.9, from: [0.7, 0.62, -0.35] },
  sky: () => skyWith(orb('#fffbe0', '255,220,140', 350, { edge: 0.13 }), { stops: [[0, '#3f82d0'], [0.5, '#86bce8'], [0.85, '#fbe6c0'], [1, HAZE]], below: HAZE, clouds: { n: 19, light: '255,250,240', shade: '236,190,150', low: 0.29 } }),
  walls: ['#fff6e6', '#b8402a', '#fff6e6', '#5f7a3a'],
  dust: ['#c08a48', '#e6c05a', '#8a5a34'],
  ramp: ['#b8402a', '#fff0d0', '#ffffff', ['#8a5a34', '#d0a060']],
  road: () => roadTexture({ base: '#7a7078', marks: ['#71676f', '#867c84', '#685e66', '#918790'], line: '#fff6e6', cracks: 11 }),
  kerb: () => kerbTexture(['#b8402a', '#fff6e6']),
  verge: () => texture(256, 256, (g, w, h) => { speckle('#c8a848', ['#bc9a3e', '#d6b858', '#a8a044', '#b08a3c'], 1800, 7, 5)(g, w, h); blades(1800, 5, ['#a8923a', '#e6c868', '#8fa040', '#f0d880'])(g, w, h); }),
  ground: {
    hills: (x, z) => (Math.sin(x * 0.018 + 1) + Math.sin(z * 0.021 + 2) + Math.sin((x + z) * 0.011)) * 4.6 + 6,
    shape: (x, z, y, d, track) => basin(track, x, z, y, { depth: 4, most: 40, smooth }),
    color(c, x, z) {
      const f = field(x, z); const rows = Math.sin((f % 2 ? x + z * 0.3 : z - x * 0.2) * 1.5) * 0.5 + 0.5;
      c.copy([straw, green, soil, gold, green][f]).lerp(f === 2 ? straw : soil, rows * (f === 1 || f === 4 ? 0.12 : 0.3)); c.lerp(green, 0.18);
    },
    map: () => texture(256, 256, (g, w, h) => { speckle('#f6f2e6', ['#ebe4d2', '#fffdf4', '#ded4bc'], 1500, 7, 5)(g, w, h); blades(1700, 3, ['#dccfa8', '#ffffff', '#cfc090'])(g, w, h); }),
  },
  ads: [['HAPPY COW MILK', ['#7fc8f8', '#2f6fc0'], '#ffffff'], ['CORN FLAKERS', ['#ffd95a', '#e08a10'], '#ffffff'], ['OLD BARN CIDER', ['#e8703a', '#8f2a1a'], '#ffe9b0'], ['TRACTOR FM', ['#7fd060', '#2a7a34'], '#ffffff']],

  decorate(ctx) {
    const { scene, track, land } = ctx; const { wall, half } = track;
    scene.add(mountains(land.cx, land.cz, HAZE, { rock: '#b89a7a', meadow: '#c8a860', snowFrom: 2, glow: '#b89a70' }));
    const water = waterTexture('#5fa0c8', ['rgba(220,240,250,.55)', 'rgba(255,230,180,.5)', 'rgba(50,90,130,.35)']); water.repeat.set(5, 5);
    const pond = lake(ctx, new THREE.MeshPhongMaterial({ map: water, specular: '#ffffff', shininess: 90, transparent: true, opacity: 0.92 }), { level: 2.2, most: 40 }); ctx.taken.push([pond.x, pond.z, pond.r]);
    landmarks(ctx, 5, 14, barn, { more: 26 });
    const mills = []; landmarks(ctx, 2, 7, () => { const m = windmill(); mills.push(m); return m.g; }, { more: 20 });
    landmarks(ctx, 7, 4, tractor, { more: 10, near: 3 });
    // Covered bridges
    gates(ctx, 3, () => {
      const s = new Shapes(); const red = ['#8a2018', '#d8402a']; const w = wall + 2.4;
      for (const x of [-1, 1]) { s.box(0.7, 3, 22, red, x * w, 1.5, 0); s.box(0.7, 1.2, 22, red, x * w, 9, 0); for (let z = -10; z <= 10; z += 5) { s.box(0.9, 9.4, 0.9, '#fff6e6', x * w, 4.7, z); if (z < 10) s.box(0.5, 7.4, 0.5, red, x * w, 5.7, z + 2.5, { rx: z % 2 ? 0.7 : -0.7 }); } s.box(w + 2.4, 0.5, 24, ['#5a5f6e', '#b0b8c8'], x * (w * 0.48), 12.4, 0, { rz: -x * 0.36 }); }
      for (const z of [-11, 11]) { const t = new THREE.CylinderGeometry(w * 1.14, w * 1.14, 0.5, 3, 1).rotateX(Math.PI / 2).rotateZ(Math.PI); t.scale(1, 0.32, 1); s.box(w * 2 + 1, 1.3, 0.8, '#fff6e6', 0, 9.3, z); }
      for (let z = -10; z <= 10; z += 5) s.box(w * 2, 0.5, 0.5, ['#6d4326', '#a87848'], 0, 9.6, z);
      return s.mesh();
    });
    const autumn = (i) => hsl([0.02, 0.06, 0.09, 0.13, 0.99][i % 5], 0.9, 0.66 + (i % 3) * 0.06);
    const trees = [[], []]; const bales = []; const crows = []; const bushes = []; const pumps = [];
    over(ctx, 330, (p, i) => { trees[i % 2].push({ ...p, y: p.y - 0.3, size: 0.95 + (i % 8) * 0.1, tint: autumn(i + (i >> 3)) }); }, { from: 8, gap: 4 });
    along(ctx, 330, 3, 60, (p, i) => { const f = field(p.x, p.z); if (f === 0 || f === 3 || i % 5 === 0) bales.push({ ...p, y: p.y - 0.1, size: 0.9 + (i % 3) * 0.12 }); else if (i % 6 === 1) crows.push({ ...p, size: 1.05 }); else if (i % 2) bushes.push({ ...p, size: 0.8 + (i % 4) * 0.2, tint: autumn(i) }); else pumps.push({ ...p, y: p.y - 0.05, size: 0.5 + (i % 5) * 0.13 }); }, { gap: 2.4, keep: 2 });
    // Trees take the colour of their leaves from the tint, so they start out pale
    const pale = (seed) => { const g = roundTree(seed); const c = g.attributes.color; const p = g.attributes.position; for (let i = 0; i < c.count; i++) if (p.getY(i) > 3.4 || Math.hypot(p.getX(i), p.getZ(i)) > 0.6) { const l = Math.min(1, 0.42 + c.getY(i) * 0.75); c.setXYZ(i, l, l, l); } return g; };
    const pump = new Shapes(); for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; pump.ball(0.6, ['#b8480e', '#ff9a2a'], Math.cos(a) * 0.4, 0.62, Math.sin(a) * 0.4, { detail: 8 }); } pump.box(0.16, 0.5, 0.16, '#5a7a34', 0, 1.35, 0);
    scene.add(scatterByArea(pale(1), matte, trees[0]), scatterByArea(pale(5), matte, trees[1]), scatterByArea(bale(), matte, bales), scatterByArea(scarecrow(), matte, crows), scatterByArea(bush(), matte, bushes), scatterByArea(pump.geometry(), glossy, pumps));

    // Corn in rows, and dry grass
    const stalks = []; for (let x = -430; x < 430; x += 3) for (let z = -430; z < 430; z += 2.3) { const X = land.cx + x + Math.sin(z) * 0.3; const Z = land.cz + z; const f = field(X, Z); if (f !== 4) continue; const p = track.samples[nearest(track, X, Z)]; const dist = Math.hypot(p.x - X, p.z - Z); if (dist < wall + 4 || dist > 75 || !ctx.free(X, Z, 1.6)) continue; stalks.push({ x: X, y: land.height(X, Z).y - 0.1, z: Z, size: 2.7 + Math.sin(x * z) * 0.35, turn: x + z }); if (stalks.length > 5200) break; }
    scene.add(scatterByArea(tuft(), new THREE.MeshLambertMaterial({ map: corn(), alphaTest: 0.45, side: THREE.DoubleSide, emissive: '#5a4a1a' }), stalks, false, 60));
    const grass = [[], []]; for (let i = 0; i < 4600; i++) { const side = i % 2 ? 1 : -1; const inside = i % 3 === 0; const q = track.at(ctx.r() * track.length, side * (inside ? half + 2 + ctx.r() * (wall - half - 3.2) : wall + 1.6 + ctx.r() ** 1.6 * 26)); const h = inside ? { d: 99, y: q.y } : land.height(q.x, q.z); if (h.d > wall + 1.4 && ctx.free(q.x, q.z, 0)) grass[i % 6 === 0 ? 1 : 0].push({ x: q.x, y: h.y - 0.05, z: q.z, size: (inside ? 0.5 : 0.8) + ctx.r() * 0.6, turn: i, tint: hsl(0.13, 0.9, 0.72) }); }
    scene.add(scatterByArea(tuft(), tuftMaterial(null), grass[0], false, 60), scatterByArea(tuft(), tuftMaterial(['#ffb02a', '#ff6a3a']), grass[1], false, 60));

    const balloons = [[-150, 66, 40, '#d8641e', '#ffe27a'], [120, 78, -140, '#b8281c', '#fff0d0'], [60, 62, 200, '#5f7a3a', '#ffe9a0']].map(([x, y, z, a, b], i) => { const m = balloon(a, b); m.castShadow = false; m.position.set(land.cx + x, y, land.cz + z); scene.add(m); return [m, y, i]; });
    const leaves = drifting(ctx, 420, { color: ['#e8641e', '#ffb02a', '#c83a1c', '#f0d050'], size: 0.55, add: false, far: 34, high: 12, map: texture(32, 32, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(16, 16, 13, 6, 0.6, 0, 7); g.fill(); }, { repeat: false }) }, (p, i, t) => { const k = (t * 0.07 + p.a) % 1; return [p.x + Math.sin(t * 1.3 + p.a * 5) * 2.4 + k * 6, p.floor + 13 * (1 - k), p.z + Math.cos(t + i) * 2]; });
    return (time) => {
      water.offset.set(time * 0.008, 0); leaves(time); mills.forEach((m, i) => { m.spin.rotation.z = time * 0.7 + i; });
      for (const [m, y, i] of balloons) { m.position.y = y + Math.sin(time * 0.5 + i * 2) * 3; m.rotation.y = time * 0.1; }
    };
  },
};
function nearest(track, x, z) { let best = 0; let d = 1e9; for (let i = 0; i < track.samples.length; i += 9) { const p = track.samples[i]; const q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < d) { d = q; best = i; } } return best; }
