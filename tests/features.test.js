import test from 'node:test';
import assert from 'node:assert/strict';
import { createTrack } from '../public/game/track.js';
import { TRACKS } from '../public/game/trackData.js';
import { Race, fillGrid } from '../public/game/race.js';
import { MAX_SPEED, createKart, placeKart, stepKart } from '../public/game/kart.js';

const DT = 1 / 120;
const GAS = { steer: 0, gas: true, brake: false };
const [valley, beach, snow, space] = TRACKS.map(createTrack);
const first = (track, kind) => track.features.find((f) => f.kind === kind);

// A kart at full speed, 12 m in front of a feature and in line with it.
function before(track, f, speed = MAX_SPEED, off = 12) {
  const k = createKart({ id: 'a', name: 'A', color: 0, human: true }, track, f.s - off, f.lateral);
  k.s = track.project(k.x, k.z).s;
  k.i = track.project(k.x, k.z).i;
  Object.assign(k, { vx: k.tx * speed, vz: k.tz * speed, speed });
  return k;
}
function drive(k, track, seconds, input = GAS, each) {
  for (let t = 0; t < seconds; t += DT) { stepKart(k, input, track, DT); each?.(k, t); }
}

test('a boost pad gives one turbo, and says so', () => {
  const k = before(valley, first(valley, 'boost'));
  const turbos = []; let top = 0;
  drive(k, valley, 1.2, GAS, () => { if (k.turbo) turbos.push(k.turbo); k.turbo = null; top = Math.max(top, k.speed); });
  assert.deepEqual(turbos, ['pad']);
  assert.ok(top > MAX_SPEED * 1.2, `top ${top}`);
});

for (const [name, track, kind] of [['mud', valley, 'mud'], ['sand', beach, 'sand']]) {
  test(`${name} slows a kart down, but not a monster truck or a boost`, () => {
    const through = (more) => {
      const k = Object.assign(before(track, first(track, kind)), more);
      let low = 99;
      drive(k, track, 0.85, GAS, () => { low = Math.min(low, k.speed); });
      return low;
    };
    assert.ok(through({}) < MAX_SPEED * 0.8);
    assert.ok(through({ monster: 5 }) > MAX_SPEED * 0.95);
    assert.ok(through({ boost: 2 }) > MAX_SPEED * 0.95);
  });
}

test('ice takes away the grip', () => {
  const f = first(snow, 'ice');
  const slide = (track, lateral) => {
    const k = before(track, f, 30, -3);
    if (lateral) { const p = track.at(k.s, lateral); Object.assign(k, { x: p.x, z: p.z }); }
    let most = 0;
    drive(k, track, 0.5, { ...GAS, steer: 1 }, () => { most = Math.max(most, Math.abs(k.vx * -Math.cos(k.h) + k.vz * Math.sin(k.h))); });
    return most;
  };
  const dry = { ...snow, featureAt: () => undefined };
  assert.ok(slide(snow) > slide(dry) * 1.8, `${slide(snow)} against ${slide(dry)}`);
});

test('a ramp throws the kart into the air, further in space, and a good jump pays a boost', () => {
  const jump = (track, speed = MAX_SPEED) => {
    const k = before(track, first(track, 'ramp'), speed);
    const r = { air: 0, high: 0, turbo: null, lateral: 0 };
    drive(k, track, 4, GAS, () => { if (k.landed) r.air ||= k.landed; r.high = Math.max(r.high, k.lift); r.turbo ??= k.turbo; if (k.air) r.lateral = Math.max(r.lateral, Math.abs(k.lateral)); });
    assert.equal(k.lift, 0);
    return r;
  };
  const a = jump(snow); const b = jump(space);
  assert.ok(a.air > 0.6 && a.air < 1.3, `snow ${a.air}`);
  assert.ok(b.air > a.air * 1.3 && b.air < 2.3, `space ${b.air}`);
  assert.ok(a.high > 2.5 && a.high < 6, `height ${a.high}`);
  assert.equal(a.turbo, 'jump');
  assert.ok(jump(snow, 8).air < 0.8);
});

test('every ramp can be jumped straight ahead without leaving the road by much', () => {
  for (const track of TRACKS.map(createTrack)) {
    for (const f of track.features.filter((o) => o.kind === 'ramp')) {
      for (const speed of [MAX_SPEED, 52]) {
        const k = before(track, f, speed);
        let off = 0; let done = false;
        drive(k, track, 3, GAS, () => { if (k.air) off = Math.max(off, Math.abs(k.lateral)); if (k.landed) done = true; if (done) k.vx = k.vz = 0; });
        assert.ok(off < track.wall - 2, `${track.name} ${(f.s / track.length).toFixed(3)} at ${speed}: ${off.toFixed(1)} m beside the middle`);
      }
    }
  }
});

test('flying: no pedals, no height left after being put back on the road', () => {
  const k = before(snow, first(snow, 'ramp'));
  while (!k.air) stepKart(k, GAS, snow, DT);
  const v = k.speed;
  stepKart(k, { steer: 0, gas: false, brake: true }, snow, DT);
  assert.ok(Math.abs(k.speed - v) < 0.1);
  placeKart(k, snow);
  assert.equal(k.air, 0);
  assert.equal(k.y, snow.project(k.x, k.z).y);
});

test('the winner spins at the side of the road, also when the race is over at once; nobody else does', () => {
  const race = new Race({ track: valley, entrants: fillGrid([{ id: 'p1', name: 'A', color: 1, human: true }]), rng: () => 0.5 });
  while (race.phase !== 'racing') race.step(DT, () => ({}));
  const me = race.kart('p1');
  for (const k of race.karts) race.moveKart(k, valley.length * 3 - (k === me ? 4 : 40), 0);
  Object.assign(me, { vx: me.tx * 30, vz: me.tz * 30, speed: 30 });
  let turned = 0;
  for (let t = 0; t < 4; t += DT) { const h = me.h; race.step(DT, () => ({ steer: 0, gas: true })); turned += Math.abs(me.h - h); }
  assert.equal(race.phase, 'done');
  assert.ok(me.burnout > 2, `burnout ${me.burnout}`);
  assert.ok(turned > Math.PI * 4, `turned ${turned}`);
  assert.ok(Math.abs(me.lateral) > 5 && me.speed < 1, `lateral ${me.lateral}, speed ${me.speed}`);
  assert.equal(race.karts.filter((k) => k.burnout).length, 1);
});
