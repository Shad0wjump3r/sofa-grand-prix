import test from 'node:test';
import assert from 'node:assert/strict';
import { createTrack } from '../public/game/track.js';
import { TRACKS } from '../public/game/trackData.js';
import { KARTS } from '../public/game/karts.js';
import { MAX_SPEED, createKart, stepKart } from '../public/game/kart.js';
import { Race, fillGrid } from '../public/game/race.js';
import { Championship } from '../public/game/championship.js';

const DT = 1 / 120;
const track = createTrack(TRACKS[0]);
const human = (id, kart = 0, color = 0) => ({ id, name: id, color, human: true, kart });
const straight = [...track.samples].sort((a, b) => Math.abs(a.curve) - Math.abs(b.curve))[0].s;

function topSpeed(kart, lateral = 0) {
  const k = createKart(human('a', kart), track, straight, lateral);
  for (let t = 0; t < 8; t += DT) {
    stepKart(k, { gas: true, steer: 0 }, track, DT);
    Object.assign(k, { ...track.at(straight, lateral), vx: track.at(straight, 0).tx * k.speed, vz: track.at(straight, 0).tz * k.speed, i: 0 });
    const p = track.at(straight, lateral); Object.assign(k, { x: p.x, z: p.z, h: p.h, i: track.project(p.x, p.z).i });
  }
  return k.speed;
}

test('there are three karts, each faster than the one before, and the first is the old one', () => {
  assert.deepEqual(KARTS.map((k) => k.name), ['Beginner', 'Pro', 'Expert']);
  const [a, b, c] = [0, 1, 2].map((i) => topSpeed(i));
  assert.ok(Math.abs(a - MAX_SPEED) < 1.5, `beginner ${a}`);
  assert.ok(b > a * 1.07 && c > b * 1.07, `${a} ${b} ${c}`);
});

test('faster karts are harder: they need more room to turn', () => {
  const radius = KARTS.map((_, i) => {
    const k = createKart(human('a', i), track, straight, 0);
    const v = MAX_SPEED * KARTS[i].top;
    Object.assign(k, { vx: Math.sin(k.h) * v, vz: Math.cos(k.h) * v, speed: v, steer: 1 });
    const h = k.h;
    for (let t = 0; t < 0.4; t += DT) stepKart(k, { gas: true, steer: 1 }, track, DT);
    return (v * 0.4) / Math.abs(k.h - h);
  });
  assert.ok(radius[1] > radius[0] * 1.05 && radius[2] > radius[1] * 1.05, `${radius}`);
});

test('computer drivers get the karts the players chose', () => {
  assert.deepEqual(fillGrid([human('a', 2)]).map((d) => d.kart), [2, 2, 2, 2, 2, 2]);
  assert.deepEqual(new Set(fillGrid([human('a', 0), human('b', 1, 1)]).map((d) => d.kart)), new Set([0, 1]));
  assert.deepEqual(new Set(fillGrid([]).map((d) => d.kart)), new Set([0, 1, 2]));
});

test('a championship takes over a new kart between races', () => {
  const cup = new Championship([human('a', 0)], 4);
  assert.ok(cup.entrants().every((d) => d.kart === 0));
  cup.update([human('a', 2)]);
  assert.ok(cup.entrants().every((d) => d.kart === 2));
});

for (const data of TRACKS) {
  test(`${data.name}: a field of each kart gets round, and the faster kart wins time`, () => {
    const times = KARTS.map((_, kart) => {
      const race = new Race({ track: createTrack(data), laps: 1, rng: () => 0.5, entrants: fillGrid([]).map((d) => ({ ...d, kart })) });
      let off = 0; let n = 0;
      for (let t = 0; t < 130 && race.phase !== 'done'; t += DT) {
        race.step(DT, () => ({}));
        race.drainEvents();
        for (const k of race.karts) { n++; if (k.offroad) off++; }
      }
      assert.equal(race.phase, 'done', `${KARTS[kart].name} did not finish`);
      assert.ok(off / n < 0.09, `${KARTS[kart].name}: ${(off / n * 100).toFixed(1)}% beside the road`);
      return race.karts.reduce((a, k) => a + k.finished.time, 0) / 6;
    });
    assert.ok(times[1] < times[0] * 0.97 && times[2] < times[1] * 0.97, times.map((t) => t.toFixed(1)).join(' '));
  });
}
