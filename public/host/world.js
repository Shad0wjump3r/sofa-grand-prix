import * as THREE from '/vendor/three/three.module.js';
import { Shapes, glossy, matte, texture } from './shapes.js';
import { separateMaterials } from './variants.js';
import { billboard, grandstand, random, scatterByArea } from './scenery.js';
import { addFeatures } from './features.js';
import { addMachines } from './machines/index.js';
import { fenceTexture, smooth, stripes } from './textures.js';
import { THEMES } from './themes/index.js';

// A strip that follows the track. edges: [lateral, height] on both sides.
function ribbon(track, [l0, y0], [l1, y1], material, metresPerTile) {
  const n = track.samples.length;
  const tiles = Math.round(track.length / metresPerTile);
  const pos = []; const uv = []; const index = [];
  for (let i = 0; i <= n; i++) {
    const p = track.samples[i % n];
    for (const [l, y, u] of [[l0, y0, 0], [l1, y1, 1]]) {
      pos.push(p.x - p.tz * l, p.y + y, p.z + p.tx * l);
      uv.push(u, (i / n) * tiles);
    }
    if (i < n) { const a = i * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, material);
  m.receiveShadow = true;
  return m;
}

function terrain(track, ground) {
  const SIZE = 1420; const CELLS = 240;
  const xs = track.samples.map((s) => s.x); const zs = track.samples.map((s) => s.z);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2; const cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const coarse = track.samples.filter((_, i) => i % 12 === 0);
  const height = (x, z) => {
    // Nearest coarse sample first: far quicker than looking at all of them
    let hint = 0; let best = Infinity;
    for (let i = 0; i < coarse.length; i++) { const q = (coarse[i].x - x) ** 2 + (coarse[i].z - z) ** 2; if (q < best) { best = q; hint = i * 12; } }
    const near = track.project(x, z, hint);
    const d = Math.hypot(x - track.samples[near.i].x, z - track.samples[near.i].z);
    let sum = 0; let weight = 0;
    for (const p of coarse) {
      const w = 1 / (((p.x - x) ** 2 + (p.z - z) ** 2) ** 1.5 + 1);
      sum += p.y * w; weight += w;
    }
    const base = near.y + (sum / weight - near.y) * smooth(track.wall + 6, track.wall + 36, d);
    const y = base + ground.hills(x, z) * smooth(track.wall + 14, track.wall + 110, d) - (d < track.wall + 5 ? 0.55 : 0.05);
    return { d, y: ground.shape ? ground.shape(x, z, y, d, track) : y };
  };
  const g = new THREE.PlaneGeometry(SIZE, SIZE, CELLS, CELLS).rotateX(-Math.PI / 2).translate(cx, 0, cz);
  const p = g.attributes.position; const col = []; const uv = g.attributes.uv;
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i); const z = p.getZ(i);
    const { y, d } = height(x, z);
    p.setY(i, y);
    ground.color(c, x, z, y, d);
    col.push(c.r, c.g, c.b);
    uv.setXY(i, x / 11, z / 11);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, map: ground.map() }));
  mesh.receiveShadow = true;
  return { mesh, height, cx, cz };
}

function startLine(track) {
  const g = new THREE.Group();
  const p = track.at(0, 0);
  g.position.set(p.x, p.y, p.z);
  g.rotation.y = p.h;
  const line = new THREE.Mesh(
    new THREE.PlaneGeometry(track.half * 2 - 1.4, 3).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({
      polygonOffset: true, polygonOffsetFactor: -1,
      map: texture(384, 64, (c) => {
        for (let x = 0; x < 24; x++) for (let y = 0; y < 4; y++) { c.fillStyle = (x + y) % 2 ? '#24222e' : '#fbfbf6'; c.fillRect(x * 16, y * 16, 16, 16); }
      }),
    }),
  );
  line.position.y = 0.09;
  line.receiveShadow = true;
  g.add(line);
  const posts = new Shapes();
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) posts.round(1.05, 1.5, 1.05, 0.12, i % 2 ? '#ffffff' : ['#c42a1e', '#f0513f'], (track.wall + 1.2) * s, 0.75 + i * 1.5, 0);
    posts.ball(0.8, '#ffd83a', (track.wall + 1.2) * s, 9.6, 0);
  }
  g.add(posts.mesh(glossy));
  const sign = texture(1024, 128, (c, w, h) => {
    const s = c.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#3568e0'); s.addColorStop(1, '#16307f');
    c.fillStyle = s; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) for (const [y, o] of [[0, 0], [8, 1], [h - 16, 0], [h - 8, 1]]) { c.fillStyle = (x / 16 + o) % 2 ? '#141022' : '#ffffff'; c.fillRect(x, y, 16, 8); }
    c.font = 'italic 900 76px "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 14; c.lineJoin = 'round'; c.strokeStyle = '#141022'; c.strokeText('SOFA GRAND PRIX', w / 2, h / 2 + 3, w - 60);
    const t = c.createLinearGradient(0, 30, 0, 100); t.addColorStop(0, '#fff6a8'); t.addColorStop(1, '#ffb01f');
    c.fillStyle = t; c.fillText('SOFA GRAND PRIX', w / 2, h / 2 + 3, w - 60);
  }, { repeat: false });
  const banner = new THREE.Mesh(new THREE.BoxGeometry(track.wall * 2 + 3.4, 3.4, 0.7), [0, 0, 0, 0, 1, 1].map((k) => (
    new THREE.MeshLambertMaterial(k ? { map: sign, emissive: '#ffffff', emissiveMap: sign, emissiveIntensity: 0.25 } : { color: '#1f3fa8' }))));
  banner.position.y = 8.4;
  banner.castShadow = true;
  g.add(banner);
  return g;
}

export function createWorld(track) {
  const theme = THEMES[track.theme];
  const { light } = theme;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(theme.haze, ...theme.fog);
  const soft = new THREE.HemisphereLight(light.sky, light.ground, light.soft);
  scene.add(soft);
  const SUN = new THREE.Vector3(...light.from).normalize();
  const sun = new THREE.DirectionalLight(light.sun, light.strong);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 10, far: 330 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.06;
  scene.add(sun, sun.target);

  const { dome, sun: glow } = theme.sky();
  glow?.position.copy(SUN).multiplyScalar(800);
  scene.add(dome);

  const { half, wall } = track;
  let land;
  if (theme.ground) {
    land = terrain(track, theme.ground);
    scene.add(land.mesh);
  } else {
    // Out in space things stand level with the road next to them.
    land = { cx: 0, cz: 0, height: (x, z) => { const p = track.project(x, z); return { y: p.y, d: Math.abs(p.lateral) }; } };
  }

  // glow: how much the road and its borders shine by themselves
  const map = (t, more) => new THREE.MeshLambertMaterial({ map: t, ...(theme.glow ? { emissive: '#ffffff', emissiveMap: t, emissiveIntensity: theme.glow } : {}), ...more });
  const kerbs = map(theme.kerb());
  const verge = map(theme.verge(), theme.ground ? {} : { side: THREE.DoubleSide });
  const both = map(fenceTexture(theme.walls), { side: THREE.DoubleSide });
  const top = map(stripes(theme.walls), { side: THREE.DoubleSide });
  scene.add(
    ribbon(track, [-half, 0.04], [half, 0.04], map(theme.road(), theme.ground ? {} : { side: THREE.DoubleSide }), 16),
    ribbon(track, [-half - 0.65, 0.16], [-half + 0.05, 0.05], kerbs, 5), ribbon(track, [-half - 1.3, 0.05], [-half - 0.65, 0.16], kerbs, 5),
    ribbon(track, [half - 0.05, 0.05], [half + 0.65, 0.16], kerbs, 5), ribbon(track, [half + 0.65, 0.16], [half + 1.3, 0.05], kerbs, 5),
    ribbon(track, [-wall - (theme.ground ? 1.8 : 0.5), 0], [-half - 1.1, 0.03], verge, 16),
    ribbon(track, [half + 1.1, 0.03], [wall + (theme.ground ? 1.8 : 0.5), 0], verge, 16),
  );
  for (const s of [-1, 1]) {
    const faces = [ribbon(track, [s * wall, -0.4], [s * wall, 1.2], both, 20), ribbon(track, [s * (wall + 0.55), -0.4], [s * (wall + 0.55), 1.2], both, 20)];
    faces[1].castShadow = true;
    scene.add(...faces, ribbon(track, [s * wall + (s < 0 ? -0.55 : 0), 1.2], [s * wall + (s < 0 ? 0 : 0.55), 1.2], top, 20));
  }
  scene.add(startLine(track));

  // --- Things standing around. `taken` keeps them apart. ---
  const r = random(42);
  const taken = [];
  const free = (x, z, gap) => taken.every((t) => (t[0] - x) ** 2 + (t[1] - z) ** 2 > (gap + t[2]) ** 2);
  const beside = (s, lateral, gap, thing, turn) => {
    const q = track.at(s, lateral);
    thing.position.set(q.x, land.height(q.x, q.z).y, q.z);
    thing.rotation.y = turn(q.h);
    scene.add(thing);
    taken.push([q.x, q.z, gap]);
  };
  const stand = grandstand(46);
  beside(8, wall + 7, 25, stand.g, (h) => h + Math.PI / 2);
  const stand2 = grandstand(30);
  beside(-22, -wall - 7, 17, stand2.g, (h) => h - Math.PI / 2);
  // Grandstands stand level with the road, not with the grass behind it
  stand.g.position.y = track.at(8).y; stand2.g.position.y = track.at(-22).y;

  for (let i = 0; i < 15; i++) {
    const s = 95 + i * (track.length / 15.4);
    if (Math.abs(track.at(s).curve) > 0.014) continue;
    const side = i % 2 ? 1 : -1;
    const [text, back, front] = theme.ads[i % theme.ads.length];
    const board = billboard(text, back, front);
    beside(s, side * (wall + 5), 7, board, (h) => h + Math.PI + side * 0.55);
    board.position.y = Math.max(board.position.y, track.at(s).y - 1.5);
  }

  // Arrow boards and tyre stacks on the outside of tight bends
  const arrow = (dir) => new THREE.MeshLambertMaterial({
    side: THREE.DoubleSide, emissive: '#332200',
    map: texture(256, 128, (g) => {
      g.fillStyle = '#ffd83a'; g.fillRect(0, 0, 256, 128);
      g.strokeStyle = '#141022'; g.lineWidth = 8; g.strokeRect(4, 4, 248, 120);
      g.strokeStyle = '#d2241c'; g.lineWidth = 26; g.lineJoin = 'miter';
      for (const x of [68, 128, 188]) { g.beginPath(); g.moveTo(x - dir * 16, 24); g.lineTo(x + dir * 20, 64); g.lineTo(x - dir * 16, 104); g.stroke(); }
    }, { repeat: false }),
  });
  const boards = { 1: arrow(1), '-1': arrow(-1) };
  const tyre = new Shapes();
  for (let i = 0; i < 3; i++) tyre.add(new THREE.TorusGeometry(0.5, 0.24, 8, 14).rotateX(Math.PI / 2), '#ffffff', 0, 0.24 + i * 0.44, 0);
  const tyres = [];
  let last = -99;
  for (const p of track.samples) {
    if (Math.abs(p.curve) < 0.017) continue;
    const dir = Math.sign(p.curve);
    const t = track.at(p.s, -dir * (wall - 0.55));
    tyres.push({ x: t.x, y: t.y, z: t.z, size: 0.9, tint: new THREE.Color(Math.floor(p.s / 6) % 3 ? '#2c2a36' : Math.floor(p.s / 6) % 2 ? '#e5382b' : '#f4f4f0') });
    if (Math.abs(p.curve) < 0.019 || p.s - last < 17) continue;
    last = p.s;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), boards[dir]);
    m.castShadow = true;
    const q = track.at(p.s, -dir * (wall + 1.6));
    m.position.set(q.x, q.y + 2.8, q.z);
    m.rotation.y = q.h + Math.PI + dir * 0.7;
    scene.add(m);
  }
  scene.add(scatterByArea(tyre.geometry(), matte, tyres));

  const features = addFeatures(scene, track, theme);
  const machines = addMachines(scene, track, track.theme);
  // Nothing grows where a train crosses
  for (const m of track.machines) if (m.train) for (const side of [-1, 1]) { const q = track.at(m.s, side * (m.range + 4)); taken.push([q.x, q.z, 11]); }
  const animate = theme.decorate({ scene, track, land, r, taken, free, beside });

  // --- Item boxes, rockets, oil ---
  const boxTexture = texture(128, 128, (g) => {
    const s = g.createLinearGradient(0, 0, 128, 128);
    ['#ff4f5e', '#ffb03a', '#ffe94a', '#54e27a', '#3fa4ff', '#b65cff'].forEach((c, i) => s.addColorStop(i / 5, c));
    g.fillStyle = s; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = '#ffffff'; g.lineWidth = 9; g.strokeRect(5, 5, 118, 118);
    g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.moveTo(10, 78); g.lineTo(78, 10); g.lineTo(108, 10); g.lineTo(10, 108); g.fill();
    g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = 'rgba(30,20,70,.65)'; g.fillStyle = '#ffffff';
    for (const [y, h] of [[28, 48], [86, 15]]) { g.beginPath(); g.roundRect(56, y, 16, h, 6); g.stroke(); g.fill(); }
  }, { repeat: false });
  const boxMaterial = new THREE.MeshPhongMaterial({ map: boxTexture, transparent: true, opacity: 0.84, emissive: '#ffffff', emissiveMap: boxTexture, emissiveIntensity: 0.3, specular: '#ffffff', shininess: 60 });
  const boxGeometry = new THREE.BoxGeometry(1.9, 1.9, 1.9);
  const boxes = track.boxes.map((b) => {
    const m = new THREE.Mesh(boxGeometry, boxMaterial);
    const p = track.at(b.s, b.lateral);
    m.position.set(p.x, p.y + 1.4, p.z);
    m.userData.y = m.position.y;
    m.castShadow = true;
    scene.add(m);
    return m;
  });

  const rocketShape = new Shapes();
  rocketShape.add(new THREE.CapsuleGeometry(0.4, 1.1, 6, 14), '#ffffff', 0, 0.85, 0, Math.PI / 2);
  rocketShape.add(new THREE.SphereGeometry(0.43, 14, 8, 0, Math.PI * 2, 0, 1.3).scale(1, 1.6, 1), ['#b81f18', '#ff5a44'], 0, 0.85, 0.52, Math.PI / 2);
  rocketShape.add(new THREE.CylinderGeometry(0.415, 0.415, 0.16, 14), '#2b6fe0', 0, 0.85, 0.1, Math.PI / 2);
  for (const s of [-1, 1]) { rocketShape.ball(0.12, '#ffffff', 0.2 * s, 1.12, 0.62, { detail: 8 }); rocketShape.ball(0.065, '#141022', 0.2 * s, 1.16, 0.71, { detail: 8 }); }
  for (let i = 0; i < 3; i++) rocketShape.round(0.1, 0.62, 0.55, 0.05, '#e5382b', Math.sin(i * 2.09) * 0.55, 0.85 + Math.cos(i * 2.09) * 0.55, -0.68, { rz: -i * 2.09, topZ: 0.5 });
  const rocketGeometry = rocketShape.geometry();
  const oilMaterial = new THREE.MeshPhongMaterial({
    transparent: true, specular: '#c9a8ff', shininess: 70, polygonOffset: true, polygonOffsetFactor: -3,
    map: texture(128, 128, (g) => {
      const f = g.createRadialGradient(56, 52, 4, 64, 64, 60); f.addColorStop(0, '#5a3a90'); f.addColorStop(0.5, '#2b1745'); f.addColorStop(1, '#150a26');
      g.fillStyle = f;
      for (const [x, y, q] of [[64, 64, 42], [32, 52, 23], [96, 80, 24], [76, 28, 20], [42, 96, 22], [104, 44, 13]]) { g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); }
      g.lineWidth = 5; g.lineCap = 'round';
      for (const [c, q] of [['rgba(255,120,220,.55)', 30], ['rgba(120,220,255,.55)', 24], ['rgba(255,240,140,.45)', 18]]) { g.strokeStyle = c; g.beginPath(); g.arc(66, 66, q, 3.5, 5.2); g.stroke(); }
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(46, 44, 9, 4, -0.6, 0, 7); g.fill();
    }, { repeat: false }),
  });
  const oilGeometry = new THREE.PlaneGeometry(3.8, 3.8).rotateX(-Math.PI / 2);
  // Where the lights go out: every view has the light of its own kart.
  const nights = track.machines.filter((m) => m.kind === 'dark');
  const [near, far] = theme.fog; const haze = new THREE.Color(theme.haze); const black = new THREE.Color('#05030c');
  const skies = []; if (nights.length) dome.traverse((o) => { if (o.material?.color) skies.push([o.material, o.material.color.clone()]); });
  function dim(kart) {
    if (!nights.length) return;
    let n = 0;
    if (kart) for (const m of nights) { const d = (((kart.s - m.s) % track.length) + track.length) % track.length; if (d < m.length) n = Math.min(1, d / 22, (m.length - d) / 22); }
    soft.intensity = light.soft * (1 - 0.8 * n); sun.intensity = light.strong * (1 - 0.86 * n);
    scene.fog.near = near + (12 - near) * n; scene.fog.far = far + (75 - far) * n; scene.fog.color.copy(haze).lerp(black, n);
    for (const [m, c] of skies) m.color.copy(c).multiplyScalar(1 - 0.92 * n);
  }

  const live = new Map();
  const make = {
    rocket() { const m = new THREE.Mesh(rocketGeometry, glossy); m.castShadow = true; return m; },
    oil: () => new THREE.Mesh(oilGeometry, oilMaterial),
  };
  function sync(kind, list, place) {
    const keep = new Set();
    for (const o of list) {
      const key = kind + o.key;
      keep.add(key);
      if (!live.has(key)) { const m = make[kind](); live.set(key, m); scene.add(m); }
      place(live.get(key), o);
    }
    for (const [key, m] of live) if (key.startsWith(kind) && !keep.has(key)) { scene.remove(m); live.delete(key); }
  }

  separateMaterials(scene);
  return {
    scene,
    theme,
    dispose() {
      scene.traverse((o) => {
        o.geometry?.dispose(); o.customDepthMaterial?.dispose();
        o.dispose?.(); // instances and shadows
        for (const m of [o.material ?? []].flat()) {
          if (m === matte || m === glossy) continue; // used by every world
          for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
          m.dispose();
        }
      });
    },
    // Moves sky and sunlight along with the view about to be drawn.
    focus(camera, x, y, z, kart) {
      dim(kart);
      dome.position.copy(camera.position);
      const step = 1; // whole steps keep shadow edges from crawling
      sun.target.position.set(Math.round(x / step) * step, y, Math.round(z / step) * step);
      sun.position.copy(sun.target.position).addScaledVector(SUN, 170);
      for (const o of [dome, sun, sun.target]) o.updateMatrixWorld(); // the only things that differ between views
    },
    update(race, time) {
      stand.cheer(time); stand2.cheer(time + 0.7);
      animate?.(time);
      features(time);
      machines(time, race);
      boxes.forEach((m, i) => {
        const { gone } = race.boxes[i];
        m.visible = gone < 0.4;
        m.scale.setScalar(gone > 0 ? 1 - gone / 0.4 : 1);
        m.rotation.set(time * 0.9, time * 1.4 + i, 0);
        m.position.y = m.userData.y + Math.sin(time * 3 + i) * 0.16;
      });
      sync('rocket', race.rockets, (m, o) => { m.position.set(o.x, o.y, o.z); m.rotation.set(0, o.h, 0); });
      sync('oil', race.oils, (m, o) => { m.position.set(o.x, o.y + 0.1, o.z); m.scale.setScalar(Math.min(1, 0.3 + o.age * 4)); });
    },
  };
}
