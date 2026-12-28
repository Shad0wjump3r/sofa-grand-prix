import { MAX_SPEED, placeKart } from './kart.js';
import { dodge } from './machines.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function createBrain(rng) {
  return { skill: 0.9 + rng() * 0.075, lane: (rng() - 0.5) * 9, laneFor: 2, wait: 2, stuck: 0, seen: null, asleep: false };
}

// Computer drivers slow down a little when far ahead of the players and speed
// up when behind, so the race stays close.
export function aiSpeed(race, k, brain) {
  const lead = Math.max(...race.karts.filter((o) => o.isPlayer && o !== k).map((o) => o.dist));
  if (!Number.isFinite(lead)) return brain.skill;
  return brain.skill * (1 - clamp((k.dist - lead) / 900, -0.07, 0.1));
}

export function aiInput(race, k, brain, dt) {
  const { track, rng } = race;
  brain.laneFor -= dt;
  if (brain.laneFor < 0) {
    brain.lane = (rng() - 0.5) * 10;
    brain.laneFor = 2 + rng() * 4;
  }

  const ahead = (s) => {
    const d = (((s - k.s) % track.length) + track.length) % track.length;
    return d;
  };
  let lane = brain.lane;
  if (!k.item && !k.next) {
    const row = race.boxes.filter((b) => !b.gone && ahead(b.s) < 45 && ahead(b.s) > 4);
    row.sort((a, b) => Math.abs(a.lateral - k.lateral) - Math.abs(b.lateral - k.lateral));
    if (row[0]) lane = row[0].lateral;
  }
  // Take boosts and ramps, steer around everything that slows down.
  const f = track.features.filter((o) => ahead(o.s) < 42 || ahead(o.s) > track.length - o.length).sort((a, b) => ahead(a.s) - ahead(b.s))[0];
  if (f && ['boost', 'ramp', 'bounce'].includes(f.kind)) {
    if (Math.abs(f.lateral - k.lateral) < 7) lane = clamp(lane, f.lateral - f.width * 0.3, f.lateral + f.width * 0.3);
  } else if (f && f.kind !== 'ice' && !k.monster && Math.abs(lane - f.lateral) < f.width / 2 + 1.5) {
    const side = Math.sign(k.lateral - f.lateral) || 1;
    const out = f.lateral + side * (f.width / 2 + 1.8);
    lane = Math.abs(out) < track.half - 1 ? out : f.lateral - side * (f.width / 2 + 1.8);
  }
  // Cannons and warp gates are worth a small detour; not everyone gets one.
  const gate = track.machines.find((m) => (m.kind === 'cannon' || m.kind === 'warp') && ahead(m.s) < 50);
  if (gate && Math.abs(k.lateral - gate.lateral) < 4) lane = gate.lateral;
  for (const o of race.oils) {
    if (ahead(o.s) < 28 && Math.abs(o.lateral - k.lateral) < 3) lane = o.lateral > 0 ? o.lateral - 5 : o.lateral + 5;
  }

  // With a ram or giant wheels, go for the next kart ahead.
  if (k.ram || k.monster) {
    const prey = race.karts.filter((o) => o !== k && o.dist - k.dist > 2 && o.dist - k.dist < 30).sort((a, b) => a.dist - b.dist)[0];
    if (prey) lane = prey.lateral;
  }

  // Now and then a driver does not notice a machine in time.
  const next = track.machines.find((m) => ahead(m.s) < 60);
  if (next && next !== brain.seen) Object.assign(brain, { seen: next, asleep: rng() < 0.12 });
  const way = dodge(race, k, clamp(lane, -track.half + 2, track.half - 2), (m) => brain.asleep && m === brain.seen);
  lane = way.lane;

  const look = 7 + Math.max(0, k.speed) * 0.42;
  const p = track.at(k.s + look, clamp(lane, -track.half + 0.8, track.half - 0.8));
  const err = wrap(Math.atan2(p.x - k.x, p.z - k.z) - k.h);

  brain.stuck = k.speed < 3 && k.spin === 0 && !way.brake ? brain.stuck + dt : 0;
  if (brain.stuck > 2) {
    placeKart(k, track);
    brain.stuck = 0;
  }
  return {
    steer: clamp(-err * 2.8, -1, 1),
    gas: !way.brake,
    brake: way.brake || Math.abs(err) > 0.9 && k.speed > MAX_SPEED * 0.45,
    use: wantsItem(race, k, brain, dt),
  };
}

function wantsItem(race, k, brain, dt) {
  if (!k.item) {
    brain.wait = 0.8 + race.rng() * 3;
    return false;
  }
  brain.wait -= dt;
  if (brain.wait > 0) return false;
  const gapTo = (o) => o.dist - k.dist;
  const others = race.karts.filter((o) => o !== k);
  if (k.item === 'rocket') return others.some((o) => gapTo(o) > 6 && gapTo(o) < 90) || brain.wait < -8;
  if (k.item === 'oil') return others.some((o) => gapTo(o) < -5 && gapTo(o) > -40) || brain.wait < -8;
  if (k.item === 'ram' || k.item === 'monster') return others.some((o) => gapTo(o) > 0 && gapTo(o) < 60) || brain.wait < -6;
  if (k.item === 'boost') return Math.abs(race.track.at(k.s + 25).curve) < 0.012 || brain.wait < -5;
  return true;
}
