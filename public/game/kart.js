// Arcade kart physics. Heading h: forward is (sin h, cos h), right is (-cos h, sin h).

import { RAMP_SLOPE } from './track.js';
import { KARTS, kartOf } from './karts.js';

export const MAX_SPEED = 38;
export const RADIUS = 1.35;
const ACCEL = 23;
const REVERSE = -11;
const TURN = 1.75; // rad/s at low speed
// Turning while drifting, rad/s at top speed: with a neutral stick, and how much
// the stick adds or takes away. Mild on purpose, so nobody has to steer against it.
const DRIFT_TURN = 0.7;
const DRIFT_STEER = 0.5;
const RIDE_SPEED = 64;
const BOOST = MAX_SPEED * 0.38; // added to the top speed, the same for every kart
const BOUNCE = 0.42; // seconds of climbing after a trampoline
const LEAP = 52; // m/s; a faster kart does not fly further, or it would miss the road
export const HOP_TIME = 0.3;
export const TURBO = [0.8, 1.7]; // seconds of drifting for the blue and orange stage

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createKart({ id, name, color, human, kart: type = 0 }, track, s, lateral) {
  const p = track.at(s, lateral);
  const kart = {
    id, name, color, human, isPlayer: human, kart: kartOf(type),
    x: p.x, y: p.y, z: p.z, h: p.h, vx: 0, vz: 0, speed: 0, steer: 0,
    // Distance since the start line; negative on the grid.
    s: 0, dist: s, lateral, i: 0, slope: p.slope, offroad: false,
    drift: 0, charge: 0, hop: 0, driftHeld: false, armed: false,
    boost: 0, spin: 0, safe: 0, shield: 0, bump: 0,
    ride: 0, monster: 0, ram: 0, flat: 0, turbo: null,
    // lift: height above the road; air: seconds in the air; zone: special place below the wheels
    lift: 0, climb: 0, air: 0, zone: null, landed: 0, burnout: 0,
    shot: null, // flying out of a cannon: metres left, metres in all
    item: null, roulette: 0, finished: null,
    lost: false, // no word from the phone for a moment: the computer steers
  };
  locate(kart, track, true);
  remember(kart);
  return kart;
}

function remember(k) {
  k.prev = { x: k.x, y: k.y, z: k.z, h: k.h };
}

function locate(k, track, anywhere = false) {
  const p = track.project(k.x, k.z, anywhere ? undefined : k.i);
  let ds = p.s - k.s;
  if (ds > track.length / 2) ds -= track.length;
  if (ds < -track.length / 2) ds += track.length;
  if (!anywhere) k.dist += ds;
  Object.assign(k, { s: p.s, i: p.i, y: p.y, slope: p.slope, lateral: p.lateral, tx: p.tx, tz: p.tz });
  k.offroad = Math.abs(k.lateral) > track.half + 0.5;
}

// Lap being driven: 0 on the grid, then 1, 2, 3...
export const lapOf = (k, track) => Math.max(0, Math.floor(k.dist / track.length) + 1);

export function placeKart(k, track) {
  const p = track.at(k.s, 0);
  Object.assign(k, { x: p.x, z: p.z, h: p.h, vx: 0, vz: 0, speed: 0, drift: 0, spin: 0, lift: 0, climb: 0, air: 0, shot: null });
  locate(k, track);
  remember(k);
}

// Karts in these modes cannot be stopped by others.
export const strength = (k) => (k.ride > 0 ? 3 : k.monster > 0 ? 2 : k.ram > 0 ? 1 : 0);
export const radiusOf = (k) => (k.monster > 0 ? 2.1 : RADIUS);

export function hitKart(k, how = 'spin') {
  if (k.safe > 0) return null;
  if (k.ride > 0 || k.monster > 0) {
    k.safe = 0.4;
    return 'block';
  }
  k.safe = 2.6;
  if (k.shield > 0) {
    k.shield = 0;
    return 'block';
  }
  Object.assign(k, { spin: 1.2, boost: 0, drift: 0, charge: 0, ram: 0 });
  if (how === 'crush') Object.assign(k, { spin: 0, flat: 1.8 });
  return 'hit';
}

// Holding the drift button hops and, once the kart is steered, slides. Letting
// go ends the slide and pays out the turbo.
function updateDrift(k, input, dt) {
  const pressed = input.drift && !k.driftHeld;
  k.driftHeld = !!input.drift;
  if (!input.drift) {
    if (k.drift && k.charge >= TURBO[0]) {
      k.boost = Math.max(k.boost, k.charge >= TURBO[1] ? 1.4 : 0.8);
      k.turbo = 'mini';
    }
    k.drift = 0;
    k.armed = false;
    return;
  }
  if (pressed) {
    k.armed = true;
    if (k.speed > 10) k.hop = HOP_TIME;
  }
  if (input.brake) k.armed = false;
  if (!k.armed || k.speed < 13 || (k.offroad && !k.monster)) k.drift = 0;
  else if (k.drift) k.charge += dt;
  else if (k.speed > 17 && Math.abs(input.steer) > 0.25) {
    k.drift = Math.sign(input.steer);
    k.charge = 0;
  }
}

// Ramps lift the kart; behind their edge it flies until it meets the road again.
function fly(k, track, dt) {
  const f = track.featureAt(k.s, k.lateral);
  const into = f ? (((k.s - f.s) % track.length) + track.length) % track.length : 0;
  const floor = f?.kind === 'ramp' ? into * RAMP_SLOPE : 0;
  const before = k.zone;
  k.landed = 0;
  if (k.air > 0) {
    k.air += dt;
    k.climb -= track.gravity * dt;
    k.lift += k.climb * dt;
    if (k.lift <= floor) {
      k.landed = k.air;
      Object.assign(k, { air: 0, climb: 0, lift: floor });
      if (k.landed > 0.55 && k.spin === 0) {
        k.boost = Math.max(k.boost, 0.5);
        k.turbo = 'jump';
      }
    }
  } else if (floor >= k.lift - 0.1) {
    const lift = Math.min(floor, k.lift + 18 * dt); // softens driving into the side of a ramp
    if (dt > 0) k.climb = floor > 0 ? Math.max(0, Math.min(LEAP, k.vx * k.tx + k.vz * k.tz)) * RAMP_SLOPE : 0;
    k.lift = lift;
  } else k.air = dt;
  if (f?.kind === 'bounce' && k.air === 0 && dt > 0 && k.ride <= 0 && Math.hypot(k.vx, k.vz) > 6) {
    Object.assign(k, { climb: BOUNCE * track.gravity, air: dt, drift: 0 });
    k.turbo = 'bounce';
  }
  k.y += k.lift;
  k.zone = k.lift > 0.05 ? null : f?.kind ?? null;
  if (k.zone === 'boost' && before !== 'boost' && k.spin === 0) {
    k.boost = Math.max(k.boost, 1);
    k.turbo = 'pad';
  }
}

// The winner's lap of honour ends at the side of the road, spinning in smoke.
const BURNOUT_SPIN = 6.5;
function burnout(k, track, dt) {
  k.burnout += dt;
  const v = Math.max(0, k.speed - 26 * dt);
  const side = k.lateral < 0 ? -1 : 1;
  const lateral = k.lateral + (side * (track.half - 1) - k.lateral) * Math.min(1, dt * 1.6);
  const p = track.at(k.s + v * dt, lateral);
  k.h += side * BURNOUT_SPIN * Math.min(1, k.burnout) * dt;
  Object.assign(k, { x: p.x, z: p.z, vx: p.tx * v, vz: p.tz * v, speed: v, steer: -side, drift: 0, boost: 0, spin: 0, flat: 0, safe: 1 });
  locate(k, track);
  fly(k, track, dt);
}

// On the big rocket: it knows the way, the stick only picks the lane.
function rideRocket(k, input, track, dt) {
  const v = Math.min(RIDE_SPEED + MAX_SPEED * (KARTS[k.kart].top - 1), Math.max(k.speed, 20) + 90 * dt);
  const lane = Math.max(-5, Math.min(5, k.lateral + (input.steer * 9 - k.lateral * 0.8) * dt));
  const lateral = Math.abs(k.lateral) > 5 ? k.lateral - Math.sign(k.lateral) * 14 * dt : lane;
  const p = track.at(k.s + v * dt, lateral);
  k.h += Math.atan2(Math.sin(p.h - k.h), Math.cos(p.h - k.h)) * Math.min(1, dt * 12);
  Object.assign(k, { x: p.x, z: p.z, vx: p.tx * v, vz: p.tz * v, speed: v, drift: 0, armed: false, spin: 0, flat: 0 });
  k.steer += (input.steer - k.steer) * Math.min(1, dt * 14);
  locate(k, track);
  fly(k, track, dt);
  if (k.ride === 0) k.boost = Math.max(k.boost, 0.5); // rolls out instead of stopping dead
}

// Out of a cannon: in a high arc along the road.
const SHOT_SPEED = 72;
const SHOT_HIGH = 13;
function shoot(k, track, dt) {
  k.shot.left -= SHOT_SPEED * dt;
  const u = 1 - Math.max(0, k.shot.left) / k.shot.run;
  const p = track.at(k.s + SHOT_SPEED * dt, k.lateral * (1 - Math.min(1, dt * 2)));
  k.h += Math.atan2(Math.sin(p.h - k.h), Math.cos(p.h - k.h)) * Math.min(1, dt * 12);
  Object.assign(k, { x: p.x, z: p.z, vx: p.tx * SHOT_SPEED, vz: p.tz * SHOT_SPEED, speed: SHOT_SPEED, spin: 0, flat: 0, drift: 0, armed: false, zone: null, landed: 0 });
  locate(k, track);
  k.lift = SHOT_HIGH * 4 * u * (1 - u) + 1.2 * (1 - u);
  k.air += dt;
  k.y += k.lift;
  if (k.shot.left > 0) return;
  Object.assign(k, { shot: null, lift: 0, climb: 0, landed: k.air, air: 0, boost: Math.max(k.boost, 0.8) });
}

export function stepKart(k, input, track, dt, speedMul = 1) {
  const type = KARTS[k.kart];
  remember(k);
  const riding = k.ride > 0;
  for (const t of ['boost', 'spin', 'safe', 'shield', 'hop', 'ride', 'monster', 'ram', 'flat']) k[t] = Math.max(0, k[t] - dt);
  k.bump = 0;
  if (k.shot) return void shoot(k, track, dt);
  if (riding) return void rideRocket(k, input, track, dt);
  if (k.burnout > 0) return void burnout(k, track, dt);

  const spinning = k.spin > 0;
  const use = spinning ? { steer: 0, gas: false, brake: false, drift: false } : input;
  k.steer += (use.steer - k.steer) * Math.min(1, dt * 14);
  const flying = k.air > 0;
  const slick = k.zone === 'ice' && !k.monster;
  if (!flying) updateDrift(k, use, dt);

  let fx = Math.sin(k.h); let fz = Math.cos(k.h);
  const v = k.vx * fx + k.vz * fz;

  // Turning
  const roll = clamp(Math.abs(v) / 9, 0, 1) * (v < -0.5 ? -1 : 1);
  const turn = k.drift
    ? k.drift * (DRIFT_TURN + DRIFT_STEER * k.steer * k.drift) * clamp(v / MAX_SPEED, 0.6, 1.15)
    : k.steer * TURN * type.turn * (1 - 0.32 * clamp(v / MAX_SPEED, 0, 1)) * roll;
  k.h -= turn * (flying ? 0.5 : slick ? 0.8 : 1) * dt;
  fx = Math.sin(k.h); fz = Math.cos(k.h);

  // Along and across the kart
  let along = k.vx * fx + k.vz * fz;
  let across = k.vx * -fz + k.vz * fx;
  const boosting = k.boost > 0;
  const soft = k.zone === 'sand' || k.zone === 'mud';
  const slow = k.flat > 0 ? 0.42 : flying || k.monster ? 1 : k.offroad ? 0.48 * type.soft : soft ? 0.6 * type.soft : 1;
  const mode = k.ram > 0 ? 1.14 : k.monster > 0 ? 1.04 : 1;
  const road = MAX_SPEED * type.top * speedMul * mode;
  const top = k.flat > 0 || !boosting ? road * slow : road + BOOST * speedMul * mode;
  if (spinning) along -= along * 1.9 * dt;
  else if (flying) { /* no wheels on the ground: neither pedal does anything */ }
  else if (use.brake) along = along > 0.5 ? along - 52 * dt : Math.max(REVERSE, along - 14 * dt);
  else if (use.gas || boosting) {
    const push = boosting ? 85 : ACCEL * type.push * (1 - along / top) + 2.5;
    if (along < top) along = Math.min(top, along + push * dt);
  } else {
    const drag = 9 * dt;
    along = Math.abs(along) <= drag ? 0 : along - Math.sign(along) * drag;
  }
  if (along > top && !flying) along = Math.max(top, along - (slow < 1 ? 40 : 22) * dt);
  across *= Math.exp(-(flying ? 1.5 : slick ? (k.drift ? 2.8 : 1.3) : (k.drift ? 3.2 : 7.5) * type.grip) * dt);

  k.vx = fx * along - fz * across;
  k.vz = fz * along + fx * across;
  k.x += k.vx * dt;
  k.z += k.vz * dt;
  locate(k, track);

  // Barriers
  const over = Math.abs(k.lateral) - (track.wall - RADIUS);
  if (over > 0) {
    const side = Math.sign(k.lateral);
    const nx = -k.tz * side; const nz = k.tx * side; // points out of the track
    k.x -= nx * over;
    k.z -= nz * over;
    const out = k.vx * nx + k.vz * nz;
    if (out > 0) {
      k.vx -= nx * out * 1.35;
      k.vz -= nz * out * 1.35;
      const keep = Math.exp(-out * 0.02);
      k.vx *= keep; k.vz *= keep;
      k.bump = out;
      if (out > 4) k.drift = 0;
      // Turn the nose along the barrier so nobody gets stuck facing it.
      const along2 = Math.atan2(k.tx, k.tz);
      const off = Math.atan2(Math.sin(k.h - along2), Math.cos(k.h - along2));
      if (Math.abs(off) < 1.9) k.h -= off * Math.min(1, dt * 5);
    }
    locate(k, track);
  }
  fly(k, track, dt);
  k.speed = k.vx * Math.sin(k.h) + k.vz * Math.cos(k.h);
}

// Returns { a, b, closing } per collision; a kart in a stronger mode also gets
// { winner, loser, how } and drives on as if nothing had happened.
export function collideKarts(karts) {
  const hits = [];
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i]; const b = karts[j];
      if (Math.abs(a.lift - b.lift) > 1.3 || a.burnout || b.burnout) continue; // one flies over the other
      const reach = radiusOf(a) + radiusOf(b);
      let dx = b.x - a.x; let dz = b.z - a.z;
      const gap = Math.hypot(dx, dz);
      if (gap >= reach) continue;
      if (gap < 1e-4) { dx = Math.cos(a.h); dz = -Math.sin(a.h); } else { dx /= gap; dz /= gap; }
      const closing = (a.vx - b.vx) * dx + (a.vz - b.vz) * dz;

      const [winner, loser] = strength(a) > strength(b) ? [a, b] : [b, a];
      const side = winner === a ? 1 : -1;
      // The ram sits at the front, so it only works on karts ahead.
      const ahead = (Math.sin(winner.h) * dx + Math.cos(winner.h) * dz) * side;
      const wins = strength(a) !== strength(b) && (winner.ram <= 0 || strength(winner) > 1 || ahead > 0.25);
      const push = reach - gap + 0.001;
      if (wins) {
        loser.x += dx * push * side; loser.z += dz * push * side;
        const how = winner.monster > 0 && winner.ride <= 0 ? 'crush' : 'ram';
        if (loser.safe <= 0 && how === 'ram') { loser.vx = winner.vx * 0.7 + dx * side * 16; loser.vz = winner.vz * 0.7 + dz * side * 16; }
        hits.push({ a, b, closing, winner, loser, how });
        continue;
      }
      a.x -= dx * push * 0.5; a.z -= dz * push * 0.5;
      b.x += dx * push * 0.5; b.z += dz * push * 0.5;
      if (closing <= 0) continue;
      const kick = closing * 0.8;
      a.vx -= dx * kick; a.vz -= dz * kick;
      b.vx += dx * kick; b.vz += dz * kick;
      hits.push({ a, b, closing });
    }
  }
  return hits;
}
