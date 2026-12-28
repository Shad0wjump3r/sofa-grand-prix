import * as THREE from '/vendor/three/three.module.js';
import { COLORS } from '/shared/look.js';
import { Shapes, texture } from './shapes.js';

export function random(seed) {
  let a = seed;
  return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
}

// Many copies of one shape. spots: { x, y, z, size, turn, tint }
export function scatter(geometry, material, spots, shadow = true) {
  const mesh = new THREE.InstancedMesh(geometry, material, spots.length);
  const o = new THREE.Object3D();
  spots.forEach((s, i) => {
    o.position.set(s.x, s.y, s.z);
    o.rotation.y = s.turn ?? 0;
    o.scale.setScalar(s.size ?? 1);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    mesh.setColorAt(i, s.tint ?? new THREE.Color('#fff'));
  });
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  return mesh;
}

export function roundTree(seed) {
  const r = random(seed);
  const s = new Shapes();
  s.add(new THREE.CylinderGeometry(0.28, 0.5, 3.6, 9), ['#5a3820', '#8f6238'], 0, 1.8, 0);
  s.ball(2.2, ['#1d6a2b', '#7fd34a'], 0, 5.1, 0, { detail: 10 });
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + r(); const d = 1.3 + r() * 0.5;
    s.ball(1.15 + r() * 0.5, ['#1f6f2c', i % 2 ? '#8ddc52' : '#6cc944'], Math.cos(a) * d, 4 + r() * 2.2, Math.sin(a) * d, { detail: 8 });
  }
  return s.geometry();
}
export function pineTree() {
  const s = new Shapes();
  s.add(new THREE.CylinderGeometry(0.25, 0.42, 2, 8), ['#4d2f1c', '#7d5230'], 0, 1, 0);
  for (let i = 0; i < 5; i++) s.add(new THREE.ConeGeometry(2.3 - i * 0.4, 2.5 - i * 0.18, 11), ['#134a2e', '#3fa35a'], 0, 2.5 + i * 1.25, 0, 0, i * 0.7);
  return s.geometry();
}
export function bush() {
  const s = new Shapes();
  for (const [x, z, r] of [[0, 0, 0.9], [0.8, 0.2, 0.65], [-0.75, 0.1, 0.7], [0.1, 0.6, 0.6]]) s.ball(r, ['#226e30', '#82d24d'], x, r * 0.6, z, { detail: 9 });
  return s.geometry();
}

// The same, split by area, so that parts outside a view need no drawing.
export function scatterByArea(geometry, material, spots, shadow = true, size = 90) {
  const areas = new Map();
  for (const s of spots) {
    const key = `${Math.floor(s.x / size)},${Math.floor(s.z / size)}`;
    if (!areas.has(key)) areas.set(key, []);
    areas.get(key).push(s);
  }
  const g = new THREE.Group();
  for (const list of areas.values()) g.add(scatter(geometry, material, list, shadow));
  return g;
}

// Two crossed cards lit from above, for grass and flowers
export function tuft() {
  const g = new THREE.BufferGeometry();
  const pos = []; const uv = []; const nor = [];
  for (const [x, z] of [[0.5, 0], [0, 0.5]]) {
    const c = [[-x, 0, -z, 0, 0], [x, 0, z, 1, 0], [x, 1, z, 1, 1], [-x, 1, -z, 0, 1]];
    for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...c[i].slice(0, 3)); uv.push(...c[i].slice(3)); nor.push(0, 1, 0); }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}
export function tuftMaterial(petals) {
  return new THREE.MeshLambertMaterial({
    alphaTest: 0.45, side: THREE.DoubleSide, emissive: '#2f5a22',
    map: texture(64, 64, (g) => {
      const r = random(petals ? 9 : 4);
      g.lineCap = 'round';
      for (let i = 0; i < 26; i++) {
        const x = 8 + r() * 48; const h = 22 + r() * (petals ? 20 : 38); const lean = (r() - 0.5) * 22;
        g.strokeStyle = ['#3f9a35', '#5cba45', '#86d85a'][i % 3]; g.lineWidth = 3.4;
        g.beginPath(); g.moveTo(x, 64); g.quadraticCurveTo(x, 64 - h * 0.6, x + lean, 64 - h); g.stroke();
      }
      if (!petals) return;
      for (let i = 0; i < 6; i++) {
        const x = 10 + i * 9; const y = 14 + r() * 24;
        g.fillStyle = petals[i % petals.length];
        for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.257) * 4, y + Math.sin(k * 1.257) * 4, 3.2, 0, 7); g.fill(); }
        g.fillStyle = '#ffd83a'; g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill();
      }
    }, { repeat: false }),
  });
}

export function sky(haze) {
  const map = texture(1024, 1024, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h * 0.51);
    s.addColorStop(0, '#1f62d4'); s.addColorStop(0.55, '#5ba6ee'); s.addColorStop(0.86, '#a9d8f5'); s.addColorStop(1, haze);
    g.fillStyle = s; g.fillRect(0, 0, w, h);
    const r = random(23);
    const puff = (x, y, size, color, a) => {
      const p = g.createRadialGradient(x, y, 0, x, y, size);
      p.addColorStop(0, `rgba(${color},${a})`); p.addColorStop(0.55, `rgba(${color},${a * 0.75})`); p.addColorStop(1, `rgba(${color},0)`);
      g.fillStyle = p; g.beginPath(); g.arc(x, y, size, 0, 7); g.fill();
    };
    for (let i = 0; i < 20; i++) {
      const x = (i / 20) * w + r() * 30; const y = 300 + r() * 160; const size = 10 + r() * 16;
      const parts = Array.from({ length: 12 }, () => { const o = (r() - 0.5) * 6; return [o * size * 0.75, -Math.max(0, 1 - Math.abs(o) / 3) * r() * size * 1.1, size * (0.55 + r() * 0.55) * (1 - Math.abs(o) / 7)]; });
      for (const wrap of [-w, 0, w]) {
        for (const [px, py, ps] of parts) puff(x + wrap + px, y + py + ps * 0.35, ps, '176,203,228', 0.75);
        for (const [px, py, ps] of parts) puff(x + wrap + px, y + py, ps * 0.95, '255,255,255', 0.9);
      }
    }
  });
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(850, 32, 24),
    new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, fog: false, depthWrite: false }),
  );
  m.renderOrder = -2;
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({
    fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending,
    map: texture(128, 128, (g) => {
      const s = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      s.addColorStop(0, '#fffdf0'); s.addColorStop(0.16, '#fff6cf'); s.addColorStop(0.24, 'rgba(255,238,170,.45)'); s.addColorStop(1, 'rgba(255,230,150,0)');
      g.fillStyle = s; g.fillRect(0, 0, 128, 128);
    }, { repeat: false }),
  }));
  sun.scale.setScalar(330);
  sun.renderOrder = -1;
  m.add(sun);
  return { dome: m, sun };
}

// A ring of peaks that fades into the haze at its foot
export function mountains(cx, cz, haze, { rock = '#7288a6', meadow = '#6f9c8c', snowFrom = 0.7, glow = '#6f8fae' } = {}) {
  const r = random(77); const s = new THREE.Group();
  const foot = new THREE.Color(haze);
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, emissive: glow, emissiveIntensity: 0.55 });
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + r() * 0.15; const d = 660 + r() * 110;
    const h = 90 + r() * 120; const w = 110 + r() * 60;
    const g = new THREE.ConeGeometry(w, h, 18, 9).toNonIndexed();
    const p = g.attributes.position; const col = []; const c = new THREE.Color();
    const k = r() * 99;
    for (let v = 0; v < p.count; v++) {
      const y = p.getY(v) / h + 0.5; const t = Math.atan2(p.getZ(v), p.getX(v));
      const bump = 1 + 0.2 * Math.sin(t * 3 + k) + 0.13 * Math.sin(t * 7 + y * 9 + k) + 0.07 * Math.sin(t * 13 - y * 17);
      p.setX(v, p.getX(v) * bump); p.setZ(v, p.getZ(v) * bump);
      const snow = y + 0.07 * Math.sin(t * 9 + k) > snowFrom;
      c.set(snow ? '#f4f9ff' : y > Math.min(0.42, snowFrom - 0.12) ? rock : meadow).lerp(foot, Math.max(0, 0.92 - y * 1.45));
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, material);
    m.position.set(cx + Math.cos(a) * d, h / 2 - 22, cz + Math.sin(a) * d);
    s.add(m);
  }
  return s;
}

export function windmill() {
  const g = new THREE.Group();
  const b = new Shapes();
  b.add(new THREE.CylinderGeometry(3.1, 5, 17, 20), ['#d9c39c', '#fff8e6'], 0, 8.5, 0);
  for (const [y, r] of [[1, 5.1], [9, 4.15], [16.7, 3.3]]) b.add(new THREE.CylinderGeometry(r, r + 0.1, 0.5, 20), '#8a5a34', 0, y, 0);
  b.add(new THREE.ConeGeometry(4.2, 4.8, 20), ['#a8321a', '#f0673a'], 0, 19.3, 0);
  b.round(2.2, 4, 0.7, 0.3, ['#5a3820', '#8a5a34'], 0, 2, 4.7);
  for (const y of [7, 12.4]) { b.round(1.7, 1.9, 0.5, 0.15, '#ffffff', 0, y, 4.45 - y * 0.075); b.round(1.3, 1.5, 0.5, 0.1, ['#5fa8dc', '#c3ecff'], 0, y, 4.55 - y * 0.075); }
  g.add(b.mesh());
  const s = new Shapes();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2; const at = (along, side) => [-Math.sin(a) * along + Math.cos(a) * side, Math.cos(a) * along + Math.sin(a) * side];
    const put = (w, h, d, c, along, side, z) => { const [x, y] = at(along, side); s.box(w, h, d, c, x, y, z, { rz: a }); };
    put(0.4, 10.4, 0.3, '#7a4a2a', 5, 0, 0);
    put(2, 7.8, 0.1, '#fffdf4', 6.1, 1.1, 0);
    for (let k = 0; k < 6; k++) put(2.1, 0.14, 0.2, '#a87848', 2.6 + k * 1.4, 1.1, 0.06);
  }
  s.add(new THREE.CylinderGeometry(0.7, 0.7, 0.9, 14), '#5a3820', 0, 0, 0.2, Math.PI / 2);
  const spin = s.mesh();
  spin.position.set(0, 16, 4.7);
  g.add(spin);
  return { g, spin };
}

export function house(i) {
  const wall = [['#e3c79a', '#fff3d8'], ['#d8a8a0', '#ffe3dc'], ['#b9cfe0', '#eef8ff']][i % 3];
  const roof = [['#a8321a', '#ea6a40'], ['#3c5c8c', '#6f98cf'], ['#7a4526', '#b9763f']][i % 3];
  const s = new Shapes();
  s.round(7, 5, 6, 0.25, wall, 0, 2.5, 0);
  const tri = new THREE.CylinderGeometry(4.7, 4.7, 7.8, 3, 1).rotateZ(Math.PI / 2).rotateX(Math.PI / 2 * 3);
  tri.scale(1, 0.72, 0.98);
  s.add(tri.toNonIndexed(), roof, 0, 6.5, 0);
  s.round(1.1, 2.6, 1.1, 0.1, ['#8b5a48', '#b57a62'], 1.9, 8.2, 1);
  s.round(1.5, 2.7, 0.3, 0.1, ['#5a3820', '#8a5a34'], 0, 1.4, 3.05);
  for (const x of [-2.2, 2.2]) { s.round(1.5, 1.6, 0.2, 0.08, '#ffffff', x, 2.9, 3.02); s.round(1.15, 1.25, 0.24, 0.05, ['#5fa8dc', '#c3ecff'], x, 2.9, 3.06); }
  return s.mesh();
}

export function balloon(a, b) {
  const s = new Shapes();
  for (let i = 0; i < 12; i++) {
    s.add(new THREE.SphereGeometry(7, 3, 16, (i / 12) * Math.PI * 2, Math.PI / 6, 0, 2.55).scale(1, 1.12, 1), i % 2 ? a : b, 0, 12.5, 0);
  }
  s.add(new THREE.CylinderGeometry(4, 1.5, 3.4, 16, 1, true), a, 0, 4.4, 0);
  for (const x of [-1, 1]) for (const z of [-1, 1]) s.add(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 4), '#5a3820', x, 2, z);
  s.round(2.4, 1.8, 2.4, 0.3, ['#7a4a2a', '#c08a50'], 0, 0, 0);
  return s.mesh();
}

// Grandstand with a cheering crowd; its front looks along +z.
export function grandstand(length) {
  const g = new THREE.Group(); const s = new Shapes(); const rows = 5;
  for (let i = 0; i < rows; i++) s.box(length, 1.1 + i * 1.1, 2, i % 2 ? '#c9cfde' : '#dfe4ef', 0, (1.1 + i * 1.1) / 2, -i * 2);
  s.box(length + 1, 1, 0.3, '#2b6fe0', 0, 1.4, 1.2);
  for (let x = -length / 2; x <= length / 2; x += length / 6) s.add(new THREE.CylinderGeometry(0.16, 0.16, 11, 8), '#ffffff', x, 5.5, -rows * 2 + 1);
  for (let i = 0; i < 16; i++) s.box(length / 16, 0.25, 11.5, i % 2 ? '#ffffff' : '#e23b2e', -length / 2 + (i + 0.5) * (length / 16), 11, -4.4, { rx: 0.12 });
  g.add(s.mesh());
  const fan = new Shapes();
  fan.add(new THREE.CapsuleGeometry(0.3, 0.45, 3, 8), '#ffffff', 0, 0.5, 0);
  const face = new Shapes().ball(0.24, '#f2c29a', 0, 1.12, 0, { detail: 8 });
  const bodies = fan.geometry(); const heads = face.geometry();
  const r = random(3); const groups = [];
  for (let wave = 0; wave < 3; wave++) {
    const spots = [];
    for (let i = 0; i < rows; i++) for (let x = -length / 2 + 0.8; x < length / 2 - 0.5; x += 0.85) {
      if (Math.floor(r() * 3) !== wave || r() < 0.12) continue;
      spots.push({ x: x + r() * 0.2, y: 1.1 + i * 1.1, z: -i * 2 + 0.2, turn: (r() - 0.5) * 0.8, tint: new THREE.Color(COLORS[Math.floor(r() * 8)].hex) });
    }
    const w = new THREE.Group();
    const m = new THREE.MeshLambertMaterial({ vertexColors: true });
    w.add(scatter(bodies, m, spots, false), scatter(heads, m, spots.map((p) => ({ ...p, tint: undefined })), false));
    g.add(w); groups.push(w);
  }
  return { g, cheer(time) { groups.forEach((w, i) => { w.position.y = Math.abs(Math.sin(time * 5 + i * 1.1)) * 0.22; }); } };
}

export function billboard(text, back, front) {
  const g = new THREE.Group(); const s = new Shapes();
  for (const x of [-4, 4]) s.add(new THREE.CylinderGeometry(0.2, 0.2, 4, 8), '#8f97ab', x, 2, -0.2);
  s.round(11.4, 4, 0.4, 0.15, '#ffffff', 0, 4.6, -0.2);
  g.add(s.mesh());
  const face = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 3.4), new THREE.MeshLambertMaterial({ map: texture(512, 160, (c, w, h) => {
    const f = c.createLinearGradient(0, 0, 0, h); f.addColorStop(0, back[0]); f.addColorStop(1, back[1]);
    c.fillStyle = f; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.moveTo(0, h); c.lineTo(190, 0); c.lineTo(330, 0); c.lineTo(140, h); c.fill();
    c.font = 'italic 900 76px "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 12; c.strokeStyle = '#141022'; c.lineJoin = 'round';
    c.strokeText(text, w / 2, h / 2 + 4, w - 40); c.fillStyle = front; c.fillText(text, w / 2, h / 2 + 4, w - 40);
  }, { repeat: false }) }));
  face.position.set(0, 4.6, 0.02);
  g.add(face);
  return g;
}
