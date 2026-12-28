import * as THREE from '/vendor/three/three.module.js';
import { Shapes, glossy, matte, texture } from '../shapes.js';
import { bush, mountains, scatterByArea, tuft, tuftMaterial } from '../scenery.js';
import { blades, blotches, kerbTexture, roadTexture, smooth, speckle, waterTexture } from '../textures.js';
import { along, basin, drifting, gates, hsl, lake, landmarks, orb, over, skyWith } from './kit.js';

const HAZE = '#cfeebc';
const moss = new THREE.Color('#4fae48'); const deep = new THREE.Color('#1f6f3a'); const earth = new THREE.Color('#8a6a3c'); const lime = new THREE.Color('#9edb58');
const STONE = ['#6f7468', '#b8bca4'];

function giant() { // a jungle tree with roots and several crowns
  const s = new Shapes();
  s.add(new THREE.CylinderGeometry(0.7, 1.3, 11, 9), ['#4a3420', '#8a6a42'], 0, 5.5, 0);
  for (let i = 0; i < 5; i++) s.add(new THREE.ConeGeometry(0.55, 3, 5), ['#4a3420', '#7a5a38'], Math.cos(i * 1.26) * 1.3, 1, Math.sin(i * 1.26) * 1.3, Math.sin(i * 1.26) * 0.5, 0, -Math.cos(i * 1.26) * 0.5);
  for (const [x, y, z, q] of [[0, 12.5, 0, 4], [3, 10.6, 1, 2.6], [-2.8, 11, -1.2, 2.8], [0.4, 10, -3, 2.4], [-0.6, 14.4, 0.6, 2.8]]) s.ball(q, ['#14552c', '#5fc24a'], x, y, z, { sy: 0.62, detail: 9 });
  for (let i = 0; i < 6; i++) s.box(0.1, 4 + (i % 3), 0.1, '#4f8a38', Math.cos(i) * 3, 8.4, Math.sin(i) * 3);
  return s.geometry();
}
function fan(leaves, length, tones) { // big leaves that bend outwards
  const s = new Shapes();
  for (let i = 0; i < leaves; i++) {
    const g = new THREE.PlaneGeometry(length * 0.3, length, 2, 5).translate(0, length / 2, 0); const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const t = p.getY(k) / length; p.setX(k, p.getX(k) * Math.sin(0.25 + t * 2.7) * 1.1); p.setZ(k, t * t * length * 0.55 - Math.abs(p.getX(k)) * 0.35); p.setY(k, t * length * (0.95 - t * 0.35)); }
    g.computeVertexNormals(); s.add(g, tones, 0, 0, 0, 0, (i / leaves) * Math.PI * 2, 0);
  }
  return s;
}
function pyramid() {
  const s = new Shapes();
  for (let i = 0; i < 6; i++) { const q = 20 - i * 3; s.box(q, 2.4, q, i % 2 ? STONE : ['#646a5c', '#a4aa90'], 0, 1.2 + i * 2.4, 0, { topX: 0.95, topZ: 0.95 }); s.box(q * 0.97, 0.3, q * 0.97, '#5f9a48', 0, 2.5 + i * 2.4, 0); }
  s.box(3.6, 15, 9, ['#7d8272', '#cfd2ba'], 0, 6.6, 6.2, { rx: -0.66 });
  for (let i = 0; i < 14; i++) s.box(3.2, 0.25, 0.6, '#5b6052', 0, 0.6 + i, 11.1 - i * 0.74);
  s.box(4.4, 4, 4.4, STONE, 0, 16.2, 0); s.box(5.2, 0.8, 5.2, ['#8a8f7c', '#d8dbc4'], 0, 18.5, 0); s.box(1.6, 2.6, 0.3, '#1f2a22', 0, 15.6, 2.2);
  s.ball(0.9, ['#d88a10', '#fff08a'], 0, 19.9, 0, { detail: 10 });
  return s.mesh();
}
function head() {
  const s = new Shapes();
  s.round(6, 8, 5, 0.9, STONE, 0, 4, 0, { topX: 0.86 }); s.round(6.6, 1.4, 5.6, 0.5, ['#7a8070', '#c8ccb4'], 0, 7.4, 0); s.round(1.3, 3, 1.4, 0.4, ['#7a8070', '#d0d4bc'], 0, 4.2, 2.8, { topX: 0.7 });
  for (const x of [-1.6, 1.6]) { s.round(1.6, 1, 0.5, 0.2, '#2f3a30', x, 5.4, 2.45); s.ball(0.32, ['#e88a10', '#ffe27a'], x, 5.4, 2.66, { detail: 7 }); s.round(1, 3, 1.2, 0.4, STONE, x * 2.05, 4, 0); }
  s.round(3.2, 0.9, 0.5, 0.2, '#2f3a30', 0, 1.9, 2.5); s.ball(2.2, ['#2f7a34', '#7fce52'], -0.8, 8.1, -0.4, { sy: 0.3, detail: 9 });
  return s.mesh();
}

export const jungle = {
  haze: HAZE,
  fog: [70, 430],
  light: { sky: '#e6ffd8', ground: '#4f8a3a', soft: 1.7, sun: '#fff6c8', strong: 2.5, from: [0.35, 0.9, 0.3] },
  sky: () => skyWith(orb('#ffffee', '255,250,190', 340, { edge: 0.1 }), { stops: [[0, '#3f9fc8'], [0.55, '#8fd4d0'], [1, HAZE]], below: HAZE, clouds: { n: 16, light: '255,255,246', shade: '180,214,186', low: 0.3 } }),
  walls: ['#6f7468', '#c8b070', '#4f8a48', '#c8b070'],
  dust: ['#4a8a3a', '#7ac457', '#7a5a34'],
  ramp: ['#3f7a48', '#ffd34a', '#fff3b0', ['#5f6456', '#b0b49c']],
  spots: { ice: 'water', mud: 'mud' },
  road: () => roadTexture({ base: '#8a806c', marks: ['#7b725e', '#988e78', '#6f6652', '#a69c84'], line: '#f2e2a0', cracks: 16, extra(g, w, h) { // old paving
    g.strokeStyle = 'rgba(60,54,38,.5)'; g.lineWidth = 3;
    for (let y = 0; y < 8; y++) { g.beginPath(); g.moveTo(0, y * 64); g.lineTo(w, y * 64); g.stroke(); for (let x = 0; x < 6; x++) { g.beginPath(); g.moveTo(x * 102 + (y % 2) * 51, y * 64); g.lineTo(x * 102 + (y % 2) * 51, y * 64 + 64); g.stroke(); } }
    blotches(12, 3, '96,150,70', 46)(g, w, h);
  } }),
  kerb: () => kerbTexture(['#c8b070', '#5f7a4a']),
  verge: () => texture(256, 256, (g, w, h) => { speckle('#4a9a44', ['#3f8a3a', '#5cb050', '#6a7a3c', '#357a34'], 2000, 7, 5)(g, w, h); blades(1900, 5, ['#2f7a34', '#6cc84e', '#4aa040', '#8ada58'])(g, w, h); }),
  ground: {
    hills: (x, z) => (Math.sin(x * 0.024 + 1) + Math.sin(z * 0.028 + 2) + Math.sin((x + z) * 0.015)) * 6 + 11,
    shape: (x, z, y, d, track) => basin(track, x, z, y, { depth: 6, most: 60, smooth }),
    color(c, x, z, y) { c.copy(moss).lerp(deep, smooth(4, 26, y)).lerp(lime, 0.4 * smooth(0.2, 1, Math.sin(x * 0.04) * Math.sin(z * 0.045))).lerp(earth, 0.7 * smooth(0.55, 0.9, Math.sin(x * 0.027 + 2) * Math.sin(z * 0.023 + 1))); },
    map: () => texture(256, 256, (g, w, h) => { speckle('#eef4e4', ['#dfe8d2', '#fbfff2', '#d0dcc0'], 1500, 7, 5)(g, w, h); blades(1700, 3, ['#c8d8b0', '#ffffff', '#b4c89c'])(g, w, h); }),
  },
  ads: [['BANANA BUS', ['#ffe35a', '#e09a10'], '#ffffff'], ['PARROT AIR', ['#ff6a5a', '#b3224a'], '#ffe36a'], ['VINE & DINE', ['#6fd060', '#1f7a3a'], '#ffffff'], ['TEMPLE TEA', ['#58c8c0', '#1a7a80'], '#fff4c0']],

  decorate(ctx) {
    const { scene, track, land } = ctx; const { wall, half } = track;
    scene.add(mountains(land.cx, land.cz, HAZE, { rock: '#5a9a70', meadow: '#4f9a58', snowFrom: 2, glow: '#6aa878' }));
    const water = waterTexture('#2f9a90', ['rgba(170,240,210,.5)', 'rgba(255,255,255,.45)', 'rgba(16,90,90,.4)']); water.repeat.set(7, 7);
    const pond = lake(ctx, new THREE.MeshPhongMaterial({ map: water, specular: '#ffffff', shininess: 90, transparent: true, opacity: 0.9 }), { level: 3, most: 60 });
    ctx.taken.push([pond.x, pond.z, pond.r]);
    const lily = new Shapes().add(new THREE.CylinderGeometry(1.2, 1.2, 0.08, 14, 1, false, 0.4, 5.6), ['#2f8a3c', '#6fd060']); lily.ball(0.34, ['#ff8ac0', '#ffffff'], 0.2, 0.2, 0, { detail: 7 });
    scene.add(scatterByArea(lily.geometry(), matte, Array.from({ length: 60 }, (_, i) => { const a = i * 2.4; const q = Math.sqrt((i + 1) / 60) * pond.r; return { x: pond.x + Math.cos(a) * q, y: pond.y - 2.9, z: pond.z + Math.sin(a) * q, size: 0.8 + (i % 5) * 0.22, turn: i }; }), false));

    landmarks(ctx, 3, 15, pyramid, { more: 50 });
    landmarks(ctx, 7, 5, head, { more: 12 });
    // Old gates with creepers
    gates(ctx, 4, () => {
      const s = new Shapes();
      for (const x of [-1, 1]) { for (let i = 0; i < 5; i++) s.box(3.2 - (i % 2) * 0.3, 2.4, 3.2 - (i % 2) * 0.3, STONE, x * (wall + 3), 1.2 + i * 2.4, 0); s.ball(1.7, ['#2f7a34', '#7fce52'], x * (wall + 3.4), 11.6, 0.4, { sy: 0.55, detail: 8 }); }
      s.box(wall * 2 + 10, 2.4, 3.6, STONE, 0, 13.2, 0); s.box(wall * 2 + 7, 1.6, 3, ['#7d8272', '#cfd2ba'], 0, 15.1, 0); s.round(3.4, 3.2, 1, 0.3, ['#c88a20', '#ffe27a'], 0, 14, 1.7);
      for (let i = 0; i < 15; i++) s.box(0.16, 1.5 + (i * 7 % 5) * 0.6, 0.16, ['#2f7a34', '#7fce52'], -wall + i * (wall / 7), 11.4, 1.7);
      return s.mesh();
    });
    const trees = []; const fans = [[], []]; const bushes = []; const plants = [[], []];
    over(ctx, 620, (p, i) => { trees.push({ ...p, y: p.y - 0.4, size: 0.85 + (i % 9) * 0.09, tint: hsl(0.2 + (i % 11) * 0.014, 0.3, 0.84) }); }, { from: 9, gap: 3.4 });
    along(ctx, 620, 3, 34, (p, i) => { const tint = hsl(0.22 + (i % 7) * 0.02, 0.3, 0.88); if (i % 4 === 0) bushes.push({ ...p, size: 0.9 + (i % 5) * 0.2, tint }); else fans[i % 2].push({ ...p, y: p.y - 0.1, size: 0.75 + (i % 6) * 0.13, tint }); });
    for (let i = 0; i < 4200; i++) { const side = i % 2 ? 1 : -1; const inside = i % 3 === 0; const q = track.at(ctx.r() * track.length, side * (inside ? half + 2 + ctx.r() * (wall - half - 3.2) : wall + 1.6 + ctx.r() ** 1.6 * 24)); const h = inside ? { d: 99, y: q.y } : land.height(q.x, q.z); if (h.d > wall + 1.4 && ctx.free(q.x, q.z, 0)) plants[i % 7 === 0 ? 1 : 0].push({ x: q.x, y: h.y - 0.05, z: q.z, size: (inside ? 0.5 : 0.9) + ctx.r() * 0.6, turn: i }); }
    scene.add(scatterByArea(giant(), matte, trees), scatterByArea(fan(9, 3.4, ['#1f7a34', '#8fe060']).geometry(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), fans[0]), scatterByArea(fan(6, 4.6, ['#2a8a3c', '#c8ea5a']).geometry(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), fans[1]), scatterByArea(bush(), matte, bushes));
    [null, ['#ff5a4a', '#ffb02a']].forEach((petals, i) => scene.add(scatterByArea(tuft(), tuftMaterial(petals), plants[i], false, 60)));

    const parrots = ['#e5382b', '#2b8fe0', '#ffc928', '#3fc05a', '#ff7ac0'].map((c, i) => {
      const s = new Shapes(); s.ball(0.5, c, 0, 0, 0, { sz: 2 }); s.ball(0.4, c, 0, 0.3, 0.9); s.add(new THREE.ConeGeometry(0.18, 0.5, 6), '#ffe27a', 0, 0.25, 1.35, Math.PI / 2); s.box(0.3, 0.08, 1.6, ['#2b6fe0', '#ffc928'], 0, 0, -1.4);
      const g = new THREE.Group(); g.add(s.mesh(glossy)); const wings = [-1, 1].map((k) => { const w = new Shapes().box(1.5, 0.08, 0.8, [c, '#ffe27a'], k * 0.9, 0, 0).mesh(); g.add(w); return w; });
      g.scale.setScalar(1.3); scene.add(g); return [g, wings, i];
    });
    const flies = drifting(ctx, 220, { color: ['#ffffc0', '#d8ff9a'], size: 0.4, far: 34, high: 9 }, (p, i, t) => [p.x + Math.sin(t * 0.7 + p.a) * 3, p.y + Math.sin(t * 1.1 + i) * 1.2, p.z + Math.cos(t * 0.6 + p.a) * 3]);
    return (time) => {
      water.offset.set(time * 0.01, time * 0.006); flies(time);
      for (const [g, wings, i] of parrots) { const p = track.at(time * 17 + (i * track.length) / 5, Math.sin(time * 0.4 + i) * (wall + 9)); g.position.set(p.x, p.y + 11 + Math.sin(time + i) * 2, p.z); g.rotation.y = p.h; wings[0].rotation.z = Math.sin(time * 13 + i) * 0.6; wings[1].rotation.z = -wings[0].rotation.z; }
    };
  },
};
