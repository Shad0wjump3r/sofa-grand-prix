import * as THREE from '/vendor/three/three.module.js';
import { Shapes, matte, texture } from '../shapes.js';
import { mountains, random, scatterByArea } from '../scenery.js';
import { blotches, kerbTexture, roadTexture, smooth, speckle } from '../textures.js';
import { along, basin, drifting, gates, hsl, lake, landmarks, lit, orb, over, skyWith } from './kit.js';

const HAZE = '#5a1f1a';
const black = new THREE.Color('#3a3036'); const grey = new THREE.Color('#5a4c50'); const ember = new THREE.Color('#ff6a1a'); const red = new THREE.Color('#7a2a1c');
const BRICK = ['#3f3440', '#7d6a78'];
const crack = (x, z) => Math.abs(Math.sin(x * 0.045 + Math.sin(z * 0.03) * 2) + Math.sin(z * 0.05 + Math.sin(x * 0.037) * 2));

function lavaTexture() { // dark crust with glowing gaps, repeats without a seam
  return texture(512, 512, (g, w, h) => {
    g.fillStyle = '#ff8a1c'; g.fillRect(0, 0, w, h); blotches(18, 4, '255,220,90', 80)(g, w, h); blotches(18, 9, '230,50,10', 80)(g, w, h);
    const r = random(6);
    for (let i = 0; i < 74; i++) {
      const x = r() * w; const y = r() * h; const q = 16 + r() * 34; const n = 6 + Math.floor(r() * 4); const k = Array.from({ length: n }, () => 0.7 + r() * 0.5);
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { g.fillStyle = i % 2 ? '#3f1a14' : '#5a2016'; g.beginPath(); k.forEach((m, j) => g.lineTo(x + ox + Math.cos((j / n) * 6.283) * q * m, y + oy + Math.sin((j / n) * 6.283) * q * m)); g.closePath(); g.fill(); }
    }
  });
}
function basalt() { // six-sided columns
  const s = new Shapes();
  for (let i = 0; i < 9; i++) { const a = i * 2.4; const q = Math.sqrt(i) * 1.05; const h = 2.2 + ((i * 5) % 7) * 0.8 - q * 0.4; s.add(new THREE.CylinderGeometry(0.8, 0.8, h, 6), ['#2c242a', i % 3 ? '#6d5d66' : '#85737c'], Math.cos(a) * q, h / 2, Math.sin(a) * q); }
  return s.geometry();
}
function deadTree() {
  const s = new Shapes(); const c = ['#1f181c', '#4a3c40'];
  s.add(new THREE.CylinderGeometry(0.18, 0.5, 5, 7), c, 0, 2.5, 0);
  for (const [a, y, l] of [[0.5, 3, 2.4], [2.4, 3.8, 2], [4.2, 4.4, 1.9], [5.4, 2.6, 1.6]]) s.add(new THREE.CylinderGeometry(0.06, 0.18, l, 5).translate(0, l / 2, 0).rotateZ(0.9).rotateY(a), c, 0, y, 0);
  return s.geometry();
}
const flame = () => { const s = new Shapes(); s.add(new THREE.ConeGeometry(0.62, 2, 8), ['#ff5a10', '#ffd040'], 0, 0.9, 0); s.add(new THREE.ConeGeometry(0.36, 1.2, 8), ['#ffe27a', '#fffbd0'], 0, 0.6, 0.2); return s.geometry(); };
function battlements(s, w, d, y, x = 0) { for (let i = -w / 2 + 0.8; i < w / 2; i += 2.1) for (const z of [-d / 2 + 0.4, d / 2 - 0.4]) s.box(1.2, 1.5, 0.8, BRICK, x + i, y, z); }
function keep(i) {
  const s = new Shapes();
  s.box(15, 9, 12, BRICK, 0, 4.5, 0); battlements(s, 15, 12, 9.7);
  for (const x of [-7.5, 7.5]) { const h = 15 + ((i + (x > 0)) % 2) * 5; s.add(new THREE.CylinderGeometry(3, 3.5, h, 12), BRICK, x, h / 2, 5); s.add(new THREE.CylinderGeometry(3.7, 3.1, 1.6, 12), ['#5a4a58', '#8f7a8a'], x, h, 5); s.add(new THREE.ConeGeometry(3.9, 6, 12), ['#5a1420', '#c8322c'], x, h + 3.8, 5); }
  s.box(5, 6, 0.6, '#1a1216', 0, 3, 6); s.ball(2.5, '#1a1216', 0, 6, 6, { sz: 0.12, detail: 12 }); for (let k = -2; k <= 2; k++) s.box(0.22, 8, 0.2, ['#5a5a66', '#9a9aa8'], k, 4, 6.4);
  const g = new THREE.Group(); g.add(s.mesh());
  const w = new Shapes(); for (const x of [-7.5, 7.5]) for (const y of [6, 10]) w.box(0.9, 1.9, 0.3, ['#ff8a1c', '#ffe27a'], x, y, 8.35); for (const x of [-4, 4]) w.box(1.2, 1.6, 0.2, ['#ff8a1c', '#ffe27a'], x, 6, 6.05);
  const m = new THREE.Mesh(w.geometry(), lit()); g.add(m);
  return g;
}

export const lava = {
  haze: HAZE,
  fog: [110, 560],
  glow: 0.16,
  light: { sky: '#ffb08a', ground: '#c0401c', soft: 1.7, sun: '#ffc890', strong: 2.2, from: [0.5, 0.75, -0.45] },
  sky: () => skyWith(orb('rgba(255,190,110,.9)', '255,110,40', 260, { edge: 0.1 }), { stops: [[0, '#140a12'], [0.5, '#3a1420'], [0.85, '#8a2c1c'], [1, '#d85a24']], below: '#d85a24', clouds: { n: 17, light: '120,52,46', shade: '50,20,26', low: 0.24, flat: 0.6 } }),
  walls: ['#ff7a1a', '#3a2a30', '#ffc02a', '#3a2a30'],
  dust: ['#5a4c50', '#ff8a3a', '#2c2428'],
  ramp: ['#3a2a30', '#ff9a2a', '#ffe27a', ['#3a2c34', '#7d6a78']],
  spots: { mud: 'ash' },
  road: () => roadTexture({ base: '#57505c', marks: ['#4d4652', '#645c69', '#443d49', '#726a78'], line: '#ffab2e', cracks: 6, extra(g, w, h) { const r = random(3); g.lineCap = 'round'; for (let i = 0; i < 8; i++) { let x = 50 + r() * 400; let y = r() * h; const p = [[x, y]]; for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 60; y += r() * 26; p.push([x, y]); } for (const [c, q] of [['rgba(255,70,10,.35)', 9], ['#ff8a1c', 3]]) { g.strokeStyle = c; g.lineWidth = q; g.beginPath(); p.forEach((v) => g.lineTo(...v)); g.stroke(); } } } }),
  kerb: () => kerbTexture(['#ff7a1a', '#2c2228']),
  verge: () => texture(256, 256, (g, w, h) => { speckle('#4a3f44', ['#3d3338', '#5a4e54', '#2f272b', '#6d5f65'], 2400, 7, 4)(g, w, h); blotches(7, 3, '200,70,20', 26)(g, w, h); }),
  ground: {
    hills: (x, z) => (Math.sin(x * 0.026 + 1) + Math.sin(z * 0.022 + 2) + Math.sin((x - z) * 0.017)) * 7 + 12 + Math.sin(x * 0.09) * Math.sin(z * 0.08) * 2.4,
    shape: (x, z, y, d, track) => basin(track, x, z, y, { depth: 7, most: 80, smooth }),
    color(c, x, z, y, d) {
      c.copy(black).lerp(grey, 0.5 + 0.5 * Math.sin(x * 0.06) * Math.sin(z * 0.055)).lerp(red, smooth(18, 34, y) * 0.5);
      c.lerp(ember, 0.9 * smooth(0.16, 0.02, crack(x, z)) * smooth(18, 34, d));
    },
    map: () => texture(256, 256, (g, w, h) => { speckle('#eee6ea', ['#d8ccd2', '#ffffff', '#c4b8be'], 2600, 7, 4)(g, w, h); }),
  },
  ads: [['HOT SAUCE 9000', ['#ff6a2a', '#9a1a10'], '#ffe36a'], ['DRAGON GYM', ['#8a4ad0', '#3a1a6a'], '#ffffff'], ['ASH & SONS', ['#8f8490', '#3f3640'], '#ffb04a'], ['MAGMA FM', ['#ffb01f', '#c83a10'], '#ffffff']],

  decorate(ctx) {
    const { scene, track, land } = ctx; const { wall } = track;
    scene.add(mountains(land.cx, land.cz, HAZE, { rock: '#4a2a34', meadow: '#6a2a26', snowFrom: 2, glow: '#5a2420' }));
    const flow = lavaTexture(); flow.repeat.set(5, 5);
    const hot = new THREE.MeshBasicMaterial({ map: flow });
    const pool = lake(ctx, hot, { level: 3.4, most: 80 }); ctx.taken.push([pool.x, pool.z, pool.r]);

    // The volcano, with lava running down
    const cone = new THREE.CylinderGeometry(46, 250, 260, 40, 16, true); const p = cone.attributes.position; const col = []; const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); const y = p.getY(i) / 260 + 0.5; const k = 1 + 0.09 * Math.sin(a * 5) + 0.05 * Math.sin(a * 11 + y * 8); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); const run = smooth(0.8, 0.98, Math.cos(a * 4 + Math.sin(y * 7) * 0.5)) * smooth(0.1, 0.6, y); c.set('#33222c').lerp(new THREE.Color('#5a2a2a'), y).lerp(new THREE.Color('#ff7a1a'), Math.max(run, smooth(0.93, 1, y))); col.push(c.r, c.g, c.b); }
    cone.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const volcano = new THREE.Mesh(cone, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); volcano.position.set(land.cx + 420, 90, land.cz - 520); scene.add(volcano);
    const smoke = orb('rgba(90,46,50,.85)', '70,34,40', 300, { edge: 0.12, add: false }); const plume = [0, 1, 2, 3, 4].map((i) => { const m = smoke.clone(); m.material = smoke.material.clone(); scene.add(m); return [m, i]; });
    const halo = orb('rgba(255,170,60,.8)', '255,90,20', 330, { edge: 0.05 }); halo.position.set(land.cx + 420, 232, land.cz - 520); scene.add(halo);

    landmarks(ctx, 5, 12, keep, { more: 26 });
    const fires = []; const torch = (x, y, z) => fires.push({ x, y, z, size: 1, turn: 0 });
    for (const o of gates(ctx, 5, () => {
      const s = new Shapes();
      for (const x of [-1, 1]) { s.box(4.6, 13, 4.6, BRICK, x * (wall + 3.4), 6.5, 0); battlements(s, 4.6, 4.6, 13.6, x * (wall + 3.4)); s.box(1, 0.8, 1, '#1a1216', x * (wall + 0.7), 5.4, -2.6); }
      s.box(wall * 2 + 4, 3, 3.6, BRICK, 0, 11, 0); battlements(s, wall * 2 + 2, 3.6, 13);
      for (let i = -6; i <= 6; i++) s.add(new THREE.ConeGeometry(0.4, 1.8, 6), ['#9a9aa8', '#4a4a56'], i * 1.9, 8.7, 0, Math.PI);
      return s.mesh();
    })) for (const x of [-1, 1]) { const v = new THREE.Vector3(x * (wall + 0.7), 5.8, -2.6).applyAxisAngle(new THREE.Vector3(0, 1, 0), o.rotation.y).add(o.position); torch(v.x, v.y, v.z); }
    // Torches along the road
    const poles = [];
    for (let s = 50; s < track.length - 40; s += 34) for (const side of [-1, 1]) { const q = track.at(s, side * (wall + 1.5)); poles.push({ x: q.x, y: q.y, z: q.z, turn: q.h }); torch(q.x, q.y + 3.6, q.z); }
    const pole = new Shapes().box(0.4, 3.4, 0.4, ['#2c242a', '#6d5d66'], 0, 1.7, 0); pole.add(new THREE.CylinderGeometry(0.62, 0.3, 0.7, 8), ['#3a2c34', '#8a7886'], 0, 3.5, 0);
    const fire = scatterByArea(flame(), lit(), fires, false); scene.add(scatterByArea(pole.geometry(), matte, poles), fire);

    const columns = []; const trees = []; const spikes = [];
    along(ctx, 520, 3.5, 70, (q, i) => { const o = { ...q, y: q.y - 0.4, tint: hsl(0.95, 0.12, 0.72 + (i % 5) * 0.05) }; if (i % 3 === 0) columns.push({ ...o, size: 0.6 + (i % 7) * 0.16 }); else if (i % 3 === 1) trees.push({ ...o, size: 0.8 + (i % 6) * 0.16 }); else spikes.push({ ...o, size: 0.6 + (i % 9) * 0.22 }); });
    over(ctx, 240, (q, i) => { (i % 2 ? columns : spikes).push({ ...q, y: q.y - 0.6, size: 1.2 + (i % 7) * 0.36 }); }, { from: 34 });
    const spike = new Shapes(); for (const [x, h, a] of [[0, 4.6, 0.05], [0.9, 2.8, -0.35], [-0.9, 3.2, 0.3]]) spike.add(new THREE.ConeGeometry(0.75, h, 5), ['#5a2018', '#4a3e46'], x, h * 0.42, 0, 0, x, a);
    scene.add(scatterByArea(basalt(), matte, columns), scatterByArea(deadTree(), matte, trees), scatterByArea(spike.geometry(), matte, spikes));

    const sparks = drifting(ctx, 520, { color: ['#ff8a2a', '#ffd04a', '#ff4a1a'], size: 0.42, far: 55, high: 26 }, (q, i, t) => { const k = (t * 0.09 + q.a) % 1; return [q.x + Math.sin(t * 0.8 + q.a * 3) * 3, q.floor + k * 28, q.z + Math.cos(t * 0.7 + i) * 3]; });
    const bubbles = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(2.4, 14, 8, 0, 7, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffab2e' })); const a = i * 2.4; const q = pool.r * Math.sqrt((i + 0.5) / 8); m.position.set(pool.x + Math.cos(a) * q, pool.y - 3.4, pool.z + Math.sin(a) * q); scene.add(m); return m; });
    return (time) => {
      flow.offset.set(Math.sin(time * 0.05) * 0.2, time * 0.012); hot.color.setScalar(0.92 + 0.1 * Math.sin(time * 1.3)); sparks(time);
      fire.position.y = Math.sin(time * 13) * 0.07; fire.children.forEach((m, i) => { m.visible = Math.sin(time * 17 + i * 2.3) > -0.985; });
      for (const [m, i] of plume) { const k = (time * 0.04 + i / 5) % 1; m.position.set(land.cx + 420 + k * 130, 235 + k * 190, land.cz - 520); m.scale.setScalar(110 + k * 240); m.material.opacity = Math.sin(k * Math.PI) * 0.8; }
      bubbles.forEach((m, i) => { const k = (time * 0.35 + i * 0.31) % 1; m.scale.setScalar(k < 0.85 ? Math.sin((k / 0.85) * Math.PI * 0.5) : 0.001); });
    };
  },
};
