import * as THREE from '/vendor/three/three.module.js';
import { HOP_TIME } from '/game/kart.js';
import { COLORS } from '/shared/look.js';
import { Shapes, glossy, texture } from './shapes.js';

const DARK = '#1f1d28';
const RUBBER = '#2a2833';
const STEEL = ['#7f869b', '#e3e7f2'];
const FUR = ['#e8893a', '#8fa3c8', '#6cc443', '#ffe9a8', '#c07f42', '#b98fe0', '#fbeef3', '#c9d2e2'];
const mix = (a, b, t) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;

// Eight made-up drivers, one per colour, all with a helmet in the kart's colour.
function driver(m, p, i, hex) {
  const fur = [mix(FUR[i], '#5a3a2a', 0.22), FUR[i]];
  const suit = [mix(hex, '#101030', 0.45), mix(hex, '#ffffff', 0.12)];
  m.round(0.68, 0.66, 0.46, 0.2, suit, 0, 1.03, -0.3, { topX: 0.74 });
  m.round(0.5, 0.12, 0.48, 0.05, '#ffffff', 0, 1.05, -0.3);
  for (const s of [-1, 1]) {
    m.add(new THREE.CapsuleGeometry(0.09, 0.42, 4, 8), suit, 0.33 * s, 1.1, 0.02, Math.PI / 2 - 0.25, 0, 0.4 * s);
    m.ball(0.115, '#ffffff', 0.2 * s, 1.05, 0.3, { detail: 8 });
  }
  const y = 1.66; const z = -0.2;
  m.ball(0.45, fur, 0, y, z, { detail: 16 });
  m.ball(0.22, mix(FUR[i], '#ffffff', 0.65), 0, y - 0.13, z + 0.34, { sy: 0.72, detail: 10 });
  m.ball(0.065, DARK, 0, y - 0.05, z + 0.56, { detail: 8 });
  for (const s of [-1, 1]) {
    m.ball(0.12, '#ffffff', 0.16 * s, y + 0.08, z + 0.36, { sy: 1.3, detail: 10 });
    m.ball(0.062, DARK, 0.15 * s, y + 0.08, z + 0.46, { sy: 1.4, detail: 8 });
  }
  // Helmet: a cap with a white stripe, open at the front
  p.add(new THREE.SphereGeometry(0.51, 18, 9, 0, Math.PI * 2, 0, 1.45).rotateX(-0.32), [mix(hex, '#101030', 0.2), mix(hex, '#ffffff', 0.15)], 0, y + 0.04, z - 0.03);
  p.add(new THREE.TorusGeometry(0.515, 0.045, 6, 20, Math.PI * 0.86).rotateY(Math.PI / 2).rotateX(-0.55), '#ffffff', 0, y + 0.04, z - 0.03);
  for (const s of [-1, 1]) {
    const cone = (r, h) => new THREE.ConeGeometry(r, h, 10);
    if (i === 0 || i === 4) { m.add(cone(0.16, 0.4), fur, 0.28 * s, y + 0.58, z, 0, 0, -0.25 * s); m.add(cone(0.08, 0.26), '#fff0dc', 0.275 * s, y + 0.55, z + 0.08, 0.1, 0, -0.25 * s); } // fox, squirrel
    else if (i === 1) { m.ball(0.23, fur, 0.42 * s, y + 0.44, z, { sz: 0.4 }); m.ball(0.15, '#f3b8c4', 0.42 * s, y + 0.44, z + 0.06, { sz: 0.4 }); } // mouse
    else if (i === 2) { m.ball(0.19, fur, 0.24 * s, y + 0.47, z + 0.1); m.ball(0.1, '#ffffff', 0.24 * s, y + 0.5, z + 0.22); m.ball(0.05, DARK, 0.24 * s, y + 0.5, z + 0.31); } // frog
    else if (i === 5) m.add(cone(0.1, 0.44), ['#fff3c9', '#ffffff'], 0.3 * s, y + 0.58, z, 0, 0, -0.45 * s); // dragon
    else if (i === 6) { m.add(new THREE.CapsuleGeometry(0.1, 0.5, 4, 10), fur, 0.18 * s, y + 0.78, z, -0.12, 0, -0.14 * s); m.add(new THREE.CapsuleGeometry(0.05, 0.4, 3, 8), '#f6a8c0', 0.18 * s, y + 0.78, z + 0.07, -0.12, 0, -0.14 * s); } // rabbit
    else if (i === 7) { m.add(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 6), STEEL, 0.18 * s, y + 0.62, z); p.ball(0.09, '#ffd83a', 0.18 * s, y + 0.84, z, { detail: 10 }); } // robot
  }
  if (i === 3) for (const k of [-1, 0, 1]) m.add(new THREE.ConeGeometry(0.1, 0.34, 8), ['#ff7a1f', '#ffb84a'], 0, y + 0.62 - Math.abs(k) * 0.05, z + k * 0.16, k * 0.5); // chick
}

function wheel(radius, width) {
  const b = new Shapes();
  // The tyre's outline, turned around the axle
  const w = width / 2; const r = radius;
  const outline = [[r * 0.55, -w], [r * 0.86, -w], [r * 0.97, -w * 0.72], [r, -w * 0.3], [r, w * 0.3], [r * 0.97, w * 0.72], [r * 0.86, w], [r * 0.55, w]];
  b.add(new THREE.LatheGeometry(outline.map(([a, h]) => new THREE.Vector2(a, h)), 20), RUBBER, 0, 0, 0, 0, 0, Math.PI / 2);
  b.add(new THREE.CylinderGeometry(r * 0.58, r * 0.58, width * 0.86, 16), '#c6ccdc', 0, 0, 0, 0, 0, Math.PI / 2);
  for (let i = 0; i < 5; i++) b.box(width * 0.98, r * 0.5, r * 0.15, '#f7f9ff', 0, Math.cos(i * 1.2566) * r * 0.28, Math.sin(i * 1.2566) * r * 0.28, { rx: i * 1.2566 });
  b.add(new THREE.CylinderGeometry(r * 0.16, r * 0.16, width * 1.08, 10), '#ffc928', 0, 0, 0, 0, 0, Math.PI / 2);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    b.box(width * 0.8, 0.03, 0.05, '#15141b', 0, Math.cos(a) * r, Math.sin(a) * r, { rx: a });
  }
  return b.mesh();
}

// Darkens the ground right under the kart, where the sun's shadow alone looks thin.
const contact = new THREE.MeshBasicMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
  map: texture(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 6, 32, 32, 32);
    r.addColorStop(0, 'rgba(12,14,34,.6)'); r.addColorStop(0.6, 'rgba(12,14,34,.35)'); r.addColorStop(1, 'rgba(12,14,34,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  }, { repeat: false }),
});

const bubbleMaterial = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { time: { value: 0 } },
  vertexShader: `
    varying vec3 vN; varying vec3 vV; varying vec3 vP;
    void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -p.xyz; vP = position; gl_Position = projectionMatrix * p; }`,
  fragmentShader: `
    uniform float time; varying vec3 vN; varying vec3 vV; varying vec3 vP;
    void main() {
      float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
      vec3 shine = 0.5 + 0.5 * cos(6.283 * (vec3(0.55, 0.65, 0.8) + vP.y * 0.22 + rim * 0.5 + time * 0.35));
      float band = smoothstep(0.93, 1.0, sin(vP.y * 5.0 - time * 5.0));
      gl_FragColor = vec4(mix(vec3(0.3, 0.7, 1.0), shine, 0.45) + band * 0.35, 0.1 + rim * 0.85 + band * 0.12);
    }`,
});

const PLOUGH = ['#6d7690', '#eef1fa'];
// The big rocket under a kart during a rocket ride.
let rocketGeometry; let ramGeometry;
function bigRocket() {
  if (!rocketGeometry) {
    const s = new Shapes();
    const outline = [[0, 2.7], [0.3, 2.45], [0.58, 1.9], [0.72, 1.2], [0.76, 0.3], [0.72, -1.2], [0.56, -2.1], [0.5, -2.3], [0, -2.3]];
    const turned = (from, to) => new THREE.LatheGeometry(outline.slice(from, to).map(([r, y]) => new THREE.Vector2(r, y)).reverse(), 22).rotateX(Math.PI / 2);
    s.add(turned(0, 4), ['#a8180f', '#ff5a40'], 0, 0, 0);
    s.add(turned(3, 9), ['#a9b2cc', '#ffffff'], 0, 0, 0);
    for (const z of [-0.9, -1.35]) s.add(new THREE.CylinderGeometry(0.765, 0.765, 0.2, 22).rotateX(Math.PI / 2), ['#b81f14', '#ff5a40'], 0, 0, z);
    for (const x of [-1, 1]) { s.ball(0.17, '#ffffff', 0.44 * x, 0.34, 1.75, { detail: 10 }); s.ball(0.09, DARK, 0.5 * x, 0.38, 1.88, { detail: 8 }); }
    for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; s.round(0.13, 1.1, 1.2, 0.06, ['#c0261a', '#ff6a4e'], Math.sin(a) * 1.05, Math.cos(a) * 1.05, -1.75, { rz: -a, topZ: 0.5 }); }
    s.add(new THREE.CylinderGeometry(0.62, 0.45, 0.4, 18, 1, true).rotateX(-Math.PI / 2), '#4a5068', 0, 0, -2.4);
    rocketGeometry = s.geometry();
  }
  const g = new THREE.Group();
  const m = new THREE.Mesh(rocketGeometry, glossy); m.castShadow = true;
  const fire = [['#ff6a1f', 1, 0.75], ['#ffe27a', 0.62, 0.95]].map(([color, size, opacity]) => {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.5 * size, 2.6 * size, 14, 1, true).translate(0, 1.3 * size, 0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, fog: false }));
    f.position.z = -2.4; g.add(f); return f;
  });
  g.add(m);
  return { g, fire };
}
// Horns and a steel plough for the ramming mode.
function ramGear() {
  if (!ramGeometry) {
    const s = new Shapes();
    s.round(2.1, 0.62, 0.3, 0.12, PLOUGH, 0, 0.5, 1.86, { rx: -0.3 });
    for (let i = -2; i <= 2; i++) s.add(new THREE.ConeGeometry(0.13, 0.5, 8), ['#8f97ae', '#ffffff'], i * 0.42, 0.42, 2.16, Math.PI / 2);
    for (const x of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([[0.35, 0.95, 1.4], [0.85, 1.3, 1.45], [1.25, 1.25, 1.85], [1.2, 0.95, 2.4], [0.95, 0.85, 2.75]].map(([a, b, c]) => new THREE.Vector3(a * x, b, c)));
      const horn = new THREE.TubeGeometry(curve, 22, 1, 10); const p = horn.attributes.position; const v = new THREE.Vector3();
      for (let i = 0; i <= 22; i++) { // thinner towards the tip
        const c = curve.getPointAt(i / 22); const r = 0.23 * (1 - (i / 22) ** 1.6 * 0.94);
        for (let k = 0; k <= 10; k++) { const n = i * 11 + k; v.fromBufferAttribute(p, n).sub(c).multiplyScalar(r).add(c); p.setXYZ(n, v.x, v.y, v.z); }
      }
      s.add(horn, ['#d08a14', '#fff0a8'], 0, 0, 0);
    }
    ramGeometry = s.geometry();
  }
  const g = new THREE.Group();
  const m = new THREE.Mesh(ramGeometry, glossy); m.castShadow = true;
  const wave = new THREE.Mesh(new THREE.SphereGeometry(1.75, 24, 12, 0, Math.PI * 2, 0, 1.25).rotateX(Math.PI / 2).scale(1, 0.85, 1.35), waveMaterial);
  wave.position.set(0, 0.95, 0.6);
  g.add(m, wave);
  return g;
}
const waveMaterial = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { time: { value: 0 } },
  vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform float time; varying vec3 vP;
    void main() {
      float a = atan(vP.y, vP.x);
      float streak = 0.5 + 0.5 * sin(a * 9.0 + sin(vP.z * 4.0 + time * 14.0) * 1.2);
      float edge = smoothstep(0.6, 1.1, vP.z) * smoothstep(2.5, 1.2, vP.z);
      gl_FragColor = vec4(mix(vec3(1.3, 0.12, 0.0), vec3(1.5, 0.75, 0.05), streak), edge * edge * (0.12 + streak * streak * 0.75));
    }`,
});

// --- The three karts. p: painted and shiny shapes, m: everything else ---
function beginner(p, m, paint, trim) {
  m.round(1.2, 0.16, 2.5, 0.08, DARK, 0, 0.34, 0); // floor
  p.round(1.12, 0.46, 1.3, 0.2, paint, 0, 0.6, 0.86, { front: 0.6, topX: 0.82, topZ: 0.9, rx: 0.1 }); // nose
  p.round(0.26, 0.06, 1.1, 0.03, trim, 0, 0.83, 0.82, { rx: 0.14, front: 0.7 }); // stripe
  p.round(1.5, 0.2, 0.3, 0.1, trim, 0, 0.4, 1.52); // front bumper
  for (const s of [-1, 1]) {
    p.round(0.4, 0.38, 1.16, 0.17, paint, 0.72 * s, 0.55, 0.02, { topX: 0.8 }); // side pods
    p.round(0.08, 0.1, 0.7, 0.04, trim, 0.92 * s, 0.58, 0.02);
    p.ball(0.12, ['#fff3b0', '#ffffff'], 0.3 * s, 0.6, 1.44, { sz: 0.6 }); // lamps
    m.add(new THREE.CylinderGeometry(0.12, 0.15, 0.56, 12), STEEL, 0.36 * s, 0.76, -1.44, -Math.PI / 2 + 0.35);
    m.add(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 12), DARK, 0.36 * s, 0.86, -1.71, -Math.PI / 2 + 0.35);
    m.add(new THREE.TorusGeometry(0.12, 0.028, 6, 14), '#ffffff', 0.36 * s, 0.86, -1.71, 0.35);
    p.round(0.2, 0.12, 0.06, 0.03, '#ff4a38', 0.5 * s, 0.52, -1.55); // rear lights
    m.add(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 6), STEEL, 0.62 * s, 0.42, -0.86, 0, 0, Math.PI / 2);
    m.add(new THREE.CylinderGeometry(0.045, 0.045, 0.5, 6), STEEL, 0.62 * s, 0.38, 0.88, 0, 0, Math.PI / 2);
  }
  p.round(1, 0.86, 0.24, 0.11, paint, 0, 0.98, -0.72, { topX: 0.78, rx: -0.16 }); // seat
  m.round(0.7, 0.56, 0.1, 0.05, '#34303f', 0, 1, -0.6, { topX: 0.8, rx: -0.16 });
  m.round(0.9, 0.4, 0.5, 0.1, STEEL, 0, 0.62, -1.12); // engine
  for (let i = 0; i < 4; i++) m.round(0.74, 0.045, 0.44, 0.02, '#5b6175', 0, 0.84 + i * 0.06, -1.1);
  p.round(1.32, 0.16, 0.18, 0.08, trim, 0, 0.42, -1.48); // rear bumper
  m.add(new THREE.TorusGeometry(0.24, 0.045, 8, 18), DARK, 0, 1.02, 0.4, -0.5);
  m.add(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 6), STEEL, 0, 0.88, 0.56, 0.95);
}

function pro(p, m, paint, trim) {
  m.round(1.3, 0.12, 2.9, 0.05, DARK, 0, 0.28, 0.05); // floor
  m.round(1.9, 0.07, 0.6, 0.03, DARK, 0, 0.24, 1.72); // splitter
  p.round(1.3, 0.42, 1.55, 0.18, paint, 0, 0.55, 0.98, { front: 0.62, topX: 0.74, topZ: 0.86, rx: 0.13 }); // nose
  for (const x of [-0.17, 0.17]) p.round(0.15, 0.05, 1.3, 0.02, trim, x, 0.79, 0.92, { rx: 0.18, front: 0.7 }); // two stripes
  m.round(0.62, 0.16, 0.1, 0.05, '#0f0e16', 0, 0.47, 1.72); // air intake
  for (const s of [-1, 1]) {
    p.round(0.46, 0.44, 1.5, 0.17, paint, 0.74 * s, 0.52, -0.08, { topX: 0.7, front: 0.8 }); // side pods
    p.round(0.04, 0.12, 1.1, 0.02, trim, 0.97 * s, 0.47, -0.08);
    m.round(0.3, 0.22, 0.12, 0.05, '#0f0e16', 0.74 * s, 0.55, 0.66);
    p.round(0.34, 0.09, 0.1, 0.04, ['#bfe9ff', '#ffffff'], 0.38 * s, 0.6, 1.66, { ry: 0.25 * s }); // slim lamps
    p.round(0.36, 0.07, 0.06, 0.03, '#ff3a2e', 0.5 * s, 0.6, -1.58);
    m.add(new THREE.CylinderGeometry(0.13, 0.15, 0.5, 14), STEEL, 0.17 * s, 0.5, -1.56, -Math.PI / 2 + 0.12); // twin exhaust in the middle
    m.add(new THREE.TorusGeometry(0.13, 0.03, 6, 16), '#ffffff', 0.17 * s, 0.53, -1.81);
    m.round(0.07, 0.62, 0.16, 0.03, DARK, 0.5 * s, 1.06, -1.42, { rx: -0.15 }); // wing posts
    p.round(0.06, 0.4, 0.62, 0.03, paint, 0.98 * s, 1.38, -1.52); // wing ends
    m.add(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 6), STEEL, 0.62 * s, 0.42, -0.9, 0, 0, Math.PI / 2);
    m.add(new THREE.CylinderGeometry(0.045, 0.045, 0.5, 6), STEEL, 0.62 * s, 0.38, 0.96, 0, 0, Math.PI / 2);
  }
  p.round(1.94, 0.08, 0.5, 0.035, paint, 0, 1.42, -1.52, { rx: 0.14 }); // rear wing
  p.round(1.94, 0.05, 0.16, 0.02, trim, 0, 1.53, -1.76, { rx: 0.5 });
  p.round(0.96, 0.8, 0.24, 0.11, paint, 0, 0.93, -0.72, { topX: 0.72, rx: -0.22 }); // seat
  p.round(1.12, 0.42, 0.86, 0.16, paint, 0, 0.62, -1.14, { topX: 0.7, topZ: 0.8 }); // engine cover
  for (let i = 0; i < 3; i++) m.round(0.6, 0.04, 0.1, 0.02, '#0f0e16', 0, 0.85 - i * 0.015, -0.98 - i * 0.17);
  m.add(new THREE.TorusGeometry(0.23, 0.05, 8, 18), DARK, 0, 0.98, 0.4, -0.6);
}

function formula(p, m, paint, trim) {
  m.round(1.5, 0.08, 3.1, 0.04, DARK, 0, 0.22, -0.25); // floor
  p.round(0.66, 0.38, 2.1, 0.15, paint, 0, 0.5, 1.5, { front: 0.42, topX: 0.7, rx: 0.07 }); // long nose
  p.round(0.17, 0.05, 1.9, 0.02, trim, 0, 0.7, 1.42, { rx: 0.09, front: 0.6 });
  p.round(0.94, 0.52, 1.5, 0.18, paint, 0, 0.55, 0.05, { topX: 0.76, front: 0.72 }); // cockpit
  p.round(0.6, 0.72, 1.7, 0.2, paint, 0, 0.72, -1.05, { topX: 0.34, topZ: 0.7 }); // engine cover
  p.round(0.36, 0.4, 0.5, 0.12, trim, 0, 1.24, -0.86, { topX: 0.7 }); // air box above the driver
  m.round(0.24, 0.2, 0.06, 0.03, '#0f0e16', 0, 1.27, -0.6);
  p.round(0.05, 0.42, 0.95, 0.02, paint, 0, 1.05, -1.4, { topZ: 0.6 }); // fin
  for (const s of [-1, 1]) {
    p.round(0.52, 0.42, 1.5, 0.17, paint, 0.62 * s, 0.48, -0.4, { topX: 0.72, front: 0.86 }); // side pods
    p.round(0.04, 0.1, 1.05, 0.02, trim, 0.87 * s, 0.44, -0.4);
    m.round(0.36, 0.25, 0.08, 0.04, '#0f0e16', 0.62 * s, 0.5, 0.35);
    p.round(0.05, 0.3, 0.56, 0.02, trim, 1.08 * s, 0.34, 2.42); // ends of the front wing
    p.round(0.05, 0.62, 0.66, 0.02, trim, 0.86 * s, 1.08, -1.98); // ends of the rear wing
    m.round(0.05, 0.6, 0.12, 0.02, DARK, 0.12 * s, 0.85, -1.9);
    for (const [y, z] of [[0.36, 1.2], [0.56, 1.36], [0.36, -1.12], [0.58, -1.3]]) m.add(new THREE.CylinderGeometry(0.03, 0.03, 0.85, 6), STEEL, 0.62 * s, y, z, 0, 0.16 * s, Math.PI / 2 - 0.12 * s); // suspension
    m.add(new THREE.CylinderGeometry(0.02, 0.02, 0.26, 6), DARK, 0.5 * s, 0.86, 0.42, 0, 0, -0.9 * s); // mirrors
    p.round(0.2, 0.1, 0.07, 0.03, trim, 0.62 * s, 0.94, 0.42);
  }
  for (const [y, z, d, rx] of [[0.24, 2.5, 0.34, 0.06], [0.33, 2.28, 0.24, 0.28]]) p.round(2.14, 0.05, d, 0.02, paint, 0, y, z, { rx }); // front wing
  for (const [y, z, d, rx] of [[1.2, -1.92, 0.4, 0.16], [1.35, -2.16, 0.24, 0.55]]) p.round(1.72, 0.06, d, 0.025, paint, 0, y, z, { rx }); // rear wing
  p.round(1.72, 0.05, 0.22, 0.02, trim, 0, 0.72, -2, { rx: 0.2 });
  m.add(new THREE.CylinderGeometry(0.11, 0.13, 0.4, 14), STEEL, 0, 0.62, -1.96, -Math.PI / 2 + 0.15);
  p.round(0.14, 0.2, 0.06, 0.03, '#ff3a2e', 0, 0.42, -2.02); // rain light
  // Halo: a hoop around the driver's head on one post
  m.add(new THREE.TorusGeometry(0.47, 0.045, 8, 24, Math.PI * 1.1).rotateZ(-Math.PI * 0.05).rotateX(Math.PI / 2 - 0.1).scale(1, 1, 1.25), '#2e3040', 0, 1.24, -0.22);
  m.add(new THREE.CylinderGeometry(0.035, 0.05, 0.5, 8), '#2e3040', 0, 1.02, 0.44, 0.35);
  m.round(0.36, 0.2, 0.05, 0.03, DARK, 0, 0.86, 0.3, { rx: -0.5 }); // steering wheel
}

// wheels: [x, y, z, radius, width] of the front and the rear pair; seat: [y, z] by which
// the driver is moved; front: how much further forward the ram sits.
const MODELS = [
  { build: beginner, wheels: [[0.87, 0.36, 0.88, 0.36, 0.36], [0.92, 0.45, -0.86, 0.45, 0.5]], seat: [0, 0], front: 0, long: 1, size: 1 },
  { build: pro, wheels: [[0.92, 0.39, 0.96, 0.39, 0.42], [0.98, 0.48, -0.9, 0.48, 0.6]], seat: [-0.08, 0], front: 0.2, long: 1.08, size: 1 },
  { build: formula, wheels: [[1.02, 0.44, 1.32, 0.44, 0.46], [1.03, 0.49, -1.24, 0.49, 0.64]], seat: [-0.42, 0.02], front: 0.85, long: 1.35, size: 0.92 },
];

export function createKartMesh(color, kart = 0) {
  const { hex } = COLORS[color];
  const paint = [mix(hex, '#101030', 0.35), mix(hex, '#ffffff', 0.08)];
  const trim = [mix(hex, '#ffffff', 0.5), '#ffffff'];
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const p = new Shapes(); // painted and shiny
  const m = new Shapes(); // everything else
  const { wheels: axles, seat, front, long, size: scale } = MODELS[kart];
  MODELS[kart].build(p, m, paint, trim);
  const dp = new Shapes(); const dm = new Shapes();
  driver(dm, dp, color, hex);
  p.merge(dp, ...seat); m.merge(dm, ...seat);
  body.add(p.mesh(glossy), m.mesh());

  const wheels = axles.map(([x, y, z, r, w]) => [-1, 1].map((s) => {
    const mesh = wheel(r, w);
    mesh.position.set(x * s, y, z);
    mesh.rotation.order = 'YXZ';
    mesh.userData = { x: x * s, y, side: s, grow: 0.98 / r };
    body.add(mesh);
    return mesh;
  }));

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 3.8).rotateX(-Math.PI / 2), contact);
  shadow.position.y = 0.06;
  root.add(shadow);
  const bubble = new THREE.Mesh(new THREE.SphereGeometry(1.95, 28, 20), bubbleMaterial);
  bubble.position.y = 0.95;
  root.add(bubble);

  // Frame between the body and the big wheels of the monster truck
  const s = new Shapes();
  const [front0, rear0] = axles.map((w) => w[2]);
  for (const x of [-1, 1]) for (const z of [rear0, front0]) {
    s.add(new THREE.CylinderGeometry(0.09, 0.09, 1.2, 8), ['#ffb01f', '#ffe27a'], 0.62 * x, -0.02, z, 0, 0, 0.55 * x);
    for (let i = 0; i < 4; i++) s.add(new THREE.TorusGeometry(0.17, 0.04, 6, 14).rotateX(Math.PI / 2), STEEL, 0.6 * x, -0.2 + i * 0.13, z);
  }
  for (const z of [rear0, front0]) s.add(new THREE.CylinderGeometry(0.13, 0.13, 2.5, 10), STEEL, 0, -0.28, z, 0, 0, Math.PI / 2);
  s.add(new THREE.CylinderGeometry(0.07, 0.07, 1.5, 8), STEEL, 0, 1.52, -1.02, 0, 0, Math.PI / 2); // lamp bar
  for (const x of [-0.6, -0.2, 0.2, 0.6]) s.ball(0.15, ['#fff0a0', '#ffffff'], x, 1.66, -1.02, { detail: 10 });
  const frame = s.mesh(glossy);
  body.add(frame);
  let ride = null; let ram = null; // built when first needed

  let lean = 0; let slide = 0; let roll = 0; let big = 0; let fly = 0; let tilt = 0; let flat = 0; let horns = 0;
  root.rotation.order = body.rotation.order = 'YXZ';
  return {
    root,
    update(k, pose, dt, time) {
      root.position.set(pose.x, pose.y, pose.z);
      const along = k.slope * (Math.sin(pose.h) * k.tx + Math.cos(pose.h) * k.tz);
      const pitch = k.air > 0 ? Math.max(-0.35, Math.min(0.35, k.climb / 32)) : k.lift > 0.05 && k.climb > 0 ? 0.216 : 0;
      tilt += (pitch - tilt) * (1 - Math.exp(-dt * (k.air > 0 ? 6 : 18)));
      root.rotation.set(-Math.atan(along) - tilt, pose.h, 0);
      shadow.position.y = 0.06 - k.lift; shadow.visible = k.lift < 0.1 || k.air > 0;
      const ease = 1 - Math.exp(-dt * 10);
      slide += (k.drift * -0.42 - slide) * ease;
      lean += (k.steer * 0.1 * Math.min(1, Math.abs(k.speed) / 20) - lean) * ease;
      const spun = k.spin > 0 ? (1 - (k.spin / 1.2) ** 2) * Math.PI * 4 : 0;
      const shake = Math.sin(time * 50 + k.color) * 0.012 + (k.offroad ? Math.sin(time * 34) * 0.05 * Math.min(1, Math.abs(k.speed) / 8) : 0);
      const hop = k.hop > 0 ? Math.sin((k.hop / HOP_TIME) * Math.PI) * 0.55 : 0;
      const near = (now, goal, speed) => now + (goal - now) * (1 - Math.exp(-dt * speed));
      big = near(big, k.monster > 0 ? 1 : 0, 9); fly = near(fly, k.ride > 0 ? 1 : 0, 10); flat = near(flat, k.flat > 0 ? 1 : 0, 16);
      horns = near(horns, k.ram > 0 && (k.ram > 1.5 || Math.floor(time * 8) % 2 === 0) ? 1 : 0, 18);
      if (k.ride > 0 && !ride) { ride = bigRocket(); body.add(ride.g); }
      if (k.ram > 0 && !ram) { ram = ramGear(); ram.position.z = front; body.add(ram); }
      if (ride) {
        ride.g.visible = fly > 0.02;
        ride.g.scale.setScalar(Math.max(0.01, fly)); ride.g.position.y = -0.36;
        ride.fire.forEach((f, i) => f.scale.set(1, 1, 0.8 + 0.35 * Math.sin(time * (47 + i * 13)) * Math.sin(time * 31)));
      }
      if (ram) { ram.visible = horns > 0.02; ram.scale.setScalar(Math.max(0.01, horns)); waveMaterial.uniforms.time.value = time; }
      frame.visible = big > 0.1;
      root.scale.setScalar((1 + big * 0.22) * scale);
      body.scale.set(1 + flat * 0.3, 1 - flat * 0.78, 1 + flat * 0.2);
      shadow.scale.set(1 + big * 0.5, 1, (1 + big * 0.15 + fly * 0.4) * long);
      body.position.y = big * 1.08 + fly * (1.25 + Math.sin(time * 6) * 0.1) + shake + hop + (k.spin > 0 ? Math.sin((k.spin / 1.2) * Math.PI) * 0.5 : 0);
      body.rotation.set((k.boost > 0 ? -0.07 : 0) - fly * 0.05, slide + spun, lean * (1 + fly * 2.5));
      roll += ((k.burnout ? 42 : k.speed) * dt) / 0.4;
      for (const w of wheels[0]) w.rotation.set(roll, -k.steer * 0.45, 0);
      for (const w of wheels[1]) w.rotation.x = roll;
      for (const w of [...wheels[0], ...wheels[1]]) {
        const { x, y, side, grow } = w.userData; const size = 1 + (grow - 1) * big;
        w.visible = fly < 0.5;
        w.scale.setScalar(size);
        w.position.x = x + side * 0.42 * big;
        w.position.y = y * size - 1.08 * big;
      }
      bubble.visible = k.shield > 0 && (k.shield > 1.5 || Math.floor(time * 10) % 2 === 0);
      bubbleMaterial.uniforms.time.value = time;
    },
    dispose() {
      root.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    },
  };
}
