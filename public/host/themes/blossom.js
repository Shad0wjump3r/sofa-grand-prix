import * as THREE from '/vendor/three/three.module.js';
import { Shapes, glossy, matte, texture } from '../shapes.js';
import { bush, mountains, random, scatterByArea, tuft, tuftMaterial } from '../scenery.js';
import { blades, kerbTexture, roadTexture, smooth, speckle, waterTexture } from '../textures.js';
import { along, basin, drifting, gates, hsl, lake, landmarks, lit, orb, over, skyWith } from './kit.js';

const HAZE = '#ffe6ee';
const lawn = new THREE.Color('#8fd070'); const moss = new THREE.Color('#4f9a58'); const petal = new THREE.Color('#ffc8da'); const sand = new THREE.Color('#e8dcc0');
const RED = ['#a8201c', '#f0482e']; const ROOF = ['#22405a', '#5a8aa0'];

function cherry(seed) {
  const s = new Shapes(); const r = random(seed); const bark = ['#3f2a2e', '#7a5a58'];
  s.add(new THREE.CylinderGeometry(0.34, 0.62, 3.4, 9), bark, 0, 1.7, 0, 0, 0, 0.06);
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + r() * 0.5; s.add(new THREE.CylinderGeometry(0.12, 0.26, 3.2, 6).translate(0, 1.6, 0).rotateZ(0.85).rotateY(a), bark, 0, 2.9, 0); const d = 2.5; s.ball(1.5 + r() * 0.5, ['#e87aa4', '#ffd6e4'], -Math.cos(a) * d, 5 + r() * 0.8, Math.sin(a) * d, { sy: 0.72, detail: 9 }); s.ball(0.9 + r() * 0.4, ['#f08ab0', '#fff0f6'], -Math.cos(a + 0.6) * 3.4, 4.5 + r(), Math.sin(a + 0.6) * 3.4, { sy: 0.7, detail: 8 }); }
  s.ball(2.2, ['#ee86ac', '#ffe4ee'], 0, 6.4, 0, { sy: 0.7, detail: 10 });
  return s.geometry();
}
function bamboo() {
  const s = new Shapes();
  for (let i = 0; i < 6; i++) { const a = i * 2.4; const q = 0.35 * Math.sqrt(i) * 1.6; const h = 8 + (i % 3) * 1.6; const x = Math.cos(a) * q; const z = Math.sin(a) * q; s.add(new THREE.CylinderGeometry(0.11, 0.15, h, 7), ['#5a9a3a', '#c0e070'], x, h / 2, z); for (let y = 1; y < h; y += 1.4) s.add(new THREE.CylinderGeometry(0.17, 0.17, 0.09, 7), '#4a8030', x, y, z); for (let k = 0; k < 5; k++) s.add(new THREE.ConeGeometry(0.22, 1.7, 4).scale(1, 1, 0.25).rotateZ(1.9).rotateY(k * 1.3 + i), ['#4f9a3a', '#a8e070'], x + Math.cos(k * 1.3 + i) * 0.6, h - k * 0.7, z - Math.sin(k * 1.3 + i) * 0.6); }
  return s.geometry();
}
// A roof with raised corners
function roof(s, w, y, h) {
  const g = new THREE.CylinderGeometry(w * 0.28, w * 0.78, h, 4, 5).rotateY(Math.PI / 4); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = 0.5 - p.getY(i) / h; const corner = Math.min(Math.abs(p.getX(i)), Math.abs(p.getZ(i))) / Math.max(0.01, Math.max(Math.abs(p.getX(i)), Math.abs(p.getZ(i)))); p.setY(i, p.getY(i) + t * t * (0.32 * h + corner ** 4 * h * 0.5)); }
  g.computeVertexNormals(); s.add(g, ROOF, 0, y + h / 2, 0); s.box(w * 1.06, 0.2, w * 1.06, '#f0e0b8', 0, y + h * 0.18, 0);
}
function pagoda(i) {
  const s = new Shapes(); s.box(13, 1.4, 13, ['#8a8a90', '#d0d0d4'], 0, 0.7, 0); let y = 1.4;
  const floors = i % 2 ? 3 : 5;
  for (let k = 0; k < floors; k++) { const w = 9 - k * 1.15; s.box(w, 3.2, w, ['#f0e4cc', '#fffaf0'], 0, y + 1.6, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) s.box(0.5, 3.2, 0.5, RED, a * w / 2, y + 1.6, b * w / 2); for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { s.box(a ? 0.2 : w * 0.4, 1.8, a ? w * 0.4 : 0.2, RED, a * w / 2, y + 1.5, b * w / 2); s.box(a ? 0.26 : w * 0.3, 1.3, a ? w * 0.3 : 0.26, '#ffe9b0', a * w / 2, y + 1.5, b * w / 2); } roof(s, w * 1.35, y + 3.1, 2.3); y += 4.4; }
  s.add(new THREE.CylinderGeometry(0.16, 0.3, 4, 8), ['#c88a20', '#ffe27a'], 0, y + 1.8, 0); for (let k = 0; k < 4; k++) s.add(new THREE.TorusGeometry(0.6 - k * 0.1, 0.1, 6, 14).rotateX(Math.PI / 2), '#ffd84a', 0, y + 1.2 + k * 0.6, 0);
  return s.mesh();
}
function teahouse() {
  const s = new Shapes(); s.box(12, 0.8, 9, ['#8a6a4a', '#c8a070'], 0, 0.8, 0); for (const x of [-5.4, 5.4]) for (const z of [-3.9, 3.9]) s.box(0.5, 4.6, 0.5, RED, x, 3, z); s.box(9.6, 3.6, 6.6, ['#f0e4cc', '#fffaf0'], 0, 2.9, -0.4); for (let x = -4; x <= 4; x += 2) s.box(0.16, 3.4, 0.2, '#7a5a3a', x, 2.9, 3); for (const y of [2, 3.2]) s.box(9, 0.12, 0.2, '#7a5a3a', 0, y, 3);
  const g = new Shapes(); roof(g, 12.5, 5, 4); s.merge(g); return s.mesh();
}
function torii(w) {
  const s = new Shapes(); for (const x of [-1, 1]) { s.add(new THREE.CylinderGeometry(0.85, 1.05, 13, 14), RED, x * w, 6.5, 0, 0, 0, x * 0.035); s.add(new THREE.CylinderGeometry(1.25, 1.35, 1.3, 14), '#26242e', x * (w + 0.2), 0.65, 0); }
  s.box(w * 2 + 3, 1.1, 1.1, RED, 0, 10, 0); s.box(1.4, 2.4, 0.8, ['#26242e', '#4a4658'], 0, 11.5, 0); s.box(1, 1.9, 0.9, '#ffd84a', 0, 11.5, 0);
  for (let i = -8; i < 8; i++) { const a = (i + 0.5) / 8; s.box((w * 2 + 8) / 16 + 0.1, 1.2, 1.7, RED, a * (w + 4), 13 + a * a * 1.3, 0, { rz: a * 0.3 }); s.box((w * 2 + 9) / 16 + 0.1, 0.5, 2.2, '#26242e', a * (w + 4.4), 13.8 + a * a * 1.3, 0, { rz: a * 0.3 }); }
  return s.mesh(glossy);
}

export const blossom = {
  haze: HAZE,
  fog: [130, 560],
  light: { sky: '#fff0f8', ground: '#9ac080', soft: 1.8, sun: '#fff2dc', strong: 2.6, from: [-0.5, 0.8, -0.4] },
  sky: () => skyWith(orb('#fffdf4', '255,236,220', 300, { edge: 0.12 }), { stops: [[0, '#5f9ae0'], [0.5, '#a4d0f4'], [0.85, '#ffe0ea'], [1, HAZE]], below: HAZE, clouds: { n: 17, light: '255,252,254', shade: '240,196,216', low: 0.29, flat: 0.8 } }),
  walls: ['#d8332a', '#fff8f0', '#26242e', '#fff8f0'],
  dust: ['#ffc2d8', '#8fd070', '#c8a878'],
  ramp: ['#d8332a', '#ffe9b0', '#fffbe6', ['#8a2018', '#e85a3a']],
  spots: { ice: 'petals' },
  road: () => roadTexture({ base: '#8c8490', marks: ['#827a86', '#98909c', '#766e7a', '#a49ca8'], line: '#ffffff', cracks: 7, extra(g, w, h) { const r = random(5); for (let i = 0; i < 260; i++) { g.fillStyle = ['#ffd0e0', '#ff9fc0', '#ffe8f0'][i % 3]; g.beginPath(); const x = r() * w; g.ellipse(r() < 0.7 ? (x < w / 2 ? x * 0.4 : w - (w - x) * 0.4) : x, r() * h, 5, 3, r() * 7, 0, 7); g.fill(); } } }),
  kerb: () => kerbTexture(['#d8332a', '#fff8f0']),
  verge: () => texture(256, 256, (g, w, h) => { speckle('#86c868', ['#7abc5e', '#94d676', '#6eb058'], 1700, 7, 5)(g, w, h); blades(1400, 5, ['#64a850', '#a4e080', '#7cc460'])(g, w, h); const r = random(9); for (let i = 0; i < 240; i++) { g.fillStyle = i % 2 ? '#ffc8dc' : '#ffa4c4'; g.beginPath(); g.ellipse(r() * w, r() * h, 3.4, 2.2, r() * 7, 0, 7); g.fill(); } }),
  ground: {
    hills: (x, z) => (Math.sin(x * 0.021 + 1) + Math.sin(z * 0.025 + 2) + Math.sin((x - z) * 0.013)) * 5.4 + 9,
    shape: (x, z, y, d, track) => basin(track, x, z, y, { depth: 5, most: 62, smooth }),
    color(c, x, z, y) { c.copy(lawn).lerp(moss, smooth(4, 24, y)).lerp(petal, 0.75 * smooth(0.25, 0.85, Math.sin(x * 0.045) * Math.sin(z * 0.05))).lerp(sand, 0.6 * smooth(0.6, 0.9, Math.sin(x * 0.026 + 2) * Math.sin(z * 0.028 + 1))); },
    map: () => texture(256, 256, (g, w, h) => { speckle('#f4f6ee', ['#e6ead8', '#ffffff', '#dce2cc'], 1500, 7, 5)(g, w, h); blades(1300, 3, ['#d6e0c4', '#ffffff', '#c8d6b4'])(g, w, h); }),
  },
  ads: [['KOI COLA', ['#ff7a5a', '#c8281c'], '#ffffff'], ['LOTUS TEA', ['#8fe0a0', '#2f8a5a'], '#ffffff'], ['LUCKY CAT TV', ['#ffd95a', '#e08a10'], '#d8332a'], ['PETAL SOAP', ['#ffa8cc', '#d84a8a'], '#ffffff']],

  decorate(ctx) {
    const { scene, track, land } = ctx; const { wall, half } = track;
    scene.add(mountains(land.cx, land.cz, HAZE, { rock: '#8fa0c4', meadow: '#9ab8b0', snowFrom: 0.62, glow: '#a0a8c8' }));
    const water = waterTexture('#4fb0c0', ['rgba(200,245,240,.55)', 'rgba(255,220,235,.6)', 'rgba(20,100,130,.35)']); water.repeat.set(7, 7);
    const pond = lake(ctx, new THREE.MeshPhongMaterial({ map: water, specular: '#ffffff', shininess: 100, transparent: true, opacity: 0.86 }), { level: 2.4, most: 62 }); ctx.taken.push([pond.x, pond.z, pond.r]);
    // A red bridge to a small island
    const isle = new Shapes(); isle.ball(9, ['#6a9a58', '#a8dc80'], 0, -3.4, 0, { sy: 0.5, detail: 14 }); const island = isle.mesh(); island.position.set(pond.x, pond.y - 1.6, pond.z); scene.add(island); const shrine = teahouse(); shrine.scale.setScalar(0.8); shrine.position.set(pond.x, pond.y - 0.7, pond.z); scene.add(shrine);
    const b = new Shapes(); const L = Math.max(10, pond.r - 4); for (let i = 0; i < 14; i++) { const t = (i + 0.5) / 14; const y = Math.sin(t * Math.PI) * 2.6; b.box(4, 0.3, L / 14 + 0.1, i % 2 ? RED : ['#8a2018', '#d8402a'], 0, y, 6 + t * L, { rx: -Math.cos(t * Math.PI) * 0.36 }); for (const x of [-1.9, 1.9]) { b.box(0.22, 1.3, 0.22, RED, x, y + 0.7, 6 + t * L); b.box(0.24, 0.2, L / 14 + 0.2, '#ffd84a', x, y + 1.4, 6 + t * L, { rx: -Math.cos(t * Math.PI) * 0.36 }); } } const bridge = b.mesh(); bridge.position.set(pond.x, pond.y - 1.4, pond.z); scene.add(bridge);
    const koi = new Shapes().ball(0.5, ['#ff6a2a', '#ffffff'], 0, 0, 0, { sz: 2.2, sy: 0.6, detail: 9 }).add(new THREE.ConeGeometry(0.5, 1, 4).scale(1, 1, 0.3).rotateX(-Math.PI / 2), '#ff8a4a', 0, 0, -1.4);
    const fish = Array.from({ length: 12 }, (_, i) => { const m = koi.mesh(glossy); m.castShadow = false; m.scale.setScalar(1.2); scene.add(m); return [m, i]; });

    landmarks(ctx, 5, 10, pagoda, { more: 30 });
    landmarks(ctx, 4, 8, teahouse, { more: 14 });
    gates(ctx, 6, () => torii(wall + 2.6));
    const stone = new Shapes(); const S = ['#8a8a92', '#d4d4da']; stone.box(1.3, 0.4, 1.3, S, 0, 0.2, 0).add(new THREE.CylinderGeometry(0.28, 0.36, 1.5, 10), S, 0, 1.1, 0).box(1.2, 0.3, 1.2, S, 0, 1.95, 0); for (const x of [-0.42, 0.42]) for (const z of [-0.42, 0.42]) stone.box(0.16, 0.8, 0.16, S, x, 2.5, z); stone.add(new THREE.ConeGeometry(1.1, 0.8, 4).rotateY(Math.PI / 4), S, 0, 3.3, 0).ball(0.2, S, 0, 3.8, 0, { detail: 7 });
    const light = new Shapes().box(0.64, 0.66, 0.64, ['#ffb84a', '#fff2b0'], 0, 2.48, 0); const lanterns = [];
    for (let s = 34; s < track.length - 20; s += 26) for (const side of [-1, 1]) { const q = track.at(s, side * (wall + 1.7)); lanterns.push({ x: q.x, y: q.y - 0.1, z: q.z, turn: q.h, size: 1.1 }); }
    scene.add(scatterByArea(stone.geometry(), matte, lanterns), scatterByArea(light.geometry(), lit(), lanterns, false));

    const trees = [[], []]; const stems = []; const bushes = []; const plants = [[], []];
    over(ctx, 470, (p, i) => { trees[i % 2].push({ ...p, y: p.y - 0.25, size: 0.95 + (i % 8) * 0.1, tint: hsl(0.94 + (i % 6) * 0.012, 0.35, 0.92 - (i % 4) * 0.03) }); }, { from: 5, gap: 3.6 });
    along(ctx, 230, 4, 14, (p, i) => { trees[i % 2].push({ ...p, y: p.y - 0.2, size: 0.8 + (i % 5) * 0.1 }); }, { gap: 3.4, keep: 3 });
    along(ctx, 420, 3, 40, (p, i) => { if (i % 2) stems.push({ ...p, y: p.y - 0.1, size: 0.8 + (i % 6) * 0.1 }); else bushes.push({ ...p, size: 0.8 + (i % 4) * 0.2, tint: i % 4 ? hsl(0.3, 0.2, 0.9) : hsl(0.93, 0.8, 0.86) }); });
    for (let i = 0; i < 4200; i++) { const side = i % 2 ? 1 : -1; const inside = i % 3 === 0; const q = track.at(ctx.r() * track.length, side * (inside ? half + 2 + ctx.r() * (wall - half - 3.2) : wall + 1.6 + ctx.r() ** 1.6 * 26)); const h = inside ? { d: 99, y: q.y } : land.height(q.x, q.z); if (h.d > wall + 1.4 && ctx.free(q.x, q.z, 0)) plants[i % 4 === 0 ? 1 : 0].push({ x: q.x, y: h.y - 0.05, z: q.z, size: (inside ? 0.5 : 0.75) + ctx.r() * 0.5, turn: i }); }
    scene.add(scatterByArea(cherry(3), matte, trees[0]), scatterByArea(cherry(8), matte, trees[1]), scatterByArea(bamboo(), matte, stems), scatterByArea(bush(), matte, bushes), scatterByArea(tuft(), tuftMaterial(null), plants[0], false, 60), scatterByArea(tuft(), tuftMaterial(['#ffffff', '#ffb0d0']), plants[1], false, 60));
    const petals = drifting(ctx, 620, { color: ['#ffc2d8', '#ff9abf', '#ffe6ee'], size: 0.42, add: false, far: 30, high: 12, map: texture(32, 32, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(16, 16, 12, 7, 0.5, 0, 7); g.fill(); }, { repeat: false }) }, (p, i, t) => { const k = (t * 0.06 + p.a) % 1; return [p.x + Math.sin(t * 0.9 + p.a * 5) * 2.6 + k * 5, p.floor + 12 * (1 - k), p.z + Math.cos(t * 0.8 + i) * 2.4]; });
    return (time) => {
      water.offset.set(time * 0.008, time * 0.005); petals(time);
      for (const [m, i] of fish) { const a = time * (0.16 + (i % 3) * 0.04) + i * 0.9; const q = pond.r * (0.45 + (i % 4) * 0.13); m.position.set(pond.x + Math.cos(a) * q, pond.y - 2.5 + Math.max(0, Math.sin(time * 0.9 + i * 2) - 0.8) * 4, pond.z + Math.sin(a) * q); m.rotation.y = -a + Math.sin(time * 4 + i) * 0.15; }
    };
  },
};
