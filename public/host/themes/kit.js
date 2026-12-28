// Shared parts of the themes: skies, and ways to find room beside the road.
import * as THREE from '/vendor/three/three.module.js';
import { texture } from '../shapes.js';
import { random } from '../scenery.js';

// stops: [0 at the zenith to 1 at the horizon, colour]. clouds: { n, light, shade,
// low } with colours as 'r,g,b'. stars: how many. paint: draws more, on 1024 x 1024.
export function dome({ stops, below, clouds, stars = 0, paint, seed = 23, size = 850 }) {
  const map = texture(1024, 1024, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h * 0.505);
    for (const [at, c] of stops) s.addColorStop(at, c);
    g.fillStyle = s; g.fillRect(0, 0, w, h);
    if (below) { g.fillStyle = below; g.fillRect(0, h * 0.505, w, h); }
    const r = random(seed);
    for (let i = 0; i < stars; i++) { g.fillStyle = `rgba(255,${230 + r() * 25},${200 + r() * 55},${0.35 + r() * 0.65})`; const q = r() < 0.12 ? 2.4 : 1.4; g.fillRect(r() * w, r() ** 0.7 * h * 0.49, q, q); }
    const puff = (x, y, q, color, a) => {
      const p = g.createRadialGradient(x, y, 0, x, y, q);
      p.addColorStop(0, `rgba(${color},${a})`); p.addColorStop(0.55, `rgba(${color},${a * 0.7})`); p.addColorStop(1, `rgba(${color},0)`);
      g.fillStyle = p; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill();
    };
    for (let i = 0; i < (clouds?.n ?? 0); i++) {
      const x = (i / clouds.n) * w + r() * 40; const y = h * ((clouds.low ?? 0.3) + r() * 0.17); const q = 9 + r() * 17; const flat = clouds.flat ?? 1;
      const parts = Array.from({ length: 12 }, () => { const o = (r() - 0.5) * 6; return [o * q * 0.8, -Math.max(0, 1 - Math.abs(o) / 3) * r() * q * 1.1 * flat, q * (0.5 + r() * 0.55) * (1 - Math.abs(o) / 7)]; });
      for (const o of [-w, 0, w]) {
        for (const [a, b, c] of parts) puff(x + o + a, y + b + c * 0.35, c, clouds.shade, 0.6);
        for (const [a, b, c] of parts) puff(x + o + a, y + b, c * 0.95, clouds.light, 0.8);
      }
    }
    paint?.(g, w, h, r);
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(size, 32, 24), new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, fog: false, depthWrite: false }));
  m.renderOrder = -2;
  return m;
}

// A shining disc in the sky that always faces the view.
export function orb(core, glow, size, { edge = 0.2, add = true } = {}) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    fog: false, depthWrite: false, transparent: true, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
    map: texture(256, 256, (g) => {
      const c = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      c.addColorStop(0, core); c.addColorStop(edge, core); c.addColorStop(edge + 0.03, `rgba(${glow},.5)`); c.addColorStop(1, `rgba(${glow},0)`);
      g.fillStyle = c; g.fillRect(0, 0, 256, 256);
    }, { repeat: false }),
  }));
  s.scale.setScalar(size);
  s.renderOrder = -1;
  return s;
}
export function skyWith(sun, options) { const d = dome(options); d.add(sun); return { dome: d, sun }; }

// The middle of the largest free area inside the loop: room for a lake.
const hearts = new WeakMap();
export function heart(track, most = 70) {
  if (!hearts.has(track)) {
    const p = track.samples.filter((_, i) => i % 6 === 0);
    const xs = p.map((q) => q.x); const zs = p.map((q) => q.z);
    let best = { r: 0 };
    for (let x = Math.min(...xs); x < Math.max(...xs); x += 12) for (let z = Math.min(...zs); z < Math.max(...zs); z += 12) {
      let near = Infinity; let y = 0;
      for (const q of p) { const d = Math.hypot(q.x - x, q.z - z); if (d < near) { near = d; y = q.y; } }
      let turns = 0; // around the point: only places inside the loop
      for (let i = 0; i < p.length; i++) { const a = p[i]; const b = p[(i + 1) % p.length]; if ((a.z > z) !== (b.z > z) && x < a.x + ((z - a.z) / (b.z - a.z)) * (b.x - a.x)) turns++; }
      if (turns % 2 && near > best.r) best = { x, z, r: near, y };
    }
    hearts.set(track, best);
  }
  const h = hearts.get(track);
  return { x: h.x, z: h.z, y: h.y, r: Math.min(most, h.r - track.wall - 18) };
}

// Random places along the road, from `near` to `far` metres behind the barrier.
export function along({ track, land, r, free, taken }, n, near, far, make, { gap = 1.5, keep = 1.2, power = 1.5 } = {}) {
  for (let i = 0; i < n; i++) {
    const q = track.at(r() * track.length, (r() < 0.5 ? -1 : 1) * (track.wall + near + r() ** power * (far - near)));
    if (!free(q.x, q.z, gap)) continue;
    const { d, y } = land.height(q.x, q.z);
    if (d < track.wall + near - 0.3) continue;
    if (make({ x: q.x, y, z: q.z, turn: r() * 7 }, i, d) !== false && keep) taken.push([q.x, q.z, keep]);
  }
}
// Random places all over the land.
export function over({ track, land, r, free, taken }, n, make, { from = 12, gap = 3, keep = 1.5, size = 1080, thin = 330 } = {}) {
  let done = 0;
  for (let i = 0; i < n * 5 && done < n; i++) {
    const x = land.cx + (r() - 0.5) * size; const z = land.cz + (r() - 0.5) * size;
    if (!free(x, z, gap)) continue;
    const { d, y } = land.height(x, z);
    if (d < track.wall + from || r() > 1.25 - d / thin) continue;
    if (make({ x, y, z, turn: r() * 7 }, done, d) === false) continue;
    if (keep) taken.push([x, z, keep]);
    done++;
  }
}
// Big things that face the road: `n` of them around the lap, each with `room` metres.
export function landmarks({ scene, track, land, r, free, taken }, n, room, make, { near = 6, more = 40 } = {}) {
  let made = 0;
  for (let i = 0; i < n; i++) {
    for (let t = 0; t < 14; t++) {
      const s = ((i + 0.3 + r() * 0.6) / n) * track.length; const side = r() < 0.5 ? -1 : 1;
      const q = track.at(s, side * (track.wall + near + room + r() * more * (t / 13)));
      if (!free(q.x, q.z, room)) continue;
      const { d } = land.height(q.x, q.z);
      if (d < track.wall + near + room * 0.8) continue;
      const y = Math.min(...[[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => land.height(q.x + a * room * 0.6, q.z + b * room * 0.6).y));
      const o = make(made++, { side });
      const p = track.at(s);
      o.position.set(q.x, y - 0.1, q.z);
      o.rotation.y = Math.atan2(p.x - q.x, p.z - q.z);
      scene.add(o);
      taken.push([q.x, q.z, room]);
      break;
    }
  }
}
// Things that span the road, on parts that are straight and away from the start.
export function gates({ scene, track }, n, make) {
  const out = [];
  for (let i = 0; i < n; i++) {
    let best = null;
    for (let k = 0; k < 14; k++) {
      const s = 110 + ((i + k / 14) / n) * (track.length - 220);
      const bend = Math.abs(track.at(s).curve);
      if (track.features.some((f) => f.kind === 'ramp' && s > f.s - 12 && s < f.s + 110)) continue; // karts fly there
      if (track.machines.some((m) => s > m.s + m.from - 22 && s < m.s + (m.kind === 'cannon' ? m.run : m.to) + 22)) continue;
      if (!best || bend < best[0]) best = [bend, s];
    }
    if (!best || best[0] > 0.014) continue;
    const p = track.at(best[1]); const o = make(i);
    o.position.set(p.x, p.y, p.z); o.rotation.y = p.h;
    scene.add(o); out.push(o);
  }
  return out;
}

export const hsl = (h, s, l) => new THREE.Color().setHSL(((h % 1) + 1) % 1, s, l);
// Shines by itself; `tint` of the copies colours it.
export const lit = (more) => new THREE.MeshBasicMaterial({ vertexColors: true, ...more });

// Points that drift through the air around the road: embers, petals, fireflies.
// move(p, i, time) returns [x, y, z] from a fixed place { x, y, z, a }.
export function drifting({ scene, track, r }, n, { color, size, add = true, map, near = 0, far = 50, low = 1, high = 16 }, move) {
  const home = Array.from({ length: n }, () => {
    const q = track.at(r() * track.length, (r() < 0.5 ? -1 : 1) * (near + r() * (far - near)));
    return { x: q.x, y: q.y + low + r() * (high - low), z: q.z, a: r() * 7, floor: q.y };
  });
  const pos = new Float32Array(n * 3); const col = []; const c = new THREE.Color();
  home.forEach((_, i) => { c.set(color[i % color.length]); col.push(c.r, c.g, c.b); });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const dot = map ?? texture(32, 32, (d) => { const s = d.createRadialGradient(16, 16, 0, 16, 16, 16); s.addColorStop(0, '#fff'); s.addColorStop(0.35, 'rgba(255,255,255,.85)'); s.addColorStop(1, 'rgba(255,255,255,0)'); d.fillStyle = s; d.fillRect(0, 0, 32, 32); }, { repeat: false });
  const m = new THREE.Points(g, new THREE.PointsMaterial({ map: dot, size, vertexColors: true, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }));
  m.frustumCulled = false;
  scene.add(m);
  return (time) => {
    home.forEach((p, i) => { const q = move(p, i, time); pos[i * 3] = q[0]; pos[i * 3 + 1] = q[1]; pos[i * 3 + 2] = q[2]; });
    g.attributes.position.needsUpdate = true;
  };
}
// A lake in the heart of the loop, `level` below the road next to it.
export function lake({ scene, track }, material, { level = 3, more = 14, most } = {}) {
  const h = heart(track, most);
  const m = new THREE.Mesh(new THREE.CircleGeometry(h.r + more, 48).rotateX(-Math.PI / 2), material);
  m.position.set(h.x, h.y - level, h.z);
  scene.add(m);
  return h;
}
// Lowers the land for that lake; for `ground.shape`.
export const basin = (track, x, z, y, { depth = 5, most, smooth }) => { const h = heart(track, most); return y + (h.y - depth - y) * smooth(h.r + 18, h.r - 6, Math.hypot(x - h.x, z - h.z)); };
