import * as THREE from '/vendor/three/three.module.js';
import { Shapes, glossy, matte, texture } from '../shapes.js';
import { random, scatterByArea } from '../scenery.js';
import { blotches, kerbTexture, roadTexture, smooth, speckle, waterTexture } from '../textures.js';
import { along, basin, drifting, gates, hsl, lake, landmarks, orb, over, skyWith } from './kit.js';

const HAZE = '#ffe0f0';
const mint = new THREE.Color('#a8f0d0'); const pink = new THREE.Color('#ffb8d8'); const cream = new THREE.Color('#fff4d8'); const lilac = new THREE.Color('#d8c0ff');
const SWEET = ['#ff5a9a', '#ffd23a', '#4fd0ff', '#7fe05a', '#b06aff', '#ff8a3a'];

const swirl = texture(256, 256, (g) => { g.translate(128, 128); for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#ff4f8f'; g.beginPath(); g.moveTo(0, 0); for (let q = 0; q <= 190; q += 8) g.lineTo(Math.cos((i / 12) * 6.283 + q * 0.018) * q, Math.sin((i / 12) * 6.283 + q * 0.018) * q); for (let q = 190; q >= 0; q -= 8) g.lineTo(Math.cos(((i + 1) / 12) * 6.283 + q * 0.018) * q, Math.sin(((i + 1) / 12) * 6.283 + q * 0.018) * q); g.fill(); } }, { repeat: false });
const cane = texture(64, 64, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#f0305a'; for (let i = -64; i < 128; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 16, 0); g.lineTo(i + 80, 64); g.lineTo(i + 64, 64); g.fill(); } });
const caneMaterial = (x, y) => { const m = new THREE.MeshPhongMaterial({ map: cane.clone(), shininess: 90, specular: '#ffffff' }); m.map.repeat.set(x, y); return m; };

function lolly() { // disc on a stick; the disc has two painted faces
  const g = new THREE.CylinderGeometry(2.1, 2.1, 0.7, 32).rotateX(Math.PI / 2).translate(0, 6, 0); return g;
}
function gumdrop() { const s = new Shapes(); s.add(new THREE.SphereGeometry(1.3, 16, 10, 0, 7, 0, Math.PI / 2).scale(1, 1.25, 1), ['#b0b0b0', '#ffffff'], 0, 0, 0); for (let i = 0; i < 46; i++) { const a = i * 2.4; const t = 0.15 + (i / 46) * 1.25; s.box(0.11, 0.11, 0.11, '#ffffff', Math.cos(a) * Math.sin(t) * 1.32, Math.cos(t) * 1.65, Math.sin(a) * Math.sin(t) * 1.32); } return s.geometry(); }
function icecream(i) {
  const s = new Shapes(); const c = [['#ff8ab8', '#ffd8e8'], ['#8fe8c8', '#e4fff4'], ['#fff0c0', '#ffffff'], ['#8a5230', '#c8895a']];
  const cone = new THREE.ConeGeometry(4, 12, 20, 1); s.add(cone, ['#c8803a', '#f0b86a'], 0, 6, 0, Math.PI); for (let k = 0; k < 7; k++) s.add(new THREE.TorusGeometry(0.55 + k * 0.52, 0.1, 5, 20).rotateX(Math.PI / 2), '#b06c2c', 0, 1.7 + k * 1.6, 0);
  s.ball(4.5, c[i % 4], 0, 13.4, 0, { detail: 18 }); s.ball(3.8, c[(i + 1) % 4], 0.3, 18.2, 0, { detail: 16 }); s.ball(3, c[(i + 2) % 4], -0.2, 22.2, 0, { detail: 15 });
  for (let k = 0; k < 9; k++) s.ball(0.95, c[i % 4], Math.cos(k * 0.7) * 4, 11.9 - (k % 3) * 0.6, Math.sin(k * 0.7) * 4, { sy: 1.5, detail: 8 });
  s.ball(0.95, ['#b8102c', '#ff5a6a'], 0, 25.6, 0, { detail: 12 }); s.box(0.1, 1.6, 0.1, '#5a8a3a', 0.2, 26.9, 0, { rz: -0.3 });
  for (let k = 0; k < 40; k++) { const a = k * 2.4; const t = 0.3 + (k % 10) * 0.13; s.box(0.14, 0.6, 0.14, SWEET[k % 6], Math.cos(a) * Math.sin(t) * 3.05, 22.2 + Math.cos(t) * 3.05, Math.sin(a) * Math.sin(t) * 3.05, { rz: a, rx: t }); }
  return s.mesh(glossy);
}
function cakeHouse(i) {
  const s = new Shapes(); s.round(10, 6, 8, 0.6, ['#b0703a', '#e0a868'], 0, 3, 0);
  for (const k of [-1, 1]) s.round(7, 0.8, 9.8, 0.35, [SWEET[i % 6], '#ffffff'], k * 2.7, 7.6, 0, { rz: -k * 0.72 });
  for (const z of [-3.95, 3.95]) { const t = new THREE.CylinderGeometry(5.6, 5.6, 0.4, 3, 1).rotateX(Math.PI / 2).rotateZ(Math.PI); t.scale(0.98, 0.72, 1); s.add(t.toNonIndexed(), ['#b0703a', '#e0a868'], 0, 7.1, z); }
  for (let x = -5; x <= 5; x += 1.1) s.ball(0.55, '#ffffff', x, 6, 4.15, { detail: 8 }); for (const k of [-1, 1]) for (let q = 0; q < 6; q++) s.ball(0.5, SWEET[(q + i) % 6], k * (5 - q), 6.4 + q * 0.87, 4.8, { detail: 9 });
  s.round(2, 3.4, 0.4, 0.3, ['#6a3418', '#9a5a30'], 0, 1.7, 4.05); s.ball(0.2, '#ffe04a', 0.6, 1.7, 4.35, { detail: 7 }); for (const x of [-3, 3]) { s.round(1.9, 1.9, 0.3, 0.3, '#ffffff', x, 3.2, 4.05); s.round(1.4, 1.4, 0.4, 0.2, ['#5fd0ff', '#d8f6ff'], x, 3.2, 4.1); }
  s.round(1.2, 3, 1.2, 0.2, ['#ff5a9a', '#ffc0d8'], 2.6, 10, -1.4); return s.mesh(glossy);
}
function donut(c) { const s = new Shapes(); s.add(new THREE.TorusGeometry(3, 1.4, 14, 30), ['#c07a3a', '#e8b070'], 0, 4, 0); s.add(new THREE.TorusGeometry(3, 1.3, 14, 30).scale(1, 1, 0.8), c, 0, 4, 0.5); for (let i = 0; i < 44; i++) { const a = i * 2.4; const q = 3 + ((i * 7) % 11 - 5) * 0.17; s.box(0.17, 0.62, 0.17, SWEET[i % 6], Math.cos(a) * q, 4 + Math.sin(a) * q, 1.5, { rz: i }); } return s.mesh(glossy); }

export const candy = {
  haze: HAZE,
  fog: [130, 560],
  light: { sky: '#fff4fa', ground: '#ffb8d8', soft: 1.9, sun: '#fff6e8', strong: 2.3, from: [0.4, 0.85, 0.4] },
  sky: () => skyWith(orb('#ffffff', '255,240,200', 300, { edge: 0.12 }), { stops: [[0, '#8a9cff'], [0.5, '#c8b8ff'], [0.82, '#ffc8e6'], [1, HAZE]], below: HAZE, clouds: { n: 17, light: '255,240,250', shade: '255,168,212', low: 0.28 } }),
  walls: ['#ff5a9a', '#ffffff', '#4fd0c8', '#ffffff'],
  dust: ['#ffb8d8', '#a8f0d0', '#ffffff'],
  ramp: ['#ff5a9a', '#ffffff', '#ffe8f4', ['#8a4a26', '#e0a868']],
  spots: { mud: 'chocolate', ice: 'syrup' },
  road: () => roadTexture({ base: '#a8704a', marks: ['#9c6642', '#b47c56', '#905c3a', '#c08a62'], line: '#ffffff', cracks: 0, extra(g, w, h) { // a chocolate bar with sprinkles
    g.strokeStyle = 'rgba(90,46,22,.4)'; g.lineWidth = 5; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); }
    const r = random(5); for (let i = 0; i < 150; i++) { g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 7); g.fillStyle = SWEET[i % 6]; g.beginPath(); g.roundRect(-8, -2.5, 16, 5, 2.5); g.fill(); g.restore(); }
  } }),
  kerb: () => kerbTexture(['#f0305a', '#ffffff']),
  verge: () => texture(256, 256, (g, w, h) => { speckle('#ffc4de', ['#ffb4d4', '#ffd4e8', '#ffa8cc'], 1500, 7, 4)(g, w, h); blotches(9, 4, '255,255,255', 40)(g, w, h); const r = random(4); for (let i = 0; i < 70; i++) { g.fillStyle = SWEET[i % 6]; g.beginPath(); g.arc(r() * w, r() * h, 3, 0, 7); g.fill(); } }),
  ground: {
    hills: (x, z) => (Math.sin(x * 0.026 + 1) + Math.sin(z * 0.03 + 2) + Math.sin((x + z) * 0.016)) * 6.4 + 12,
    shape: (x, z, y, d, track) => basin(track, x, z, y, { depth: 5, most: 60, smooth }),
    color(c, x, z, y) { c.copy(mint).lerp(pink, smooth(-0.2, 0.5, Math.sin(x * 0.024 + 1) * Math.sin(z * 0.021))).lerp(lilac, 0.8 * smooth(0.35, 0.8, Math.sin(x * 0.033) * Math.sin(z * 0.036 + 2))).lerp(cream, smooth(16, 26, y)); },
    map: () => texture(256, 256, (g, w, h) => { speckle('#fbf8fc', ['#f0eaf4', '#ffffff', '#e8e0ee'], 1500, 7, 4)(g, w, h); const r = random(8); for (let i = 0; i < 34; i++) { g.fillStyle = ['#ffc0d8', '#fff0a8', '#b8e8ff', '#c8f4b8'][i % 4]; g.beginPath(); g.arc(r() * w, r() * h, 3.4, 0, 7); g.fill(); } }),
  },
  ads: [['GUMMY GAS', ['#7fe05a', '#2a9a4a'], '#ffffff'], ['FIZZ POP', ['#5fd0ff', '#2a6ae0'], '#ffffff'], ['SUGAR RUSH FM', ['#ff8ac0', '#d8307a'], '#fff3a0'], ['CHOCO BANK', ['#b0703a', '#5a2c16'], '#ffe9b0']],

  decorate(ctx) {
    const { scene, track } = ctx; const { wall } = track;
    const milk = waterTexture('#ff9ac8', ['rgba(255,255,255,.7)', 'rgba(255,220,240,.8)', 'rgba(220,70,140,.35)']); milk.repeat.set(6, 6);
    const pond = lake(ctx, new THREE.MeshPhongMaterial({ map: milk, specular: '#ffffff', shininess: 120 }), { level: 2.4, most: 60 }); ctx.taken.push([pond.x, pond.z, pond.r]);
    // Mountains of ice cream on the horizon
    const r = random(12); const hills = []; for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283 + r() * 0.2; const q = 560 + r() * 120; hills.push({ x: ctx.land.cx + Math.cos(a) * q, y: -20, z: ctx.land.cz + Math.sin(a) * q, size: 60 + r() * 50, turn: r() * 7, tint: hsl([0.92, 0.42, 0.12, 0.75][i % 4], 0.8, 0.88) }); }
    const scoop = new Shapes(); scoop.ball(1, ['#d8c0d0', '#ffffff'], 0, 0.35, 0, { detail: 18 }); for (let k = 0; k < 11; k++) scoop.ball(0.27, '#e8d8e4', Math.cos(k * 0.571) * 0.93, 0.02, Math.sin(k * 0.571) * 0.93, { detail: 8 });
    const far = scatterByArea(scoop.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, emissive: '#c890b0', emissiveIntensity: 0.35 }), hills, false, 5000); scene.add(far);

    landmarks(ctx, 6, 7, icecream, { more: 40 }); landmarks(ctx, 6, 8, cakeHouse, { more: 16 }); landmarks(ctx, 7, 4.5, (i) => donut([['#ff5a9a', '#ffb0d0'], ['#6a3418', '#9a5a30'], ['#5fd0ff', '#c0f0ff']][i % 3]), { more: 14 });
    // Candy canes that meet over the road
    const stripes = caneMaterial(1, 13);
    gates(ctx, 6, (i) => {
      const g = new THREE.Group(); const w = wall + 2.4;
      for (const s of [-1, 1]) { const path = new THREE.CatmullRomCurve3([[s * w, -0.5], [s * w, 5], [s * w, 10], [s * w * 0.86, 13.6], [s * w * 0.56, 14.8], [s * w * 0.3, 13.4], [s * w * 0.22, 11.4]].map(([x, y]) => new THREE.Vector3(x, y, 0))); const m = new THREE.Mesh(new THREE.TubeGeometry(path, 50, 0.85, 12), stripes); m.castShadow = true; g.add(m); }
      const bow = new Shapes(); const c = SWEET[i % 6]; for (const s of [-1, 1]) { bow.ball(1.4, [c, '#ffffff'], s * w, 9, 0.9, { sx: 1.25, sy: 0.7, sz: 0.5, detail: 10 }); } g.add(bow.mesh(glossy)); return g;
    });
    const lollies = []; const drops = []; const canes = []; const mints = [];
    along(ctx, 520, 2.6, 46, (p, i) => { const tint = new THREE.Color(SWEET[i % 6]).lerp(new THREE.Color('#fff'), 0.12); if (i % 4 === 0) { const q = track.at(track.project(p.x, p.z).s); lollies.push({ ...p, turn: Math.atan2(q.x - p.x, q.z - p.z) * 0.4 + q.h * 0.6 + Math.PI, size: 0.7 + (i % 7) * 0.12, tint: new THREE.Color('#fff').lerp(tint, (i % 3) * 0.35) }); } else if (i % 4 === 1) canes.push({ ...p, size: 0.8 + (i % 5) * 0.16 }); else if (i % 4 === 2) drops.push({ ...p, y: p.y - 0.1, size: 0.6 + (i % 7) * 0.2, tint }); else mints.push({ ...p, size: 0.6 + (i % 4) * 0.2, tint }); }, { gap: 2.2 });
    over(ctx, 330, (p, i) => { (i % 2 ? drops : lollies).push({ ...p, y: p.y - 0.2, size: i % 2 ? 1.3 + (i % 8) * 0.34 : 1.3 + (i % 5) * 0.2, tint: new THREE.Color(SWEET[i % 6]).lerp(new THREE.Color('#fff'), 0.3) }); }, { from: 24, gap: 4 });
    const disc = new THREE.MeshPhongMaterial({ map: swirl, shininess: 90, specular: '#ffffff' });
    const stick = new Shapes().add(new THREE.CylinderGeometry(0.2, 0.2, 5, 8), ['#e8e0d8', '#ffffff'], 0, 2.4, 0);
    const hook = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0], [0, 2], [0, 3.8], [0.35, 4.7], [1.1, 4.9], [1.6, 4.2], [1.6, 3.6]].map(([x, y]) => new THREE.Vector3(x, y, 0))), 26, 0.3, 9);
    const mintShape = new Shapes(); mintShape.ball(1, '#ffffff', 0, 1, 0, { detail: 12 }); for (const s of [-1, 1]) mintShape.add(new THREE.ConeGeometry(0.8, 1.2, 10).rotateZ(s * Math.PI / 2), ['#d8d8d8', '#ffffff'], s * 1.35, 1, 0);
    scene.add(scatterByArea(lolly(), disc, lollies), scatterByArea(stick.geometry(), matte, lollies.map((q) => ({ ...q, tint: undefined }))), scatterByArea(hook, caneMaterial(1, 5), canes), scatterByArea(gumdrop(), new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: '#ffffff' }), drops), scatterByArea(mintShape.geometry(), glossy, mints));
    const floats = Array.from({ length: 9 }, (_, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.7, 10, 22).rotateX(Math.PI / 2), new THREE.MeshPhongMaterial({ color: SWEET[i % 6], shininess: 90 })); scene.add(m); return [m, i]; });
    const bits = drifting(ctx, 300, { color: SWEET, size: 0.36, add: false, far: 30, high: 14 }, (p, i, t) => { const k = (t * 0.05 + p.a) % 1; return [p.x + Math.sin(t + p.a * 4) * 1.5, p.floor + 14 * (1 - k), p.z + Math.cos(t * 0.8 + i) * 1.5]; });
    return (time) => { milk.offset.set(time * 0.01, time * 0.004); bits(time); for (const [m, i] of floats) { const a = time * 0.08 + i * 0.7; const q = pond.r * (0.3 + (i % 4) * 0.17); m.position.set(pond.x + Math.cos(a) * q, pond.y - 2.2 + Math.sin(time * 1.5 + i) * 0.15, pond.z + Math.sin(a) * q); } };
  },
};
