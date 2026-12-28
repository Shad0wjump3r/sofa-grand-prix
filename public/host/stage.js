import * as THREE from '/vendor/three/three.module.js';
import { createWorld } from './world.js';
import { createKartMesh } from './kartMesh.js';
import { createEffects } from './effects.js';
import { createCeremony } from './ceremony.js';
import { viewLayout } from './layout.js';
import { sprayOf } from './puddles.js';

// Lines of the picture: like the high resolution mode of a late-90s console. The HUD
// is laid out for a grid of about HUD_LINES and drawn at the full resolution.
export const LINES = 480;
const HUD_LINES = 240;

const lerpAngle = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

// 18-bit colour with a fine dither pattern, applied to the finished picture.
function createPost() {
  const material = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { map: { value: null } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D map; varying vec2 vUv;
      float bayer(vec2 p) {
        vec2 a = mod(floor(p), 2.0); vec2 b = mod(floor(p / 2.0), 2.0);
        float lo = a.x * 2.0 + a.y * 3.0 - 4.0 * a.x * a.y;
        float hi = b.x * 2.0 + b.y * 3.0 - 4.0 * b.x * b.y;
        return (lo * 4.0 + hi + 0.5) / 16.0;
      }
      void main() {
        vec3 c = clamp(texture2D(map, vUv).rgb, 0.0, 1.0);
        c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
        c = floor(c * 63.0 + bayer(gl_FragCoord.xy)) / 63.0;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const scene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  scene.add(quad);
  return { scene, material, camera: new THREE.Camera() };
}

export function createStage(screen, hud) {
  const renderer = new THREE.WebGLRenderer({ canvas: screen, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  const post = createPost();
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  target.scissorTest = true;
  const worlds = new Map(); // track -> { world, effects }, kept once built
  let world; let effects;
  const cameras = Array.from({ length: 4 }, () => ({ cam: new THREE.PerspectiveCamera(60, 1, 0.3, 1300), h: 0, y: 0, fov: 60, away: 1, fresh: true }));
  let karts = new Map();

  function resize() {
    // A whole number of screen pixels per picture pixel keeps all pixels the same size.
    const dpr = devicePixelRatio;
    const scale = Math.max(1, Math.floor((innerHeight * dpr) / LINES));
    const w = Math.ceil((innerWidth * dpr) / scale); const h = Math.ceil((innerHeight * dpr) / scale);
    renderer.setSize(w, h, false);
    target.setSize(w, h);
    hud.width = w; hud.height = h;
    hud.dataset.unit = Math.max(1, Math.round(h / HUD_LINES));
    for (const c of [screen, hud]) {
      c.style.width = `${(w * scale) / dpr}px`;
      c.style.height = `${(h * scale) / dpr}px`;
    }
  }
  addEventListener('resize', resize);
  resize();

  function follow(v, pose, k, rect, dt) {
    const { cam } = v;
    if (k.burnout) pose = { ...pose, h: Math.atan2(k.tx, k.tz) + 0.5 }; // the view stays while the kart spins
    if (v.fresh) { v.h = pose.h; v.y = pose.y; v.fresh = false; }
    v.h = lerpAngle(v.h, pose.h, 1 - Math.exp(-dt * 6.5));
    v.y += (pose.y - v.y) * (1 - Math.exp(-dt * 9));
    const aspect = rect.w / rect.h;
    const wide = aspect < 1.1 ? 76 : 60;
    v.fov += (wide + (k.ride > 0 ? 17 : k.boost > 0 ? 11 : 0) - v.fov) * (1 - Math.exp(-dt * 6));
    cam.fov = v.fov; cam.aspect = aspect; cam.updateProjectionMatrix();
    const fx = Math.sin(v.h); const fz = Math.cos(v.h);
    v.away += ((k.monster > 0 ? 1.45 : k.ride > 0 ? 1.3 : 1) - v.away) * (1 - Math.exp(-dt * 5));
    cam.position.set(pose.x - fx * 6.4 * v.away, v.y + 3.3 * v.away, pose.z - fz * 6.4 * v.away);
    cam.lookAt(pose.x + fx * 5, v.y + 1.15, pose.z + fz * 5);
  }

  const worldOf = (track) => {
    if (!worlds.has(track)) {
      const w = createWorld(track);
      worlds.set(track, { world: w, effects: createEffects(w.scene, w.theme.dust, sprayOf(w.theme)) });
    }
    return worlds.get(track);
  };
  function show(scene, camera) {
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
  }
  function present() {
    renderer.setRenderTarget(null);
    post.material.uniforms.map.value = target.texture;
    renderer.render(post.scene, post.camera);
  }
  let ceremony = null;

  return {
    // Builds a track's world ahead of time, so choosing it later does not stall.
    prepare(track) {
      const { world: w } = worldOf(track);
      renderer.compile(w.scene, cameras[0].cam);
    },
    // Gives up all worlds but these and the one on screen.
    keep(tracks) {
      for (const [track, { world: w }] of worlds) {
        if (w === world || tracks.includes(track)) continue;
        worlds.delete(track);
        w.dispose();
      }
    },
    startCeremony(ranking, time) {
      ceremony ??= createCeremony();
      ceremony.load(ranking, time);
    },
    renderCeremony(dt, time, say) {
      ceremony.update(dt, time, target.width / target.height, say);
      target.viewport.set(0, 0, target.width, target.height);
      target.scissor.copy(target.viewport);
      show(ceremony.scene, ceremony.camera);
      present();
    },
    get effects() { return effects; },
    get dust() { return world.theme.dust; },
    info: renderer.info.render,
    // Prepares karts and cameras for a new race.
    load(race) {
      if (world) for (const m of karts.values()) { world.scene.remove(m.root); m.dispose(); }
      ({ world, effects } = worldOf(race.track));
      effects.clear();
      karts = new Map(race.karts.map((k) => [k, createKartMesh(k.color, k.kart)]));
      for (const m of karts.values()) world.scene.add(m.root);
      for (const v of cameras) { v.fresh = true; v.focus = null; }
    },
    // watched: karts with a view of their own; empty for the lobby's moving camera.
    render(race, watched, alpha, dt, time, moving) {
      world.update(race, time);
      const poses = new Map();
      for (const [k, m] of karts) {
        const p = k.prev;
        const mix = (a, b) => a + (b - a) * alpha;
        const pose = { x: mix(p.x, k.x), y: mix(p.y, k.y), z: mix(p.z, k.z), h: lerpAngle(p.h, k.h, alpha) };
        poses.set(k, pose);
        m.update(k, pose, dt, time);
        if (moving) effects.kart(k, pose, dt);
      }
      if (moving) for (const r of race.rockets) effects.rocket(r, dt);
      effects.update(dt);
      // Once for all views; three would work out every object's place again for each of them
      world.scene.matrixWorldAutoUpdate = false; world.scene.updateMatrixWorld();

      const W = target.width; const H = target.height;
      const views = (watched.length ? viewLayout(watched.length) : viewLayout(1)).map((r, i) => {
        const x = Math.round(r.x * W); const y = Math.round(r.y * H);
        const rect = { x, y, w: Math.round((r.x + r.w) * W) - x, h: Math.round((r.y + r.h) * H) - y };
        const v = cameras[i];
        if (watched.length) follow(v, poses.get(watched[i]), watched[i], rect, dt);
        else {
          const k = race.standings()[1] ?? race.karts[0];
          const p = poses.get(k); const a = time * 0.16;
          v.cam.fov = 55; v.cam.aspect = rect.w / rect.h; v.cam.updateProjectionMatrix();
          v.focus ??= new THREE.Vector3(p.x, p.y, p.z);
          v.focus.lerp(new THREE.Vector3(p.x, p.y, p.z), 1 - Math.exp(-dt * 3));
          v.cam.position.set(v.focus.x + Math.sin(a) * 15, v.focus.y + 6, v.focus.z + Math.cos(a) * 15);
          v.cam.lookAt(v.focus.x, v.focus.y + 1, v.focus.z);
          v.fresh = true;
        }
        const eye = watched.length ? poses.get(watched[i]) : v.focus;
        world.focus(v.cam, eye.x + Math.sin(v.h) * 22 * !!watched.length, eye.y, eye.z + Math.cos(v.h) * 22 * !!watched.length, watched[i]);
        target.viewport.set(x, H - y - rect.h, rect.w, rect.h);
        target.scissor.copy(target.viewport);
        show(world.scene, v.cam);
        return { kart: watched[i], rect };
      });
      present();
      return watched.length ? views : [];
    },
  };
}
