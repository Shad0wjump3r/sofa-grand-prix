import * as THREE from '/vendor/three/three.module.js';
import { matte, texture } from '../shapes.js';
import { balloon, bush, house, mountains, pineTree, roundTree, scatterByArea, sky, tuft, tuftMaterial, windmill } from '../scenery.js';
import { blades, kerbTexture, roadTexture, smooth, speckle, waterTexture } from '../textures.js';

const HAZE = '#c4e6f5';
const POND = { x: -160, z: 122, r: 36 };
const low = new THREE.Color('#a4e86c'); const high = new THREE.Color('#58ad55'); const dry = new THREE.Color('#dbe07c'); const sand = new THREE.Color('#f0dca0');
const toPond = (x, z) => Math.hypot(x - POND.x, z - POND.z);

export const valley = {
  haze: HAZE,
  fog: [130, 540],
  light: { sky: '#dcefff', ground: '#86b060', soft: 1.75, sun: '#fff0cc', strong: 2.9, from: [0.55, 0.8, 0.38] },
  sky: () => sky(HAZE),
  walls: ['#e5382b', '#fbfbf6', '#2b6fe0', '#fbfbf6'],
  dust: ['#4fa63e', '#7ac457', '#8a6a3c'],
  ramp: ['#e5382b', '#ffd83a', '#fff3b0', ['#8a5a34', '#c08a54']],
  road: () => roadTexture(),
  kerb: () => kerbTexture(['#e5382b', '#fbfbf6']),
  verge: () => texture(256, 256, (g, w, h) => {
    speckle('#6cc650', ['#63bc49', '#78d25a', '#5bb243'], 1800, 7, 5)(g, w, h);
    blades(1700, 5, ['#4fa63e', '#86de62', '#5fb84a', '#98e872'])(g, w, h);
    g.fillStyle = 'rgba(255,255,170,.17)'; g.fillRect(0, 0, w, h / 2);
  }),
  ground: {
    hills: (x, z) => (Math.sin(x * 0.021 + 1) + Math.sin(z * 0.026 + 2) + Math.sin((x + z) * 0.013)) * 5 + 7 + Math.sin(x * 0.07) * Math.sin(z * 0.06) * 1.4,
    shape: (x, z, y) => y + (-1.6 - y) * smooth(POND.r + 22, POND.r - 6, toPond(x, z)),
    color(c, x, z, y) {
      c.copy(low).lerp(high, smooth(3, 24, y)).lerp(dry, 0.35 * smooth(0.25, 1, Math.sin(x * 0.035 + z * 0.02) * Math.sin(z * 0.041 - x * 0.015)));
      c.lerp(sand, smooth(POND.r + 9, POND.r + 1, toPond(x, z)));
    },
    map: () => texture(256, 256, (g, w, h) => {
      speckle('#f1f5ea', ['#e4ecd8', '#fbfff2', '#dbe6cd'], 1500, 7, 5)(g, w, h);
      blades(1300, 3, ['#d3e2c0', '#ffffff', '#c5d8b0', '#e8f3d8'])(g, w, h);
    }),
  },
  ads: [['TURBO COLA', ['#ff6a4a', '#b3221a'], '#ffffff'], ['WAFFLE OIL', ['#ffd95a', '#e08a10'], '#ffffff'], ['BOLT TYRES', ['#4a8dff', '#1b3fa8'], '#ffe36a'], ['SUNNY FM', ['#7fe070', '#2a8f45'], '#ffffff'], ['PEPPER JAM', ['#c78bff', '#6a35b8'], '#ffe36a']],

  // Fills the scene. Returns what has to move every frame.
  decorate({ scene, track, land, r, taken, free }) {
    const { half, wall } = track;
    scene.add(mountains(land.cx, land.cz, HAZE));
    const water = waterTexture('#2f8fd8', ['rgba(150,220,255,.55)', 'rgba(255,255,255,.5)', 'rgba(20,90,180,.35)']);
    water.repeat.set(6, 6);
    const pond = new THREE.Mesh(new THREE.CircleGeometry(POND.r + 12, 40).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ map: water, specular: '#ffffff', shininess: 90, transparent: true, opacity: 0.88 }));
    pond.position.set(POND.x, -0.2, POND.z);
    scene.add(pond);

    const mill = windmill();
    mill.g.position.set(40, land.height(40, 62).y - 0.8, 62);
    mill.g.rotation.y = -0.6;
    scene.add(mill.g);
    taken.push([40, 62, 9]);
    [[14, 84], [70, 84], [66, 44], [12, 48], [-14, 66], [96, 62], [40, 104]].forEach(([x, z], i) => {
      const spot = land.height(x, z);
      if (spot.d < wall + 12) return;
      const h = house(i);
      h.position.set(x, spot.y - 0.6, z);
      h.rotation.y = Math.atan2(40 - x, 62 - z) + 0.3;
      scene.add(h);
      taken.push([x, z, 7]);
    });

    const tint = (spread) => new THREE.Color().setHSL(0.18 + r() * 0.2, 0.35, 0.82 + (r() - 0.5) * spread);
    const trees = [[], [], []]; const bushes = [];
    for (let n = 0, tries = 0; n < 640 && tries < 14000; tries++) {
      const x = land.cx + (r() - 0.5) * 1120; const z = land.cz + (r() - 0.5) * 1040;
      const { d, y } = land.height(x, z);
      if (d < wall + 7 || toPond(x, z) < POND.r + 9 || !free(x, z, 3) || r() > 1.25 - d / 330) continue;
      const forest = Math.sin(x * 0.02) + Math.cos(z * 0.02);
      trees[forest > 0.1 ? (n % 2) : 2].push({ x, y: y - 0.3, z, size: 1.05 + r() * 0.85, turn: r() * 7, tint: tint(0.22) });
      taken.push([x, z, 1.5]);
      n++;
    }
    for (let i = 0; i < 350; i++) {
      const side = r() < 0.5 ? -1 : 1;
      const q = track.at(r() * track.length, side * (wall + 3 + r() * 16));
      const { d, y } = land.height(q.x, q.z);
      if (d < wall + 2.6 || !free(q.x, q.z, 1.5)) continue;
      bushes.push({ x: q.x, y: y - 0.1, z: q.z, size: 0.8 + r() * 0.9, turn: r() * 7, tint: tint(0.2) });
    }
    scene.add(scatterByArea(roundTree(1), matte, trees[0]), scatterByArea(roundTree(5), matte, trees[1]), scatterByArea(pineTree(), matte, trees[2]), scatterByArea(bush(), matte, bushes));

    const plants = [[], [], []];
    for (let i = 0; i < 7600; i++) {
      const side = r() < 0.5 ? -1 : 1;
      const inside = i % 3 === 0;
      const lateral = side * (inside ? half + 2 + r() * (wall - half - 3.2) : wall + 1.6 + r() ** 1.6 * 34);
      const q = track.at(r() * track.length, lateral);
      const spot = inside ? { d: 99, y: q.y } : land.height(q.x, q.z);
      if (spot.d < wall + 1.4 || !free(q.x, q.z, 0)) continue;
      const kind = r() < 0.72 ? 0 : 1 + Math.floor(r() * 2);
      plants[kind].push({ x: q.x, y: spot.y - 0.05, z: q.z, size: (inside ? 0.5 : 0.8) + r() * 0.6, turn: r() * 3 });
    }
    const card = tuft();
    [null, ['#ff6f91', '#ffffff'], ['#b48bff', '#ffe27a']].forEach((petals, i) => scene.add(scatterByArea(card, tuftMaterial(petals), plants[i], false, 60)));

    const balloons = [[-160, 62, 20, '#f07f1c', '#ffe27a'], [90, 70, -110, '#8a4fd0', '#ffd0ea'], [-60, 58, -190, '#e23b2e', '#ffffff'], [150, 54, 190, '#22b8c8', '#ffffff']]
      .map(([x, y, z, a, b]) => { const m = balloon(a, b); m.castShadow = false; m.position.set(x, y, z); m.userData.y = y; scene.add(m); return m; });

    return (time) => {
      mill.spin.rotation.z = time * 0.7;
      water.offset.set(time * 0.012, Math.sin(time * 0.3) * 0.04);
      balloons.forEach((b, i) => { b.position.y = b.userData.y + Math.sin(time * 0.5 + i * 2) * 3; b.rotation.y = time * 0.1; });
    };
  },
};
