import * as THREE from '/vendor/three/three.module.js';
import { Shapes, glossy, matte, texture } from '../shapes.js';
import { mountains, scatterByArea } from '../scenery.js';
import { kerbTexture, roadTexture, smooth, speckle, waterTexture } from '../textures.js';
import { along, gates, landmarks, lit, orb, skyWith } from './kit.js';

const HAZE = '#ffc090';
const quay = new THREE.Color('#9a9aa4'); const old = new THREE.Color('#7f828e'); const bed = new THREE.Color('#3a6a7a');
const BOX = ['#d8432a', '#2b6fc0', '#2f9a6a', '#e8a020', '#8a9aa8', '#e07a3a', '#7a4ab0', '#f0f0e8'];

function container() {
  const s = new Shapes(); s.box(3.2, 3.2, 8, ['#b8b8b8', '#ffffff'], 0, 1.6, 0);
  for (let z = -3.7; z <= 3.7; z += 0.62) for (const x of [-1.63, 1.63]) s.box(0.1, 2.8, 0.3, ['#9a9a9a', '#dcdcdc'], x, 1.6, z);
  for (const x of [-1.55, 1.55]) for (const z of [-3.95, 3.95]) s.box(0.25, 3.3, 0.25, '#8a8a8a', x, 1.65, z);
  for (const x of [-0.5, 0.5]) s.box(0.1, 2.8, 0.12, '#707070', x, 1.6, 4.05);
  return s.geometry();
}
function crane(color) {
  const s = new Shapes(); const c = color; const beam = (w, h, d, x, y, z, o) => s.box(w, h, d, c, x, y, z, o);
  for (const x of [-8, 8]) for (const z of [-6, 6]) { beam(1.2, 26, 1.2, x, 13, z); s.box(2, 1.2, 3, '#2c2c38', x, 0.6, z); }
  for (const z of [-6, 6]) { beam(16, 1, 1, 0, 25.5, z); beam(16, 0.7, 0.7, 0, 12, z); beam(0.6, 18, 0.6, 0, 19, z, { rz: 0.7 }); beam(0.6, 18, 0.6, 0, 19, z, { rz: -0.7 }); }
  for (const x of [-8, 8]) { beam(0.8, 0.8, 12, x, 25.5, 0); beam(0.7, 0.7, 12, x, 8, 0); }
  for (const x of [-1.6, 1.6]) beam(0.9, 1.4, 54, x, 28, 8); for (let z = -16; z < 34; z += 5) beam(3.4, 0.4, 0.4, 0, 28.4, z);
  beam(1, 12, 1, 0, 33, 0); for (const z of [22, -10]) { const l = Math.hypot(z, 9); s.box(0.25, 0.25, l, '#5a5a66', 0, 34, z / 2, { rx: z > 0 ? Math.atan2(9, z) : -Math.atan2(9, -z) }); }
  s.round(4.4, 3.4, 5, 0.4, ['#d8dce4', '#ffffff'], 0, 25.6, 16); s.box(3.8, 1.5, 0.2, ['#3a6a9a', '#a8dcf8'], 0, 25.8, 18.6);
  return s;
}
function ship(i) {
  const s = new Shapes(); const hull = [['#7a1f1a', '#d8432a'], ['#16305a', '#2b6fc0'], ['#1c4a3a', '#2f9a6a']][i % 3];
  s.box(16, 9, 78, hull, 0, 2, 0, { topX: 1.12, topZ: 1.03 }); const bow = new THREE.CylinderGeometry(9, 8, 9, 3, 1).scale(1, 1, 1.3).rotateY(Math.PI); s.add(bow.toNonIndexed(), hull, 0, 2, 43); s.box(18, 0.7, 80, '#f0f0e8', 0, 6.7, 0);
  for (let z = -18; z <= 34; z += 9) for (let x = -6; x <= 6; x += 4) for (let y = 0; y < 2 + ((z + x + i * 3 + 40) % 3); y++) s.box(3.6, 3.2, 8.4, BOX[Math.abs(Math.round(z * 3 + x + y * 5)) % 8], x, 8.6 + y * 3.3, z);
  s.round(16, 14, 9, 0.8, ['#d8dce4', '#ffffff'], 0, 14, -31); s.box(16.4, 1.8, 9.4, ['#24405a', '#6fb0d8'], 0, 18, -31); s.add(new THREE.CylinderGeometry(1.8, 2.2, 7, 12), ['#d8432a', '#ffb03a'], 0, 24, -34);
  const m = s.mesh(); m.castShadow = false; return m;
}
const shore = (d, wall) => smooth(wall + 66, wall + 92, d); // 0 on the quay, 1 in the sea

export const harbor = {
  haze: HAZE,
  fog: [170, 760],
  light: { sky: '#ffe0cc', ground: '#8a8a9a', soft: 1.6, sun: '#ffd09a', strong: 2.8, from: [0.75, 0.5, 0.35] },
  sky: () => skyWith(orb('#fff4d0', '255,190,110', 380, { edge: 0.16 }), { stops: [[0, '#3f6fc0'], [0.5, '#8fa8dc'], [0.78, '#ffb8a0'], [1, '#ffd49a']], below: '#ffd49a', clouds: { n: 15, light: '255,226,206', shade: '226,130,120', low: 0.27, flat: 0.6 } }),
  walls: ['#ffc928', '#22242e', '#ffc928', '#22242e'],
  dust: ['#9a9aa4', '#c8c8d0', '#6a6a78'],
  ramp: ['#22242e', '#ffc928', '#fff0b0', ['#5a5f6a', '#a8aeb8']],
  spots: { ice: 'water' },
  road: () => roadTexture({ base: '#74727c', marks: ['#6b6973', '#7f7d88', '#625f6a', '#8a8893'], line: '#ffc928', cracks: 12, extra(g, w, h) { g.fillStyle = 'rgba(40,40,52,.45)'; for (const x of [0.36, 0.64]) for (const o of [-5, 5]) g.fillRect(x * w + o, 0, 3, h); } }),
  kerb: () => kerbTexture(['#ffc928', '#22242e']),
  verge: () => texture(256, 256, (g, w, h) => { speckle('#a2a2ac', ['#9696a0', '#aeaeb8', '#8a8a94'], 2600, 7, 3)(g, w, h); g.strokeStyle = '#7c7c88'; g.lineWidth = 4; g.strokeRect(0, 0, w, h / 2); g.strokeRect(0, h / 2, w, h / 2); }),
  ground: {
    hills: () => 0,
    shape: (x, z, y, d, track) => y - (y + 9) * shore(d, track.wall),
    color(c, x, z, y, d) { c.copy(quay).lerp(old, (Math.floor(x / 20) + Math.floor(z / 20)) % 2 ? 0.45 : 0).lerp(bed, smooth(80, 100, d)); },
    map: () => texture(256, 256, (g, w, h) => { speckle('#f4f4f6', ['#e4e4ea', '#ffffff', '#d6d6de'], 2600, 7, 3)(g, w, h); g.strokeStyle = '#b8b8c4'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); }),
  },
  ads: [['ANCHOR SOAP', ['#4ac0e8', '#1a5f9a'], '#ffffff'], ['CRAB SHACK', ['#ff7a5a', '#b32a2a'], '#ffe36a'], ['CARGO & CO', ['#ffc928', '#d07a10'], '#22242e'], ['SEAGULL FM', ['#7fe0c8', '#1f7a80'], '#ffffff']],

  decorate(ctx) {
    const { scene, track, land } = ctx; const { wall } = track;
    scene.add(mountains(land.cx, land.cz, HAZE, { rock: '#a87a90', meadow: '#c08a90', snowFrom: 2, glow: '#c08a80' }));
    const sea = waterTexture('#2f86a8', ['rgba(170,230,240,.5)', 'rgba(255,220,170,.55)', 'rgba(20,70,110,.4)']); sea.repeat.set(70, 70);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(1900, 1900).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ map: sea, specular: '#ffd8a0', shininess: 80 })); water.position.set(land.cx, -4, land.cz); scene.add(water);

    // Stacks of containers in rows along the road
    const boxes = [];
    for (let s = 40; s < track.length - 60; s += 9.2) for (const side of [-1, 1]) {
      const p = track.at(s); if (Math.sin(s * 0.013 + side * 2) < -0.25 || Math.abs(p.curve) > 0.02) continue;
      for (let row = 0; row < 3; row++) {
        const q = track.at(s, side * (wall + 7 + row * 4.2)); const h = land.height(q.x, q.z);
        if (h.d < wall + 6 || !ctx.free(q.x, q.z, 4)) continue;
        const n = 1 + Math.floor(ctx.r() * (row + 1.7));
        for (let k = 0; k < n; k++) boxes.push({ x: q.x, y: q.y - 0.05 + k * 3.25, z: q.z, turn: q.h + (k % 2 ? 0.03 : 0), tint: new THREE.Color(BOX[Math.floor(ctx.r() * 8)]) });
      }
    }
    for (const b of boxes) ctx.taken.push([b.x, b.z, 4]);
    scene.add(scatterByArea(container(), glossy, boxes));

    const hooks = [];
    landmarks(ctx, 7, 12, (i) => {
      const g = new THREE.Group(); g.add(crane([['#b8431f', '#ff8a3a'], ['#1f5fa0', '#5fb0f0'], ['#c88a10', '#ffd84a']][i % 3]).mesh());
      const h = new Shapes(); h.box(0.12, 12, 0.12, '#2c2c38', -1.2, 6, 0).box(0.12, 12, 0.12, '#2c2c38', 1.2, 6, 0).box(3.2, 3.2, 8, BOX[i % 8], 0, -1.6, 0).box(3.4, 0.5, 8.2, '#ffc928', 0, 0.2, 0); const m = h.mesh(); m.position.set(0, 15, 18); g.add(m); hooks.push([m, i]); return g;
    }, { near: 1, more: 18 });
    // Portal cranes the road runs through
    gates(ctx, 4, (i) => {
      const s = new Shapes(); const c = [['#c88a10', '#ffd84a'], ['#1f5fa0', '#5fb0f0']][i % 2];
      for (const x of [-1, 1]) { for (const z of [-3, 3]) s.box(1.1, 15, 1.1, c, x * (wall + 3), 7.5, z); s.box(1.2, 1.2, 7, '#22242e', x * (wall + 3), 0.6, 0); s.box(0.9, 0.9, 6, c, x * (wall + 3), 10, 0); }
      for (const z of [-3, 3]) { s.box(wall * 2 + 8, 1.6, 1, c, 0, 15.4, z); } for (let k = -6; k <= 6; k++) s.box(0.4, 0.4, 6, c, k * 2.5, 15.8, 0);
      s.round(4, 3, 4, 0.4, ['#d8dce4', '#ffffff'], 6, 13, 0); s.box(3.2, 3.2, 8, BOX[i * 2], -5, 11.4, 0); return s.mesh();
    });
    const bollard = new Shapes().add(new THREE.CylinderGeometry(0.4, 0.55, 1.1, 12), ['#22242e', '#5a5f6a'], 0, 0.55, 0).add(new THREE.CylinderGeometry(0.62, 0.5, 0.4, 12), '#ffc928', 0, 1.15, 0);
    const barrel = new Shapes().add(new THREE.CylinderGeometry(0.62, 0.62, 1.7, 14), ['#b8b8b8', '#ffffff'], 0, 0.85, 0); for (const y of [0.3, 0.85, 1.4]) barrel.add(new THREE.CylinderGeometry(0.67, 0.67, 0.1, 14), '#8a8a8a', 0, y, 0);
    const pallet = new Shapes(); for (let k = -2; k <= 2; k++) pallet.box(0.36, 0.12, 2.2, ['#8a5a34', '#c8925a'], k * 0.46, 0.4, 0); for (const z of [-0.9, 0, 0.9]) pallet.box(2.2, 0.3, 0.3, '#8a5a34', 0, 0.18, z); pallet.round(1.9, 1.5, 1.9, 0.12, ['#b8864e', '#e0b47a'], 0, 1.2, 0);
    const lists = [[], [], []]; along(ctx, 420, 1.8, 40, (p, i) => { if (land.height(p.x, p.z).y < -1) return false; lists[i % 3].push({ ...p, size: 1 + (i % 4) * 0.08, tint: i % 3 === 1 ? new THREE.Color(BOX[i % 8]) : undefined }); return true; });
    scene.add(scatterByArea(bollard.geometry(), matte, lists[0]), scatterByArea(barrel.geometry(), glossy, lists[1]), scatterByArea(pallet.geometry(), matte, lists[2]));
    const mast = new Shapes().add(new THREE.CylinderGeometry(0.18, 0.3, 13, 8), ['#5a5f6a', '#a8aeb8'], 0, 6.5, 0).box(3.4, 0.4, 0.6, '#5a5f6a', 0, 13, 0); const bulbs = new Shapes(); for (const x of [-1.2, 0, 1.2]) bulbs.round(0.8, 0.5, 0.3, 0.1, '#fff2c0', x, 12.9, 0.4);
    const poles = []; for (let s = 60; s < track.length - 40; s += 74) { const side = Math.round(s / 74) % 2 ? 1 : -1; const q = track.at(s, side * (wall + 2)); poles.push({ x: q.x, y: q.y, z: q.z, turn: q.h - side * -Math.PI / 2 }); }
    scene.add(scatterByArea(mast.geometry(), matte, poles), scatterByArea(bulbs.geometry(), lit(), poles, false));

    // Ships and a lighthouse out at sea
    const far = (a, q) => { let x; let z; let k = q; do { x = land.cx + Math.cos(a) * k; z = land.cz + Math.sin(a) * k; k += 20; } while (land.height(x, z).d < wall + 135 && k < 800); return [x, z]; };
    const ships = [0.4, 1.7, 3.1, 4.2, 5.4].map((a, i) => { const m = ship(i); const [x, z] = far(a, 260); m.position.set(x, -3.4, z); m.rotation.y = -a + (i % 2 ? 0.4 : -0.3); scene.add(m); return m; });
    const [lx, lz] = far(2.4, 220); const l = new Shapes(); l.ball(14, ['#5a5460', '#9a94a0'], 0, -8, 0, { sy: 0.8, detail: 10 }); for (let i = 0; i < 6; i++) l.add(new THREE.CylinderGeometry(4.4 - i * 0.4, 4.8 - i * 0.4, 6, 18), i % 2 ? '#f6f2ea' : '#d8332a', 0, 5 + i * 6, 0); l.add(new THREE.CylinderGeometry(3.2, 3.2, 0.7, 18), '#2c2c38', 0, 38.4, 0); l.add(new THREE.ConeGeometry(2.8, 3, 18), '#d8332a', 0, 44, 0); const house = l.mesh(); house.position.set(lx, -2, lz); scene.add(house);
    const beam = new THREE.Group(); for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(10, 1, 150, 14, 1, true).translate(0, 75, 0).rotateX(s * Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff0b0', transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); beam.add(b); } const core = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 3.4, 14), new THREE.MeshBasicMaterial({ color: '#fff6c0' })); beam.add(core); beam.position.set(lx, 38.6, lz); scene.add(beam);

    const gull = new Shapes().ball(0.35, '#ffffff', 0, 0, 0, { sz: 2.2, detail: 8 }).add(new THREE.ConeGeometry(0.12, 0.4, 6), '#ffb01f', 0, 0.05, 0.9, Math.PI / 2);
    const gulls = Array.from({ length: 12 }, (_, i) => { const g = new THREE.Group(); g.add(gull.mesh()); const w = [-1, 1].map((k) => { const m = new Shapes().box(1.7, 0.07, 0.6, ['#c8ccd8', '#ffffff'], k * 0.95, 0, 0).mesh(); g.add(m); return m; }); scene.add(g); return [g, w, track.at((i / 12) * track.length), i]; });
    return (time) => {
      sea.offset.set(time * 0.012, time * 0.02); beam.rotation.y = time * 0.6;
      ships.forEach((m, i) => { m.position.y = -3.4 + Math.sin(time * 0.6 + i) * 0.5; m.rotation.z = Math.sin(time * 0.5 + i) * 0.015; });
      for (const [m, i] of hooks) { m.position.y = 14 + Math.sin(time * 0.35 + i * 2) * 7; m.position.z = 18 + Math.sin(time * 0.22 + i) * 9; }
      for (const [g, w, p, i] of gulls) { const a = time * 0.35 + i * 1.3; g.position.set(p.x + Math.cos(a) * 26, p.y + 15 + (i % 4) * 3 + Math.sin(time + i), p.z + Math.sin(a) * 26); g.rotation.y = -a; w[0].rotation.z = Math.sin(time * 6 + i) * 0.45; w[1].rotation.z = -w[0].rotation.z; }
    };
  },
};
