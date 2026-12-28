// Moving things on the road. Where they are depends on the race clock only, so the rules, the
// computer drivers and the picture always agree.
//   press    boxes that hang above the road, drop, rest and are lifted again; `brief` ones only strike
//   crosser  goes from one side of the road to the other and back; a `train` only passes through
//   roller   comes along the road, with the karts (v > 0) or against them (v < 0)
//   pendulum swings across the road
//   spinner  arms turning around a post
//   bumper   stands still and kicks karts away
//   geyser   shoots up now and then: throws karts up, or hits them
//   wind     pushes karts sideways (push) or onwards (along)
//   gap      in the air behind a ramp; flying through it gives a boost
//   leaper   jumps across the road in an arc: drive below the middle of it
//   door     a wall that slides from one side to the other
//   cannon   shoots karts along the road through the air (see kart.js)
//   warp     a gate that lets karts out of a second one further on
//   smash    bales that burst when a kart drives into them; golden ones hide a boost
//   dark     the lights go out for a while (see ../host/world.js)
//   bounce   throws karts up like a trampoline (see kart.js)
import { strike } from './items.js';

const mod = (a, n) => ((a % n) + n) % n;
const smooth = (t) => t * t * (3 - 2 * t);

const DEFAULTS = {
  press: { lats: [0], rs: 2, rl: 2, period: 4.4, high: 8, how: 'crush' },
  crosser: { rs: 1.2, rl: 1.2, period: 7, range: 8, n: 1, gap: 3.4, top: 2.6, how: 'spin' },
  roller: { r: 1.6, v: -14, run: 120, n: 2, wobble: 0, turns: 1, top: 3.4, how: 'spin' },
  pendulum: { r: 1.5, period: 3.4, range: 7.5, high: 11, how: 'spin' },
  spinner: { arm: 7, arms: 2, period: 4.5, r: 0.7, top: 2, how: 'knock' },
  bumper: { lats: [0], r: 1.4, top: 3, how: 'knock' },
  geyser: { lats: [0], r: 2.3, period: 4, open: 0.35, power: 0.62, how: 'lift' },
  wind: { length: 60, push: 34, along: 0, period: 6, steady: false },
  gap: { r: 3.4, y: 3.6 },
  leaper: { r: 1.1, n: 2, period: 3.2, range: 9, high: 5.5, how: 'spin' },
  door: { rs: 0.9, rl: 5, range: 6, period: 7, top: 5 },
  cannon: { r: 2, run: 130 },
  warp: { r: 2.2, run: 85 },
  smash: { lats: [-7, -4.2, -1.4, 1.4, 4.2, 7], rs: 1.1, rl: 1.3, gold: 2 },
  dark: { length: 170 },
  bounce: { lats: [0], length: 5, width: 6 },
};
// Parts of a press's period: waiting above, shaking as a warning, falling, resting, going up
export const PRESS = { shake: 0.42, fall: 0.54, down: 0.6, rise: 0.78 };

export function createMachines(data, length) {
  return data.map(([kind, look, share, more = {}], i) => {
    const m = { i, kind, look, s: share * length, lateral: 0, phase: (i * 0.37) % 1, ...DEFAULTS[kind], ...more };
    // How far before and behind `s` it reaches
    m.from = kind === 'roller' ? 0 : -(kind === 'spinner' ? m.arm + m.r : Math.max(m.rs ?? 0, m.r ?? 0, 1));
    m.to = kind === 'roller' ? m.run : kind === 'wind' || kind === 'dark' ? m.length : -m.from;
    return m;
  });
}

// Height of a press's box: 1 up, 0 on the road
export function pressAt(m, t, k = 0) {
  const p = mod(t / m.period + m.phase + k / m.lats.length, 1);
  if (p < PRESS.fall) return { p, up: 1, falling: false };
  if (p < PRESS.down) return { p, up: 1 - ((p - PRESS.fall) / (PRESS.down - PRESS.fall)) ** 2, falling: true };
  if (p < PRESS.rise) return { p, up: 0, falling: p < PRESS.down + 0.02 };
  return { p, up: smooth((p - PRESS.rise) / (1 - PRESS.rise)), falling: false };
}
// How strongly a geyser blows, 0 to 1; just before, it bubbles (`soon`).
export function geyserAt(m, t, k = 0) {
  const p = mod(t / m.period + m.phase + k / m.lats.length, 1);
  return { on: p < m.open ? Math.min(1, p / 0.05, (m.open - p) / 0.06) : 0, soon: p > 0.82 };
}
export const windAt = (m, t) => (m.steady ? 1 : Math.sin((t / m.period + m.phase) * Math.PI * 2));

// Everything solid at time t: centre (s, lateral), half sizes along and across the road (rs, rl),
// bottom and top above the road, and what it does to karts.
export function bodies(m, t) {
  if (m.kind === 'press') {
    return m.lats.map((lateral, k) => {
      const { up, falling, p } = pressAt(m, t, k);
      return { s: m.s, lateral, rs: m.rs, rl: m.rl, y: up * m.high, top: up * m.high + 9, how: falling ? m.how : 'solid', p, up, off: !!m.brief && !falling };
    });
  }
  if (m.kind === 'crosser') {
    const u = mod(t / m.period + m.phase, 1);
    return Array.from({ length: m.n }, (_, k) => {
      let lateral; let dir = 1;
      if (m.train) lateral = -m.range + u * m.period * m.train - k * m.gap;
      else {
        const q = mod(u + k * 0.13, 1); dir = q < 0.5 ? 1 : -1;
        lateral = m.range * (q < 0.5 ? q * 4 - 1 : 3 - q * 4);
      }
      return { s: m.s + (m.train ? 0 : (k - (m.n - 1) / 2) * m.gap), lateral, rs: m.rs, rl: m.rl, y: 0, top: m.top, how: m.how, dir, off: !!m.train && Math.abs(lateral) > m.range };
    });
  }
  if (m.kind === 'roller') {
    return Array.from({ length: m.n }, (_, k) => {
      const u = mod(m.v * t + ((k + m.phase) * m.run) / m.n, m.run);
      const edge = Math.min(1, u / 5, (m.run - u) / 5); // grows at one end, shrinks at the other
      const side = m.lats ? m.lats[k % m.lats.length] : m.lateral;
      return { s: m.s + u, u, edge, lateral: side + m.wobble * Math.sin((u / m.run) * m.turns * Math.PI * 2 + k * 2), rs: m.rs ?? m.r, rl: m.r, y: 0, top: m.top, how: m.how, v: m.v, off: edge < 0.7 };
    });
  }
  if (m.kind === 'pendulum') {
    const a = Math.sin((t / m.period + m.phase) * Math.PI * 2);
    const angle = Math.asin(Math.min(0.95, m.range / m.high)) * a;
    return [{ s: m.s, lateral: m.lateral + Math.sin(angle) * m.high, angle, rs: m.r * 0.8, rl: m.r * 0.8, y: (1 - Math.cos(angle)) * m.high, top: 9, how: m.how }];
  }
  if (m.kind === 'leaper') {
    return Array.from({ length: m.n }, (_, k) => {
      const q = mod(t / m.period + m.phase + k / m.n, 1); const u = Math.min(1, q / 0.62); const dir = k % 2 ? -1 : 1;
      return { s: m.s + (k - (m.n - 1) / 2) * 5, lateral: dir * m.range * (u * 2 - 1), u, dir, rs: m.r, rl: m.r, y: m.high * 4 * u * (1 - u), top: 9, how: m.how, off: u === 1 };
    });
  }
  if (m.kind === 'door') {
    // Rests at each side for a moment
    const a = Math.max(-1, Math.min(1, 1.5 * Math.sin((t / m.period + m.phase) * Math.PI * 2)));
    return [{ s: m.s, lateral: m.range * a, rs: m.rs, rl: m.rl, y: 0, top: m.top, how: 'solid', slide: -Math.sign(a) || 1 }];
  }
  if (m.kind === 'spinner') {
    const out = []; const turn = (t / m.period + m.phase) * Math.PI * 2;
    for (let a = 0; a < m.arms; a++) for (let q = 1; q <= 4; q++) {
      const w = turn + (a / m.arms) * Math.PI * 2; const d = (q / 4) * m.arm;
      out.push({ s: m.s + Math.cos(w) * d, lateral: m.lateral + Math.sin(w) * d, rs: m.r, rl: m.r, y: 0, top: m.top, how: m.how });
    }
    return out;
  }
  if (m.kind === 'bumper') return m.lats.map((lateral, k) => ({ s: m.s + (k % 2) * (m.step ?? 0), lateral, rs: m.r * 0.85, rl: m.r * 0.85, y: 0, top: m.top, how: m.how }));
  if (m.kind === 'geyser' && m.how !== 'lift') return m.lats.map((lateral, k) => ({ s: m.s, lateral, rs: m.r * 0.7, rl: m.r * 0.7, y: 0, top: 6, how: m.how, off: geyserAt(m, t, k).on < 0.4 }));
  return [];
}

export function stepMachines(race, dt) {
  const { track, karts } = race;
  const t = race.clock; const { length } = track;
  const off = (s, from) => { const d = mod(s - from, length); return d > length / 2 ? d - length : d; };
  for (const m of track.machines) {
    if (m.kind === 'press') m.lats.forEach((lateral, k) => { if (pressAt(m, t, k).up === 0 && pressAt(m, t - dt, k).up > 0) race.emit('thud', null, { m, ...track.at(m.s, lateral) }); });
    if (m.train && mod(t / m.period + m.phase, 1) < mod((t - dt) / m.period + m.phase, 1)) race.emit('horn', null, { m, ...track.at(m.s) });
    let now = null;
    for (const k of karts) {
      if (k.ride > 0 || k.burnout) continue;
      const d = off(k.s, m.s);
      if (d < m.from - 4 || d > m.to + 4) continue;
      if (m.kind === 'wind') { blow(m, k, d, t, dt, track); continue; }
      if (m.kind === 'dark') continue;
      if (m.kind === 'cannon' || m.kind === 'warp') { if (k.air <= 0 && Math.abs(d) < 1.4 && Math.abs(k.lateral - m.lateral) < m.r) send(race, m, k); continue; }
      if (m.kind === 'smash') { smash(race, m, k, d); continue; }
      if (m.kind === 'gap') { through(m, k, d, dt); continue; }
      if (m.kind === 'geyser' && m.how === 'lift') {
        m.lats.forEach((lateral, n) => {
          if (k.air > 0 || Math.hypot(d, k.lateral - lateral) > m.r + 0.6 || geyserAt(m, t, n).on < 0.4) return;
          Object.assign(k, { climb: m.power * track.gravity, air: dt, drift: 0 });
          race.emit('turbo', k.id, { kind: 'lift' });
        });
        continue;
      }
      now ??= bodies(m, t);
      for (const b of now) if (!b.off) touch(race, k, b, off(k.s, b.s));
    }
  }
}

function touch(race, k, b, ds) {
  const dl = k.lateral - b.lateral;
  const inS = b.rs + 1.2 - Math.abs(ds); const inL = b.rl + 0.95 - Math.abs(dl);
  if (inS <= 0 || inL <= 0 || b.y > k.lift + 1.5 || k.lift > b.top) return;
  if (b.how === 'spin' || (b.how === 'crush' && Math.abs(ds) < b.rs + 0.4 && Math.abs(dl) < b.rl + 0.4)) {
    strike(race, k, null, b.how);
    return;
  }
  if (k.flat > 0 || k.safe > 1.4) return; // just squashed by it: gets out by itself
  const sideways = inL < inS;
  const sign = Math.sign(sideways ? dl : ds) || 1;
  if (b.how === 'knock') { // to the side rather than back, so it costs a line but not the race
    const side = Math.sign(dl) || 1; const nx = -k.tz * side * 0.95 + k.tx * sign * 0.3 * !sideways; const nz = k.tx * side * 0.95 + k.tz * sign * 0.3 * !sideways;
    k.x += nx * 0.3; k.z += nz * 0.3; k.drift = 0;
    const v = k.vx * nx + k.vz * nz;
    if (v > 12) return;
    k.vx += nx * (15 - v); k.vz += nz * (15 - v);
    race.emit('boing', k.id);
    return;
  }
  // The direction out of it, in world coordinates
  const [nx, nz] = sideways ? [-k.tz * sign, k.tx * sign] : [k.tx * sign, k.tz * sign];
  const out = sideways ? inL : inS;
  k.x += nx * out; k.z += nz * out;
  k.lateral += sideways ? sign * out : 0;
  const v = k.vx * nx + k.vz * nz;
  if (b.slide && !sideways) { // a door carries karts along to its open side
    const across = -k.vx * k.tz + k.vz * k.tx; const more = b.slide * 11 - across;
    k.vx += -k.tz * more; k.vz += k.tx * more;
  }
  const want = Math.min(8, -v * 0.35);
  if (v >= want) return;
  k.vx += nx * (want - v); k.vz += nz * (want - v);
  if (v < -5) race.emit('bump', k.id, { force: -v });
}

function blow(m, k, d, t, dt) {
  if (d < 0 || d > m.length || k.monster > 0) return;
  const f = windAt(m, t);
  const across = m.push * f * dt; const along = m.along * dt;
  k.vx += -k.tz * across + k.tx * along;
  k.vz += k.tx * across + k.tz * along;
}

function through(m, k, d, dt) {
  const v = (k.vx * k.tx + k.vz * k.tz) * dt;
  if (k.air <= 0 || d < 0 || d >= v || Math.hypot(k.lateral - m.lateral, k.lift + 0.8 - m.y) > m.r) return;
  k.boost = Math.max(k.boost, 1.2);
  k.turbo = 'gap';
}

function send(race, m, k) {
  const { track } = race;
  Object.assign(k, { drift: 0, charge: 0, safe: Math.max(k.safe, 0.6) });
  race.emit('turbo', k.id, { kind: m.kind });
  if (m.kind === 'cannon') { k.shot = { left: m.run, run: m.run }; return; }
  const p = track.at(k.s + m.run, m.lateral); const v = Math.max(24, k.speed);
  race.emit('warp', null, { from: { x: k.x, y: k.y, z: k.z }, to: p });
  Object.assign(k, { x: p.x, y: p.y, z: p.z, h: p.h, vx: p.tx * v, vz: p.tz * v, speed: v, s: mod(k.s + m.run, track.length), dist: k.dist + m.run, lateral: m.lateral, tx: p.tx, tz: p.tz, boost: Math.max(k.boost, 0.6) });
  k.i = track.project(k.x, k.z).i;
  k.prev = { x: k.x, y: k.y, z: k.z, h: k.h };
}

// race.smashed: when each bale comes back
const GONE = 7;
export const baleKey = (m, k) => m.i * 100 + k;
function smash(race, m, k, d) {
  if (Math.abs(d) > m.rs + 1.2 || k.lift > 2) return;
  m.lats.forEach((lateral, n) => {
    if (Math.abs(k.lateral - lateral) > m.rl + 0.5 || (race.smashed.get(baleKey(m, n)) ?? 0) > race.clock) return;
    race.smashed.set(baleKey(m, n), race.clock + GONE);
    race.emit('smash', k.id, { ...race.track.at(m.s, lateral), y: k.y });
    if (n === m.gold) { k.boost = Math.max(k.boost, 1); k.turbo = 'gold'; } else if (k.monster <= 0 && k.ram <= 0) { k.vx *= 0.8; k.vz *= 0.8; }
  });
}

// Where a computer driver should go: the lane closest to `lane` that is free when the kart gets
// there. brake: nothing is free yet.
export function dodge(race, k, lane, skip) {
  const { track } = race; const v = Math.max(14, k.speed);
  const blocked = [];
  let first = Infinity;
  for (const m of track.machines) {
    const start = mod(m.s + m.from - k.s, track.length); const inside = mod(k.s - m.s - m.from, track.length) < m.to - m.from;
    if ((start > 60 && !inside) || skip(m)) continue;
    bodies(m, race.clock).forEach((b, i) => {
      // Things on the way towards the kart get there sooner
      const d = mod(b.s - k.s + 6, track.length) - 6;
      if (d > 60 || d < -2) return;
      const c = bodies(m, race.clock + d / Math.max(4, v - (b.v ?? 0)))[i];
      if (b.v ? b.off : c.off || c.y > 2.2) return;
      blocked.push([c.lateral - c.rl - 1.5, c.lateral + c.rl + 1.5]);
      first = Math.min(first, d);
    });
    if (m.kind === 'press') for (const wait of [-0.25, 0.3]) for (const [n, lateral] of m.lats.entries()) if (start < 60 && pressAt(m, race.clock + start / v + wait, n).up < 0.3) { blocked.push([lateral - m.rl - 1.5, lateral + m.rl + 1.5]); first = Math.min(first, start); }
  }
  if (!blocked.length) return { lane, brake: false };
  const edge = track.half - 0.8;
  const ok = (l) => Math.abs(l) <= edge && blocked.every(([a, b]) => l <= a || l >= b);
  if (ok(lane)) return { lane, brake: false };
  const ways = blocked.flat().filter(ok).sort((a, b) => Math.abs(a - k.lateral) - Math.abs(b - k.lateral));
  return ways.length ? { lane: ways[0], brake: false } : { lane, brake: first < 26 && k.speed > 5 };
}
