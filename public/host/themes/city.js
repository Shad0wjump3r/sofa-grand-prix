import * as THREE from '/vendor/three/three.module.js';
import { Shapes, glossy, matte, texture } from '../shapes.js';
import { random, scatter, scatterByArea } from '../scenery.js';
import { kerbTexture, roadTexture, speckle } from '../textures.js';
import { along, gates, hsl, landmarks, lit, orb, skyWith } from './kit.js';

const HAZE = '#3a2a78';
const NEON = ['#ff3fa0', '#2fe0ff', '#ffd83a', '#5fff9a', '#b06aff', '#ff7a2a'];
const plaza = new THREE.Color('#4a4a72'); const dark = new THREE.Color('#33345a');

// One window tile covers 8 x 8 metres
const windows = (seed, wall, tones, share) => {
  const lights = []; const r = random(seed);
  for (let i = 0; i < 256; i++) lights.push(r() < share ? tones[Math.floor(r() * tones.length)] : null);
  const draw = (glow) => texture(512, 512, (g, w, h) => {
    g.fillStyle = glow ? '#05050c' : wall; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const c = lights[y * 16 + x]; g.fillStyle = c ?? (glow ? '#0a0b18' : '#1c2040'); g.fillRect(x * 32 + 6, y * 32 + 7, 20, 19); if (c) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x * 32 + 6, y * 32 + 7, 20, 6); } }
  });
  return new THREE.MeshLambertMaterial({ map: draw(false), emissive: '#ffffff', emissiveMap: draw(true), emissiveIntensity: 0.85 });
};
function building(w, h, d) { // box whose windows keep their size
  const g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0); const uv = g.attributes.uv; const n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) { if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, 0.01, 0.01); else uv.setXY(i, (uv.getX(i) * (Math.abs(n.getX(i)) > 0.5 ? d : w)) / 32, (uv.getY(i) * h) / 32); }
  return g;
}
function sign(text, color, tall) {
  const w = tall ? 128 : 512; const h = tall ? 512 : 160;
  const map = texture(w, h, (g) => {
    g.fillStyle = '#0e0c24'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = color;
    g.strokeStyle = color; g.lineWidth = 7; g.shadowBlur = 22; g.beginPath(); g.roundRect(14, 14, w - 28, h - 28, 18); g.stroke();
    g.fillStyle = '#ffffff'; g.font = `900 ${tall ? 74 : 84}px "Arial Black", sans-serif`;
    if (tall) [...text].forEach((c, i) => { for (let k = 0; k < 2; k++) g.fillText(c, w / 2, 62 + i * (388 / Math.max(1, text.length - 1))); }); else for (let k = 0; k < 2; k++) g.fillText(text, w / 2, h / 2 + 4, w - 60);
  }, { repeat: false });
  return new THREE.Mesh(new THREE.PlaneGeometry(tall ? 3 : 11, tall ? 12 : 3.4), new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide }));
}
function car(color) {
  const s = new Shapes(); s.round(2.1, 0.9, 4.4, 0.35, color, 0, 0.75, 0); s.round(1.8, 0.8, 2.3, 0.35, ['#1a2040', '#5f7ab8'], 0, 1.45, -0.2, { topX: 0.82, topZ: 0.75 });
  for (const x of [-0.95, 0.95]) for (const z of [-1.4, 1.4]) s.add(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 12).rotateZ(Math.PI / 2), '#1a1824', x, 0.42, z);
  for (const x of [-0.65, 0.65]) { s.round(0.4, 0.22, 0.1, 0.05, '#fff6c0', x, 0.85, 2.2); s.round(0.4, 0.2, 0.1, 0.05, '#ff3a3a', x, 0.85, -2.2); }
  return s.geometry();
}

export const city = {
  haze: HAZE,
  fog: [120, 620],
  glow: 0.3,
  light: { sky: '#b4b0ff', ground: '#6a4a9a', soft: 1.7, sun: '#cdd6ff', strong: 1.5, from: [-0.45, 0.8, 0.4] },
  sky: () => skyWith(orb('#f4f6ff', '190,200,255', 190, { edge: 0.2, add: false }), {
    stops: [[0, '#070a26'], [0.55, '#1a1650'], [0.88, '#4a2f8a'], [1, '#c04a9a']], below: HAZE, stars: 420,
    paint(g, w, h, r) { // skyline on the horizon
      for (const [c, low, q] of [['#3a2a78', 60, 26], ['#241c58', 34, 34]]) for (let x = 0; x < w; x += q * 0.8) { const y = low * (0.35 + r() * 0.9); g.fillStyle = c; g.fillRect(x, h * 0.507 - y, q * (0.6 + r() * 0.5), y + 8); for (let k = 0; k < 9; k++) if (r() < 0.6) { g.fillStyle = ['#ffd88a', '#8ae0ff', '#ff9ad0'][k % 3]; g.fillRect(x + 2 + r() * q * 0.6, h * 0.507 - r() * y, 1.6, 1.6); } }
    },
  }),
  walls: ['#ff3fa0', '#1c1a44', '#2fe0ff', '#1c1a44'],
  dust: ['#8a8ab8', '#5a5a8a', '#c8c8f0'],
  ramp: ['#1c1a44', '#2fe0ff', '#b0f6ff', ['#4a3a90', '#ff5ab0']],
  spots: { ice: 'neonWater' },
  road: () => roadTexture({ base: '#4a4a62', marks: ['#434358', '#55556e', '#3c3c50', '#606078'], line: '#ffffff', cracks: 3, extra(g, w, h) { // wet, with the neon lights in it
    for (const [x, c] of [[0.18, '255,63,160'], [0.42, '47,224,255'], [0.66, '176,106,255'], [0.84, '255,216,58']]) { const s = g.createLinearGradient((x - 0.1) * w, 0, (x + 0.1) * w, 0); s.addColorStop(0, `rgba(${c},0)`); s.addColorStop(0.5, `rgba(${c},.2)`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = s; g.fillRect(0, 0, w, h); }
  } }),
  kerb: () => kerbTexture(['#ff3fa0', '#2fe0ff']),
  verge: () => texture(256, 256, (g, w, h) => { speckle('#5a5a84', ['#52527a', '#646490', '#4a4a70'], 1800, 7, 3)(g, w, h); g.strokeStyle = '#3c3c62'; g.lineWidth = 3; for (let i = 0; i <= 256; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } }),
  ground: {
    hills: () => 0,
    color(c, x, z) { c.copy(plaza).lerp(dark, (Math.floor(x / 24) + Math.floor(z / 24)) % 2 ? 0.5 : 0); },
    map: () => texture(256, 256, (g, w, h) => { speckle('#f0f0f8', ['#e2e2ee', '#ffffff', '#d4d4e4'], 1500, 7, 3)(g, w, h); g.strokeStyle = '#a8a8c4'; g.lineWidth = 4; g.strokeRect(0, 0, 128, 128); g.strokeRect(128, 128, 128, 128); }),
  },
  ads: [['NIGHT OWL TV', ['#ff3fa0', '#6a1a90'], '#ffffff'], ['PIXEL PIZZA', ['#ffb03a', '#d8431f'], '#ffffff'], ['METRO MINT', ['#2fe0c0', '#127a90'], '#ffffff'], ['ZAP ENERGY', ['#ffe94a', '#e08a10'], '#1c1a44']],

  decorate(ctx) {
    const { scene, track, land, r, taken } = ctx; const { wall } = track;
    const faces = [windows(3, '#2c2f5c', ['#ffd88a', '#ffe9b8', '#ffb86a'], 0.5), windows(8, '#3c2a5a', ['#ff9ad0', '#ffd88a', '#c8a0ff'], 0.42), windows(5, '#1f3a5e', ['#8ae6ff', '#c8f4ff', '#6ab8ff'], 0.55), windows(12, '#463a4e', ['#ffe9b8', '#ffd070'], 0.36)];
    // Blocks on a street grid; tall ones further away
    const sizes = [[15, 26, 15], [13, 40, 13], [18, 58, 16], [16, 82, 16]].map((q) => building(...q)); const lots = sizes.map(() => faces.map(() => []));
    const roofs = []; const tops = [26, 40, 58, 82];
    for (let x = -600; x <= 600; x += 25) for (let z = -600; z <= 600; z += 25) {
      const X = land.cx + x; const Z = land.cz + z; const { d } = track.samples.reduce((a, p, i) => { if (i % 5) return a; const q = Math.hypot(p.x - X, p.z - Z); return q < a.d ? { d: q } : a; }, { d: 1e9 });
      if (d < wall + 17 || d > 330 || !ctx.free(X, Z, 11) || r() < 0.14) continue;
      const kind = Math.min(3, Math.floor(r() * 1.5 + smoothHeight(d) * 2.6)); const y = land.height(X, Z).y;
      lots[kind][Math.floor(r() * 4)].push({ x: X, y: y - 0.5, z: Z, size: 0.88 + r() * 0.2, turn: Math.floor(r() * 4) * Math.PI / 2 });
      const s = lots[kind].flat().at(-1); taken.push([X, Z, 11]);
      if (r() < 0.6) roofs.push({ x: X, y: y + tops[kind] * 0.98, z: Z, size: 1 + r(), tint: new THREE.Color(NEON[Math.floor(r() * 6)]), s });
    }
    lots.forEach((byFace, k) => byFace.forEach((list, f) => { if (list.length) { const m = scatterByArea(sizes[k], faces[f], list, d(k), 360); scene.add(m); } }));
    const mast = new Shapes().box(0.3, 6, 0.3, '#5a5a80', 0, 3, 0).ball(0.55, '#ffffff', 0, 6.2, 0, { detail: 8 });
    const beacons = scatterByArea(mast.geometry(), lit(), roofs, false, 500); scene.add(beacons);

    // Neon signs, on their own poles beside the road
    const names = ['ARCADE', 'SUSHI', 'HOTEL', 'KARAOKE', 'RAMEN', 'CINEMA', 'DISCO', 'BOWLING', 'JAZZ', 'NOODLES', 'KARTS', 'OPEN 24H'];
    const signs = [];
    landmarks(ctx, 24, 3.4, (i) => {
      const g = new THREE.Group(); const tall = i % 3 !== 2 && names[i % 12].length < 8; const m = sign(names[i % 12], NEON[i % 6], tall); m.position.set(0, tall ? 9.5 : 8, 0.3); g.add(m); signs.push(m);
      const s = new Shapes(); for (const x of tall ? [0] : [-4, 4]) s.box(0.4, tall ? 15.6 : 9.6, 0.4, ['#2c2c50', '#6a6a98'], x, tall ? 7.8 : 4.8, 0); g.add(s.mesh()); return g;
    }, { near: 1, more: 8 });
    // Lights over the road
    const beams = gates(ctx, 9, (i) => {
      const g = new THREE.Group(); const s = new Shapes(); for (const x of [-1, 1]) s.box(0.7, 10, 0.7, ['#2c2c50', '#6a6a98'], x * (wall + 1.6), 5, 0); s.box(wall * 2 + 4, 0.6, 0.6, '#5a5a88', 0, 10, 0); g.add(s.mesh());
      const tube = new THREE.Mesh(new THREE.BoxGeometry(wall * 2 + 2, 0.34, 0.34), new THREE.MeshBasicMaterial({ color: NEON[i % 6] })); tube.position.set(0, 9.4, 0); g.add(tube);
      const halo = new THREE.Mesh(new THREE.PlaneGeometry(wall * 2 + 5, 3), new THREE.MeshBasicMaterial({ color: NEON[i % 6], transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, map: texture(8, 64, (c) => { const q = c.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, '#000'); q.addColorStop(0.5, '#fff'); q.addColorStop(1, '#000'); c.fillStyle = q; c.fillRect(0, 0, 8, 64); }) })); halo.position.set(0, 9.4, 0.05); g.add(halo);
      g.userData.tube = tube; return g;
    });
    const lamp = new Shapes().add(new THREE.CylinderGeometry(0.12, 0.2, 7, 8), ['#2c2c50', '#6a6a98'], 0, 3.5, 0); lamp.box(0.2, 0.2, 2, '#6a6a98', 0, 7, 0.9);
    const bulb = new Shapes().round(0.6, 0.24, 1.1, 0.1, '#fff2c0', 0, 6.85, 1.6); const poles = [];
    for (let s = 30; s < track.length - 20; s += 27) for (const side of [-1, 1]) { const q = track.at(s, side * (wall + 1.3)); poles.push({ x: q.x, y: q.y, z: q.z, turn: q.h - side * Math.PI / 2 * -1 }); }
    scene.add(scatterByArea(lamp.geometry(), matte, poles), scatterByArea(bulb.geometry(), lit(), poles, false));
    const parked = []; along(ctx, 190, 4.5, 14, (p, i) => { const q = track.at(track.project(p.x, p.z).s); parked.push({ ...p, turn: q.h + (i % 2) * Math.PI, tint: hsl(i * 0.137, 0.75, 0.62) }); }, { gap: 3.4, keep: 3 });
    scene.add(scatterByArea(car('#ffffff'), glossy, parked));

    // Traffic in the air and searchlights
    const flying = scatter(car('#ffffff'), glossy, Array.from({ length: 34 }, (_, i) => ({ x: 0, y: 0, z: 0, tint: new THREE.Color(NEON[i % 6]) })), false); flying.frustumCulled = false; scene.add(flying);
    const o = new THREE.Object3D();
    const ray = new THREE.ConeGeometry(16, 260, 20, 1, true).translate(0, 130, 0).rotateX(0); const rays = [0, 1, 2, 3, 4].map((i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(15, 1.5, 260, 18, 1, true).translate(0, 130, 0), new THREE.MeshBasicMaterial({ color: '#c0c8ff', transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); const p = track.at((i / 5) * track.length, (i % 2 ? 1 : -1) * 130); m.position.set(p.x, p.y, p.z); scene.add(m); return m; }); ray.dispose();
    return (time) => {
      for (let i = 0; i < 34; i++) { const ring = i % 2; const a = (time * (ring ? 0.05 : -0.04)) + (i / 34) * Math.PI * 2; const q = 250 + ring * 90; o.position.set(land.cx + Math.cos(a) * q, 58 + ring * 26 + Math.sin(i * 5) * 4, land.cz + Math.sin(a) * q); o.rotation.y = -a + (ring ? 0 : Math.PI); o.scale.setScalar(1.6); o.updateMatrix(); flying.setMatrixAt(i, o.matrix); }
      flying.instanceMatrix.needsUpdate = true;
      rays.forEach((m, i) => m.rotation.set(Math.sin(time * 0.3 + i * 1.7) * 0.5, 0, Math.cos(time * 0.24 + i) * 0.5));
      signs.forEach((m, i) => { m.visible = i % 5 !== 0 || Math.sin(time * 9 + i) > -0.86; });
      beams.forEach((g, i) => g.userData.tube.material.color.set(NEON[(i + Math.floor(time * 1.5)) % 6]));
    };
  },
};
// 0 next to the road, 1 far away
function smoothHeight(d) { return Math.min(1, Math.max(0, (d - 30) / 130)); }
// Only the lower houses throw shadows; those of towers would cover the whole road.
function d(kind) { return kind < 1; }
