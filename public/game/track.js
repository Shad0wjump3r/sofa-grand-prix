import { createMachines } from './machines.js';

export const RAMP_SLOPE = 0.22;
const mod = (a, n) => ((a % n) + n) % n;

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t; const t3 = t2 * t;
  return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (3 * p1 - p0 - 3 * p2 + p3) * t3);
}

// Turns the control points into samples with equal spacing, so that a sample
// index is a distance along the track.
function sampleLoop(points, spacing) {
  const n = points.length;
  const fine = [];
  const PER = 200;
  for (let i = 0; i < n; i++) {
    const p = [-1, 0, 1, 2].map((o) => points[mod(i + o, n)]);
    for (let k = 0; k < PER; k++) {
      fine.push([0, 1, 2].map((c) => catmull(p[0][c], p[1][c], p[2][c], p[3][c], k / PER)));
    }
  }
  fine.push(fine[0]);
  const dist = [0];
  for (let i = 1; i < fine.length; i++) {
    dist.push(dist[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  }
  const length = dist.at(-1);
  const count = Math.round(length / spacing);
  const out = [];
  let j = 0;
  for (let i = 0; i < count; i++) {
    const want = (i * length) / count;
    while (dist[j + 1] < want) j++;
    const t = (want - dist[j]) / (dist[j + 1] - dist[j]);
    out.push(fine[j].map((v, c) => v + (fine[j + 1][c] - v) * t));
  }
  return { out, length };
}

export function createTrack(data) {
  const { out, length } = sampleLoop(data.points, 2);
  const count = out.length;
  const shift = Math.round(data.start * count);
  const step = length / count;
  const samples = out.map((_, i) => {
    const [x, z, y] = out[mod(i + shift, count)];
    return { x, y, z, s: i * step };
  });
  samples.forEach((p, i) => {
    const a = samples[mod(i - 1, count)]; const b = samples[mod(i + 1, count)];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    p.tx = (b.x - a.x) / len;
    p.tz = (b.z - a.z) / len;
    p.slope = (b.y - a.y) / len;
  });
  samples.forEach((p, i) => {
    const a = samples[mod(i - 2, count)]; const b = samples[mod(i + 2, count)];
    // Positive curve bends to the right.
    p.curve = Math.asin(Math.max(-1, Math.min(1, b.tx * a.tz * -1 + b.tz * a.tx))) / (4 * step);
  });

  const { half, wall } = data;

  function project(x, z, hint) {
    let best = 0; let bestD = Infinity;
    const look = (i) => {
      const p = samples[i];
      const d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < bestD) { bestD = d; best = i; }
    };
    if (hint === undefined) for (let i = 0; i < count; i++) look(i);
    else for (let o = -12; o <= 12; o++) look(mod(hint + o, count));

    const p = samples[best];
    const dx = x - p.x; const dz = z - p.z;
    const along = Math.max(-step, Math.min(step, dx * p.tx + dz * p.tz));
    const q = samples[mod(best + (along < 0 ? -1 : 1), count)];
    const t = Math.abs(along) / step;
    const mix = (k) => p[k] + (q[k] - p[k]) * t;
    const len = Math.hypot(mix('tx'), mix('tz'));
    const tx = mix('tx') / len; const tz = mix('tz') / len;
    return {
      i: best, s: mod(p.s + along, length), y: mix('y'), slope: mix('slope'), curve: mix('curve'), tx, tz,
      lateral: (x - mix('x')) * -tz + (z - mix('z')) * tx,
    };
  }

  function at(s, lateral = 0) {
    const f = mod(s, length) / step;
    const i = Math.floor(f) % count; const t = f - Math.floor(f);
    const p = samples[i]; const q = samples[(i + 1) % count];
    const mix = (k) => p[k] + (q[k] - p[k]) * t;
    const len = Math.hypot(mix('tx'), mix('tz'));
    const tx = mix('tx') / len; const tz = mix('tz') / len;
    return {
      x: mix('x') - tz * lateral, y: mix('y'), z: mix('z') + tx * lateral,
      h: Math.atan2(tx, tz), tx, tz, slope: mix('slope'), curve: mix('curve'),
    };
  }

  const boxes = [];
  for (const row of data.boxRows) {
    for (const lateral of [-6, -2, 2, 6]) boxes.push({ s: row * length, lateral });
  }

  // Special places on the road, from `s` on for `length` metres.
  const features = data.features.map(([kind, share, lateral, len, width]) => ({
    kind, s: share * length, lateral, length: len, width, height: kind === 'ramp' ? len * RAMP_SLOPE : 0,
  }));
  const machines = createMachines(data.machines ?? [], length);
  for (const m of machines) {
    if (m.kind === 'bounce') for (const lateral of m.lats) features.push({ kind: 'bounce', s: m.s - m.length / 2, lateral, length: m.length, width: m.width, height: 0 });
  }
  function featureAt(s, lateral) {
    return features.find((f) => mod(s - f.s, length) < f.length && Math.abs(lateral - f.lateral) < f.width / 2);
  }

  return { features, featureAt, machines, gravity: data.gravity ?? 24, name: data.name, theme: data.theme, length, step, half, wall, samples, project, at, boxes };
}
