import * as THREE from '/vendor/three/three.module.js';
import { COLORS } from '/shared/look.js';
import { Shapes, glossy, matte, texture } from './shapes.js';
import { grandstand, random } from './scenery.js';
import { createEffects } from './effects.js';
import { createKartMesh } from './kartMesh.js';

// When each of the three is shown, in seconds after the start of the ceremony.
export const REVEAL = [6.4, 3.4, 0.8];
const RISE = 1.3;
const STEPS = [{ x: 0, h: 4.3 }, { x: 5.2, h: 3.2 }, { x: -5.2, h: 2.4 }]; // the camera looks from the front, so +x is on its left
const METAL = [['#c98a12', '#ffe88a'], ['#8f9ab4', '#ffffff'], ['#9a5a2c', '#f0b07a']];
const ease = (t) => { const v = Math.max(0, Math.min(1, t)); return v * v * (3 - 2 * v); };

function trophy() {
  const s = new Shapes(); const gold = ['#c98a12', '#fff0a0'];
  s.round(1.1, 0.35, 1.1, 0.08, ['#2a1f3c', '#4a3866'], 0, 0.18, 0);
  s.add(new THREE.LatheGeometry([[0.42, 0], [0.4, 0.08], [0.14, 0.2], [0.11, 0.5], [0.2, 0.62], [0.5, 0.85], [0.66, 1.25], [0.7, 1.7], [0.62, 1.7], [0.55, 1.2], [0, 0.85]].map(([r, y]) => new THREE.Vector2(r, y)), 26), gold, 0, 0.35, 0);
  for (const x of [-1, 1]) s.add(new THREE.TorusGeometry(0.34, 0.07, 8, 20), gold, 0.74 * x, 1.65, 0);
  return s.mesh(glossy);
}

export function createCeremony() {
  const scene = new THREE.Scene();
  scene.background = texture(16, 512, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#0d0a34'); s.addColorStop(0.6, '#3a2380'); s.addColorStop(1, '#b4559a'); g.fillStyle = s; g.fillRect(0, 0, w, h); }, { repeat: false });
  scene.fog = new THREE.Fog('#4a2a80', 60, 170);
  scene.add(new THREE.HemisphereLight('#d8ccff', '#6a4a9a', 1.7));
  const sun = new THREE.DirectionalLight('#fff2d8', 2.5);
  sun.position.set(14, 26, 24); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 5, far: 70 });
  sun.shadow.normalBias = 0.05;
  scene.add(sun);

  const floor = new THREE.Mesh(new THREE.CircleGeometry(80, 60).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: texture(512, 512, (g) => {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#5a3a9a' : '#6a48b0'; g.fillRect(x * 64, y * 64, 64, 64); }
  }) }));
  floor.material.map.repeat.set(8, 8); floor.receiveShadow = true;
  const s = new Shapes();
  for (const [r, y, c] of [[12.5, 0.2, ['#c98a12', '#ffe27a']], [12.1, 0.42, ['#e5382b', '#ff6a50']]]) s.add(new THREE.CylinderGeometry(r, r, 0.42, 60), c, 0, y, 0);
  s.round(4.2, 0.1, 26, 0.04, '#e5382b', 0, 0.1, 22);
  scene.add(floor, s.mesh(matte));

  const stands = [-0.95, 0, 0.95].map((a) => { const t = grandstand(46); t.g.position.set(Math.sin(a) * -38, 0, Math.cos(a) * -38); t.g.rotation.y = a; scene.add(t.g); return t; });

  const beams = Array.from({ length: 6 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(4.6, 44, 20, 1, true).translate(0, 22, 0).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: ['#ff7ad0', '#7ad0ff', '#ffe27a'][i % 3], transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    m.scale.y = -1; m.position.set((i - 2.5) * 11, 0, -22); scene.add(m); return m;
  });
  const blocks = STEPS.map(({ x, h }, place) => {
    const g = new THREE.Group(); const b = new Shapes();
    b.round(4.9, h, 5.2, 0.16, METAL[place], 0, h / 2, 0);
    b.round(5.1, 0.24, 5.4, 0.1, '#ffffff', 0, h - 0.06, 0);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.3), new THREE.MeshBasicMaterial({ transparent: true, map: texture(256, 160, (c, w, q) => {
      c.font = '900 150px "Arial Black", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      c.lineWidth = 22; c.strokeStyle = '#1a1430'; c.strokeText(place + 1, w / 2, q / 2 + 6); c.fillStyle = '#fff'; c.fillText(place + 1, w / 2, q / 2 + 6);
    }, { repeat: false }) }));
    face.position.set(0, h - 0.95, 2.63);
    g.add(b.mesh(glossy), face); g.position.x = x; g.userData.h = h; scene.add(g); return g;
  });
  // Rubber left on the winner's podium
  const skid = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 4.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: texture(256, 256, (g) => {
    const q = random(6); g.lineWidth = 17;
    for (const r of [62, 100]) for (let i = 0; i < 5; i++) { g.strokeStyle = 'rgba(24,20,34,.5)'; const a = q() * 7; g.beginPath(); g.arc(128 + q() * 8 - 4, 128 + q() * 8 - 4, r + q() * 5, a, a + 3 + q() * 3); g.stroke(); }
  }, { repeat: false }) }));
  skid.position.y = STEPS[0].h + 0.09; blocks[0].add(skid);
  const cup = trophy(); scene.add(cup);
  const effects = createEffects(scene);
  const camera = new THREE.PerspectiveCamera(48, 1, 0.3, 400);
  const r = random(9);

  let karts = []; let start = 0; let heard; let nextRocket = 0; let spin = 0;
  // The champion: wheels spinning on the spot, then doughnuts, then a breather, and again.
  const ROUND = 7.5;
  let lastRound = -1;
  function celebrate(m, k, since, dt, time, say) {
    const at = since % ROUND; const round = Math.floor(since / ROUND);
    if (since < dt * 2) lastRound = -1;
    if (round !== lastRound) { lastRound = round; say('burnout'); }
    const standing = at < 1.7; const turning = at >= 1.7 && at < 6;
    k.burnout = standing || turning ? 1 : 0;
    k.steer = turning ? -1 : Math.sin(time * 6) * 0.4;
    const speed = turning ? 7.2 * ease((at - 1.7) / 0.8) * ease((6 - at) / 0.9) : 0;
    spin += speed * dt;
    if (!turning) spin += Math.atan2(Math.sin(-spin), Math.cos(-spin)) * Math.min(1, dt * 4);
    k.hop = !k.burnout ? Math.max(0, Math.sin(time * 9)) * 0.12 : 0;
    const h = spin + (standing ? Math.sin(time * 16) * 0.1 : 0);
    const out = turning ? 0.85 * ease((at - 1.7) / 0.8) * ease((6 - at) / 0.9) : 0; // swings around its front wheels
    const pose = { x: -Math.sin(h) * out, y: STEPS[0].h + 0.03, z: -Math.cos(h) * out, h };
    m.update(k, pose, dt, time);
    if (k.burnout) { effects.smoke(pose, dt, 0.8); skid.material.opacity = Math.min(0.9, skid.material.opacity + dt * (turning ? 0.35 : 0.05)); }
  }

  return {
    scene, camera,
    // Takes the final ranking, best first.
    load(ranking, time) {
      for (const { m } of karts) { scene.remove(m.root); m.dispose(); }
      effects.clear();
      karts = ranking.map(({ color, kart }, place) => {
        const m = createKartMesh(color, kart);
        scene.add(m.root);
        const k = { color, slope: 0, tx: 0, tz: 1, vx: 0, vz: 0, steer: 0, drift: 0, speed: 0, spin: 0, hop: 0, boost: 0, shield: 0, ride: 0, monster: 0, ram: 0, flat: 0, offroad: false, lift: 0, climb: 0, air: 0, landed: 0, burnout: 0 };
        return { m, k, place };
      });
      start = time; heard = new Set(); nextRocket = REVEAL[0] + 1; spin = 0; skid.material.opacity = 0;
    },
    // say(name) plays a sound
    update(dt, time, aspect, say) {
      const t = time - start;
      const once = (name, at) => { if (t < at || heard.has(name + at)) return; heard.add(name + at); say(name); };
      for (const at of REVEAL) { once('drum', at - 0.7); once(at === REVEAL[0] ? 'fanfare' : 'lap', at + RISE * 0.8); }
      blocks.forEach((g, place) => { g.position.y = -(g.userData.h + 0.4) * (1 - ease((t - REVEAL[place]) / RISE)); });
      const won = t - REVEAL[0] - RISE;
      for (const { m, k, place } of karts) {
        if (place === 0 && won > 1.2) { celebrate(m, k, won - 1.2, dt, time, say); continue; }
        const shown = t - (REVEAL[place] ?? 0);
        if (place < 3) {
          const { x, h } = STEPS[place];
          m.root.visible = shown > 0;
          k.steer = Math.sin(time * 5 + place) * 0.5;
          k.hop = shown > RISE ? Math.max(0, Math.sin(time * (place ? 5 : 7) + place * 2)) * 0.12 : 0;
          const turn = place === 0 && shown > RISE ? Math.sin(time * 0.9) * 0.55 : (x > 0 ? -0.25 : x < 0 ? 0.25 : 0);
          m.update(k, { x, y: blocks[place].position.y + h + 0.03, z: 0, h: turn }, dt, time);
        } else {
          // The others watch from below and cheer
          const [x, z, h] = [[-10, 4.6, 1.9], [10, 4.6, -1.9], [-9, 8.4, 2.3]][place - 3];
          k.hop = Math.max(0, Math.sin(time * 6 + place * 2)) * 0.1;
          m.update(k, { x, y: 0.62, z, h: h * 0.45 }, dt, time);
        }
      }
      cup.visible = won > 0;
      cup.position.set(0, STEPS[0].h + 2.75 + Math.max(0, 1 - won) * 6 + Math.sin(time * 2) * 0.15, 0.2);
      cup.rotation.y = time * 1.6;
      stands.forEach((o, i) => o.cheer(time * (won > 0 ? 1.7 : 1) + i));
      beams.forEach((b, i) => b.rotation.set(0, 0, Math.sin(time * 0.8 + i * 1.3) * 0.5));
      if (won > 0) {
        for (let i = 0; i < 3; i++) if (r() < dt * 40) effects.burst((r() - 0.5) * 24, 15, (r() - 0.5) * 14 + 2, { colors: COLORS.map((c) => c.hex), size: 0.34, spread: 2.5, up: -1, life: 3.4, gravity: 1.6 });
        if (t > nextRocket) {
          nextRocket = t + 0.5 + r() * 0.7;
          const tone = COLORS[Math.floor(r() * 8)].hex;
          effects.burst((r() - 0.5) * 60, 17 + r() * 12, -26 - r() * 14, { n: 60, colors: [tone, '#ffffff', tone], size: 0.8, spread: 13, up: 9, life: 1.5, gravity: 6 });
          say('firework');
        }
      }
      effects.update(dt);

      // From each place to the next, then slowly around all three
      const views = [[REVEAL[2], STEPS[2]], [REVEAL[1], STEPS[1]], [REVEAL[0], STEPS[0]]];
      let look = [0, 2.5, 25];
      for (const [at, { x, h }] of views) { const q = ease((t - at + 0.9) / 1.2); look = [look[0] + (x - look[0]) * q, look[1] + (h + 1.1 - look[1]) * q, look[2] + (12 - look[2]) * q]; }
      const wide = ease((won - 2) / 2.5);
      const narrow = aspect < 1.5 ? 1.25 : 1;
      const a = Math.sin(time * 0.22) * 0.45 * wide;
      const away = (look[2] + (19.5 - look[2]) * wide) * narrow;
      camera.aspect = aspect; camera.updateProjectionMatrix();
      camera.position.set(look[0] * (1 - wide) + Math.sin(a) * away, look[1] + 1.4 + wide * 0.8, Math.cos(a) * away);
      camera.lookAt(look[0] * (1 - wide), look[1] + (3.1 - look[1]) * wide - 0.7, 0);
    },
  };
}
