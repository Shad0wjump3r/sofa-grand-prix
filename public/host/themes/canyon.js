import * as THREE from '/vendor/three/three.module.js';
import { Shapes, matte, texture } from '../shapes.js';
import { mountains, scatterByArea } from '../scenery.js';
import { blotches, kerbTexture, roadTexture, smooth, speckle } from '../textures.js';
import { along, drifting, gates, hsl, landmarks, orb, over, skyWith } from './kit.js';

const HAZE = '#ffd3a2';
const sand = new THREE.Color('#e89a5c'); const light = new THREE.Color('#f7c48a'); const rust = new THREE.Color('#a9431f'); const cream = new THREE.Color('#f2b27c');
const mesa = (x, z) => Math.sin(x * 0.0125 + 0.6) * Math.sin(z * 0.014 + 1.1) + 0.42 * Math.sin((x - z) * 0.021);

function cactus(kind) {
  const s = new Shapes(); const green = ['#2f7a3c', '#6fc05a'];
  s.add(new THREE.CapsuleGeometry(0.55, 4.2, 6, 10), green, 0, 2.6, 0);
  for (const [x, y, h] of kind ? [[1, 2.4, 1.6], [-1, 3.1, 1.2]] : [[1, 3, 1.4]]) {
    s.add(new THREE.CapsuleGeometry(0.34, 0.8, 4, 8), green, x * 0.8, y, 0, 0, 0, Math.PI / 2);
    s.add(new THREE.CapsuleGeometry(0.36, h, 4, 8), green, x * 1.4, y + h / 2 + 0.1, 0);
  }
  s.ball(0.3, ['#ff5a8a', '#ffc0d4'], 0, 5.35, 0, { detail: 8 });
  return s.geometry();
}
function rock() {
  const g = new THREE.IcosahedronGeometry(1.4, 1); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 1 + 0.22 * Math.sin(p.getX(i) * 4 + p.getY(i) * 3) + 0.12 * Math.sin(p.getZ(i) * 7); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.75, p.getZ(i) * k); }
  g.computeVertexNormals();
  return new Shapes().add(g, ['#a04a26', '#f0a068'], 0, 0.5, 0).geometry();
}
// Layered stone, for arches and pillars
const strata = texture(64, 256, (g, w, h) => { const c = ['#b4512a', '#e08a50', '#c9653a', '#f2b27c', '#a3431f', '#d97a44']; for (let y = 0, i = 0; y < h; i++) { const q = 9 + ((i * 37) % 23); g.fillStyle = c[i % 6]; g.fillRect(0, y, w, q); y += q; } });
const stone = new THREE.MeshLambertMaterial({ map: strata });
const rough = (g, k = 0.35) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const n = Math.sin(p.getX(i) * 1.3 + p.getY(i) * 0.7) * Math.cos(p.getZ(i) * 1.1 + p.getY(i) * 0.9); p.setXYZ(i, p.getX(i) + n * k, p.getY(i), p.getZ(i) + n * k); } g.computeVertexNormals(); return g; };

function tower() {
  const s = new Shapes(); const wood = ['#6d4326', '#b57a48'];
  for (const x of [-1.8, 1.8]) for (const z of [-1.8, 1.8]) s.box(0.4, 8, 0.4, wood, x, 4, z);
  for (const y of [2.6, 5.4]) { s.box(4, 0.3, 0.3, wood, 0, y, 1.8); s.box(4, 0.3, 0.3, wood, 0, y, -1.8); s.box(0.3, 0.3, 4, wood, 1.8, y, 0); s.box(0.3, 0.3, 4, wood, -1.8, y, 0); }
  s.add(new THREE.CylinderGeometry(3, 3, 4.6, 18), ['#7a4a2a', '#c08850'], 0, 10.3, 0);
  for (const y of [8.8, 10.4, 12]) s.add(new THREE.CylinderGeometry(3.08, 3.08, 0.25, 18), '#4d4650', 0, y, 0);
  s.add(new THREE.ConeGeometry(3.5, 2.2, 18), ['#8a2f1c', '#d8583a'], 0, 13.7, 0);
  return s.mesh();
}
function saloon(i) {
  const s = new Shapes(); const wall = [['#8a5230', '#cf9258'], ['#5f7f8a', '#9cc4c8'], ['#a8432c', '#e07a54']][i % 3];
  s.box(9, 5.4, 7, wall, 0, 2.7, -1); s.box(9.6, 7.6, 0.4, wall, 0, 3.8, 2.6); s.box(10, 0.5, 0.7, '#fff0d0', 0, 7.7, 2.6);
  s.box(10.4, 0.3, 3, ['#6d4326', '#9a683c'], 0, 4.1, 4.2, { rx: 0.12 }); s.box(10, 0.3, 3, ['#6d4326', '#9a683c'], 0, 0.2, 4.2);
  for (const x of [-4.7, -1.6, 1.6, 4.7]) s.box(0.25, 4, 0.25, '#fff0d0', x, 2.1, 5.5);
  s.box(1.8, 2.8, 0.2, '#4a2a18', 0, 1.6, 2.85);
  for (const x of [-3, 3]) { s.box(1.7, 1.7, 0.2, '#fff0d0', x, 2.3, 2.84); s.box(1.4, 1.4, 0.2, ['#5f8fa8', '#bfe4f0'], x, 2.3, 2.88); s.box(1.5, 1.2, 0.2, ['#5f8fa8', '#bfe4f0'], x, 5.9, 2.84); }
  return s.mesh();
}

export const canyon = {
  haze: HAZE,
  fog: [150, 620],
  light: { sky: '#ffe6cc', ground: '#c0683a', soft: 1.6, sun: '#fff0d0', strong: 3, from: [-0.5, 0.75, 0.45] },
  sky: () => skyWith(orb('#fffbe8', '255,226,160', 330, { edge: 0.13 }), { stops: [[0, '#2f7fd0'], [0.55, '#7fbde8'], [0.85, '#ffdcae'], [1, HAZE]], below: HAZE, clouds: { n: 11, light: '255,246,232', shade: '232,176,140', low: 0.26, flat: 0.5 } }),
  walls: ['#d8432a', '#fff0d8', '#2fa8a0', '#fff0d8'],
  dust: ['#e89a5c', '#f7c48a', '#b85a2c'],
  ramp: ['#b8431f', '#ffe27a', '#fff3c0', ['#7a4a2a', '#c98f58']],
  spots: { sand: 'redSand' },
  road: () => roadTexture({ base: '#8d7068', marks: ['#7f645c', '#9a7c72', '#75594f', '#a88878'], line: '#ffe27a', cracks: 14, extra: blotches(9, 4, '226,150,96', 90, 1.6) }),
  kerb: () => kerbTexture(['#d8432a', '#fff0d8']),
  verge: () => texture(256, 256, (g, w, h) => { speckle('#e29356', ['#d48248', '#f0a86c', '#c87440', '#f7bd86'], 2600, 7, 3)(g, w, h); blotches(8, 3, '250,200,150', 60)(g, w, h); }),
  ground: {
    hills: (x, z) => (Math.sin(x * 0.02 + 1) + Math.sin(z * 0.024 + 2)) * 3.4 + 6,
    // Flat-topped rocks with steep sides
    shape(x, z, y, d, track) {
      const far = smooth(track.wall + 24, track.wall + 46, d);
      return y + far * (30 * smooth(0.3, 0.44, mesa(x, z)) + 26 * smooth(0.78, 0.9, mesa(x, z)));
    },
    color(c, x, z, y) {
      const band = Math.sin(y * 0.85 + Math.sin(x * 0.03) * 1.2) * 0.5 + 0.5;
      c.copy(sand).lerp(light, 0.5 + 0.5 * Math.sin(x * 0.03) * Math.sin(z * 0.034));
      const steep = smooth(0.26, 0.34, mesa(x, z)) * smooth(9, 15, y);
      if (steep) c.lerp(band > 0.5 ? rust : cream, steep * (0.35 + 0.6 * Math.abs(band - 0.5) * 2));
    },
    map: () => texture(256, 256, (g, w, h) => { speckle('#fbf3ea', ['#efe0d0', '#ffffff', '#e6d2be'], 2600, 7, 3)(g, w, h); }),
  },
  ads: [['CACTUS COLA', ['#58c06a', '#1f6a3a'], '#ffffff'], ['DUSTY BOOTS', ['#d98a4a', '#8a3f1c'], '#ffe9b0'], ['GOLD RUSH FM', ['#ffd95a', '#d07a10'], '#ffffff'], ['BOLT TYRES', ['#4a8dff', '#1b3fa8'], '#ffe36a']],

  decorate(ctx) {
    const { scene, track, land } = ctx; const { wall } = track;
    scene.add(mountains(land.cx, land.cz, HAZE, { rock: '#c06a44', meadow: '#d88a58', snowFrom: 2, glow: '#b06a48' }));
    // Stone arches over the road
    gates(ctx, 4, (i) => {
      const g = new THREE.Group();
      const arch = new THREE.Mesh(rough(new THREE.TorusGeometry(wall + 5.5, 3.6, 12, 44, Math.PI).scale(1, 0.95, 1), 0.7), stone);
      arch.position.y = -1; arch.castShadow = arch.receiveShadow = true; g.add(arch);
      if (i % 2) { const more = arch.clone(); more.position.z = 6; more.scale.set(1.12, 0.86, 0.9); g.add(more); }
      return g;
    });
    landmarks(ctx, 6, 8, (i) => (i % 3 === 1 ? tower() : saloon(i)), { more: 14 });
    landmarks(ctx, 11, 7, (i) => {
      const g = new THREE.Group(); const h = 18 + (i % 4) * 6;
      const p = new THREE.Mesh(rough(new THREE.CylinderGeometry(3.4, 5.4, h, 14, 12), 0.8), stone); p.position.y = h / 2 - 1; g.add(p);
      const cap = new THREE.Mesh(rough(new THREE.CylinderGeometry(4.9, 4.2, 3.4, 14, 3), 0.5), stone); cap.position.y = h; g.add(cap);
      p.castShadow = cap.castShadow = true; return g;
    }, { near: 10, more: 60 });
    const cacti = [[], []]; const rocks = []; const bushes = [];
    along(ctx, 420, 3.5, 60, (p, i) => { const tint = hsl(0.28 + (i % 7) * 0.01, 0.2, 0.86); if (i % 3 === 0) rocks.push({ ...p, y: p.y - 0.3, size: 0.6 + (i % 9) * 0.2 }); else if (i % 3 === 1) cacti[i % 2].push({ ...p, size: 0.7 + (i % 8) * 0.09, tint }); else bushes.push({ ...p, size: 0.6 + (i % 6) * 0.12 }); });
    over(ctx, 260, (p, i) => { (i % 3 ? cacti[i % 2] : rocks).push({ ...p, y: p.y - 0.2, size: i % 3 ? 1 + (i % 5) * 0.12 : 1.2 + (i % 7) * 0.5 }); }, { from: 30 });
    const dry = new Shapes(); for (const [x, z, q] of [[0, 0, 0.7], [0.6, 0.2, 0.5], [-0.5, 0.3, 0.5]]) dry.ball(q, ['#9a7a3a', '#dcc070'], x, q * 0.6, z, { detail: 7 });
    scene.add(scatterByArea(cactus(0), matte, cacti[0]), scatterByArea(cactus(1), matte, cacti[1]), scatterByArea(rock(), matte, rocks), scatterByArea(dry.geometry(), matte, bushes));

    // Tumbleweeds crossing the land, and birds circling above
    const ball = new Shapes(); for (let i = 0; i < 7; i++) ball.add(new THREE.TorusGeometry(0.9, 0.07, 5, 16), i % 2 ? '#c8a050' : '#8f6a30', 0, 0, 0, i * 0.9, i * 1.3, 0);
    const weeds = Array.from({ length: 9 }, (_, i) => { const m = ball.mesh(); scene.add(m); return [m, track.at((i / 9) * track.length + 60), i]; });
    const bird = new Shapes(); bird.box(0.5, 0.2, 1.6, '#2a2026', 0, 0, 0); for (const s of [-1, 1]) bird.box(2.6, 0.1, 0.8, ['#2a2026', '#4a3a40'], s * 1.5, 0.25, 0, { rz: s * 0.2 });
    const birds = Array.from({ length: 6 }, (_, i) => { const m = bird.mesh(); m.castShadow = false; scene.add(m); return [m, track.at((i / 6) * track.length), i]; });
    const dust = drifting(ctx, 260, { color: ['#ffdcb0', '#f0b880'], size: 0.5, add: false, far: 40, high: 7 }, (p, i, t) => [p.x + Math.sin(t * 0.3 + p.a) * 9, p.y + Math.sin(t + p.a) * 0.6, p.z + Math.cos(t * 0.24 + p.a) * 9]);
    return (time) => {
      for (const [m, p, i] of weeds) { const t = ((time * 0.045 + i * 0.37) % 1) * 2 - 1; const q = t * 70; m.position.set(p.x - p.tz * q, p.y + 1 + Math.abs(Math.sin(time * 3 + i)) * 1.3, p.z + p.tx * q); m.rotation.set(time * 3, i, time * 2); m.visible = Math.abs(q) > wall + 3; }
      for (const [m, p, i] of birds) { const a = time * 0.25 + i; m.position.set(p.x + Math.cos(a) * 34, p.y + 38 + i * 3, p.z + Math.sin(a) * 34); m.rotation.set(0, -a, 0.25); }
      dust(time);
    };
  },
};
