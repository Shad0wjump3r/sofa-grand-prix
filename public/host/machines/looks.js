// The shapes of all machines. Everything stands on the road (y = 0) and looks along it (+z).
import * as THREE from '/vendor/three/three.module.js';
import { Shapes } from '../shapes.js';

const tau = Math.PI * 2;
const ring = (r, tube, detail = 40) => new THREE.TorusGeometry(r, tube, 10, detail);
const lumpy = (geo, much, wave = 2) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + much * Math.sin(p.getX(i) * wave + p.getY(i) * wave * 1.3) * Math.cos(p.getZ(i) * wave * 1.1); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } geo.computeVertexNormals(); return geo; };
const stone = (r, tones, much = 0.08) => new Shapes().add(lumpy(new THREE.SphereGeometry(r, 18, 12), much, 2.4), tones);
const eyes = (s, x, y, z, q) => { for (const k of [-1, 1]) { s.ball(q, '#ffffff', x + k * q * 1.3, y, z, { detail: 8 }); s.ball(q * 0.5, '#141022', x + k * q * 1.3, y, z + q * 0.75, { detail: 6 }); } };
const wheels = (s, x, zs, q, w = 0.4, c = '#26242e') => { for (const k of [-1, 1]) for (const z of zs) { s.add(new THREE.CylinderGeometry(q, q, w, 14).rotateZ(Math.PI / 2), c, k * x, q, z); s.add(new THREE.CylinderGeometry(q * 0.5, q * 0.5, w + 0.06, 10).rotateZ(Math.PI / 2), '#d8d8e4', k * x, q, z); } };
const BOXES = [['#a8301f', '#e8563a'], ['#1f5fa8', '#4a9ae8'], ['#1f7a3a', '#4fc06a'], ['#b8801a', '#ffc23a']];

function container(w, h, l, tones, open = false) {
  const s = new Shapes();
  const wall = open ? 0.2 : 0;
  if (open) { for (const k of [-1, 1]) s.box(wall, h, l, tones, k * (w / 2), h / 2, 0); s.box(w, wall, l, tones, 0, h, 0); s.box(w, wall, l, ['#6a4a30', '#8a6844'], 0, 0.1, 0); } else s.box(w, h, l, tones, 0, h / 2, 0);
  for (const k of [-1, 1]) for (let z = -l / 2 + 0.5; z < l / 2; z += 0.72) s.box(0.14, h * 0.86, 0.34, tones, k * (w / 2 + 0.05), h / 2, z);
  for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [0.16, h - 0.1]) s.box(0.42, 0.34, 0.42, '#e8e8f0', x * (w / 2), y, z * (l / 2));
  if (!open) for (const z of [-1, 1]) { s.box(w * 0.94, h * 0.9, 0.08, tones, 0, h / 2, z * (l / 2 + 0.03)); for (const x of [-0.5, 0.5]) s.box(0.09, h * 0.8, 0.1, '#e8e8f0', x, h / 2, z * (l / 2 + 0.1)); } else for (const z of [-1, 1]) for (const [x, y, a, b] of [[-w / 2, h / 2, 0.36, h], [w / 2, h / 2, 0.36, h], [0, h, w + 0.3, 0.36], [0, 0.1, w + 0.3, 0.3]]) s.box(a, b, 0.3, '#ffe94a', x, y, z * (l / 2));
  return s;
}
function car(body, sign) {
  const s = new Shapes();
  s.round(2.3, 0.75, 4.7, 0.3, body, 0, 0.8, 0); s.round(2, 0.75, 2.5, 0.3, ['#16203a', '#3a5a8a'], 0, 1.4, -0.2, { topX: 0.84, topZ: 0.8 }); s.round(1.7, 0.18, 1.9, 0.09, body, 0, 1.82, -0.2);
  for (const k of [-0.75, 0.75]) { s.box(0.42, 0.2, 0.1, '#fff6c0', k, 0.9, 2.36); s.box(0.42, 0.2, 0.1, '#ff2a2a', k, 0.9, -2.36); }
  if (sign) { s.round(0.9, 0.34, 0.34, 0.08, '#fff6c0', 0, 2.08, -0.2); for (let i = 0; i < 9; i++) for (const k of [-1, 1]) s.box(0.04, 0.16, 0.24, i % 2 ? '#141022' : '#ffffff', k * 1.16, 0.95, -2 + i * 0.5); }
  wheels(s, 1.02, [-1.45, 1.45], 0.46); return s;
}
const wagon = (tones, engine) => { // along x, because trains cross the road
  const s = new Shapes(); s.round(6.9, 0.6, 2.9, 0.15, '#2c2834', 0, 0.9, 0);
  if (engine) { s.add(new THREE.CylinderGeometry(1.15, 1.15, 4.6, 16).rotateZ(Math.PI / 2), tones, -1, 2.3, 0); s.round(2, 3, 2.8, 0.2, tones, 2.2, 2.6, 0); s.round(2.5, 0.3, 3.2, 0.12, '#2c2834', 2.2, 4.2, 0); s.add(new THREE.CylinderGeometry(0.5, 0.3, 1.2, 12), '#2c2834', -2.4, 3.8, 0); s.ball(0.42, '#fff2b0', -3.4, 2.4, 0, { detail: 10 }); s.box(0.8, 0.9, 2.8, '#e8c04a', -3.5, 0.7, 0, { topX: 0.2 }); s.ball(0.4, '#e8c04a', -0.8, 3.5, 0, { detail: 9 }); } else { s.box(6.5, 1.9, 2.7, tones, 0, 2.1, 0); for (let i = 0; i < 6; i++) s.box(0.16, 1.9, 2.85, '#2c2834', -2.9 + i * 1.16, 2.1, 0); for (let i = 0; i < 9; i++) s.ball(0.75, i % 2 ? '#3a3440' : '#ffc23a', -2.6 + (i % 5) * 1.3, 3.1, i < 5 ? -0.6 : 0.6, { detail: 7 }); }
  for (const x of [-2.4, 0, 2.4]) for (const z of [-1.35, 1.35]) s.add(new THREE.CylinderGeometry(0.62, 0.62, 0.22, 14).rotateX(Math.PI / 2), '#8a2a1f', x, 0.62, z); return s;
};

// --- Looks by name ---
export const LOOK = {
  // press: what drops
  container: (m, k) => container(3.5, 2.8, 7.8, BOXES[k % 4]),
  meteor: () => { const s = stone(2.1, ['#ff7a1f', '#4a3a5a'], 0.14); for (let i = 0; i < 9; i++) s.ball(0.42, ['#ffe27a', '#ff5a1f'], Math.sin(i * 2.4) * 1.85, Math.cos(i * 1.7) * 1.4, Math.cos(i * 2.4) * 1.85, { detail: 7 }); const o = new Shapes(); o.merge(s, 2); return o; },
  fist: () => { const s = new Shapes(); s.round(4.2, 3.8, 4.2, 0.5, ['#4a3440', '#9a7a80'], 0, 1.9, 0); for (const z of [-1, 1]) { for (const x of [-1, 1]) s.box(1, 0.44, 0.2, '#ff8a1f', x, 2.6, z * 2.08, { rz: -x * z * 0.4 }); s.box(2.2, 0.4, 0.2, '#ff5a1f', 0, 1.2, z * 2.08); for (const x of [-0.8, 0, 0.8]) s.add(new THREE.ConeGeometry(0.22, 0.5, 4), '#e8d8d0', x, 1.15, z * 2.12); } for (const x of [-1.5, 0, 1.5]) for (const z of [-1.5, 0, 1.5]) s.add(new THREE.ConeGeometry(0.4, 0.7, 5).rotateX(Math.PI), '#c8b8b8', x, 0.05, z); return s; },
  thunder: () => { const s = new Shapes(); for (const [x, y, q] of [[0, 5.4, 0], [0.8, 3.6, 1], [-0.5, 1.8, 2]]) s.box(0.9, 2.4, 0.5, ['#ffe94a', '#ffffff'], x * 0.8, y, 0, { rz: q % 2 ? 0.7 : -0.6 }); s.add(new THREE.ConeGeometry(0.6, 1.8, 4).rotateX(Math.PI), '#ffe94a', -0.9, 0.8, 0); return s; },
  stalactite: () => { const g = lumpy(new THREE.ConeGeometry(1.8, 6.4, 9, 6).rotateX(Math.PI), 0.09, 1.6); const s = new Shapes(); s.add(g, ['#a890e0', '#4a3c80'], 0, 3.2, 0); for (let i = 0; i < 5; i++) s.add(new THREE.OctahedronGeometry(0.45).scale(0.7, 1.6, 0.7), ['#5ff0ff', '#c05aff'][i % 2], Math.sin(i * 1.3) * 1.2, 3.6 + (i % 3) * 0.7, Math.cos(i * 1.3) * 1.2, 0.4); return s; },

  // crosser
  hen: () => { const s = new Shapes(); s.ball(0.55, ['#e8e0d0', '#ffffff'], 0, 0.75, 0, { sz: 1.25, detail: 10 }); s.ball(0.3, '#ffffff', 0, 1.3, 0.5, { sy: 1.3, detail: 8 }); s.add(new THREE.ConeGeometry(0.12, 0.3, 5).rotateX(Math.PI / 2), '#ffa81f', 0, 1.3, 0.9); for (let i = 0; i < 3; i++) s.ball(0.12, '#e5382b', 0, 1.66 - i * 0.04, 0.6 - i * 0.16, { detail: 6 }); eyes(s, 0, 1.4, 0.72, 0.07); s.add(new THREE.ConeGeometry(0.36, 0.8, 6).rotateX(-0.9), '#ffffff', 0, 1.05, -0.65); for (const x of [-0.2, 0.2]) s.box(0.08, 0.4, 0.08, '#ffa81f', x, 0.2, 0); return s; },
  ghost: () => { const s = new Shapes(); s.ball(1.2, '#ffffff', 0, 1.9, 0, { detail: 16 }); s.add(new THREE.CylinderGeometry(1.2, 1.35, 1.3, 16, 1, true), ['#c8c0ff', '#ffffff'], 0, 1.3, 0); for (let i = 0; i < 8; i++) s.ball(0.42, '#d0c8ff', Math.cos(i * 0.785) * 1.1, 0.6, Math.sin(i * 0.785) * 1.1, { detail: 7 }); for (const k of [-1, 1]) { s.ball(0.26, '#1a1030', k * 0.42, 2.15, 1.05, { sy: 1.5, detail: 8 }); s.ball(0.34, '#ffffff', k * 1.3, 1.7, 0.5, { sx: 1.6, detail: 8 }); } s.ball(0.32, '#5a1a4a', 0, 1.5, 1.12, { sy: 1.2, detail: 8 }); return s; },
  tractor: () => { const s = new Shapes(); const c = ['#b81f18', '#ff5a44']; s.round(1.2, 1, 2.6, 0.2, c, 0, 1.4, 1); s.round(1.9, 0.5, 1.8, 0.2, c, 0, 1.4, -0.7); for (const x of [-0.8, 0.8]) for (const z of [-1.4, 0.1]) s.box(0.12, 1.6, 0.12, '#2c2834', x, 2.4, z); s.round(2.1, 0.2, 2, 0.1, c, 0, 3.25, -0.65); s.add(new THREE.CylinderGeometry(0.12, 0.12, 1.1, 8), '#2c2834', 0.3, 2.4, 1.6); for (const x of [-0.35, 0.35]) s.ball(0.17, '#fff2b0', x, 1.55, 2.32, { detail: 7 }); s.ball(0.34, '#ffe0b8', 0, 2.5, -0.7, { detail: 9 }); s.ball(0.5, ['#c8901a', '#ffe08a'], 0, 2.75, -0.7, { sy: 0.4, detail: 9 }); wheels(s, 1.15, [-0.9], 1.05, 0.6); wheels(s, 0.85, [1.6], 0.55, 0.4); return s; },
  // crosser on rails, along x
  train: (m, k) => wagon(k ? BOXES[k % 4] : ['#1a3a2a', '#3a8a5a'], k === 0),
  tram: (m, k) => { const s = new Shapes(); s.round(7.8, 2.5, 2.9, 0.4, ['#c81f6a', '#ff6aa8'], 0, 1.9, 0); s.round(7.4, 1.1, 3, 0.2, ['#5fe0ff', '#d8faff'], 0, 2.4, 0); for (let i = 0; i < 6; i++) s.box(0.2, 1.1, 3.04, '#ffffff', -3.2 + i * 1.28, 2.4, 0); s.round(7, 0.4, 2.4, 0.15, '#2a2450', 0, 3.3, 0); s.box(7.85, 0.16, 2.96, '#fff06a', 0, 1.4, 0); if (!k) for (const z of [-0.9, 0.9]) s.ball(0.26, '#fff6c0', -3.9, 1.1, z, { detail: 8 }); return s; },
  dragon: (m, k) => { const s = new Shapes(); const red = ['#b81f18', '#ff6a4a']; if (k) { s.ball(1.05 - k * 0.07, k % 2 ? red : GOLD, 0, 1.5, 0, { detail: 12 }); for (let i = 0; i < 6; i++) s.ball(0.2, '#ffffff', Math.sin(i) * 0.9, 1.2 + (i % 2) * 0.7, Math.cos(i * 1.1) * 0.95, { detail: 5 }); s.add(new THREE.ConeGeometry(0.3, 0.8, 5), '#5fe07a', 0, 2.6 - k * 0.06, 0); } else { s.round(2.3, 1.7, 2, 0.5, red, 0, 2, 0); s.round(1.2, 0.8, 1.7, 0.3, GOLD, -1.4, 1.6, 0); for (const z of [-0.6, 0.6]) { s.ball(0.42, '#ffffff', -0.9, 2.8, z, { detail: 9 }); s.ball(0.2, '#141022', -1.24, 2.85, z, { detail: 7 }); s.add(new THREE.ConeGeometry(0.2, 1.4, 6), GOLD, 0.5, 3.3, z, 0, 0, -0.6); s.add(new THREE.ConeGeometry(0.12, 0.4, 5).rotateX(Math.PI), '#ffffff', -1.7, 1.1, z * 0.6); s.ball(0.5, '#ffffff', 0.7, 1.4, z * 1.7, { detail: 8 }); } } return s; },

  // roller
  stoneball: (m) => { const s = stone(m.r, ['#5a6a4a', '#b0b890'], 0.03); for (const a of [0, Math.PI / 2]) s.add(new THREE.TorusGeometry(m.r * 1.01, 0.16, 6, 30).rotateY(a), '#3a4a2c'); for (let i = 0; i < 5; i++) s.ball(0.5, '#4f9a3a', Math.sin(i * 2.5) * m.r * 0.92, Math.cos(i * 1.4) * m.r * 0.5, Math.cos(i * 2.5) * m.r * 0.92, { sy: 0.5, detail: 7 }); return s; },
  taxi: (m, k) => (k % 3 === 0 ? car(['#d89a10', '#ffd83a'], true) : car([['#1f5fc8', '#5fa8ff'], ['#c81f5a', '#ff6a9a'], ['#2a9a6a', '#7af0b0'], ['#7a3ac8', '#c08aff']][(k + (m.v > 0) * 2) % 4], false)),

  // pendulum: hangs below its pivot at height m.high
  trunk: (m) => hang(m, (s, y) => { s.add(new THREE.CylinderGeometry(1.2, 1.2, 4.6, 14).rotateX(Math.PI / 2), ['#6a4020', '#b07a48'], 0, y, 0); for (const z of [-1, 1]) { s.add(new THREE.CylinderGeometry(1, 1, 0.1, 14).rotateX(Math.PI / 2), '#f0cc90', 0, y, z * 2.32); s.add(new THREE.TorusGeometry(1.24, 0.14, 6, 18), '#4f9a3a', 0, y, z * 1.4); } }, '#7a9a4a', 1.4),
  axe: (m) => hang(m, (s, y) => { const g = new THREE.CylinderGeometry(2.3, 2.3, 0.3, 26, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(-Math.PI); s.add(g.toNonIndexed(), ['#ffffff', '#8a88a8'], 0, y + 1.3, 0); s.round(4.7, 0.5, 0.5, 0.1, '#5a3a78', 0, y + 1.4, 0); s.ball(0.6, ['#c8901a', '#ffe27a'], 0, y + 1.5, 0, { detail: 9 }); }, '#6a4a2a', 0, 0.26),
  anchor: (m) => hang(m, (s, y) => { const c = ['#4a5a5a', '#a8b8a8']; s.box(0.6, 4, 0.6, c, 0, y + 1, 0); s.box(2.6, 0.5, 0.5, c, 0, y + 2.4, 0); s.add(new THREE.TorusGeometry(1.9, 0.34, 8, 24, Math.PI).rotateZ(Math.PI), c, 0, y + 0.6, 0); for (const k of [-1, 1]) s.add(new THREE.ConeGeometry(0.6, 1.1, 5), c, k * 1.9, y + 0.9, 0, 0, 0, k * 0.4); s.add(new THREE.TorusGeometry(0.5, 0.15, 6, 14), c, 0, y + 3.4, 0); for (let i = 0; i < 5; i++) s.ball(0.3, i % 2 ? '#ff9a5a' : '#5fae7a', Math.sin(i * 2) * 0.4, y + i * 0.6 - 0.4, 0.35, { detail: 6 }); }, '#7a8a7a'),

  // spinner
  satellite: (m) => arms(m, (s, d) => { s.box(0.3, 0.3, m.arm, '#c8c8d8', 0, 1.1, m.arm / 2); for (const q of [0.45, 0.9]) { s.round(0.3, 1.8, 2.4, 0.06, ['#1f3fa8', '#5fa8ff'], 0, 1.2, m.arm * q - 0.3); s.box(0.34, 1.9, 0.12, '#ffffff', 0, 1.2, m.arm * q - 0.3); } s.ball(0.4, '#ff3a5a', 0, 1.2, m.arm + 0.3, { detail: 8 }); }, (s) => { s.add(new THREE.CylinderGeometry(1.2, 1.2, 2.6, 14), ['#a8881a', '#ffe08a'], 0, 1.4, 0); s.add(new THREE.SphereGeometry(1.1, 14, 6, 0, 7, 0, 1.2).rotateX(Math.PI), '#ffffff', 0, 4, 0); s.ball(0.24, '#ff3a5a', 0, 3.7, 0, { detail: 7 }); }),
  mill: (m) => arms(m, (s) => { s.box(0.3, 0.3, m.arm, '#8a5a30', 0, 1.1, m.arm / 2); s.box(0.12, 1.7, m.arm * 0.72, ['#e8dcc0', '#ffffff'], 0, 1.2, m.arm * 0.6); for (let i = 0; i < 5; i++) s.box(0.18, 1.7, 0.14, '#b03a28', 0, 1.2, m.arm * (0.28 + i * 0.16)); }, (s) => { s.add(new THREE.CylinderGeometry(0.8, 1.3, 2.6, 12), ['#8a3a28', '#d86a50'], 0, 1.3, 0); s.add(new THREE.ConeGeometry(1.2, 1.2, 12), '#5a3420', 0, 3.2, 0); }),
  cane: (m) => arms(m, (s) => { for (let i = 0; i < 10; i++) s.add(new THREE.CylinderGeometry(0.5, 0.5, m.arm / 10 + 0.02, 12).rotateX(Math.PI / 2), i % 2 ? '#ffffff' : '#f0305a', 0, 1, m.arm * ((i + 0.5) / 10)); s.ball(0.7, '#f0305a', 0, 1, m.arm, { detail: 12 }); }, (s) => { s.add(new THREE.CylinderGeometry(1.1, 1.5, 2.2, 18), ['#4fc0a0', '#c8fff0'], 0, 1.1, 0); s.ball(1.2, ['#ffb03a', '#fff07a'], 0, 2.9, 0, { detail: 14 }); }),

  // strike
  rocks: () => { const s = new Shapes(); for (const [x, y, z, q] of [[0, 1.5, 0, 1.7], [1.2, 0.9, 0.6, 1], [-1.1, 1, 0.5, 1.1], [0.2, 0.8, -1.2, 1], [-0.4, 3, 0.2, 0.9]]) { const o = stone(q, ['#8a3a1c', '#e8905a'], 0.12); const m = new Shapes(); m.merge(o, y, z); for (let i = 0; i < m.pos.length; i += 3) m.pos[i] += x; s.merge(m); } return s; },

  // leaper: swims along +z
  koi: (m, k) => { const s = new Shapes(); const c = [['#ffffff', '#ff6a2a'], ['#fff0d8', '#ffb01f'], ['#ffffff', '#e5382b']][k % 3]; s.ball(0.9, c, 0, 0, 0, { sx: 0.7, sy: 0.9, sz: 1.9, detail: 16 }); for (const [x, y, z] of [[0.2, 0.6, 0.6], [-0.2, 0.65, -0.5]]) s.ball(0.42, '#ffffff', x, y, z, { sy: 0.5, detail: 8 }); s.add(new THREE.ConeGeometry(0.9, 1.5, 5).scale(0.18, 1, 1).rotateX(Math.PI / 2), c[1], 0, 0.1, -2.1); for (const q of [-1, 1]) { s.ball(0.2, '#ffffff', q * 0.5, 0.3, 1.1, { detail: 7 }); s.ball(0.1, '#141022', q * 0.62, 0.34, 1.2, { detail: 6 }); s.box(0.06, 0.06, 0.8, c[1], q * 0.3, -0.3, 1.7, { ry: q * 0.5 }); s.add(new THREE.ConeGeometry(0.4, 0.9, 4).scale(1, 1, 0.2), c[1], q * 0.8, -0.3, 0.3, 0, 0, q * 2); } return s; },
  fireball: () => { const s = new Shapes(); s.ball(1.1, ['#ff5a1f', '#fff07a'], 0, 0, 0, { detail: 16 }); for (let i = 0; i < 9; i++) s.ball(0.55 - (i % 3) * 0.12, ['#e8301f', '#ffb03a'], Math.sin(i * 2.4) * 0.6, Math.cos(i * 1.9) * 0.6, -0.8 - (i % 3) * 0.7, { sz: 1.5, detail: 8 }); for (const k of [-1, 1]) { s.ball(0.24, '#ffffff', k * 0.4, 0.3, 0.92, { detail: 7 }); s.ball(0.12, '#141022', k * 0.4, 0.3, 1.13, { detail: 6 }); } return s; },

  // door: one wall that slides
  temple: (m) => { const s = new Shapes(); const w = m.rl * 2; s.round(w, 4.6, 1.5, 0.2, ['#4a5a3a', '#a8b080'], 0, 2.3, 0); for (const z of [-1, 1]) { for (let x = -w / 2 + 1; x < w / 2; x += 1.9) for (const y of [0.9, 3.8]) s.round(1.6, 0.7, 0.2, 0.08, ['#5a6a4a', '#c0c898'], x, y, z * 0.76); s.add(new THREE.TorusGeometry(1.1, 0.24, 7, 20), '#ffd86a', 0, 2.35, z * 0.8); s.ball(0.6, ['#1f9a5a', '#8affb0'], 0, 2.35, z * 0.8, { sz: 0.5, detail: 10 }); } return s; },
  paper: (m) => { const s = new Shapes(); const w = m.rl * 2; s.box(w, 4.4, 0.5, ['#fff0d8', '#ffffff'], 0, 2.3, 0); for (let x = -w / 2; x <= w / 2 + 0.01; x += w / 6) s.box(0.24, 4.6, 0.7, '#7a3a20', x, 2.3, 0); for (const y of [0.15, 1.6, 3, 4.5]) s.box(w, 0.24, 0.7, '#7a3a20', 0, y, 0); for (const z of [-1, 1]) for (let i = 0; i < 9; i++) s.ball(0.34, ['#ff7aa8', '#ffd0e0'], -3 + (i % 5) * 1.5, 1.2 + ((i * 7) % 5) * 0.6, z * 0.28, { sz: 0.12, detail: 7 }); return s; },

  // cannon: karts drive in from behind, it points along +z
  pirate: () => gun(['#26242e', '#7a7890'], '#ffd86a', ['#6a3c20', '#b87848']),
  circus: () => { const s = gun(['#b81f28', '#ff5a5a'], '#ffffff', ['#1f3fa8', '#5f8aff']); for (let i = 0; i < 6; i++) s.add(new THREE.OctahedronGeometry(0.4), '#ffe04a', i % 2 ? 2.25 : -2.25, 2.2 + (i % 3) * 0.6, -0.5 + (i % 3) * 1.6); return s; },

  // warp: a gate around the road, y = 0 below it
  portal: () => { const s = new Shapes(); s.add(new THREE.TorusGeometry(2.7, 0.35, 10, 40), ['#5a2fd0', '#8affff'], 0, 2.5, 0); s.add(new THREE.TorusGeometry(3.2, 0.14, 8, 40), '#ff4fd0', 0, 2.5, 0); for (let i = 0; i < 8; i++) s.add(new THREE.OctahedronGeometry(0.34), '#ffffff', Math.cos(i * 0.785) * 3.2, 2.5 + Math.sin(i * 0.785) * 3.2, 0); return s; },
  mirror: () => { const s = new Shapes(); for (let i = 0; i < 13; i++) { const a = -0.35 + (i / 12) * 3.84; s.add(new THREE.ConeGeometry(0.55, 2 + (i % 3) * 0.6, 6), [['#1fa8d8', '#c8ffff'], ['#8a3ad8', '#f0c8ff']][i % 2], Math.cos(a) * 3, 2.5 + Math.sin(a) * 2.9, 0, 0, 0, a - Math.PI / 2); } return s; },

  // smash
  bales: (m, k) => { const gold = k === m.gold; const s = new Shapes(); const c = gold ? ['#ffb01f', '#fff6a0'] : ['#b8862a', '#f4d068']; for (const [y, w] of [[0.65, 2.5], [1.9, 2.1]]) { s.round(w, 1.2, 1.9, 0.2, c, 0, y, 0); for (const x of [-0.6, 0.6]) s.box(0.14, 1.24, 1.94, gold ? '#ffffff' : '#a03a28', x, y, 0); } if (gold) s.add(new THREE.OctahedronGeometry(0.6), '#ffffff', 0, 3.2, 0); return s; },

  // bumper
  gumdrop: (m, k) => { const c = [['#c81f5a', '#ff8ab0'], ['#2a9a4a', '#a0f0a0'], ['#c87a10', '#ffe07a']][k % 3]; const s = new Shapes(); s.add(new THREE.SphereGeometry(m.r, 18, 10, 0, 7, 0, Math.PI / 2).scale(1, 1.4, 1), c); for (let i = 0; i < 40; i++) { const a = i * 2.4; const t = 0.15 + (i / 40) * 1.3; s.box(0.13, 0.13, 0.13, '#ffffff', Math.cos(a) * Math.sin(t) * m.r, Math.cos(t) * m.r * 1.42, Math.sin(a) * Math.sin(t) * m.r); } eyes(s, 0, 1.3, -m.r * 0.95, 0.2); return s; },
  gem: (m, k) => { const c = ['#5ff0ff', '#c87aff', '#ff7ad0'][k % 3]; const s = new Shapes(); for (const [x, z, h, a] of [[0, 0, 3.6, 0], [0.7, 0.2, 2.4, -0.35], [-0.7, 0.3, 2.2, 0.4], [0.1, -0.7, 2, 0.1]]) { s.add(new THREE.CylinderGeometry(0.55, 0.42, h, 6), [c, '#ffffff'], x, h / 2, z, 0, 0, a); s.add(new THREE.ConeGeometry(0.55, 0.9, 6), '#ffffff', x - Math.sin(a) * (h / 2 + 0.45) * 1, h / 2 + Math.cos(a) * (h / 2 + 0.42), z, 0, 0, a); } return s; },

  // bounce
  mushroom: (m) => { const s = new Shapes(); s.ball(m.width / 2, ['#c81f1a', '#ff6a4a'], 0, 0, 0, { sy: 0.2, sz: m.length / m.width, detail: 22, part: Math.PI / 2 }); for (let i = 0; i < 8; i++) { const q = i ? 1.9 : 0; s.ball(0.55, '#ffffff', Math.cos(i * 0.9) * q, 0.52 - q * 0.05, Math.sin(i * 0.9) * q * 0.83, { sy: 0.24, detail: 8 }); } return s; },
  jelly: (m) => { const s = new Shapes(); s.round(m.width, 0.8, m.length, 0.4, ['#e01f8a', '#ff9ad8'], 0, 0.35, 0, { topX: 0.86, topZ: 0.86 }); for (const x of [-1.8, 0, 1.8]) for (const z of [-1.3, 1.3]) s.ball(0.36, '#ffffff', x, 0.74, z, { sy: 0.4, detail: 8 }); return s; },
  cloudpad: (m) => { const s = new Shapes(); for (let i = 0; i < 12; i++) s.ball(1, ['#a8c8ff', '#ffffff'], Math.cos(i * 0.524) * m.width * 0.38, 0, Math.sin(i * 0.524) * m.length * 0.38, { sy: 0.5, detail: 10 }); s.ball(2, ['#a8c8ff', '#ffffff'], 0, 0, 0, { sy: 0.32, detail: 12 }); s.add(new THREE.TorusGeometry(1.2, 0.14, 6, 24).rotateX(Math.PI / 2), '#ffc83a', 0, 0.66, 0); return s; },


  openContainer: () => container(6.4, 5, 10, BOXES[1], true),
};
const GOLD = ['#c8881a', '#fff0a0'];

// split: two ropes that far apart along the road
function hang(m, weight, rope = '#8a8494', split = 0, thick = 0.13) {
  const s = new Shapes(); const y = -m.high + m.r;
  for (const z of split ? [-split, split] : [0]) s.add(new THREE.CylinderGeometry(thick, thick, m.high - m.r, 7), rope, 0, y / 2, z);
  weight(s, y); return s;
}
function arms(m, arm, hub) {
  const s = new Shapes(); hub(s);
  for (let a = 0; a < m.arms; a++) {
    const one = new Shapes(); arm(one); const w = (a / m.arms) * tau; const c = Math.cos(w); const q = Math.sin(w);
    for (const list of [one.pos, one.nor]) for (let i = 0; i < list.length; i += 3) { const [x, z] = [list[i], list[i + 2]]; list[i] = x * c - z * q; list[i + 2] = x * q + z * c; }
    s.merge(one);
  }
  return s;
}

function gun(barrel, trim, base) {
  const s = new Shapes();
  s.add(new THREE.CylinderGeometry(2, 2.3, 6.4, 22, 1, true), barrel, 0, 2.6, 0.8, Math.PI / 2 - 0.36);
  s.add(new THREE.CylinderGeometry(1.7, 1.9, 6.3, 22, 1, true), '#0c0a14', 0, 2.6, 0.8, Math.PI / 2 - 0.36);
  for (const q of [-3, -0.4, 3.1]) s.add(new THREE.TorusGeometry(2.24 - q * 0.05, 0.24, 8, 28), trim, 0, 2.6 + q * 0.35, 0.8 + q * 0.94, -0.36);
  for (const k of [-1, 1]) { s.round(0.6, 1.7, 4.4, 0.2, base, k * 2.5, 1.1, 0.4); for (const z of [-1, 1.8]) { s.add(new THREE.CylinderGeometry(0.9, 0.9, 0.4, 16).rotateZ(Math.PI / 2), base, k * 2.95, 0.9, z); s.add(new THREE.CylinderGeometry(0.4, 0.4, 0.46, 10).rotateZ(Math.PI / 2), trim, k * 2.95, 0.9, z); } }
  return s;
}
