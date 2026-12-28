import * as THREE from '/vendor/three/three.module.js';
import { Shapes, glossy, matte, texture } from '../shapes.js';
import { balloon, random, roundTree, scatterByArea } from '../scenery.js';
import { blotches, roadTexture, speckle } from '../textures.js';
import { drifting, gates, hsl, landmarks, orb, skyWith } from './kit.js';

const HAZE = '#dceaff';
const RAINBOW = ['#ff5a6a', '#ffa03a', '#ffe84a', '#5fe07a', '#4fb8ff', '#a878ff'];
const GOLD = ['#d8921c', '#fff0a0'];

function puff(seed) { const s = new Shapes(); const r = random(seed); s.ball(2.6, ['#c4d4f4', '#ffffff'], 0, 0, 0, { sy: 0.7, detail: 12 }); for (let i = 0; i < 8; i++) { const a = i * 0.8 + r(); const d = 1.9 + r() * 1.3; s.ball(1.2 + r() * 0.9, ['#c8d6f4', '#ffffff'], Math.cos(a) * d, (r() - 0.35) * 0.9, Math.sin(a) * d * 0.8, { sy: 0.75, detail: 10 }); } return s.geometry(); }
function castle(i) {
  const s = new Shapes(); const wall = ['#b8c4e8', '#ffffff']; const roof = [['#2b5fc8', '#7ab0ff'], ['#c83a7a', '#ff9ac8'], ['#7a3ac8', '#c8a0ff']][i % 3];
  const tower = (x, z, q, h) => { s.add(new THREE.CylinderGeometry(q, q * 1.06, h, 16), wall, x, h / 2, z); s.add(new THREE.CylinderGeometry(q * 1.22, q, 1, 16), ['#d8b04a', '#ffe9a0'], x, h, z); s.add(new THREE.ConeGeometry(q * 1.35, q * 3.2, 16), roof, x, h + q * 1.6 + 0.5, z); s.ball(q * 0.24, GOLD, x, h + q * 3.3 + 0.5, z, { detail: 9 }); for (const a of [-0.6, 0.6]) s.box(q * 0.36, q * 0.8, 0.2, '#3a4a8a', x + Math.sin(a) * q, h * 0.7, z + Math.cos(a) * q, { ry: a }); };
  s.box(13, 7, 9, wall, 0, 3.5, 0); for (let x = -5.6; x <= 5.6; x += 1.86) for (const z of [-4.3, 4.3]) s.box(1, 1, 0.6, wall, x, 7.5, z); tower(-6.5, 4.5, 2, 11); tower(6.5, 4.5, 2, 11); tower(-6.5, -4.5, 1.8, 13); tower(6.5, -4.5, 1.8, 13); tower(0, -1, 3, 17);
  s.box(3.2, 4, 0.4, ['#6a4a2a', '#b08a50'], 0, 2, 4.6); s.ball(1.6, ['#6a4a2a', '#b08a50'], 0, 4, 4.6, { sz: 0.14, detail: 12 });
  return s;
}
function island(seed) { const s = new Shapes(); const r = random(seed); const g = new THREE.ConeGeometry(9, 13, 11, 5).toNonIndexed(); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.2 * Math.sin(p.getX(i) * 0.9 + seed) + 0.16 * Math.sin(p.getY(i) * 1.3 + p.getZ(i)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.rotateX(Math.PI); g.computeVertexNormals(); s.add(g, ['#7a6a9a', '#d8c8b8'], 0, -6.6, 0); s.add(new THREE.CylinderGeometry(9.9, 9.4, 1.4, 22), ['#5fae5a', '#a8ec80'], 0, -0.3, 0); for (let i = 0; i < 10; i++) s.ball(1.5 + r(), ['#5fae5a', '#a0e878'], Math.cos(i * 0.63) * 8.8, -0.4, Math.sin(i * 0.63) * 8.8, { sy: 0.5, detail: 8 }); return s; }

export const cloud = {
  haze: HAZE,
  fog: [230, 950],
  glow: 0.12,
  light: { sky: '#ffffff', ground: '#c8d8ff', soft: 1.9, sun: '#fff2d0', strong: 2.4, from: [0.5, 0.8, 0.35] },
  sky: () => skyWith(orb('#ffffff', '255,240,190', 420, { edge: 0.13 }), {
    stops: [[0, '#2f78e0'], [0.45, '#6fb0f8'], [0.8, '#c0dcff'], [1, '#ffe8dc']], below: '#f0f0ff', seed: 5, clouds: { n: 26, light: '255,255,255', shade: '196,210,244', low: 0.32, flat: 1.1 },
    paint(g, w, h, r) { // a sea of clouds below
      const s = g.createLinearGradient(0, h * 0.5, 0, h); s.addColorStop(0, '#ffe8dc'); s.addColorStop(0.12, '#f4f4ff'); s.addColorStop(1, '#a8c4f4'); g.fillStyle = s; g.fillRect(0, h * 0.505, w, h);
      for (let i = 0; i < 170; i++) { const x = r() * w; const y = h * (0.515 + r() ** 1.6 * 0.4); const q = 14 + (y / h - 0.5) * 190; const p = g.createRadialGradient(x, y, 0, x, y, q); p.addColorStop(0, 'rgba(255,255,255,.85)'); p.addColorStop(1, 'rgba(236,240,255,0)'); g.fillStyle = p; for (const o of [-w, 0, w]) { g.save(); g.translate(x + o, y); g.scale(1, 0.45); g.translate(-x, -y); g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); g.restore(); } }
    },
  }),
  walls: ['#ffffff', '#4fb8ff', '#ffffff', '#ffb03a'],
  dust: ['#ffffff', '#dce8ff', '#ffe9b0'],
  ramp: ['#4fa8ff', '#ffffff', '#fff3b0', ['#b8c4e8', '#ffffff']],
  road: () => roadTexture({ base: '#b8c0dc', marks: ['#aeb6d4', '#c4cce6', '#a4acca', '#d0d8ee'], line: '#ffd23a', cracks: 0, extra(g, w, h) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 4; for (let y = 0; y < 8; y++) { g.beginPath(); g.moveTo(0, y * 64); g.lineTo(w, y * 64); g.stroke(); for (let x = 0; x < 5; x++) { g.beginPath(); g.moveTo(x * 128 + (y % 2) * 64, y * 64); g.lineTo(x * 128 + (y % 2) * 64, y * 64 + 64); g.stroke(); } } } }),
  kerb: () => texture(8, 384, (g) => RAINBOW.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * 64, 8, 65); })),
  verge: () => texture(256, 256, (g, w, h) => { speckle('#eef2ff', ['#e4eafc', '#ffffff', '#dce4fa'], 1200, 7, 5)(g, w, h); blotches(14, 4, '255,255,255', 60)(g, w, h); blotches(8, 9, '180,200,240', 36)(g, w, h); }),
  ads: [['ANGEL AIR', ['#8ad0ff', '#2b6fe0'], '#ffffff'], ['SILVER LINING', ['#d0d8ea', '#7a8ab0'], '#ffffff'], ['SUNRISE JUICE', ['#ffb84a', '#f0702a'], '#ffffff'], ['RAINBOW BANK', ['#ff8ac0', '#a04ad8'], '#fff3a0']],

  decorate(ctx) {
    const { scene, track, land, r } = ctx; const { wall } = track;
    // Clouds carry the road and drift beside and below it
    const puffs = [[], []];
    for (let s = 0; s < track.length; s += 5.5) for (const side of [-1, 0, 1]) { const q = track.at(s + r() * 3, side * (wall - 0.5 + r() * 2.4)); puffs[Math.round(s) % 2].push({ x: q.x, y: q.y - (side ? 2.5 : 3.7) - r() * 0.8, z: q.z, size: side ? 1.05 + r() * 0.5 : 1.3 + r() * 0.5, turn: r() * 7, tint: hsl(0.6 + r() * 0.1, 0.4, 0.95) }); }
    for (let i = 0; i < 620; i++) { const q = track.at(r() * track.length, (r() < 0.5 ? -1 : 1) * (wall + 14 + r() ** 1.3 * 190)); const { d, y } = land.height(q.x, q.z); if (d < wall + 11) continue; puffs[i % 2].push({ x: q.x, y: y - 8 - r() * 30, z: q.z, size: 2 + r() * 5, turn: r() * 7, tint: hsl([0.6, 0.95, 0.08][i % 3], 0.5, 0.94) }); }
    scene.add(scatterByArea(puff(3), matte, puffs[0], false), scatterByArea(puff(9), matte, puffs[1], false));

    // Floating islands with castles, trees and waterfalls
    const floats = []; const falls = texture(32, 128, (g, w, h) => { g.fillStyle = '#8fd8ff'; g.fillRect(0, 0, w, h); const q = random(3); for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.75)' : 'rgba(80,170,240,.5)'; g.fillRect(q() * w, q() * h, 2 + q() * 3, 14 + q() * 40); } });
    landmarks(ctx, 13, 12, (i) => {
      const g = new THREE.Group(); const m = new THREE.Group(); m.add(island(i + 2).mesh()); g.add(m); floats.push([m, i]);
      if (i % 3 === 0) { const c = castle(i / 3).mesh(glossy); c.scale.setScalar(0.72); m.add(c); } else { const t = roundTree(i); for (let k = 0; k < 4; k++) { const o = new THREE.Mesh(t, matte); o.castShadow = true; o.position.set(Math.cos(k * 1.7 + i) * 5, 0.3, Math.sin(k * 1.7 + i) * 5); o.scale.setScalar(0.65 + (k % 3) * 0.16); m.add(o); } const f = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 24).translate(0, -12, 0), new THREE.MeshBasicMaterial({ map: falls, transparent: true, opacity: 0.85, side: THREE.DoubleSide })); f.position.set(0, 0.3, 10.4); m.add(f); }
      return g;
    }, { near: 4, more: 50 });

    // Rainbows and golden rings over the road
    const bow = (() => { const g = new THREE.Group(); RAINBOW.forEach((c, i) => { const t = new THREE.Mesh(new THREE.TorusGeometry(wall + 12 - i * 1.5, 0.8, 8, 60, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85 })); g.add(t); }); return g; })();
    const rings = [];
    gates(ctx, 9, (i) => { if (i % 2) { const b = bow.clone(); const g = new THREE.Group(); b.position.y = -3; g.add(b); return g; } const g = new THREE.Group(); const ring = new THREE.Mesh(new THREE.TorusGeometry(wall + 2.6, 0.7, 12, 60), new THREE.MeshPhongMaterial({ color: '#ffcf3a', emissive: '#a86a10', shininess: 100, specular: '#ffffff' })); ring.position.y = 3; g.add(ring); const s = new Shapes(); for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.283; s.ball(0.9, ['#ffffff', '#dce8ff'], Math.cos(a) * (wall + 2.6), 3 + Math.sin(a) * (wall + 2.6), 0, { detail: 9 }); } g.add(s.mesh(glossy)); rings.push(ring); return g; });
    const big = bow.clone(); big.scale.setScalar(9); big.position.set(land.cx - 180, -40, 520); scene.add(big);

    const ships = [0, 1, 2].map((i) => { const s = new Shapes(); s.ball(7, [RAINBOW[i * 2], '#ffffff'], 0, 7, 0, { sz: 2.3, detail: 20 }); for (const k of [-1, 1]) { s.box(0.4, 3, 4, RAINBOW[i * 2], k * 4, 7, -14, { rz: k * 1.1 }); } s.box(0.4, 5, 4, RAINBOW[i * 2], 0, 11, -14); s.round(3.4, 2.4, 9, 0.6, ['#8a5a34', '#d8a860'], 0, -1.2, 1); const m = s.mesh(glossy); m.castShadow = false; scene.add(m); return [m, i]; });
    const balloons = Array.from({ length: 7 }, (_, i) => { const m = balloon(RAINBOW[i % 6], '#ffffff'); m.castShadow = false; const p = track.at((i / 7) * track.length, (i % 2 ? 1 : -1) * (55 + (i % 3) * 20)); m.position.set(p.x, p.y + 14, p.z); scene.add(m); return [m, p.y + 14, i]; });
    const bird = new Shapes().ball(0.4, '#ffffff', 0, 0, 0, { sz: 2, detail: 8 }); const birds = Array.from({ length: 12 }, (_, i) => { const g = new THREE.Group(); g.add(bird.mesh()); const w = [-1, 1].map((k) => { const m = new Shapes().box(1.9, 0.08, 0.7, ['#c8d8ff', '#ffffff'], k * 1, 0, 0).mesh(); g.add(m); return m; }); scene.add(g); return [g, w, i]; });
    const glitter = drifting(ctx, 320, { color: ['#fff3b0', '#ffffff', '#ffd0ea'], size: 0.5, far: 30, high: 14 }, (p, i, t) => [p.x + Math.sin(t * 0.4 + p.a) * 3, p.y + Math.sin(t * 0.8 + i) * 1.6, p.z + Math.cos(t * 0.35 + p.a) * 3]);
    return (time) => {
      falls.offset.y = time * 0.9; glitter(time);
      for (const [m, i] of floats) m.position.y = Math.sin(time * 0.6 + i * 1.7) * 0.9 - 1;
      rings.forEach((m, i) => { m.material.emissiveIntensity = 0.8 + 0.4 * Math.sin(time * 3 + i); });
      for (const [m, i] of ships) { const a = time * 0.035 + i * 2.1; m.position.set(land.cx + Math.cos(a) * 330, 70 + i * 22, land.cz + Math.sin(a) * 330); m.rotation.y = -a; }
      for (const [m, y, i] of balloons) { m.position.y = y + Math.sin(time * 0.5 + i * 2) * 3; m.rotation.y = time * 0.1 + i; }
      for (const [g, w, i] of birds) { const p = track.at(time * 15 + Math.floor(i / 4) * (track.length / 3) + (i % 4) * 3, (i % 4 - 1.5) * 3.4 + Math.sin(time * 0.4) * 9); g.position.set(p.x, p.y + 10 + Math.sin(time + i) * 0.8, p.z); g.rotation.y = p.h; w[0].rotation.z = Math.sin(time * 9 + i) * 0.55; w[1].rotation.z = -w[0].rotation.z; }
    };
  },
};
