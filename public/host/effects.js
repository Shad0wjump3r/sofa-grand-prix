import * as THREE from '/vendor/three/three.module.js';
import { TURBO } from '/game/kart.js';

const MAX = 700;

// Soft round dots for sparks, dust, flames and confetti, always facing the viewer.
const dots = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  vertexShader: `
    varying vec2 vUv; varying vec3 vColor;
    void main() {
      vUv = uv * 2.0 - 1.0; vColor = instanceColor;
      vec4 p = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0);
      p.xy += position.xy * instanceMatrix[0][0] * 1.5;
      gl_Position = projectionMatrix * p;
    }`,
  fragmentShader: `
    varying vec2 vUv; varying vec3 vColor;
    void main() {
      float d = length(vUv);
      if (d > 1.0) discard;
      gl_FragColor = vec4(mix(vColor, vec3(1.0), smoothstep(0.55, 0.0, d) * 0.45), smoothstep(1.0, 0.45, d) * 0.9);
    }`,
});
// dust: colours beside the road; spray: those of each kind of spot on the road
export function createEffects(scene, dust = ['#ffffff'], spray = {}) {
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), dots(), MAX);
  mesh.frustumCulled = false;
  mesh.setColorAt(0, new THREE.Color());
  scene.add(mesh);
  const parts = [];
  const m = new THREE.Matrix4();
  const c = new THREE.Color();
  const rand = (a) => (Math.random() - 0.5) * 2 * a;

  function emit(x, y, z, { n = 1, colors, size = 0.3, spread = 1, up = 2, life = 0.5, gravity = 9, vx = 0, vz = 0, grow = 0 }) {
    for (let i = 0; i < n; i++) {
      if (parts.length >= MAX) parts.shift();
      parts.push({
        x: x + rand(0.15), y, z: z + rand(0.15), vx: vx + rand(spread), vy: up * (0.5 + Math.random()), vz: vz + rand(spread),
        life: life * (0.6 + Math.random() * 0.6), age: 0, size, gravity, grow, color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
  }

  // A point given relative to the kart: right, up, forward.
  const local = (p, r, u, f) => [p.x - Math.cos(p.h) * r + Math.sin(p.h) * f, p.y + u, p.z + Math.sin(p.h) * r + Math.cos(p.h) * f];

  return {
    burst: emit,
    clear() { parts.length = 0; },
    // Thick tyre smoke from both rear wheels
    smoke(pose, dt, size = 1) {
      for (const s of [-1, 1]) if (Math.random() < 75 * dt) emit(...local(pose, 0.95 * s, 0.25, -1), { colors: ['#ffffff', '#e4e4ec', '#cfcfda'], size: 0.7 * size, spread: 1.7, up: 1.1, life: 1.15, gravity: -1.1, grow: 1.5 });
    },
    kart(k, pose, dt) {
      const chance = (perSecond) => Math.random() < perSecond * dt;
      const back = { vx: -k.vx * 0.05, vz: -k.vz * 0.05 };
      if (k.burnout) { this.smoke(pose, dt * 0.6, 0.6); return; }
      if (k.landed) emit(pose.x, pose.y + 0.2, pose.z, { n: 18, colors: ['#ffffff', ...dust], size: 0.45, spread: 6, up: 2.5, life: 0.5 });
      if (k.air > 0) { if (chance(26)) emit(...local(pose, rand(0.8), 0.3, -1), { colors: ['#ffffff', '#bfe6ff'], size: 0.22, spread: 0.3, up: 0.2, life: 0.6, gravity: 0 }); if (k.boost <= 0 && k.ride <= 0) return; }
      const ground = spray[k.zone];
      if (ground && k.speed > 5) for (const s of [-1, 1]) if (chance(k.zone === 'ice' ? 14 : 38)) emit(...local(pose, 0.9 * s, 0.2, -1), { colors: ground, size: k.zone === 'ice' ? 0.2 : 0.36, spread: 1.8, up: 3.6, life: 0.5, ...back });
      if (k.drift && k.hop <= 0) {
        const colors = k.charge > TURBO[1] ? ['#ff9a2e', '#ffd83a', '#ff5a1f'] : k.charge > TURBO[0] ? ['#5fc4ff', '#ffffff', '#2f7bff'] : ['#e8e4dc', '#cfcabf'];
        const hot = k.charge > TURBO[0];
        for (const s of [-1, 1]) if (chance(hot ? 60 : 24)) emit(...local(pose, 0.9 * s, 0.2, -1), { colors, size: hot ? 0.24 : 0.4, spread: hot ? 3 : 1, up: hot ? 4 : 1, life: hot ? 0.3 : 0.45, gravity: hot ? 12 : -1, ...back });
      }
      if (k.ride > 0) {
        if (chance(90)) emit(...local(pose, rand(0.3), 0.9, -3.4), { colors: ['#ffd83a', '#ff8a1f', '#e8352b', '#ffffff'], size: 0.75, spread: 1.2, up: 0.8, life: 0.4, gravity: 0, vx: k.vx * 0.3, vz: k.vz * 0.3 });
        if (chance(40)) emit(...local(pose, rand(0.4), 0.9, -4), { colors: ['#ffffff', '#d8d8e4'], size: 0.8, spread: 1, up: 1, life: 0.9, gravity: -1, grow: 1.2 });
        return;
      }
      if (k.ram > 0 && chance(45)) emit(...local(pose, rand(1.3), 0.4 + Math.random(), 1.6), { colors: ['#ff5a1f', '#ffd83a', '#ff2f1a'], size: 0.26, spread: 1.5, up: 1.5, life: 0.35, gravity: 0, vx: k.vx * 0.4, vz: k.vz * 0.4 });
      if (k.monster > 0 && k.speed > 5) for (const s of [-1, 1]) if (chance(26)) emit(...local(pose, 1.5 * s, 0.25, -1.4), { colors: dust, size: 0.55, spread: 1.4, up: 3, life: 0.5, ...back });
      if (k.boost > 0) for (const s of [-1, 1]) if (chance(70)) emit(...local(pose, 0.36 * s, 0.8, -1.7), { colors: ['#ffd83a', '#ff8a1f', '#e8352b', '#ffffff'], size: 0.36, spread: 0.8, up: 0.6, life: 0.24, gravity: 0, vx: k.vx * 0.5, vz: k.vz * 0.5 });
      if (k.offroad && Math.abs(k.speed) > 6 && chance(40)) emit(...local(pose, rand(0.9), 0.2, -1), { colors: dust, size: 0.3, spread: 1.6, up: 4, life: 0.45, ...back });
      if (k.speed > 1 && k.speed < 20 && !k.offroad && chance(9)) emit(...local(pose, 0.36, 0.9, -1.8), { colors: ['#e6e6ee', '#cfcfda'], size: 0.25, spread: 0.4, up: 0.8, life: 0.5, gravity: -1, grow: 0.6 });
    },
    rocket(o, dt) {
      if (Math.random() < 90 * dt) emit(o.x - Math.sin(o.h), o.y + 0.8, o.z - Math.cos(o.h), { colors: ['#ffffff', '#d8d8e4', '#ffb14a'], size: 0.4, spread: 0.5, up: 0.4, life: 0.5, gravity: -1, grow: 0.8 });
    },
    update(dt) {
      let n = 0;
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.age += dt;
        if (p.age >= p.life) { parts.splice(i, 1); continue; }
        p.vy -= p.gravity * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      }
      for (const p of parts) {
        const s = p.size * (1 + p.grow * p.age * 2) * (1 - p.age / p.life);
        m.makeScale(s, s, s).setPosition(p.x, p.y, p.z);
        mesh.setMatrixAt(n, m);
        mesh.setColorAt(n++, c.set(p.color));
      }
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    },
  };
}
