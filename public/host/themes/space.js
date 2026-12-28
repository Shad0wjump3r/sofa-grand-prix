import * as THREE from '/vendor/three/three.module.js';
import { Shapes, glossy, texture } from '../shapes.js';
import { random, scatterByArea } from '../scenery.js';

const DARK = '#170b3a';
const RAINBOW = ['#ff4f7a', '#ff9a3a', '#ffe94a', '#54e88a', '#3fc4ff', '#a56bff'];

function planet(size, tones, bands, seed) {
  const map = texture(512, 256, (g, w, h) => {
    const r = random(seed);
    g.fillStyle = tones[0]; g.fillRect(0, 0, w, h);
    if (bands) for (let y = 0; y < h; y += 4) { g.fillStyle = tones[Math.floor((Math.sin(y * 0.09 + seed) * 0.5 + 0.5) * tones.length * 0.99)]; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin((x / w) * Math.PI * 6 + y * 0.05) * 3); g.lineTo(w, y + 9); g.lineTo(0, y + 9); g.fill(); }
    else for (let i = 0; i < 60; i++) { const x = r() * w; const y = r() * h; const q = 6 + r() * 26; g.fillStyle = tones[1 + (i % (tones.length - 1))]; for (const o of [-w, 0, w]) { g.beginPath(); g.ellipse(x + o, y, q * 1.4, q, 0, 0, 7); g.fill(); } }
  });
  return new THREE.Mesh(new THREE.SphereGeometry(size, 36, 24), new THREE.MeshLambertMaterial({ map, fog: false, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.25 }));
}

export const space = {
  haze: '#2a1560',
  fog: [260, 900],
  glow: 0.55,
  light: { sky: '#c4b4ff', ground: '#7a4ad8', soft: 2.2, sun: '#ffffff', strong: 2.1, from: [0.4, 0.85, -0.35] },
  sky() {
    const map = texture(2048, 1024, (g, w, h) => {
      const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#070418'); s.addColorStop(0.5, '#1f0f52'); s.addColorStop(1, '#0a0522');
      g.fillStyle = s; g.fillRect(0, 0, w, h);
      const r = random(17); g.globalCompositeOperation = 'lighter';
      const clouds = ['120,40,200', '220,50,150', '40,90,230', '30,170,200'];
      for (let i = 0; i < 150; i++) {
        const x = r() * w; const y = h * (0.46 + 0.17 * Math.sin((x / w) * Math.PI * 4)) + (r() - 0.5) * h * 0.4; const q = 40 + r() * 130;
        for (const o of [-w, 0, w]) { const c = g.createRadialGradient(x + o, y, 0, x + o, y, q); c.addColorStop(0, `rgba(${clouds[Math.floor(r() * 0.99 * 4)]},.17)`); c.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = c; g.fillRect(x + o - q, y - q, q * 2, q * 2); }
      }
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(950, 40, 28), new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, fog: false, depthWrite: false }));
    dome.renderOrder = -2;
    // Stars are points, so they stay sharp however close the view is
    const r = random(23); const pos = []; const col = []; const c = new THREE.Color();
    for (let i = 0; i < 2600; i++) {
      const y = r() * 2 - 1; const a = r() * Math.PI * 2; const q = Math.sqrt(1 - y * y) * 900;
      pos.push(Math.cos(a) * q, y * 900, Math.sin(a) * q);
      c.set(['#ffffff', '#bcd4ff', '#ffdcb8'][i % 3]).multiplyScalar(0.35 + r() * 0.65); col.push(c.r, c.g, c.b);
    }
    for (const [from, to, size] of [[0, 2300, 1.6], [2300, 2600, 3]]) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos.slice(from * 3, to * 3), 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col.slice(from * 3, to * 3), 3));
      const stars = new THREE.Points(g, new THREE.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false, transparent: true }));
      stars.renderOrder = -1; dome.add(stars);
    }
    return { dome };
  },
  walls: ['#ff3fb4', '#2a1466', '#2fe0ff', '#2a1466'],
  dust: ['#ff8ae0', '#8af0ff', '#ffffff'],
  ramp: ['#3a1a86', '#5ff0ff', '#a8f6ff', ['#ff3fb4', '#ffa0e0']],
  kerb: () => texture(8, 384, (g) => RAINBOW.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * 64, 8, 65); })),
  road: () => texture(512, 512, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, w, 0); s.addColorStop(0, '#3a1a86'); s.addColorStop(0.5, '#221058'); s.addColorStop(1, '#3a1a86');
    g.fillStyle = s; g.fillRect(0, 0, w, h);
    const line = (c, width, draw) => { for (const [k, a] of [[5, 0.12], [2.6, 0.25], [1, 1]]) { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = width * k; draw(); } g.globalAlpha = 1; };
    for (let i = 1; i < 8; i++) if (i !== 4) line('#6a4ae0', 1.6, () => { g.beginPath(); g.moveTo((i / 8) * w, 0); g.lineTo((i / 8) * w, h); g.stroke(); });
    for (let i = 0; i < 4; i++) line('#6a4ae0', 1.6, () => { g.beginPath(); g.moveTo(0, (i + 0.5) * (h / 4)); g.lineTo(w, (i + 0.5) * (h / 4)); g.stroke(); });
    for (const x of [18, w - 18]) line('#5ff0ff', 7, () => { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); });
    line('#ff7ae0', 8, () => { g.beginPath(); g.moveTo(w / 2 - 42, h * 0.36); g.lineTo(w / 2, h * 0.22); g.lineTo(w / 2 + 42, h * 0.36); g.stroke(); });
    const r = random(4); for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.6})`; g.fillRect(r() * w, r() * h, 2, 2); }
  }),
  verge: () => texture(128, 128, (g, w, h) => {
    g.fillStyle = '#4a1a8a'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#b45aff'; g.lineWidth = 3;
    for (let i = -4; i < 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 128, 128); g.moveTo(i * 32 + 128, 0); g.lineTo(i * 32, 128); g.stroke(); }
  }),
  ads: [['STAR SODA', ['#ff5ad0', '#7a1ac0'], '#ffffff'], ['COMET FUEL', ['#3fd0ff', '#2348c8'], '#ffe36a'], ['MOON CHEESE', ['#ffd95a', '#e08a10'], '#ffffff'], ['ORBIT FM', ['#54e88a', '#158a6a'], '#ffffff']],

  decorate({ scene, track, land, r, free, taken }) {
    const { wall } = track;
    const spin = [];
    const place = (m, x, y, z, speed = 0.02) => { m.position.set(x, y, z); scene.add(m); spin.push([m, speed]); return m; };
    const giant = place(planet(120, ['#ffb27a', '#ff8a5a', '#ffd9a8', '#e8648a', '#fff0d0'], true, 3), 330, 110, -560);
    const ring = new THREE.Mesh(new THREE.RingGeometry(150, 235, 90), new THREE.MeshBasicMaterial({
      side: THREE.DoubleSide, transparent: true, fog: false, depthWrite: false,
      map: texture(256, 256, (g) => { for (let q = 80; q < 128; q += 1.5) { g.strokeStyle = `rgba(255,${200 + Math.floor(Math.sin(q) * 40)},${170 + Math.floor(Math.sin(q * 2.3) * 60)},${0.35 + 0.35 * Math.sin(q * 1.7)})`; g.lineWidth = 1.6; g.beginPath(); g.arc(128, 128, q, 0, 7); g.stroke(); } }, { repeat: false }),
    }));
    ring.rotation.set(1.25, 0.25, 0); ring.position.copy(giant.position); scene.add(ring);
    place(planet(62, ['#3aa0e8', '#46c878', '#3fb068', '#f4fbff'], false, 8), -520, 140, 210, 0.03);
    place(planet(36, ['#d86aff', '#a83ae0', '#ff9af0'], false, 5), -260, -120, -430, 0.04);
    place(planet(26, ['#c8ccdc', '#a4a8bc', '#e4e8f4'], false, 2), 430, 60, 260, 0.05);

    // Glowing gates over the road
    const gates = [];
    for (let i = 0; i < 13; i++) {
      const s = 90 + (i * (track.length - 150)) / 13; const p = track.at(s);
      const color = new THREE.Color(RAINBOW[i % 6]);
      const m = new THREE.Mesh(new THREE.TorusGeometry(wall + 3, 0.55, 10, 60), new THREE.MeshBasicMaterial({ color, fog: false }));
      const halo = new THREE.Mesh(new THREE.TorusGeometry(wall + 3, 1.5, 10, 60), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.add(halo); m.position.set(p.x, p.y + 1, p.z); m.rotation.y = p.h;
      scene.add(m); gates.push(halo);
    }

    // Rocks, crystals and stars floating beside and below the road
    const rocks = []; const crystals = []; const stars = [];
    for (let i = 0; i < 950; i++) {
      const q = track.at(r() * track.length, (r() < 0.5 ? -1 : 1) * (wall + 8 + r() ** 1.5 * 110));
      const { d, y } = land.height(q.x, q.z);
      if (d < wall + 6 || !free(q.x, q.z, 3)) continue;
      const low = y - 26 + r() * 46;
      if (i % 5 === 0) crystals.push({ x: q.x, y: low, z: q.z, size: 0.9 + r() * 1.6, turn: r() * 7, tint: new THREE.Color(RAINBOW[i % 6]) });
      else if (i % 5 === 1) stars.push({ x: q.x, y: y + 2 + r() * 14, z: q.z, size: 0.8 + r() * 0.9, turn: r() * 7 });
      else rocks.push({ x: q.x, y: low, z: q.z, size: 0.7 + r() * 3.4, turn: r() * 7, tint: new THREE.Color(['#8a78c0', '#6a5aa0', '#a890d0'][i % 3]) });
      taken.push([q.x, q.z, 2]);
    }
    const rock = new THREE.IcosahedronGeometry(1.2, 1); const p = rock.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = 1 + 0.2 * Math.sin(p.getX(i) * 5 + 1) * Math.sin(p.getY(i) * 6) + 0.12 * Math.sin(p.getZ(i) * 9); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.8, p.getZ(i) * k); }
    rock.computeVertexNormals();
    const crystal = new Shapes(); for (const [x, h, a] of [[0, 4.4, 0], [0.7, 2.8, -0.4], [-0.7, 3, 0.4]]) { crystal.add(new THREE.ConeGeometry(0.55, h, 6), ['#a8a8ff', '#ffffff'], x, h * 0.45, 0, 0, 0, a); crystal.add(new THREE.ConeGeometry(0.55, h * 0.4, 6), '#a8a8ff', x, -h * 0.2, 0, Math.PI, 0, -a); }
    const outline = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2; const q = i % 2 ? 0.48 : 1.1; outline[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
    const star = new THREE.ExtrudeGeometry(outline, { depth: 0.3, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2 });
    const floating = scatterByArea(star, new THREE.MeshPhongMaterial({ color: '#ffe04a', emissive: '#c88a10', shininess: 80 }), stars, false);
    scene.add(scatterByArea(rock, new THREE.MeshLambertMaterial(), rocks, false), scatterByArea(crystal.geometry(), new THREE.MeshPhongMaterial({ vertexColors: true, emissive: '#5a3aa8', shininess: 90 }), crystals, false), floating);

    // Satellites and shooting stars
    const sats = [0, 1, 2].map((i) => {
      const s = new Shapes(); s.round(2.2, 2.2, 3.4, 0.4, ['#a8aec4', '#ffffff'], 0, 0, 0); s.ball(1.1, ['#ffc928', '#fff0a8'], 0, 0, 2);
      for (const x of [-1, 1]) for (let k = 0; k < 3; k++) s.box(2.1, 0.12, 2.8, ['#1f3fa8', '#4a8dff'], x * (2.6 + k * 2.3), 0, 0);
      const m = s.mesh(glossy); m.castShadow = false; m.scale.setScalar(1.8); scene.add(m); return [m, i];
    });
    const trail = texture(128, 8, (g) => { const s = g.createLinearGradient(0, 0, 128, 0); s.addColorStop(0, 'rgba(255,255,255,0)'); s.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = s; g.fillRect(0, 2, 128, 4); }, { repeat: false });
    const comets = [0, 1, 2, 3].map((i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(70, 1.6), new THREE.MeshBasicMaterial({ map: trail, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false, color: RAINBOW[i + 2] })); scene.add(m); return m; });

    return (time) => {
      for (const [m, v] of spin) m.rotation.y = time * v;
      gates.forEach((m, i) => { m.material.opacity = 0.18 + 0.16 * Math.sin(time * 4 - i * 1.2); });
      floating.position.y = Math.sin(time * 1.6) * 0.6;
      for (const [m, i] of sats) { const a = time * 0.03 + i * 2.1; m.position.set(Math.cos(a) * 440, 80 + i * 22, Math.sin(a) * 440); m.rotation.set(0.3, -a, time * 0.1); }
      comets.forEach((m, i) => { const t = (time * 0.11 + i * 0.27) % 1; m.position.set(-500 + t * 1000, 260 - t * 130 + i * 25, (i % 2 ? -1 : 1) * (520 + i * 30)); m.rotation.z = -0.13; m.material.opacity = Math.sin(t * Math.PI); });
    };
  },
};
