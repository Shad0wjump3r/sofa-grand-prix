import * as THREE from '/vendor/three/three.module.js';
import { Shapes, matte, texture } from './shapes.js';
import { SPOTS } from './puddles.js';

// A piece of road surface: from s on for `length` metres, between two lateral
// positions; y(t) is its height above the road for t from 0 to 1.
function patch(track, s, length, l0, l1, y, tiles = 1) {
  const n = Math.ceil(length); const across = 4; const pos = []; const uv = []; const index = [];
  for (let i = 0; i <= n; i++) for (let k = 0; k <= across; k++) {
    const t = i / n; const u = k / across; const p = track.at(s + t * length, l0 + (l1 - l0) * u);
    pos.push(p.x, p.y + y(t), p.z); uv.push(u, t * tiles);
    if (i < n && k < across) { const a = i * (across + 1) + k; const b = a + across + 1; index.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index); g.computeVertexNormals();
  return g;
}

const chevrons = (back, front, glow) => (g, w, h) => {
  g.clearRect(0, 0, w, h);
  if (back) { g.fillStyle = back; g.fillRect(0, 0, w, h); }
  g.lineJoin = 'miter';
  for (const [c, width] of [[glow, 40], [front, 24]]) {
    g.strokeStyle = c; g.lineWidth = width;
    for (const y of [-h, 0, h]) { g.beginPath(); g.moveTo(w * 0.1, y + h * 0.78); g.lineTo(w / 2, y + h * 0.3); g.lineTo(w * 0.9, y + h * 0.78); g.stroke(); }
  }
};

// Adds everything special on the road. Returns what has to move every frame.
// theme.ramp: [back, sign, glow, [wood low, wood high]]; theme.spots: which picture a
// kind of spot has, if not its usual one.
export function addFeatures(scene, track, theme) {
  const moving = [];
  const flat = { polygonOffset: true, polygonOffsetFactor: -2, transparent: true };
  const soft = {};
  const softMaterial = (kind) => {
    const look = SPOTS[theme.spots?.[kind] ?? kind];
    return (soft[kind] ??= look.shiny
      ? new THREE.MeshPhongMaterial({ map: look.map(), specular: '#ffffff', shininess: 140, ...flat })
      : new THREE.MeshLambertMaterial({ map: look.map(), ...flat }));
  };

  const padMap = texture(128, 128, chevrons('rgba(20,16,70,.78)', '#ffe94a', 'rgba(255,120,20,.85)'));
  const pad = new THREE.MeshBasicMaterial({ map: padMap, ...flat });
  const edge = new THREE.MeshBasicMaterial({ color: '#ff8a1f', ...flat, transparent: false });
  moving.push((time) => { padMap.offset.y = -((time * 1.7) % 1); edge.color.setHSL(0.07 + 0.05 * Math.sin(time * 9), 1, 0.58); });

  const [back, front, glow, wood] = theme.ramp;
  const deck = new THREE.MeshLambertMaterial({ map: texture(256, 256, (g, w, h) => {
    chevrons(back, front, glow)(g, w, h);
    g.fillStyle = 'rgba(20,16,50,.35)'; g.fillRect(0, 0, 8, h); g.fillRect(w - 8, 0, 8, h);
  }), side: THREE.DoubleSide, ...(theme.glow ? { emissive: '#ffffff', emissiveIntensity: 0.4 } : {}) });
  if (theme.glow) deck.emissiveMap = deck.map;
  const flags = [];

  for (const f of track.features) {
    const l0 = f.lateral - f.width / 2; const l1 = f.lateral + f.width / 2;
    if (f.kind === 'boost') {
      const m = new THREE.Mesh(patch(track, f.s, f.length, l0, l1, () => 0.075, 3), pad);
      scene.add(m);
      for (const [a, b] of [[l0 - 0.3, l0], [l1, l1 + 0.3]]) scene.add(new THREE.Mesh(patch(track, f.s, f.length, a, b, () => 0.09), edge));
      continue;
    }
    if (f.kind === 'bounce') continue; // drawn with the machines
    if (f.kind !== 'ramp') {
      const m = new THREE.Mesh(patch(track, f.s, f.length, l0, l1, () => 0.065), softMaterial(f.kind));
      m.receiveShadow = true;
      scene.add(m);
      continue;
    }
    const top = new THREE.Mesh(patch(track, f.s, f.length, l0, l1, (t) => 0.05 + t * f.height, 2), deck);
    top.castShadow = top.receiveShadow = true;
    scene.add(top);
    // The body below the deck
    const pos = []; const col = []; const low = new THREE.Color(wood[0]); const high = new THREE.Color(wood[1]);
    const wall = (points) => { for (const i of [0, 1, 2, 0, 2, 3]) { const [s, l, y] = points[i]; const p = track.at(f.s + s, l); pos.push(p.x, p.y + y, p.z); const c = y > 0.1 ? high : low; col.push(c.r, c.g, c.b); } };
    for (const l of [l0, l1]) for (let i = 0; i < 3; i++) { const a = (i / 3) * f.length; const b = ((i + 1) / 3) * f.length; wall([[a, l, 0], [b, l, 0], [b, l, (b / f.length) * f.height], [a, l, (a / f.length) * f.height]]); }
    wall([[f.length, l0, 0], [f.length, l1, 0], [f.length, l1, f.height + 0.04], [f.length, l0, f.height + 0.04]]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const body = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    body.castShadow = true;
    scene.add(body);
    for (const l of [l0 - 0.3, l1 + 0.3]) {
      const p = track.at(f.s + f.length - 0.4, l);
      const s = new Shapes();
      s.add(new THREE.CylinderGeometry(0.09, 0.11, 4.6, 8), '#ffffff', 0, 2.3, 0); s.ball(0.2, ['#ffb01f', '#ffe27a'], 0, 4.65, 0, { detail: 8 });
      const post = s.mesh(matte); post.position.set(p.x, p.y, p.z); scene.add(post);
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1, 6, 1).translate(0.85, 0, 0), new THREE.MeshLambertMaterial({ color: front, side: THREE.DoubleSide, emissive: front, emissiveIntensity: 0.25 }));
      flag.position.set(p.x, p.y + 3.95, p.z); flag.rotation.y = p.h + (l < 0 ? 0.4 : Math.PI - 0.4);
      scene.add(flag); flags.push(flag);
    }
  }
  moving.push((time) => flags.forEach((m, i) => {
    const p = m.geometry.attributes.position;
    for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin(p.getX(k) * 3.4 - time * 9 + i) * 0.16 * p.getX(k));
    p.needsUpdate = true;
  }));
  return (time) => moving.forEach((m) => m(time));
}
