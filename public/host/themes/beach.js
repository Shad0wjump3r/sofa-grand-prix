import * as THREE from '/vendor/three/three.module.js';
import { Shapes, matte, texture } from '../shapes.js';
import { balloon, bush, scatterByArea, sky, tuft, tuftMaterial } from '../scenery.js';
import { blotches, kerbTexture, roadTexture, smooth, speckle, waterTexture } from '../textures.js';

const HAZE = '#cdeffb';
const SEA = -0.7;
const VOLCANO = { x: 30, z: 78, r: 66 };
const sand = new THREE.Color('#ffeab4'); const wet = new THREE.Color('#d9b878'); const deep = new THREE.Color('#2a9fb0'); const green = new THREE.Color('#86d65c'); const rock = new THREE.Color('#8a6a5c'); const lava = new THREE.Color('#ff6a2a');
const toPeak = (x, z) => Math.hypot(x - VOLCANO.x, z - VOLCANO.z);

function palm(seed) {
  const s = new Shapes();
  let x = 0; let y = 0;
  for (let i = 0; i < 9; i++) { // a slightly bent trunk
    s.add(new THREE.CylinderGeometry(0.26 - i * 0.012, 0.36 - i * 0.012, 0.95, 8), ['#8a6238', '#c99a62'], x, y + 0.45, 0, 0, 0, -0.06 * i * 0.5);
    x += 0.05 * i; y += 0.86;
  }
  for (const [a, b] of [[0.3, 0.2], [-0.25, 0.25], [0.05, -0.35]]) s.ball(0.27, ['#5a3820', '#9a6a3a'], x + a, y - 0.15, b, { detail: 8 });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + seed; const droop = 0.75 + (i % 3) * 0.2;
    // Each leaf is a strip folded along its middle that bends down
    const pos = []; const N = 6;
    const at = (k, side) => { const t = k / N; const w = side * Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI) * 0.62; const out = t * 3.9; const up = Math.sin(t * 1.9) * 1.1 - t * t * 2.7 * droop - Math.abs(side) * 0.24; return [Math.cos(a) * out - Math.sin(a) * w, up, Math.sin(a) * out + Math.cos(a) * w]; };
    for (let k = 0; k < N; k++) for (const [p, q] of [[-1, 0], [0, 1]]) {
      const c = [at(k, p), at(k, q), at(k + 1, q), at(k + 1, p)];
      for (const o of [0, 2, 1, 0, 3, 2, 0, 1, 2, 0, 2, 3]) pos.push(...c[o]); // both faces
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    s.add(g, ['#2a8a3c', i % 2 ? '#8be05a' : '#66cc4a'], x, y, 0);
  }
  return s.geometry();
}

function parasol(a, b) {
  const s = new Shapes();
  s.add(new THREE.CylinderGeometry(0.07, 0.07, 3.4, 6), '#ffffff', 0, 1.7, 0);
  for (let i = 0; i < 10; i++) s.add(new THREE.ConeGeometry(2.1, 0.9, 3, 1, true, (i / 10) * Math.PI * 2, Math.PI / 5), i % 2 ? a : b, 0, 3.3, 0);
  for (const x of [-1.3, 1.3]) { s.round(1, 0.16, 2.6, 0.08, b, x, 0.35, 0.6); s.round(1, 0.16, 1.1, 0.08, a, x, 0.68, -0.85, { rx: 0.7 }); }
  return s.mesh();
}

function lighthouse() {
  const g = new THREE.Group(); const s = new Shapes();
  s.add(new THREE.CylinderGeometry(9, 11, 3, 14), ['#7a6a60', '#a8968a'], 0, 0, 0);
  for (let i = 0; i < 7; i++) s.add(new THREE.CylinderGeometry(3.3 - i * 0.2, 3.5 - i * 0.2, 3.4, 22), i % 2 ? '#ffffff' : ['#c42a1e', '#f0513f'], 0, 3 + i * 3.4, 0);
  s.add(new THREE.CylinderGeometry(3.2, 3.2, 0.5, 22), '#3a3648', 0, 25.1, 0);
  s.add(new THREE.CylinderGeometry(1.7, 1.7, 2.6, 14), ['#ffd84a', '#fff8c8'], 0, 26.6, 0);
  s.add(new THREE.ConeGeometry(2.6, 2.4, 18), ['#c42a1e', '#f0513f'], 0, 29, 0);
  g.add(s.mesh());
  const beam = new THREE.Group();
  for (const t of [0, Math.PI]) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(5, 46, 16, 1, true).translate(0, -23, 0).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff6b8', transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    m.rotation.y = t; beam.add(m);
  }
  beam.position.y = 26.6;
  g.add(beam);
  return { g, beam };
}

function sailboat(color) {
  const s = new Shapes();
  s.round(2.6, 1.5, 7.5, 0.7, ['#8a5a34', '#ffffff'], 0, 0.5, 0, { front: 0.35 });
  s.add(new THREE.CylinderGeometry(0.11, 0.14, 9, 7), '#7a4a2a', 0, 5, 0.4);
  const sail = (w, z, c) => { const g = new THREE.ConeGeometry(w, 7.4, 3, 1).scale(0.05, 1, 1); s.add(g, c, 0, 5.3, z); };
  sail(2.6, -1.2, [color, '#ffffff']); sail(1.7, 2, '#ffffff');
  return s.mesh();
}

export const beach = {
  haze: HAZE,
  fog: [150, 640],
  light: { sky: '#d8f4ff', ground: '#e8cf90', soft: 1.8, sun: '#fff2c8', strong: 3, from: [-0.5, 0.85, 0.3] },
  sky: () => sky(HAZE),
  walls: ['#ff8a2a', '#fffdf4', '#18b5b0', '#fffdf4'],
  dust: ['#ffe9b0', '#e8c987', '#fff6dc'],
  ramp: ['#18b5b0', '#ffffff', '#d8fffb', ['#b07a44', '#e6b676']],
  kerb: () => kerbTexture(['#18b5b0', '#fffdf4']),
  road: () => roadTexture({
    base: '#8b8580', marks: ['#7f7974', '#98928c', '#746e6a', '#a49d95'], line: '#ffffff', cracks: 5,
    extra: (g, w, h) => { 
      g.globalAlpha = 0.55; blotches(9, 4, '255,232,176', 60, 3)(g, w, h); g.globalAlpha = 1; // blown sand, thicker at the sides
      for (const x of [0, w]) { const s = g.createLinearGradient(x, 0, x ? w - 90 : 90, 0); s.addColorStop(0, 'rgba(255,230,168,.9)'); s.addColorStop(1, 'rgba(255,230,168,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h); }
    },
  }),
  verge: () => texture(256, 256, (g, w, h) => {
    speckle('#ffe6a8', ['#f7d892', '#fff0c4', '#efcd86'], 2600, 7, 3)(g, w, h);
    blotches(14, 9, '226,186,112', 30, 0.35)(g, w, h);
  }),
  ground: {
    hills: () => 1.5,
    shape(x, z, y, d, track) {
      const shore = y + (-7 - y) * smooth(track.wall + 12, track.wall + 58, d + Math.sin(x * 0.06) * 7 + Math.cos(z * 0.05) * 7);
      // A volcano in the middle of the bay, with a crater
      const p = toPeak(x, z);
      const cone = p < VOLCANO.r ? 58 * (1 - p / VOLCANO.r) ** 1.35 + Math.sin(Math.atan2(z - VOLCANO.z, x - VOLCANO.x) * 9) * 1.6 * (p / VOLCANO.r) : 0;
      const top = p < 11 ? Math.min(cone, 36 + p * 0.4) : cone;
      return d > track.wall + 20 ? Math.max(shore, top - 5) : shore;
    },
    color(c, x, z, y) {
      c.copy(deep).lerp(wet, smooth(-6, -0.9, y)).lerp(sand, smooth(-0.7, 0.4, y));
      c.lerp(green, smooth(4.5, 8, y + Math.sin(x * 0.09) + Math.sin(z * 0.08)) * 0.75);
      const p = toPeak(x, z);
      if (p < VOLCANO.r) { c.lerp(green, smooth(2, 8, y)).lerp(rock, smooth(13, 27, y)); if (p < 9) c.copy(lava); }
    },
    map: () => texture(256, 256, (g, w, h) => {
      speckle('#f8f4ea', ['#efe8d6', '#ffffff', '#e6dcc6'], 2600, 7, 3)(g, w, h);
      blotches(16, 3, '222,204,170', 26, 0.4)(g, w, h);
    }),
  },
  ads: [['COCO JUICE', ['#ffb03a', '#e0601a'], '#ffffff'], ['SURF SHACK', ['#3ad0d8', '#157f9a'], '#ffffff'], ['ICE CREAM', ['#ff9ac8', '#d8458a'], '#ffffff'], ['BOLT TYRES', ['#4a8dff', '#1b3fa8'], '#ffe36a']],

  decorate({ scene, track, land, r, taken, free }) {
    const { half, wall } = track;
    const water = waterTexture('#25b4d8', ['rgba(170,245,255,.6)', 'rgba(255,255,255,.6)', 'rgba(16,120,190,.3)']);
    water.repeat.set(90, 90);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ map: water, specular: '#ffffff', shininess: 110, transparent: true, opacity: 0.8 }));
    sea.position.y = SEA;
    scene.add(sea);

    // Smoke and glow above the volcano
    const puff = texture(64, 64, (g) => { const s = g.createRadialGradient(32, 32, 2, 32, 32, 32); s.addColorStop(0, 'rgba(255,255,255,.9)'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(0, 0, 64, 64); }, { repeat: false });
    const smoke = Array.from({ length: 9 }, (_, i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: i < 2 ? '#ff9a4a' : '#d8d0d4', transparent: true, depthWrite: false })); scene.add(m); return m; });

    const house = lighthouse();
    const spot = [-455, 60];
    house.g.position.set(spot[0], SEA + 0.6, spot[1]);
    scene.add(house.g);

    const palms = [[], []];
    for (let n = 0, tries = 0; n < 290 && tries < 8000; tries++) {
      const q = track.at(r() * track.length, (r() < 0.5 ? -1 : 1) * (wall + 5 + r() * 26));
      const { d, y } = land.height(q.x, q.z);
      if (d < wall + 4.5 || y < 0.1 || !free(q.x, q.z, 2.6)) continue;
      palms[n % 2].push({ x: q.x, y: y - 0.2, z: q.z, size: 0.85 + r() * 0.55, turn: r() * 7, tint: new THREE.Color().setHSL(0.2 + r() * 0.12, 0.3, 0.88) });
      taken.push([q.x, q.z, 1.6]); n++;
    }
    scene.add(scatterByArea(palm(0), matte, palms[0]), scatterByArea(palm(1.3), matte, palms[1]));

    const pairs = [['#ff5a4a', '#ffffff'], ['#ffc928', '#ffffff'], ['#18b5b0', '#ffffff'], ['#ff7ab0', '#fff6dc']];
    for (let n = 0, tries = 0; n < 46 && tries < 1300; tries++) {
      const q = track.at(r() * track.length, (r() < 0.5 ? -1 : 1) * (wall + 6 + r() * 18));
      const { d, y } = land.height(q.x, q.z);
      if (d < wall + 5 || y < -0.2 || y > 4 || !free(q.x, q.z, 3)) continue;
      const m = parasol(...pairs[n % 4]);
      m.position.set(q.x, y, q.z); m.rotation.y = r() * 7;
      scene.add(m); taken.push([q.x, q.z, 3]); n++;
    }

    const boats = Array.from({ length: 9 }, (_, i) => {
      const m = sailboat(['#ff5a4a', '#ffc928', '#2b6fe0', '#8a4fd0'][i % 4]);
      const a = (i / 9) * Math.PI * 2 + 0.4; const q = 480 + (i % 3) * 45;
      m.position.set(land.cx + Math.cos(a) * q, SEA, land.cz + Math.sin(a) * q);
      m.scale.setScalar(1.7); m.castShadow = false;
      m.userData = { a, q }; scene.add(m); return m;
    });

    const plants = [[], []]; const bushes = []; const stones = [];
    for (let i = 0; i < 2600; i++) {
      const inside = i % 3 === 0;
      const q = track.at(r() * track.length, (r() < 0.5 ? -1 : 1) * (inside ? half + 2 + r() * (wall - half - 3.2) : wall + 2 + r() * 26));
      const t = inside ? { d: 99, y: q.y } : land.height(q.x, q.z);
      if (t.d < wall + 1.6 || t.y < 0 || !free(q.x, q.z, 0)) continue;
      const spotAt = { x: q.x, y: t.y - 0.05, z: q.z, size: 0.55 + r() * 0.6, turn: r() * 3 };
      if (i % 11 === 0 && !inside) bushes.push({ ...spotAt, size: 0.8 + r() });
      else if (i % 7 === 0) stones.push({ ...spotAt, size: 0.18 + r() * (inside ? 0.12 : 0.6), tint: new THREE.Color(['#ff9ab0', '#fff4dc', '#ffc98a', '#c9bfb4'][Math.floor(r() * 4)]) });
      else plants[i % 4 ? 0 : 1].push(spotAt);
    }
    scene.add(scatterByArea(tuft(), tuftMaterial(null), plants[0], false, 60), scatterByArea(tuft(), tuftMaterial(['#ff6f91', '#ffb03a']), plants[1], false, 60));
    scene.add(scatterByArea(bush(), matte, bushes), scatterByArea(new THREE.IcosahedronGeometry(1, 1).scale(1, 0.6, 1.2), new THREE.MeshLambertMaterial(), stones));

    const ball = balloon('#ff7ab0', '#fff6dc'); ball.castShadow = false; ball.position.set(-120, 66, -190); scene.add(ball);
    const ball2 = balloon('#18b5b0', '#ffe27a'); ball2.castShadow = false; ball2.position.set(230, 60, 170); scene.add(ball2);

    return (time) => {
      water.offset.set(time * 0.02, Math.sin(time * 0.4) * 0.05);
      sea.position.y = SEA + Math.sin(time * 0.8) * 0.13;
      house.beam.rotation.y = time * 0.7;
      ball.position.y = 66 + Math.sin(time * 0.5) * 3; ball2.position.y = 60 + Math.sin(time * 0.5 + 2) * 3;
      smoke.forEach((m, i) => { const t = (time * 0.09 + i / 9) % 1; m.position.set(VOLCANO.x + t * 22 + Math.sin(i * 3) * 2, 38 + t * 48, VOLCANO.z + t * 8); m.scale.setScalar(12 + t * 30); m.material.opacity = 0.65 * Math.sin(Math.min(1, t * 1.2) * Math.PI); });
      boats.forEach((m, i) => { const a = m.userData.a + time * 0.006; m.position.set(land.cx + Math.cos(a) * m.userData.q, SEA + Math.sin(time + i) * 0.25, land.cz + Math.sin(a) * m.userData.q); m.rotation.set(Math.sin(time * 0.9 + i) * 0.05, -a, Math.sin(time * 1.1 + i) * 0.07); });
    };
  },
};
