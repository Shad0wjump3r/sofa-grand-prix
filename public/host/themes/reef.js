import * as THREE from '/vendor/three/three.module.js';
import { Shapes, glossy, matte, texture } from '../shapes.js';
import { random, scatterByArea } from '../scenery.js';
import { blotches, kerbTexture, roadTexture, smooth, speckle } from '../textures.js';
import { along, dome, drifting, gates, hsl, landmarks, lit, over } from './kit.js';

const HAZE = '#1f8fb8';
const sand = new THREE.Color('#d8d0a0'); const teal = new THREE.Color('#4fa8a0'); const deep = new THREE.Color('#2a6a90');
const CORAL = [['#d8306a', '#ff9ac0'], ['#d8641e', '#ffc06a'], ['#7a3ac8', '#d0a0ff'], ['#d8a010', '#fff08a'], ['#c82a3a', '#ff8a7a']];

function branch(tones, seed) {
  const s = new Shapes(); const r = random(seed);
  const grow = (x, y, z, l, w, a, b, n) => { const dx = Math.sin(b) * Math.cos(a); const dz = Math.sin(b) * Math.sin(a); const dy = Math.cos(b); const g = new THREE.CylinderGeometry(w * 0.72, w, l, 7).translate(0, l / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz))); s.add(g, tones, x, y, z); const X = x + dx * l; const Y = y + dy * l; const Z = z + dz * l; if (n) for (let i = 0; i < 2 + (n > 1); i++) grow(X, Y, Z, l * 0.72, w * 0.72, a + (i - 0.7) * 2.1 + r(), 0.3 + r() * 0.55, n - 1); else s.ball(w * 1.1, tones[1], X, Y, Z, { detail: 6 }); };
  for (let i = 0; i < 3; i++) grow(0, 0, 0, 1.7, 0.36, i * 2.1, 0.35, 2); return s.geometry();
}
function brain(tones) { const g = new THREE.SphereGeometry(1.5, 22, 14, 0, 7, 0, 1.9); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.07 * Math.sin(p.getX(i) * 9 + Math.sin(p.getZ(i) * 5) * 2) * Math.cos(p.getY(i) * 7); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.75 + 0.35, p.getZ(i) * k); } g.computeVertexNormals(); return new Shapes().add(g, tones).geometry(); }
function tube(tones) { const s = new Shapes(); for (const [x, z, h, q] of [[0, 0, 3.8, 0.55], [0.9, 0.3, 2.8, 0.45], [-0.8, 0.4, 3.2, 0.5], [0.2, -0.9, 2.3, 0.42], [-0.4, 1, 1.9, 0.36]]) { s.add(new THREE.CylinderGeometry(q, q * 0.75, h, 11, 1, true), tones, x, h / 2, z); s.add(new THREE.TorusGeometry(q, 0.1, 6, 12).rotateX(Math.PI / 2), tones[1], x, h, z); s.add(new THREE.CircleGeometry(q, 11).rotateX(-Math.PI / 2), '#3a1430', x, h - 0.12, z); } return s.geometry(); }
const kelpTexture = () => texture(64, 256, (g) => { g.strokeStyle = '#3a7a3a'; g.lineWidth = 7; g.beginPath(); g.moveTo(32, 256); g.quadraticCurveTo(26, 128, 34, 6); g.stroke(); for (let y = 12; y < 250; y += 15) for (const s of [-1, 1]) { g.fillStyle = (y / 15) % 2 < 1 ? '#5fae4a' : '#8acb58'; g.beginPath(); g.ellipse(32 + s * 13, y + (s > 0 ? 6 : 0), 14, 5.4, s * -0.5, 0, 7); g.fill(); } }, { repeat: false });
function kelp() { const g = new THREE.BufferGeometry(); const pos = []; const uv = []; const nor = []; const n = 5; for (const [ax, az] of [[0.5, 0], [0, 0.5]]) for (let i = 0; i < n; i++) { const w = (t) => Math.sin(t * 5) * 0.09; const q = [[-1, i], [1, i], [1, i + 1], [-1, i + 1]].map(([k, y]) => [k * ax * 0.34 + w(y / n), y / n, k * az * 0.34 + w(y / n), (k + 1) / 2, y / n]); for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...q[k].slice(0, 3)); uv.push(...q[k].slice(3)); nor.push(0, 1, 0); } } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g; }
function fishShape(a, b) { const s = new Shapes(); s.ball(0.6, [b, a], 0, 0, 0, { sx: 0.42, sz: 1.35, detail: 10 }); s.add(new THREE.ConeGeometry(0.5, 0.8, 4).scale(0.2, 1, 1).rotateX(Math.PI / 2), b, 0, 0, -1.05); s.add(new THREE.ConeGeometry(0.3, 0.7, 4).scale(0.2, 1, 1), b, 0, 0.6, -0.1, -0.5); s.box(0.54, 1, 0.16, '#ffffff', 0, 0, 0.3); for (const x of [-0.2, 0.2]) s.ball(0.1, '#141022', x, 0.12, 0.62, { detail: 6 }); return s.geometry(); }
function wreck() {
  const s = new Shapes(); const w = ['#4a3424', '#9a7450'];
  for (let i = 0; i < 9; i++) { const t = i / 8; const q = 5.4 * Math.sin(0.5 + t * 1.9); for (const k of [-1, 1]) for (let j = 0; j < 4; j++) if ((i * 3 + j * 5 + (k > 0)) % 8) s.box(0.5, 1.7, 3.5, w, k * q * (0.55 + j * 0.15), 0.8 + j * 1.65, -13 + i * 3.4, { rz: k * -(0.7 - j * 0.16) }); s.box(q * 1.7, 0.3, 3.2, w, 0, 5.6, -13 + i * 3.4); }
  s.box(9, 4, 7, w, 0, 8, -11.5); s.box(9.6, 0.6, 7.6, ['#6a4a30', '#b88a5a'], 0, 10.2, -11.5); for (const x of [-2.6, 0, 2.6]) s.box(1.5, 1.6, 0.3, '#16303a', x, 8.2, -7.9);
  s.add(new THREE.CylinderGeometry(0.4, 0.6, 19, 9), w, 0, 13, 2, 0.1, 0, 0.16); s.box(11, 0.5, 0.5, w, -1, 16.5, 2.3, { rz: 0.24 }); s.add(new THREE.CylinderGeometry(0.4, 0.55, 9, 9), w, 0, 8.4, 11, 0.5, 0, -0.3); s.add(new THREE.CylinderGeometry(0.2, 0.5, 10, 8), w, 0, 7, 19, 1.2);
  s.box(8, 5.4, 0.1, ['#b8b89a', '#e8e4c8'], -1.2, 13.4, 2.5, { rz: 0.24, topX: 0.86 }); const m = s.mesh(); m.rotation.z = 0.16; const g = new THREE.Group(); g.add(m); return g;
}

export const reef = {
  haze: HAZE,
  fog: [45, 330],
  light: { sky: '#a8f0ff', ground: '#3a8a9a', soft: 2, sun: '#d8fff4', strong: 2.1, from: [0.2, 0.95, 0.2] },
  sky: () => ({ dome: dome({ stops: [[0, '#c8fff8'], [0.16, '#6fe4ee'], [0.5, '#2fb4d4'], [1, HAZE]], below: '#1a6a98', paint(g, w, h, r) { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 60; i++) { const x = r() * w; g.fillStyle = `rgba(190,255,250,${0.03 + r() * 0.06})`; const q = 6 + r() * 30; for (const o of [-w, 0, w]) { g.beginPath(); g.moveTo(x + o - q * 0.3, 0); g.lineTo(x + o + q * 0.3, 0); g.lineTo(x + o + q, h * 0.46); g.lineTo(x + o - q, h * 0.46); g.fill(); } } g.globalCompositeOperation = 'source-over'; } }) }),
  walls: ['#ff8a5a', '#fff4e0', '#2fc0c8', '#fff4e0'],
  dust: ['#d8d0a0', '#c8f4ff', '#8ad0d8'],
  ramp: ['#1f8a98', '#ffe27a', '#fffbd0', ['#8a7a5a', '#e8dcb0']],
  road: () => roadTexture({ base: '#7f98a0', marks: ['#738c94', '#8ba4ac', '#68808a', '#9ab2b8'], line: '#fff4c8', cracks: 5, extra(g, w, h) { // light from the waves above
    const r = random(9); g.strokeStyle = 'rgba(210,255,250,.28)'; g.lineWidth = 4; for (let i = 0; i < 44; i++) { const x = r() * w; const y = r() * h; const q = 26 + r() * 34; for (const oy of [-h, 0, h]) { g.beginPath(); for (let k = 0; k <= 6; k++) { const a = (k / 6) * 6.283; g.lineTo(x + Math.cos(a) * q * (0.8 + 0.3 * Math.sin(i + k * 2)), y + oy + Math.sin(a) * q * (0.8 + 0.3 * Math.cos(i * 2 + k))); } g.stroke(); } }
  } }),
  kerb: () => kerbTexture(['#ff8a5a', '#fff4e0']),
  verge: () => texture(256, 256, (g, w, h) => { speckle('#dcd2a4', ['#d0c494', '#e8e0b8', '#c4b886', '#f4eccc'], 2600, 7, 3)(g, w, h); blotches(8, 3, '255,255,230', 50)(g, w, h); const r = random(4); for (let i = 0; i < 22; i++) { g.fillStyle = ['#ff9a8a', '#ffffff', '#ffd08a'][i % 3]; g.beginPath(); g.arc(r() * w, r() * h, 4, Math.PI, 0); g.fill(); } }),
  ground: {
    hills: (x, z) => (Math.sin(x * 0.022 + 1) + Math.sin(z * 0.026 + 2) + Math.sin((x - z) * 0.015)) * 6.5 + 11 + Math.sin(x * 0.13) * Math.sin(z * 0.11) * 1.2,
    color(c, x, z, y) { c.copy(sand).lerp(teal, smooth(5, 20, y) * 0.8).lerp(deep, smooth(16, 32, y)).multiplyScalar(0.92 + 0.12 * Math.sin(x * 0.16 + Math.sin(z * 0.11) * 2) * Math.sin(z * 0.15)); },
    map: () => texture(256, 256, (g, w, h) => { speckle('#f4f4ea', ['#e6e6d8', '#ffffff', '#d8dacb'], 2600, 7, 3)(g, w, h); g.strokeStyle = 'rgba(150,160,140,.35)'; g.lineWidth = 4; for (let y = 8; y < h; y += 21) { g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin((x / w) * 12.566 + y) * 5); g.stroke(); } }),
  },
  ads: [['BUBBLE SOAP', ['#8ae6ff', '#2a8ad0'], '#ffffff'], ['SQUID INK CO', ['#8a5ad8', '#3a1a78'], '#ffffff'], ['PEARL BANK', ['#ffd8e8', '#d87aa8'], '#ffffff'], ['TUNA FM', ['#ffb04a', '#d8541e'], '#ffffff']],

  decorate(ctx) {
    const { scene, track, land } = ctx; const { wall } = track;
    landmarks(ctx, 3, 15, wreck, { more: 30 });
    // Coral arches, columns of a lost city
    gates(ctx, 5, (i) => {
      const s = new Shapes(); const w = wall + 3.6;
      if (i % 2) { const c = ['#8aa0a0', '#e0ecdc']; for (const x of [-1, 1]) for (const z of [-3, 3]) { s.box(3, 0.9, 3, c, x * w, 0.4, z); s.add(new THREE.CylinderGeometry(0.95, 1.1, 11, 14), c, x * w, 6, z); s.box(2.8, 0.8, 2.8, c, x * w, 11.7, z); } s.box(w * 2 + 4, 1.8, 9, c, 0, 13, 0); const t = new THREE.CylinderGeometry(w * 1.18, w * 1.18, 8, 3, 1).rotateX(Math.PI / 2).rotateZ(Math.PI); t.scale(1, 0.24, 1); s.add(t.toNonIndexed(), c, 0, 15.7, 0); } else { const c = CORAL[i % 5]; for (let k = 0; k <= 16; k++) { const a = (k / 16) * Math.PI; s.ball(1.8 + Math.sin(k * 2.3) * 0.5, c, Math.cos(a) * w, Math.sin(a) * 12, Math.sin(k * 1.7) * 0.8, { detail: 9 }); if (k % 2) s.add(new THREE.CylinderGeometry(0.2, 0.5, 3, 7), c, Math.cos(a) * (w + 1.6), Math.sin(a) * 13.6, 0, 0, 0, a - Math.PI / 2); } }
      return s.mesh();
    });
    const corals = [branch(CORAL[0], 3), branch(CORAL[2], 8), brain(CORAL[3]), brain(CORAL[1]), tube(CORAL[4]), tube(CORAL[2])]; const lists = corals.map(() => []); const weeds = []; const stones = [];
    along(ctx, 760, 2.8, 44, (p, i) => { lists[(i * 5 + (i >> 4)) % 6].push({ ...p, y: p.y - 0.15, size: 0.65 + (i % 9) * 0.13, tint: hsl((i % 10) / 10, 0.25, 0.86) }); }, { gap: 2 });
    over(ctx, 300, (p, i) => { if (i % 3) lists[i % 6].push({ ...p, y: p.y - 0.3, size: 1.4 + (i % 8) * 0.3 }); else stones.push({ ...p, y: p.y - 0.6, size: 1.4 + (i % 7) * 0.7 }); }, { from: 20 });
    along(ctx, 900, 2.2, 40, (p, i) => { weeds.push({ ...p, y: p.y - 0.2, size: 4.5 + (i % 9) * 0.9, tint: hsl(0.28 + (i % 5) * 0.03, 0.3, 0.85) }); }, { gap: 0.6, keep: 0 });
    const rock = new THREE.IcosahedronGeometry(1.6, 1); { const p = rock.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.2 * Math.sin(p.getX(i) * 4 + p.getY(i) * 3); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.8, p.getZ(i) * k); } rock.computeVertexNormals(); }
    const sway = scatterByArea(kelp(), new THREE.MeshLambertMaterial({ map: kelpTexture(), alphaTest: 0.45, side: THREE.DoubleSide, emissive: '#1f4a2a' }), weeds, false, 70);
    // Kelp bends in the current, the more the higher
    const tide = { value: 0 }; sway.children[0]?.material && (sway.children[0].material.onBeforeCompile = (sh) => { sh.uniforms.tide = tide; sh.vertexShader = `uniform float tide;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat bend = position.y * position.y * 0.16; transformed.x += sin(tide + instanceMatrix[3].x * 0.3) * bend; transformed.z += cos(tide * 0.8 + instanceMatrix[3].z * 0.3) * bend;'); });
    scene.add(...corals.map((g, i) => scatterByArea(g, i > 3 ? new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }) : matte, lists[i])), sway, scatterByArea(new Shapes().add(rock, ['#3f6a78', '#a0c0b8'], 0, 0.7, 0).geometry(), matte, stones));

    // Schools of fish, a few big ones, jellyfish and bubbles
    const o = new THREE.Object3D();
    const schools = [['#ff8a1f', '#ffffff'], ['#ffe04a', '#2b6fe0'], ['#4fd0ff', '#7a3ac8'], ['#ff5a8a', '#ffd0e0'], ['#8aff9a', '#1f9a8a']].flatMap(([a, b], k) => [0, 1].map((e) => { const m = new THREE.InstancedMesh(fishShape(a, b), glossy, 26); m.frustumCulled = false; scene.add(m); const s = ((k * 2 + e) / 10) * track.length; return [m, s, k + e * 5]; }));
    const jelly = Array.from({ length: 14 }, (_, i) => { const c = ['#ff9ae0', '#a0c8ff', '#c0a0ff', '#8affe0'][i % 4]; const g = new THREE.Group(); const cap = new THREE.Mesh(new THREE.SphereGeometry(1.6, 18, 10, 0, 7, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.5, transparent: true, opacity: 0.7, side: THREE.DoubleSide })); g.add(cap); const s = new Shapes(); for (let k = 0; k < 8; k++) s.box(0.1, 3 + (k % 3), 0.1, [c, '#ffffff'], Math.cos(k * 0.785) * 1.1, -1.7 - (k % 3) * 0.4, Math.sin(k * 0.785) * 1.1); const arms = new THREE.Mesh(s.geometry(), lit({ transparent: true, opacity: 0.55 })); g.add(arms); scene.add(g); return [g, cap, track.at((i / 14) * track.length + 30, (i % 2 ? 1 : -1) * (wall + 6 + (i % 5) * 4)), i]; });
    const bubble = texture(64, 64, (g) => { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 4; g.fillStyle = 'rgba(200,250,255,.25)'; g.beginPath(); g.arc(32, 32, 26, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(22, 22, 6, 0, 7); g.fill(); }, { repeat: false });
    const bubbles = drifting(ctx, 520, { color: ['#ffffff', '#c8f8ff'], size: 0.7, add: false, far: 42, high: 20, map: bubble }, (p, i, t) => { const k = (t * 0.1 + p.a) % 1; return [p.x + Math.sin(t * 2 + p.a * 9) * 0.5, p.floor + k * 24, p.z + Math.cos(t * 1.7 + i) * 0.5]; });
    const rays = Array.from({ length: 16 }, (_, i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 9, 80, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#c8fff4', transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); const p = track.at((i / 16) * track.length, (i % 2 ? 1 : -1) * (8 + (i % 4) * 12)); m.position.set(p.x, p.y + 34, p.z); m.rotation.z = 0.24; scene.add(m); return m; });
    return (time) => {
      tide.value = time * 1.3; bubbles(time);
      for (const [m, s, k] of schools) { const dir = k % 2 ? 1 : -1; const at = s + time * 7 * dir; for (let i = 0; i < 26; i++) { const a = i * 2.4; const q = Math.sqrt(i) * 0.95; const p = track.at(at + Math.sin(a) * q * 1.6, (k % 3 - 1) * (wall + 5) + Math.cos(a) * q + Math.sin(time * 0.5 + k) * 4); o.position.set(p.x, p.y + 6.5 + (k % 3) * 1.6 + Math.sin(i * 1.7) * 1.5 + Math.sin(time * 1.4 + i) * 0.4, p.z); o.rotation.set(0, p.h + (dir < 0 ? Math.PI : 0) + Math.sin(time * 9 + i) * 0.13, 0); o.scale.setScalar(0.95); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; }
      for (const [g, cap, p, i] of jelly) { const k = Math.sin(time * 1.8 + i); g.position.set(p.x + Math.sin(time * 0.2 + i) * 3, p.y + 7 + (i % 3) * 2 + Math.sin(time * 0.7 + i) * 1.8, p.z); cap.scale.set(1 + k * 0.1, 1 - k * 0.14, 1 + k * 0.1); }
      rays.forEach((m, i) => { m.material.opacity = 0.05 + 0.04 * Math.sin(time * 0.8 + i * 1.9); });
    };
  },
};
