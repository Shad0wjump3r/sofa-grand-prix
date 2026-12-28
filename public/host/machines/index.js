// Draws the machines of a map and moves them with the race clock.
import * as THREE from '/vendor/three/three.module.js';
import { PRESS, baleKey, bodies, geyserAt, windAt } from '/game/machines.js';
import { Shapes, glossy, matte, texture } from '../shapes.js';
import { LOOK } from './looks.js';

const tau = Math.PI * 2;
// Colours of the frame that holds the machines of a map: [low, high] and trim
const FRAMES = {
  space: [['#3a3470', '#8a80d0'], '#5ff0ff'],
  canyon: [['#6a3c20', '#b87848'], '#ffd23a'], jungle: [['#5a4a2a', '#9a8450'], '#4f9a3a'], lava: [['#2c1c24', '#7a5a60'], '#ff7a1f'], haunted: [['#2a1c40', '#6a4a90'], '#ff9a2a'],
  city: [['#c88a10', '#ffd23a'], '#26242e'], harbor: [['#c85a10', '#ff9a3a'], '#ffffff'], farm: [['#8a2c20', '#d85a44'], '#ffffff'], blossom: [['#a81f18', '#f05a40'], '#ffd86a'],
  candy: [['#ff7ab8', '#ffd0e8'], '#ffffff'], reef: [['#4a7a70', '#a8d0b0'], '#ff9a5a'], cloud: [['#b8c8f0', '#ffffff'], '#ffd23a'], crystal: [['#3a3068', '#8a7ac0'], '#5ff0ff'],
};
const FREE = new Set(['meteor', 'rocks', 'thunder', 'stalactite']); // drop out of the sky or from rock
const GEYSER = { lava: ['#ff5a1f', '#ffe27a'], gravity: ['#a05aff', '#5ff0ff'], steam: ['#ffffff', '#d8e8ff'], bubbles: ['#8af0ff', '#ffffff'] };
const WIND = { gust: '#ffffff', current: '#8affea', conveyor: '#ffd83a' };

export function addMachines(scene, track, name) {
  const [frame, trim] = FRAMES[name] ?? FRAMES.farm;
  const { wall, half } = track;
  const moving = [];
  // A group that stands on the road at (s, lateral)
  const place = (o, s, lateral = 0, y = 0) => { const p = track.at(s, lateral); o.position.set(p.x, p.y + y, p.z); o.rotation.y = p.h; return p; };
  const put = (o, ...at) => { place(o, ...at); scene.add(o); return o; };
  const flat = { transparent: true, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false };

  // Posts beside the road with a beam above it
  function gantry(m, height, more) {
    const s = new Shapes(); const w = wall + 1.4;
    for (const k of [-1, 1]) {
      for (const z of [-1.3, 1.3]) s.box(0.7, height + 3, 0.7, frame, k * w, (height - 3) / 2, z);
      for (let y = 1; y < height - 1; y += 3) s.box(0.3, 3.3, 0.3, frame, k * w, y + 1, 0, { rx: (y % 2 ? 1 : -1) * 0.75 });
      s.round(1.7, 0.8, 4, 0.2, trim, k * w, 0.5, 0);
    }
    for (const z of [-1.3, 1.3]) s.box(w * 2 + 3, 0.8, 0.7, frame, 0, height, z);
    for (let x = -w; x < w; x += 2.4) s.box(0.3, 0.3, 3, frame, x + 1.2, height, 0);
    for (let x = -w + 1; x < w; x += 3) s.box(1.1, 0.5, 0.08, trim, x, height, -1.7);
    more?.(s, w);
    return put(s.mesh(), m.s);
  }

  // Striped mark on the road: something comes down here. It lights up just before.
  const markMap = texture(128, 128, (g) => {
    g.clearRect(0, 0, 128, 128); g.strokeStyle = '#ffd83a'; g.lineWidth = 10; g.strokeRect(6, 6, 116, 116);
    g.save(); g.beginPath(); g.rect(12, 12, 104, 104); g.clip(); g.fillStyle = 'rgba(20,16,34,.45)'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(255,216,58,.6)'; g.lineWidth = 11;
    for (let i = -128; i < 256; i += 34) { g.beginPath(); g.moveTo(i, 128); g.lineTo(i + 128, 0); g.stroke(); } g.restore();
  }, { repeat: false });
  const mark = (s, lateral, w, l) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: markMap, ...flat }));
    const p = place(m, s, lateral, 0.12); m.rotation.order = 'YXZ'; m.rotation.x = -Math.atan(p.slope); scene.add(m); return m;
  };

  const lampOff = new THREE.Color('#5a1410'); const lampOn = new THREE.Color('#ff3a2a');
  function sign(s, side, draw) { // a yellow warning sign for drivers on the way
    const post = new Shapes(); post.box(0.16, 2.6, 0.16, '#d8d8e0', 0, 1.2, 0);
    const g = post.mesh(); const face = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), new THREE.MeshLambertMaterial({ transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, map: texture(128, 128, (c) => {
      c.translate(64, 64); c.rotate(Math.PI / 4); c.fillStyle = '#141022'; c.fillRect(-44, -44, 88, 88); c.fillStyle = '#ffd83a'; c.fillRect(-38, -38, 76, 76); c.rotate(-Math.PI / 4);
      c.fillStyle = '#141022'; c.font = '900 62px "Trebuchet MS", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(draw, 0, 4);
    }, { repeat: false }) }));
    face.position.set(0, 3, 0); face.rotation.y = Math.PI; g.add(face); put(g, s, side * (wall - 1));
  }

  // Arrows above the places that throw karts up
  const arrow = new Shapes(); arrow.add(new THREE.ConeGeometry(0.75, 1, 4), ['#ffb01f', '#fff07a'], 0, 0.5, 0); arrow.box(0.5, 0.7, 0.5, ['#ff8a1f', '#ffb01f'], 0, -0.3, 0);
  const arrowGeometry = arrow.geometry(); const arrowMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85 });
  const up = (s, lateral, high = 2.6) => { const o = put(new THREE.Mesh(arrowGeometry, arrowMaterial), s, lateral); const { y } = o.position; moving.push((time) => { o.position.y = y + high + Math.abs(Math.sin(time * 4)) * 0.9; o.rotation.y = time * 2; }); };

  const build = {
    press(m) {
      const free = FREE.has(m.look);
      if (!free) gantry(m, m.high + 5.4);
      else if (m.look === 'stalactite') { const s = new Shapes(); for (let k = 0; k <= 14; k++) { const a = (k / 14) * Math.PI; s.ball(2.3 + Math.sin(k * 2.3) * 0.5, frame, Math.cos(a) * (wall + 3), Math.sin(a) * (m.high + 6.5) - 1, Math.sin(k * 1.9), { detail: 8 }); } put(s.mesh(), m.s); }
      const items = m.lats.map((lateral, k) => {
        const g = new THREE.Group(); const box = LOOK[m.look](m, k).mesh(glossy); g.add(box);
        let rope = null;
        if (!free) { const s = new Shapes(); for (const x of [-1, 1]) for (const z of [-0.6, 0.6]) s.box(0.12, 1, 0.12, '#3a3648', x * m.rl * 0.5, 0.5, z); s.round(m.rl * 1.5, 0.04, 1.8, 0.02, trim, 0, 0.02, 0); rope = s.mesh(); g.add(rope); }
        if (m.look === 'meteor' || m.look === 'thunder') box.material = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: m.look === 'meteor' ? '#8a2a10' : '#a88a10' });
        put(g, m.s, lateral);
        let cloud = null;
        if (m.look === 'thunder') { const s = new Shapes(); for (let i = 0; i < 7; i++) s.ball(1.8, ['#5a5a80', '#a8a8d0'], Math.cos(i) * 1.7, (i % 2) * 0.6, Math.sin(i) * 1.5, { sy: 0.7, detail: 9 }); cloud = put(s.mesh(), m.s, lateral, m.high + 1); }
        const tall = new THREE.Box3().setFromObject(box).getSize(new THREE.Vector3()).y;
        return { g, box, rope, tall, cloud, y: track.at(m.s).y, mark: mark(m.s, lateral, m.rl * 2 + 0.8, m.rs * 2 + 0.8) };
      });
      moving.push((time, clock) => bodies(m, clock).forEach((b, k) => {
        const { g, box, rope, tall, cloud, y, mark: zone } = items[k];
        const shaking = b.p > PRESS.shake && b.p < PRESS.fall;
        g.position.y = y + b.y + (shaking ? Math.sin(time * 60) * 0.08 : 0);
        if (rope) { const l = m.high + 5.4 - b.y - tall; rope.position.y = tall; rope.scale.y = Math.max(0.1, l); }
        if (m.look === 'meteor' || m.look === 'rocks') { box.visible = b.p > PRESS.fall && b.p < PRESS.down + 0.06; box.scale.setScalar(b.p > PRESS.down ? Math.max(0.01, 1 - (b.p - PRESS.down) / 0.06) : 1); }
        if (m.look === 'thunder') { box.visible = b.p > PRESS.fall && b.p < PRESS.down + 0.05; box.scale.y = box.visible ? 1.6 : 1; g.position.y = y; cloud.position.y = y + m.high + 1 + Math.sin(time * 1.5 + k) * 0.3; }
        zone.material.color.set(shaking || b.falling ? (Math.sin(time * 26) > 0 ? '#ff4a3a' : '#ffffff') : '#ffffff');
        zone.material.opacity = shaking || b.how === m.how ? 1 : 0.62;
      }));
      sign(m.s - 24, m.i % 2 ? 1 : -1, '!');
    },

    crosser(m) {
      const parts = Array.from({ length: m.n }, (_, k) => { const g = new THREE.Group(); const o = LOOK[m.look](m, k).mesh(glossy); if (m.look === 'ghost') o.material = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.86, emissive: '#6a5ac0' }); g.add(o); scene.add(g); return g; });
      const lamps = [];
      if (m.train) {
        const end = m.range + m.rl; const y = track.at(m.s).y;
        if (m.look !== 'dragon') {
          const s = new Shapes(); for (const z of [-0.9, 0.9]) s.box(end * 2 + 4, 0.14, 0.18, ['#8a8a9a', '#e0e0ec'], 0, 0.1, z); for (let x = -end - 1; x < end + 2; x += 1.5) if (Math.abs(x) > half) s.box(0.5, 0.12, 3, '#5a3a24', x, 0.02, 0); put(s.mesh(), m.s);
        }
        // The tunnels it comes out of and goes into
        const t = new Shapes(); for (const k of [-1, 1]) { const x = k * (end + 2.6); t.box(m.rl * 2 + 4, 14, 2.4, frame, x, -0.4, -m.rs - 1.8); t.box(m.rl * 2 + 4, 14, 2.4, frame, x, -0.4, m.rs + 1.8); t.box(m.rl * 2 + 4, 2.4, m.rs * 2 + 6, frame, x, 6, 0); t.box(1, 13, m.rs * 2 + 1.4, '#0c0814', x + k * m.rl * 0.8, 0, 0); t.box(0.6, 0.7, m.rs * 2 + 6.4, trim, x - k * (m.rl + 2), 5.2, 0); t.box(m.rl * 2 + 4, 6, m.rs * 2 + 6, frame, x, -4.2, 0); } put(t.mesh(), m.s);
        for (const k of [-1, 1]) {
          const s = new Shapes(); s.box(0.24, 4, 0.24, '#ffffff', 0, 2, 0); for (const q of [-1, 1]) s.box(2.4, 0.42, 0.12, '#ffffff', 0, 3.7, -0.1, { rz: q * 0.75 }); for (const q of [-0.6, 0.6]) s.box(0.5, 0.42, 0.14, '#e5382b', q, 3.7 + q * 0.92, -0.11, { rz: 0.75 }); s.round(1.7, 0.7, 0.3, 0.1, '#26242e', 0, 2.5, 0);
          const g = put(s.mesh(), m.s - m.rs - 3, k * (wall - 0.9)); for (const q of [-0.45, 0.45]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 8), new THREE.MeshBasicMaterial({ color: lampOff })); l.position.set(q, 2.5, -0.2); g.add(l); lamps.push([l, q > 0]); }
        }
        const stop = new THREE.Mesh(new THREE.PlaneGeometry(half * 2, 0.7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', ...flat })); put(stop, m.s - m.rs - 2.6, 0, 0.09);
        moving.push((time, clock) => {
          const all = bodies(m, clock); all.forEach((b, k) => { const p = place(parts[k], b.s, b.lateral, m.wave ? Math.abs(Math.sin(time * 4 - k * 0.6)) * 0.7 : 0); parts[k].visible = Math.abs(b.lateral) < end + 2.4; parts[k].position.y += y - p.y; });
          // The lights start before the train is there
          const soon = bodies(m, clock + 1.6).concat(all).some((b) => !b.off); for (const [l, q] of lamps) l.material.color.copy(soon && Math.sin(time * 11) > 0 === q ? lampOn : lampOff);
        });
        sign(m.s - 32, m.i % 2 ? 1 : -1, '!');
        return;
      }
      sign(m.s - 22, m.i % 2 ? 1 : -1, '!');
      moving.push((time, clock) => bodies(m, clock).forEach((b, k) => {
        const hop = { hen: 0.2, ghost: 0.5 }[m.look] ?? 0;
        const g = parts[k]; const p = place(g, b.s, b.lateral, hop * Math.abs(Math.sin(time * (m.look === 'ghost' ? 1.6 : 8) + k * 2)));
        g.rotation.y = p.h - b.dir * (Math.PI / 2);
      }));
    },

    roller(m) {
      const car = m.look === 'taxi'; const deep = m.r;
      const parts = Array.from({ length: m.n }, (_, k) => { const g = new THREE.Group(); const o = LOOK[m.look](m, k).mesh(glossy); o.rotation.order = 'YXZ'; g.add(o); scene.add(g); return [g, o]; });
      sign(m.s + (m.v < 0 ? -12 : -8), 1, m.v < 0 ? '!' : '»');
      moving.push((time, clock) => bodies(m, clock).forEach((b, k) => {
        const [g, o] = parts[k];
        place(g, b.s, b.lateral, car ? 0 : deep);
        g.scale.setScalar(Math.max(0.01, Math.min(1, b.edge)));
        if (car) o.rotation.y = m.v < 0 ? Math.PI : 0; else o.rotation.x = b.u / deep;
      }));
    },

    pendulum(m) {
      gantry(m, m.high + 0.4);
      const g = new THREE.Group(); const o = LOOK[m.look](m).mesh(glossy); g.add(o); put(g, m.s, m.lateral, m.high);
      const h = track.at(m.s).h; g.rotation.order = 'YXZ';
      mark(m.s, m.lateral, m.range * 2 + m.r * 2, 1.6).material.opacity = 0.7;
      moving.push((time, clock) => { g.rotation.set(0, h, -bodies(m, clock)[0].angle); });
      sign(m.s - 24, -1, '!'); sign(m.s - 24, 1, '!');
    },

    spinner(m) {
      const o = LOOK[m.look](m).mesh(glossy); put(o, m.s, m.lateral); const h = o.rotation.y;
      const disc = new THREE.Mesh(new THREE.RingGeometry(m.arm + 0.2, m.arm + 0.7, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: trim, ...flat, opacity: 0.6 })); put(disc, m.s, m.lateral, 0.1);
      moving.push((time, clock) => { o.rotation.y = h - (clock / m.period + m.phase) * tau; });
      sign(m.s - m.arm - 20, 1, '!');
    },

    bumper(m) {
      const parts = bodies(m, 0).map((b, k) => { const o = LOOK[m.look](m, k).mesh(glossy); put(o, b.s, b.lateral); return [o, b]; });
      moving.push((time, clock, karts) => { for (const [o, b] of parts) { const near = karts.some((k) => Math.abs(k.lateral - b.lateral) < m.r + 2 && Math.abs(k.s - b.s) < m.r + 2.4); const s = near ? 1 + 0.18 * Math.sin(time * 34) : 1 + 0.03 * Math.sin(time * 3 + b.s); o.scale.set(2 - s, s, 2 - s); } });
    },

    geyser(m) {
      const [a, c] = GEYSER[m.look]; const hot = m.look === 'lava';
      if (!hot) m.lats.forEach((lateral) => up(m.s, lateral));
      const map = texture(64, 128, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.fillStyle = i % 2 ? c : '#ffffff'; g.globalAlpha = 0.35 + (i % 5) * 0.1; g.beginPath(); g.ellipse((i * 37) % 64, (i * 53) % 128, 3 + (i % 4) * 2, 7 + (i % 5) * 4, 0, 0, 7); g.fill(); } });
      const parts = m.lats.map((lateral) => {
        const rim = new Shapes(); rim.add(new THREE.TorusGeometry(m.r, 0.3, 8, 26).rotateX(Math.PI / 2), frame, 0, 0.06, 0); put(rim.mesh(), m.s, lateral);
        const pool = new THREE.Mesh(new THREE.CircleGeometry(m.r, 26).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, color: '#ffffff' })); put(pool, m.s, lateral, 0.11);
        const jet = new THREE.Mesh(new THREE.CylinderGeometry(m.r * 0.95, m.r * 0.6, 1, 18, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ map, transparent: true, opacity: hot ? 0.95 : 0.5, side: THREE.DoubleSide, depthWrite: hot })); put(jet, m.s, lateral);
        const top = new Shapes(); for (let i = 0; i < 8; i++) top.ball(m.r * 0.42, [a, c], Math.cos(i * 0.785) * m.r * 0.8, (i % 2) * 0.4, Math.sin(i * 0.785) * m.r * 0.8, { detail: 7 });
        const crown = new THREE.Mesh(top.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85 })); put(crown, m.s, lateral);
        return { pool, jet, crown, y: track.at(m.s).y };
      });
      moving.push((time, clock) => { map.offset.y = -((time * (hot ? 1.4 : 2)) % 1); parts.forEach(({ pool, jet, crown, y }, k) => { const { on, soon } = geyserAt(m, clock, k); const high = Math.max(0.02, on * (hot ? 6.5 : 5.5) * (1 + 0.06 * Math.sin(time * 17 + k))); jet.visible = crown.visible = on > 0.02; jet.scale.y = high; crown.position.y = y + high; crown.rotation.y = time * 2; pool.scale.setScalar(soon ? 1 + 0.08 * Math.sin(time * 30) : 1); }); });
      if (hot) sign(m.s - 24, 1, '!');
    },

    wind(m) {
      const color = WIND[m.look]; const n = m.steady ? 70 : 90;
      const streak = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }), n);
      streak.frustumCulled = false; scene.add(streak);
      const o = new THREE.Object3D(); const wide = wall * 2;
      if (m.steady) { const belt = m.look === 'conveyor'; streak.visible = !belt; const arrows = texture(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); if (belt) { g.fillStyle = '#2c2a36'; g.fillRect(0, 0, w, h); g.fillStyle = '#4a4658'; for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 3); g.fillStyle = '#ff9a3a'; g.fillRect(0, 0, 5, h); g.fillRect(w - 5, 0, 5, h); } g.strokeStyle = color; g.lineWidth = 16; for (const y of [0, 64, 128]) { g.beginPath(); g.moveTo(20, y + 24); g.lineTo(64, y - 16); g.lineTo(108, y + 24); g.stroke(); } }); arrows.repeat.set(1, m.length / 9); const N = 30; const geo = new THREE.PlaneGeometry(1, 1, 1, N); const p = geo.attributes.position; for (let i = 0; i <= N; i++) for (let k = 0; k < 2; k++) { const q = track.at(m.s + (1 - i / N) * m.length, k ? 5 : -5); p.setXYZ(i * 2 + k, q.x, q.y + 0.1, q.z); } const lane = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: arrows, transparent: true, side: THREE.DoubleSide, ...flat, opacity: belt ? 1 : 0.45 })); lane.frustumCulled = false; scene.add(lane); moving.push((time) => { arrows.offset.y = -((time * 2.4) % 1); }); }
      sign(m.s - 14, 1, m.steady ? '»' : '≈');
      // How far the air has moved sideways since the start
      const drift = (clock) => (m.steady ? 0 : -Math.cos((clock / m.period + m.phase) * tau) * Math.sign(m.push) * 13);
      moving.push((time, clock) => {
        const f = m.steady ? 1 : windAt(m, clock) * Math.sign(m.push); const d = drift(clock);
        for (let i = 0; i < n; i++) {
          const a = (i * 0.618) % 1; const b = (i * 0.383) % 1; const y = 0.5 + ((i * 0.271) % 1) * 5;
          const s = m.steady ? (a * m.length + time * 26) % m.length : a * m.length; const l = (((b * wide + d * (0.8 + (i % 5) * 0.12)) % wide) + wide) % wide - wide / 2;
          const p = track.at(m.s + s, l); o.position.set(p.x, p.y + y + Math.sin(time * 3 + i) * 0.2, p.z); o.rotation.set(0, p.h, 0);
          o.scale.set(m.steady ? 0.09 : 0.1 + Math.abs(f) * 3, 1, m.steady ? 3.4 : 0.1); o.updateMatrix(); streak.setMatrixAt(i, o.matrix);
        }
        streak.instanceMatrix.needsUpdate = true; streak.material.opacity = m.steady ? 0.5 : 0.12 + Math.abs(f) * 0.55;
      });
    },

    gap(m) { // a container on a crane, open at both ends
      const g = new THREE.Group(); const o = LOOK.openContainer(m).mesh(new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 40 }));
      o.position.y = -2.4; gantry(m, 12);
      const s = new Shapes(); const l = 12 - m.y - 2.4; for (const x of [-2.6, 2.6]) for (const z of [-1, 1]) s.box(0.12, l, 0.12, '#3a3648', x, 2.6 + l / 2, z);
      g.add(o, s.mesh()); put(g, m.s, m.lateral, m.y);
      moving.push((time) => { o.rotation.y = Math.sin(time * 0.8) * 0.03; });
    },

    leaper(m) {
      const hot = m.look === 'fireball';
      const parts = bodies(m, 0).map((b, k) => { const o = LOOK[m.look](m, k).mesh(hot ? new THREE.MeshBasicMaterial({ vertexColors: true }) : glossy); o.rotation.order = 'YXZ'; scene.add(o); return o; });
      // Pools they jump out of and dive into
      const pool = new THREE.MeshBasicMaterial({ color: hot ? '#ff7a1f' : '#3ab8e8', ...flat, transparent: true, opacity: 0.9 }); const foam = new THREE.MeshBasicMaterial({ color: hot ? '#ffe27a' : '#ffffff', ...flat });
      const edge = Math.min(m.range, wall - 1.6);
      bodies(m, 0).forEach((b) => { for (const k of [-1, 1]) { put(new THREE.Mesh(new THREE.CircleGeometry(1.7, 26).rotateX(-Math.PI / 2), pool), b.s, k * edge, 0.14); put(new THREE.Mesh(new THREE.RingGeometry(1.55, 1.95, 26).rotateX(-Math.PI / 2), foam), b.s, k * edge, 0.16); } });
      moving.push((time, clock) => bodies(m, clock).forEach((b, k) => { const o = parts[k]; const p = place(o, b.s, b.dir * edge * (b.u * 2 - 1), b.y); o.visible = !b.off; o.rotation.set(-Math.atan2(m.high * 4 * (1 - 2 * b.u), edge * 2), p.h - b.dir * (Math.PI / 2), 0); }));
      sign(m.s - 24, m.i % 2 ? 1 : -1, '!');
    },

    door(m) {
      const s = new Shapes(); const w = wall + 1.2;
      for (const k of [-1, 1]) { s.round(1.8, 8, 3, 0.3, frame, k * w, 2.6, 0); s.ball(0.9, [trim, '#ffffff'], k * w, 7.2, 0, { detail: 10 }); }
      s.round(w * 2 + 3.4, 1.3, 2.4, 0.3, frame, 0, 6, 0); s.round(w * 2 + 5, 0.5, 3.4, 0.15, trim, 0, 6.9, 0); put(s.mesh(), m.s);
      const rail = new Shapes(); rail.box(wall * 2, 0.06, 0.5, '#3a3440', 0, 0.07, 0); put(rail.mesh(), m.s);
      const o = LOOK[m.look](m).mesh(); put(o, m.s);
      moving.push((time, clock) => { const [b] = bodies(m, clock); place(o, b.s, b.lateral); });
      sign(m.s - 26, 1, '↔'); sign(m.s - 26, -1, '↔');
    },

    cannon(m) {
      const o = LOOK[m.look](m).mesh(new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, specular: '#ffffff', shininess: 60 })); put(o, m.s, m.lateral);
      up(m.s - 1, m.lateral, 4.4);
      moving.push((time, clock, karts) => { const k = karts.find((q) => q.shot && q.shot.run - q.shot.left < 25 && Math.abs(q.s - m.s) < 40); const s = k ? 1 + 0.25 * Math.exp(-(k.shot.run - k.shot.left) / 7) : 1 + 0.02 * Math.sin(time * 5); o.scale.set(s, s, 2 - s); });
    },

    warp(m) {
      const swirl = texture(128, 128, (g) => { const f = g.createRadialGradient(64, 64, 4, 64, 64, 64); f.addColorStop(0, '#ffffff'); f.addColorStop(0.3, '#8affff'); f.addColorStop(0.7, '#7a4aff'); f.addColorStop(1, '#ff4fd0'); g.fillStyle = f; g.fillRect(0, 0, 128, 128); g.translate(64, 64); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 5; for (let i = 0; i < 5; i++) { g.beginPath(); for (let q = 0; q < 64; q += 3) g.lineTo(Math.cos(i * 1.257 + q * 0.06) * q, Math.sin(i * 1.257 + q * 0.06) * q); g.stroke(); } }, { repeat: false });
      const disc = new THREE.CircleGeometry(2.6, 36); const inside = new THREE.MeshBasicMaterial({ map: swirl, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false });
      const gate = LOOK[m.look](m).geometry();
      const spin = [m.s, m.s + m.run].map((s) => { put(new THREE.Mesh(gate, new THREE.MeshBasicMaterial({ vertexColors: true })), s, m.lateral); return put(new THREE.Mesh(disc, inside), s, m.lateral, 2.5); });
      moving.push((time) => spin.forEach((o, i) => { o.rotation.z = time * (i ? -2.4 : 2.4); }));
      up(m.s - 0.5, m.lateral, 6);
    },

    smash(m) {
      const parts = m.lats.map((lateral, k) => put(LOOK[m.look](m, k).mesh(k === m.gold ? glossy : matte), m.s, lateral));
      moving.push((time, clock, karts, race) => parts.forEach((o, k) => { const left = (race.smashed.get(baleKey(m, k)) ?? 0) - clock; o.visible = left < 0.4; o.scale.setScalar(left > 0 ? 1 - left / 0.4 : 1); if (k === m.gold) o.rotation.y += 0.01; }));
    },

    dark(m) { // eyes that watch from beside the road
      const spots = []; for (let i = 0; i < 46; i++) { const s = m.s + ((i * 0.618) % 1) * m.length; const side = i % 2 ? 1 : -1; const l = side * (wall + 1.5 + ((i * 0.37) % 1) * 9); for (const q of [-0.3, 0.3]) spots.push([s, l, 1.4 + ((i * 0.77) % 1) * 3.5, q, i]); }
      const eyes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }), spots.length); eyes.frustumCulled = false; scene.add(eyes);
      const o = new THREE.Object3D(); const colors = ['#ffe94a', '#8aff6a', '#ff6a4a'].map((c) => new THREE.Color(c)); spots.forEach(([, , , , i], n) => eyes.setColorAt(n, colors[i % 3]));
      moving.push((time) => { spots.forEach(([s, l, y, q, i], n) => { const p = track.at(s, l); const wink = Math.sin(time * 0.7 + i * 1.9) > 0.94 ? 0.05 : 1; o.position.set(p.x - Math.cos(p.h) * q, p.y + y, p.z + Math.sin(p.h) * q); o.scale.set(1, wink * 1.3, 1); o.updateMatrix(); eyes.setMatrixAt(n, o.matrix); }); eyes.instanceMatrix.needsUpdate = true; });
      sign(m.s - 12, 1, '☾'); sign(m.s - 12, -1, '☾');
    },

    bounce(m) {
      const parts = m.lats.map((lateral) => { const o = LOOK[m.look](m).mesh(glossy); put(o, m.s, lateral, 0.03); up(m.s, lateral); return [o, lateral]; });
      moving.push((time, clock, karts) => { for (const [o, lateral] of parts) { const k = karts.find((q) => q.air > 0 && q.air < 0.45 && Math.abs(q.lateral - lateral) < m.width / 2 + 1 && Math.abs(q.s - m.s) < 22); const s = k ? 1 + Math.sin(k.air * 26) * 0.55 * Math.exp(-k.air * 5) : 1 + 0.05 * Math.sin(time * 4 + lateral); o.scale.set(1, Math.max(0.2, s), 1); } });
    },
  };


  for (const m of track.machines) build[m.kind](m);
  return (time, race) => moving.forEach((f) => f(time, race.clock, race.karts, race));
}
