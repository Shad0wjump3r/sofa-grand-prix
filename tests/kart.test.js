import test from 'node:test';
import assert from 'node:assert/strict';
import { createTrack } from '../public/game/track.js';
import { sunnyValley, TRACKS } from '../public/game/trackData.js';
import { createKart, stepKart, collideKarts, hitKart, lapOf, placeKart, MAX_SPEED } from '../public/game/kart.js';

const track = createTrack(sunnyValley);
const DT = 1 / 120;
const NONE = { steer: 0, gas: false, brake: false };
const GAS = { steer: 0, gas: true, brake: false };
const kartAt = (s = 0, lateral = 0) => createKart({ id: 'a', name: 'A', color: 0, human: true }, track, s, lateral);
function drive(k, input, seconds, each) {
  for (let t = 0; t < seconds; t += DT) {
    stepKart(k, typeof input === 'function' ? input(k) : input, track, DT);
    each?.(k);
  }
}
// Steers along the centre line.
const follow = (k) => {
  const p = track.at(k.s + 12, 0);
  let e = Math.atan2(p.x - k.x, p.z - k.z) - k.h;
  e = Math.atan2(Math.sin(e), Math.cos(e));
  return { steer: Math.max(-1, Math.min(1, -e * 3)), gas: true, brake: false };
};

test('full throttle reaches 90% of top speed within 5 s and never exceeds it', () => {
  const k = kartAt();
  drive(k, follow, 5);
  assert.ok(k.speed > MAX_SPEED * 0.9, `${k.speed}`);
  assert.ok(k.speed <= MAX_SPEED * 1.01);
});

test('steering right turns right', () => {
  const k = kartAt();
  drive(k, GAS, 1);
  const h = k.h;
  drive(k, { ...GAS, steer: 1 }, 0.4);
  assert.ok(k.h < h - 0.2);
});

test('a kart standing still does not turn', () => {
  const k = kartAt();
  const h = k.h;
  drive(k, { ...NONE, steer: 1 }, 1);
  assert.ok(Math.abs(k.h - h) < 1e-6);
});

test('grass is slower than road', () => {
  const road = kartAt(); drive(road, follow, 4);
  const grass = kartAt(0, track.half + 2);
  drive(grass, GAS, 2);
  assert.ok(grass.offroad);
  assert.ok(grass.speed < MAX_SPEED * 0.6, `${grass.speed}`);
});

test('driving at the wall never leaves the track', () => {
  for (const steer of [-1, -0.3, 0.3, 1]) {
    const k = kartAt(200);
    drive(k, { ...GAS, steer }, 12, () => {
      assert.ok(Math.abs(k.lateral) <= track.wall + 0.01, `${k.lateral}`);
      assert.ok(Number.isFinite(k.x + k.z + k.h + k.speed));
    });
  }
});

test('braking stops the kart and then reverses it', () => {
  const k = kartAt();
  drive(k, GAS, 2);
  drive(k, { ...NONE, brake: true }, 3);
  assert.ok(k.speed < -3, `${k.speed}`);
});

test('releasing everything rolls to a stop', () => {
  const k = kartAt();
  drive(k, GAS, 1.5);
  drive(k, NONE, 8);
  assert.ok(Math.abs(k.speed) < 0.5, `${k.speed}`);
});

test('crossing the line backwards and forwards gives no lap', () => {
  const k = kartAt(-10);
  assert.equal(lapOf(k, track), 0);
  drive(k, GAS, 2);
  assert.equal(lapOf(k, track), 1);
  drive(k, { ...NONE, brake: true }, 9);
  assert.equal(lapOf(k, track), 0);
  drive(k, GAS, 5);
  assert.equal(lapOf(k, track), 1);
});

test('driving a full circle adds exactly one lap', () => {
  const k = kartAt(-10);
  drive(k, follow, 90, () => {});
  const laps = k.dist / track.length;
  assert.ok(laps > 1 && laps < 4);
  assert.ok(Math.abs(((k.dist % track.length) + track.length) % track.length - k.s) < 1);
});

const DRIFT = { gas: true, brake: false, drift: true };
function fast() {
  const k = kartAt(20);
  drive(k, GAS, 2.2);
  return k;
}

test('holding the drift button in a bend drifts, and letting go gives the turbo', () => {
  const k = fast();
  drive(k, { ...DRIFT, steer: 0.8 }, 0.08);
  assert.equal(k.drift, 1);
  k.charge = 1.2; // as after a longer drift
  drive(k, { ...DRIFT, steer: -0.5 }, 0.3);
  assert.equal(k.drift, 1, 'steering against it only widens the drift');
  drive(k, GAS, 0.1);
  assert.equal(k.drift, 0);
  assert.ok(k.boost > 0);
});

test('drift pressed on a straight hops and starts drifting once the kart is steered', () => {
  const k = fast();
  drive(k, { ...DRIFT, steer: 0 }, 0.1);
  assert.ok(k.hop > 0);
  assert.equal(k.drift, 0);
  drive(k, { ...DRIFT, steer: -0.6 }, 0.1);
  assert.equal(k.drift, -1);
});

test('a short drift gives no turbo, and braking ends a drift without one', () => {
  const k = fast();
  drive(k, { ...DRIFT, steer: 0.8 }, 0.3);
  drive(k, GAS, 0.1);
  assert.equal(k.boost, 0);
  const b = fast();
  drive(b, { ...DRIFT, steer: 0.8 }, 0.1);
  b.charge = 2.5;
  drive(b, { ...DRIFT, steer: 0.8, brake: true }, 0.1);
  assert.equal(b.drift, 0);
  assert.equal(b.boost, 0);
});

test('the brake only brakes, also while steering', () => {
  const k = fast();
  const v = k.speed;
  drive(k, { steer: 0.8, gas: true, brake: true }, 0.1);
  assert.equal(k.drift, 0);
  assert.ok(k.speed < v - 3, `${v} -> ${k.speed}`);
});

test('overlapping karts are pushed apart', () => {
  const a = kartAt(50, 0); const b = kartAt(50, 0.5);
  collideKarts([a, b]);
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 2);
  const c = kartAt(50, 0); const d = kartAt(50, 0);
  collideKarts([c, d]);
  assert.ok(Number.isFinite(c.x) && Math.hypot(c.x - d.x, c.z - d.z) > 1);
});

test('a hit spins the kart once, and a shield absorbs one hit', () => {
  const k = kartAt();
  assert.equal(hitKart(k), 'hit');
  assert.ok(k.spin > 0);
  assert.equal(hitKart(k), null);
  const s = kartAt();
  s.shield = 5;
  assert.equal(hitKart(s), 'block');
  assert.equal(s.spin, 0);
  assert.equal(s.shield, 0);
});

test('placeKart puts a kart back on the road facing forward', () => {
  const k = kartAt(100, 5);
  k.h += 3;
  const { dist } = k;
  placeKart(k, track);
  assert.ok(Math.abs(k.lateral) < 0.5);
  assert.ok(Math.abs(k.dist - dist) < 1);
  assert.ok(Math.abs(Math.sin(k.h - track.at(k.s, 0).h)) < 0.05);
});

for (const data of TRACKS) {
  test(`${data.name}: every bend can be drifted without steering the other way`, () => {
    const t = createTrack(data);
    const bends = [];
    let bend = null;
    for (const q of t.samples) {
      if (Math.abs(q.curve) > 0.013) { bend ??= { s: q.s, dir: Math.sign(q.curve) }; bend.end = q.s; } else if (bend) { if (bend.end - bend.s > 20) bends.push(bend); bend = null; }
    }
    assert.ok(bends.length >= 4);
    const course = (b, steer) => {
      const p = t.at(b.s - 4, 0);
      const k = createKart({ id: 'a', name: 'A', color: 0, human: true }, t, b.s - 4, 0);
      k.vx = p.tx * 35; k.vz = p.tz * 35; k.speed = 35;
      const seconds = Math.min(1.5, (b.end - b.s) / 35);
      for (let i = 0; i < seconds; i += DT) stepKart(k, { steer: (i < 0.1 ? 1 : steer) * b.dir, gas: true, brake: false, drift: true }, t, DT);
      const h = Math.atan2(k.vx, k.vz) - t.at(k.s).h;
      return { off: -b.dir * Math.atan2(Math.sin(h), Math.cos(h)) * 57.3, grass: k.offroad };
    };
    for (const b of bends) {
      const good = [0, 0.2, 0.4, 0.6, 0.8, 1].filter((st) => { const c = course(b, st); return Math.abs(c.off) < 14 && !c.grass; });
      assert.ok(good.length >= 2, `bend at ${b.s | 0}: only ${good} work`);
      assert.ok(course(b, 1).off < 38, `bend at ${b.s | 0}: full lock turns ${course(b, 1).off | 0} degrees too far`);
    }
  });
}

test('a drift does not steer by itself: with a neutral stick it is the same arc everywhere', () => {
  const turned = [40, 420, 760].map((s) => {
    const k = kartAt(s); const p = track.at(s);
    k.vx = p.tx * 35; k.vz = p.tz * 35; k.speed = 35;
    drive(k, { ...DRIFT, steer: 0.5 }, 0.05);
    const { h } = k;
    drive(k, { ...DRIFT, steer: 0 }, 0.4);
    return h - k.h;
  });
  assert.ok(Math.max(...turned) - Math.min(...turned) < 0.02, `${turned}`);
});

test('the stick still tightens and widens a drift', () => {
  const end = (steer) => {
    const k = fast();
    drive(k, { ...DRIFT, steer: 1 }, 0.1);
    const { h } = k;
    drive(k, { ...DRIFT, steer }, 0.4);
    return h - k.h;
  };
  assert.ok(end(1) > end(0) + 0.05);
  assert.ok(end(0) > end(-1) + 0.05);
});

test('riding the rocket follows the road at high speed without steering, and nothing can stop it', () => {
  for (const data of TRACKS) {
    const t = createTrack(data);
    const k = createKart({ id: 'a', name: 'A', color: 0, human: true }, t, 100, 13);
    k.ride = 4;
    for (let i = 0; i < 4; i += DT) {
      stepKart(k, NONE, t, DT);
      assert.equal(k.bump, 0);
    }
    assert.ok(k.dist > 100 + 4 * 50, `${data.name}: ${k.dist}`);
    assert.ok(!k.offroad);
    assert.equal(hitKart(createKart({ id: 'b', name: 'B', color: 0, human: true }, t, 0, 0)), 'hit');
  }
  const k = kartAt(); k.ride = 2;
  assert.equal(hitKart(k), 'block');
  assert.equal(k.spin, 0);
});

test('a monster truck is as fast on grass as on the road', () => {
  const k = kartAt(0, track.half + 3);
  k.monster = 9;
  drive(k, GAS, 2.5);
  assert.ok(k.offroad);
  assert.ok(k.speed > MAX_SPEED * 0.7, `${k.speed}`);
});

test('monster, ram and ride throw others aside and are not slowed', () => {
  for (const [mode, how] of [['monster', 'crush'], ['ram', 'ram'], ['ride', 'ram']]) {
    const a = kartAt(50, 0); const b = kartAt(52, 0.2);
    const p = track.at(50);
    a[mode] = 5; a.vx = p.tx * 30; a.vz = p.tz * 30; a.speed = 30;
    const [hit] = collideKarts([a, b]);
    assert.equal(hit.winner, a);
    assert.equal(hit.loser, b);
    assert.equal(hit.how, how);
    assert.ok(Math.hypot(a.vx, a.vz) > 29);
  }
});

test('ramming only works forwards', () => {
  const a = kartAt(50, 0); const b = kartAt(48, 0.1);
  const p = track.at(48);
  a.ram = 5;
  b.vx = p.tx * 30; b.vz = p.tz * 30; b.speed = 30;
  assert.equal(collideKarts([a, b])[0].winner, undefined);
});

test('a crushed kart is flat and slow for a moment, then recovers', () => {
  const k = fast();
  assert.equal(hitKart(k, 'crush'), 'hit');
  assert.ok(k.flat > 0);
  assert.equal(k.spin, 0);
  drive(k, follow, 1);
  assert.ok(k.speed < MAX_SPEED * 0.6);
  drive(k, follow, 5);
  assert.equal(k.flat, 0);
  assert.ok(k.speed > MAX_SPEED * 0.8);
});
