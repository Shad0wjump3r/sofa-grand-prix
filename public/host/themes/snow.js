import * as THREE from '/vendor/three/three.module.js';
import { Shapes, glossy, matte, texture } from '../shapes.js';
import { mountains, random, scatterByArea } from '../scenery.js';
import { blotches, kerbTexture, roadTexture, smooth, speckle } from '../textures.js';

const HAZE = '#b9a8dc';
const LAKE = { x: -130, z: 148, r: 30 };
const white = new THREE.Color('#ffffff'); const blue = new THREE.Color('#b8cdf4'); const pink = new THREE.Color('#ffd9ea'); const stone = new THREE.Color('#77739a');
const toLake = (x, z) => Math.hypot(x - LAKE.x, z - LAKE.z);

function snowPine() {
  const s = new Shapes();
  s.add(new THREE.CylinderGeometry(0.25, 0.42, 2, 8), ['#3f2a24', '#6d4a38'], 0, 1, 0);
  for (let i = 0; i < 5; i++) {
    const r = 2.35 - i * 0.41; const h = 2.5 - i * 0.18; const y = 2.5 + i * 1.25;
    s.add(new THREE.ConeGeometry(r, h, 11), ['#16465a', '#2f7d7a'], 0, y, 0, 0, i * 0.7);
    s.add(new THREE.ConeGeometry(r * 0.83, h * 0.8, 11), ['#cfdcf8', '#ffffff'], 0, y + h * 0.15, 0, 0, i * 0.7 + 0.3);
  }
  return s.geometry();
}

function snowman(i) {
  const s = new Shapes(); const scarf = ['#e5382b', '#2b6fe0', '#2fa84a', '#8a4fd0'][i % 4];
  const snow = ['#c6d6f6', '#ffffff'];
  s.ball(1.25, snow, 0, 1.05, 0); s.ball(0.9, snow, 0, 2.6, 0); s.ball(0.65, snow, 0, 3.8, 0);
  s.add(new THREE.TorusGeometry(0.6, 0.17, 8, 18).rotateX(Math.PI / 2), scarf, 0, 3.3, 0);
  s.round(0.3, 1, 0.14, 0.07, scarf, 0.4, 2.85, 0.72, { rz: 0.15 });
  s.add(new THREE.ConeGeometry(0.12, 0.75, 8), ['#ff7a1f', '#ffa04a'], 0, 3.8, 0.9, Math.PI / 2);
  for (const x of [-1, 1]) { s.ball(0.08, '#1f1d28', 0.23 * x, 4, 0.58, { detail: 7 }); s.add(new THREE.CylinderGeometry(0.05, 0.08, 1.5, 5), '#5a3820', 1.3 * x, 3, 0, 0, 0, -1.1 * x); }
  for (const y of [2.3, 2.7, 3]) s.ball(0.08, '#1f1d28', 0, y, 0.86, { detail: 7 });
  s.add(new THREE.CylinderGeometry(0.75, 0.75, 0.1, 16), '#2a2738', 0, 4.3, 0); s.add(new THREE.CylinderGeometry(0.46, 0.5, 0.8, 16), '#2a2738', 0, 4.7, 0);
  s.add(new THREE.CylinderGeometry(0.51, 0.52, 0.16, 16), scarf, 0, 4.42, 0);
  return s.mesh();
}

function cabin() {
  const s = new Shapes();
  for (let i = 0; i < 6; i++) for (const z of [-3, 3]) s.add(new THREE.CylinderGeometry(0.42, 0.42, 8, 8), ['#5e3a22', '#a06a3e'], 0, 0.5 + i * 0.75, z, 0, 0, Math.PI / 2);
  for (let i = 0; i < 6; i++) for (const x of [-3.5, 3.5]) s.add(new THREE.CylinderGeometry(0.42, 0.42, 6.8, 8), ['#5e3a22', '#a06a3e'], x, 0.5 + i * 0.75, 0, Math.PI / 2);
  for (const d of [-1, 1]) { s.round(9.4, 0.35, 5, 0.15, ['#6d4228', '#8f5a36'], 0, 6, d * 2, { rx: d * 0.72 }); s.round(9.7, 0.55, 5.1, 0.27, ['#d3e0fa', '#ffffff'], 0, 6.4, d * 2, { rx: d * 0.72 }); }
  s.round(1.3, 3.4, 1.3, 0.15, ['#6f6a80', '#a29db4'], 2.3, 7.4, -1.2); s.round(1.6, 0.5, 1.6, 0.24, '#ffffff', 2.3, 9.2, -1.2);
  s.round(1.6, 2.8, 0.3, 0.1, ['#5a2f1c', '#8a4a2a'], 0, 1.5, 3.4);
  const g = new THREE.Group(); g.add(s.mesh());
  const lit = new THREE.MeshBasicMaterial({ color: '#ffd877' });
  for (const x of [-2.4, 2.4]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), lit); w.position.set(x, 2.9, 3.46); g.add(w); }
  return g;
}

// Curtains of light that wave slowly
function aurora() {
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { time: { value: 0 } },
    vertexShader: 'uniform float time; varying vec2 vUv; void main() { vUv = uv; vec3 p = position; p.y += sin(uv.x * 19.0 + time * 0.5) * 14.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: `
      uniform float time; varying vec2 vUv;
      void main() {
        float rays = 0.55 + 0.45 * sin(vUv.x * 150.0 + sin(vUv.x * 41.0 + time * 0.7) * 4.0);
        float fold = 0.5 + 0.5 * sin(vUv.x * 13.0 - time * 0.35);
        float shape = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x) * smoothstep(0.0, 0.12, vUv.y) * pow(1.0 - vUv.y, 1.7);
        vec3 c = mix(vec3(0.15, 1.0, 0.6), vec3(0.75, 0.3, 1.0), smoothstep(0.1, 0.8, vUv.y + fold * 0.25));
        gl_FragColor = vec4(c * rays * fold * shape * 0.95, 1.0);
      }`,
  });
  const g = new THREE.Group();
  for (const [r, h, a, w, y] of [[700, 210, 0.4, 2.3, 250], [640, 170, 2.9, 2, 230], [720, 200, 4.7, 1.5, 270]]) g.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, h, 90, 1, true, a, w).translate(0, y, 0), material));
  g.renderOrder = -1;
  return { g, material };
}

// Flakes in a cube that moves along with whichever camera is drawing
function snowfall() {
  const r = random(5); const N = 2600; const pos = new Float32Array(N * 3);
  for (let i = 0; i < N * 3; i++) pos[i] = r() * 70;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { time: { value: 0 } },
    vertexShader: `
      uniform float time; varying float vFade;
      void main() {
        vec3 drift = vec3(sin(time * 0.6 + position.y) * 1.5 + time * 2.0, -time * 5.5, cos(time * 0.5 + position.x) * 1.5);
        vec3 p = mod(position + drift - cameraPosition, 70.0) - 35.0;
        vec4 v = viewMatrix * vec4(p + cameraPosition, 1.0);
        vFade = smoothstep(35.0, 18.0, length(p)) * smoothstep(1.5, 4.0, -v.z);
        gl_Position = projectionMatrix * v; gl_PointSize = clamp(75.0 / -v.z, 1.5, 9.0);
      }`,
    fragmentShader: 'varying float vFade; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(1.0, 1.0, 1.0, smoothstep(1.0, 0.3, d) * vFade * 0.85); }',
  });
  const m = new THREE.Points(g, material);
  m.frustumCulled = false;
  return m;
}

export const snow = {
  haze: HAZE,
  fog: [120, 560],
  light: { sky: '#c9c4ff', ground: '#93a4dc', soft: 2, sun: '#ffcfa8', strong: 2.3, from: [0.75, 0.5, -0.35] },
  sky() {
    const map = texture(1024, 1024, (g, w, h) => {
      const s = g.createLinearGradient(0, 0, 0, h * 0.51);
      s.addColorStop(0, '#141244'); s.addColorStop(0.45, '#3b2f7e'); s.addColorStop(0.78, '#8d68b8'); s.addColorStop(0.93, '#eba0b4'); s.addColorStop(1, HAZE);
      g.fillStyle = s; g.fillRect(0, 0, w, h);
      const r = random(31);
      for (let i = 0; i < 900; i++) { const y = r() ** 1.3 * h * 0.42; g.fillStyle = `rgba(255,255,255,${(0.3 + r() * 0.7) * (1 - y / (h * 0.45))})`; const q = r() < 0.06 ? 2.4 : 1.2; g.fillRect(r() * w, y, q, q); }
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(850, 32, 24), new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, fog: false, depthWrite: false }));
    dome.renderOrder = -2;
    return { dome };
  },
  walls: ['#3f7fe8', '#f4f8ff', '#e5486a', '#f4f8ff'],
  dust: ['#ffffff', '#dfe9ff', '#c4d6fa'],
  ramp: ['#f4f9ff', '#3f8fff', '#b8dcff', ['#a9c4ee', '#ffffff']],
  kerb: () => kerbTexture(['#e5486a', '#f4f8ff']),
  road: () => roadTexture({
    base: '#7d7f98', marks: ['#72748e', '#8b8da6', '#686a84', '#989ab2'], cracks: 3,
    extra(g, w, h) {
      blotches(20, 4, '236,243,255', 36, 2)(g, w, h);
      for (const x of [0, w]) { const s = g.createLinearGradient(x, 0, x ? w - 70 : 70, 0); s.addColorStop(0, 'rgba(240,246,255,.85)'); s.addColorStop(1, 'rgba(240,246,255,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h); }
    },
  }),
  verge: () => texture(256, 256, (g, w, h) => {
    speckle('#eef4ff', ['#e2ebff', '#ffffff', '#d6e3fc'], 1600, 7, 4)(g, w, h);
    blotches(12, 9, '184,204,246', 40, 0.4)(g, w, h);
  }),
  ground: {
    hills: (x, z) => (Math.sin(x * 0.024 + 1) + Math.sin(z * 0.029 + 2) + Math.sin((x - z) * 0.017)) * 8 + 13 + Math.sin(x * 0.08) * Math.sin(z * 0.075) * 2.4,
    shape(x, z, y, d, track) {
      const level = track.project(LAKE.x, LAKE.z).y - 5;
      return y + (level - 1 - y) * smooth(LAKE.r + 16, LAKE.r - 3, toLake(x, z)) * smooth(track.wall + 4, track.wall + 14, d);
    },
    color(c, x, z, y) {
      c.copy(white).lerp(blue, 0.45 + 0.4 * Math.sin(x * 0.05 + z * 0.03) * Math.sin(z * 0.045)).lerp(pink, 0.3 * smooth(6, 30, y));
      c.lerp(stone, 0.5 * smooth(0.86, 0.98, Math.sin(x * 0.11) * Math.sin(z * 0.13 + 1)));
    },
    map: () => texture(256, 256, (g, w, h) => {
      speckle('#fafcff', ['#f0f5ff', '#ffffff', '#e8effd'], 1500, 7, 4)(g, w, h);
      blotches(12, 3, '206,220,250', 40, 0.4)(g, w, h);
    }),
  },
  ads: [['HOT COCOA', ['#c97a4a', '#6d3520'], '#ffffff'], ['YETI SKIS', ['#5ac0ff', '#2360b8'], '#ffffff'], ['WOOLLY HATS', ['#ff7a9a', '#b8305a'], '#ffffff'], ['BOLT TYRES', ['#4a8dff', '#1b3fa8'], '#ffe36a']],

  decorate({ scene, track, land, r, taken, free }) {
    const { wall } = track;
    const peaks = mountains(land.cx, land.cz, HAZE, { rock: '#6b6ba4', meadow: '#a9b4dc', snowFrom: 0.38, glow: '#7a6aa8' });
    peaks.scale.y = 1.35;
    const lights = aurora(); const flakes = snowfall();
    scene.add(peaks, lights.g, flakes);

    const level = land.height(LAKE.x, LAKE.z).y + 0.7;
    const ice = new THREE.Mesh(new THREE.CircleGeometry(LAKE.r + 9, 40).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({
      specular: '#ffffff', shininess: 120, transparent: true, opacity: 0.93,
      map: texture(256, 256, (g, w, h) => {
        g.fillStyle = '#a5dcf6'; g.fillRect(0, 0, w, h); blotches(14, 6, '236,250,255', 40)(g, w, h);
        const q = random(2); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.5;
        for (let i = 0; i < 16; i++) { let x = q() * w; let y = q() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (q() - 0.5) * 70; y += (q() - 0.5) * 70; g.lineTo(x, y); } g.stroke(); }
      }, { repeat: false }),
    }));
    ice.position.set(LAKE.x, level, LAKE.z); scene.add(ice); taken.push([LAKE.x, LAKE.z, LAKE.r + 3]);

    for (let n = 0, tries = 0; n < 13 && tries < 1100; tries++) {
      const q = track.at(r() * track.length, (r() < 0.5 ? -1 : 1) * (wall + 15 + r() * 22));
      const { d, y } = land.height(q.x, q.z);
      if (d < wall + 13 || !free(q.x, q.z, 9)) continue;
      const m = cabin(); m.position.set(q.x, y - 0.5, q.z);
      const near = track.project(q.x, q.z); const p = track.at(near.s); m.rotation.y = Math.atan2(p.x - q.x, p.z - q.z);
      scene.add(m); taken.push([q.x, q.z, 8]); n++;
    }
    for (let n = 0, tries = 0; n < 38 && tries < 1100; tries++) {
      const q = track.at(r() * track.length, (r() < 0.5 ? -1 : 1) * (wall + 4 + r() * 9));
      const { d, y } = land.height(q.x, q.z);
      if (d < wall + 3.5 || !free(q.x, q.z, 2.5)) continue;
      const m = snowman(n); m.position.set(q.x, y - 0.15, q.z);
      const p = track.at(track.project(q.x, q.z).s - 14); m.rotation.y = Math.atan2(p.x - q.x, p.z - q.z);
      scene.add(m); taken.push([q.x, q.z, 2]); n++;
    }

    // Lanterns along the road
    const post = new Shapes(); post.add(new THREE.CylinderGeometry(0.1, 0.14, 4.4, 7), '#3a3560', 0, 2.2, 0); post.round(0.9, 0.2, 0.9, 0.08, '#3a3560', 0, 5.25, 0); post.ball(0.42, '#ffffff', 0, 5.4, 0, { sy: 0.5 });
    const glow = new THREE.SpriteMaterial({ color: '#ffd27a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: texture(64, 64, (g) => { const s = g.createRadialGradient(32, 32, 2, 32, 32, 32); s.addColorStop(0, 'rgba(255,255,255,1)'); s.addColorStop(0.2, 'rgba(255,235,190,.6)'); s.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = s; g.fillRect(0, 0, 64, 64); }, { repeat: false }) });
    const posts = [];
    for (let s = 60; s < track.length - 40; s += 46) {
      const q = track.at(s, (Math.round(s / 46) % 2 ? 1 : -1) * (wall + 1.6));
      posts.push({ x: q.x, y: q.y - 0.2, z: q.z });
      const m = new THREE.Sprite(glow); m.position.set(q.x, q.y + 4.6, q.z); m.scale.setScalar(5); scene.add(m);
      taken.push([q.x, q.z, 1]);
    }
    scene.add(scatterByArea(post.geometry(), matte, posts), scatterByArea(new THREE.SphereGeometry(0.34, 10, 8).translate(0, 4.75, 0), new THREE.MeshBasicMaterial({ color: '#ffe9a8' }), posts, false));

    const pines = []; const rocks = []; const crystals = [];
    for (let n = 0, tries = 0; n < 820 && tries < 14000; tries++) {
      const x = land.cx + (r() - 0.5) * 1120; const z = land.cz + (r() - 0.5) * 1060;
      const { d, y } = land.height(x, z);
      if (d < wall + 6 || !free(x, z, 2.6) || r() > 1.3 - d / 300) continue;
      const kind = r();
      if (kind < 0.86) pines.push({ x, y: y - 0.3, z, size: 1 + r() * 1.1, turn: r() * 7, tint: new THREE.Color().setHSL(0.6, 0.3, 0.86 + r() * 0.14) });
      else if (kind < 0.94) rocks.push({ x, y, z, size: 0.8 + r() * 1.8, turn: r() * 7, tint: new THREE.Color('#9c98c0') });
      else crystals.push({ x, y, z, size: 0.8 + r() * 1.3, turn: r() * 7 });
      taken.push([x, z, 1.5]); n++;
    }
    const crystal = new Shapes();
    for (const [x, z, h, a, b] of [[0, 0, 5, 0, 0], [0.9, 0.2, 3.2, 0.1, -0.35], [-0.8, 0.4, 3.6, 0.15, 0.32], [0.1, -0.8, 2.8, -0.4, 0]]) crystal.add(new THREE.ConeGeometry(0.65, h, 6), ['#3f8fe8', '#d4fbff'], x, h * 0.42, z, a, 0, b);
    scene.add(scatterByArea(snowPine(), matte, pines), scatterByArea(new THREE.IcosahedronGeometry(1.2, 0), new THREE.MeshLambertMaterial(), rocks), scatterByArea(crystal.geometry(), glossy, crystals));

    return (time) => { lights.material.uniforms.time.value = time; flakes.material.uniforms.time.value = time; };
  },
};
