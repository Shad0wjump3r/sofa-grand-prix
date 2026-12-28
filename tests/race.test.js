import test from 'node:test';
import assert from 'node:assert/strict';
import { createTrack } from '../public/game/track.js';
import { sunnyValley, TRACKS } from '../public/game/trackData.js';
import { Race, fillGrid } from '../public/game/race.js';
import { ITEMS, rollItem } from '../public/game/items.js';

const track = createTrack(sunnyValley);
const DT = 1 / 120;
function rngFrom(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const NONE = { steer: 0, gas: false, brake: false, use: false };
const human = (id, color = 0) => ({ id, name: id, color, human: true });
function newRace(humans = [], opts = {}) {
  return new Race({ track, entrants: fillGrid(humans, opts.size ?? 6), rng: rngFrom(opts.seed ?? 1), ...opts });
}
function run(race, seconds, inputs = {}, each) {
  const events = [];
  for (let t = 0; t < seconds; t += DT) {
    race.step(DT, (id) => (typeof inputs[id] === 'function' ? inputs[id]() : inputs[id]) ?? NONE);
    events.push(...race.drainEvents());
    if (each?.() === false) break;
  }
  return events;
}
function started(humans, opts) {
  const race = newRace(humans, opts);
  while (race.phase === 'countdown') race.step(DT, () => NONE);
  race.drainEvents();
  return race;
}
// Two still karts on an empty road: b is 20 ahead of a.
function duel() {
  const race = started([human('a'), human('b', 1)], { size: 2 });
  const [a, b] = ['a', 'b'].map((id) => race.kart(id));
  race.moveKart(a, 60, 0);
  race.moveKart(b, 80, 0);
  return { race, a, b };
}

test('the grid is filled to six with unique colours, ids and computer drivers', () => {
  const g = fillGrid([human('a', 3)]);
  assert.equal(g.length, 6);
  assert.equal(new Set(g.map((e) => e.color)).size, 6);
  assert.equal(new Set(g.map((e) => e.id)).size, 6);
  assert.equal(g.filter((e) => e.human).length, 1);
});

test('nobody moves during the countdown, which counts 3, 2, 1, go', () => {
  const race = newRace([human('a')]);
  const before = race.karts.map((k) => k.x);
  const events = run(race, 10, { a: { ...NONE, gas: true } }, () => race.phase === 'countdown');
  assert.deepEqual(events.filter((e) => e.type === 'count').map((e) => e.n), [3, 2, 1]);
  assert.ok(events.some((e) => e.type === 'go'));
  assert.deepEqual(race.karts.map((k) => k.x), before);
});

test('pressing the accelerator just before go gives a rocket start, holding it does not', () => {
  const race = newRace([human('a'), human('b', 1)], { size: 2 });
  while (race.phase === 'countdown') {
    race.step(DT, (id) => ({ ...NONE, gas: id === 'b' || race.countdown < 0.4 }));
  }
  assert.ok(race.kart('a').boost > 0);
  assert.equal(race.kart('b').boost, 0);
});

for (const data of TRACKS) {
  test(`${data.name}: six computer drivers finish three laps on the road in good time`, () => {
    const t = createTrack(data);
    for (const seed of [1, 2]) {
      const race = started([], { seed, track: t });
      let grass = 0; let steps = 0;
      run(race, 260, {}, () => {
        for (const k of race.karts) {
          assert.ok(Math.abs(k.lateral) <= t.wall + 0.01);
          steps++; if (k.offroad) grass++;
        }
        return race.karts.some((k) => !k.finished);
      });
      assert.ok(race.karts.every((k) => k.finished), `seed ${seed}: ${race.karts.map((k) => k.dist | 0)}`);
      assert.ok(race.time > 90 && race.time < 240, `time ${race.time}`);
      assert.ok(grass / steps < 0.05, `grass share ${grass / steps}`);
      assert.deepEqual(race.karts.map((k) => k.finished.place).sort(), [1, 2, 3, 4, 5, 6]);
    }
  });
}

test('a box spins the roulette, then gives an item, and comes back after 5 s', () => {
  const { race, a } = duel();
  const box = race.boxes[0];
  race.moveKart(a, box.s, box.lateral);
  const ev = run(race, 0.05);
  assert.ok(ev.some((e) => e.type === 'pickup' && e.id === 'a'));
  assert.ok(box.gone > 0);
  assert.ok(a.roulette > 0);
  assert.equal(a.item, null);
  race.moveKart(a, box.s + 30, 0);
  run(race, 1.7);
  assert.ok(ITEMS.includes(a.item));
  assert.ok(box.gone > 0);
  run(race, 3.6);
  assert.equal(box.gone, 0);
});

test('a kart that already holds an item leaves the box standing', () => {
  const { race, a } = duel();
  a.item = 'oil';
  race.moveKart(a, race.boxes[0].s, race.boxes[0].lateral);
  run(race, 0.05);
  assert.equal(race.boxes[0].gone, 0);
});

test('a rocket spins the kart ahead', () => {
  const { race, a, b } = duel();
  race.moveKart(b, 110, 5);
  a.item = 'rocket';
  const ev = run(race, 3, { a: { ...NONE, use: true } });
  assert.ok(ev.some((e) => e.type === 'hit' && e.id === 'b' && e.by === 'a'));
  assert.ok(!ev.some((e) => e.type === 'hit' && e.id === 'a'));
  assert.equal(a.item, null);
  assert.equal(race.rockets.length, 0);
});

test('a rocket works across the start line', () => {
  const { race, a, b } = duel();
  race.moveKart(a, -15, 0);
  race.moveKart(b, 15, -4);
  a.item = 'rocket';
  const ev = run(race, 3, { a: { ...NONE, use: true } });
  assert.ok(ev.some((e) => e.type === 'hit' && e.id === 'b'));
});

test('a rocket from the leader disappears by itself', () => {
  const { race, b } = duel();
  b.item = 'rocket';
  race.moveKart(b, 200, 0);
  run(race, 10, { b: { ...NONE, use: true } });
  assert.equal(race.rockets.length, 0);
});

test('oil spins whoever drives over it, but not the owner right away', () => {
  const { race, a, b } = duel();
  b.item = 'oil';
  let ev = run(race, 0.3, { b: { ...NONE, use: true } });
  assert.equal(race.oils.length, 1);
  assert.ok(!ev.some((e) => e.type === 'hit'));
  race.moveKart(b, 300, 0);
  const oil = race.oils[0];
  race.moveKart(a, oil.s - 6, oil.lateral);
  ev = run(race, 3, { a: { ...NONE, gas: true } });
  assert.ok(ev.some((e) => e.type === 'hit' && e.id === 'a' && e.by === 'b'));
  assert.equal(race.oils.length, 0);
});

test('boost raises speed and shield blocks a rocket', () => {
  const { race, a, b } = duel();
  race.moveKart(b, 300, 0);
  a.item = 'boost';
  run(race, 0.8, { a: { ...NONE, use: true } });
  assert.ok(a.speed > 38, `${a.speed}`);
  race.moveKart(a, 260, 0); a.boost = 0;
  a.item = 'rocket'; b.item = 'shield';
  const ev = run(race, 2, { a: { ...NONE, use: true }, b: { ...NONE, use: true } });
  assert.ok(ev.some((e) => e.type === 'block' && e.id === 'b'));
  assert.ok(!ev.some((e) => e.type === 'hit'));
});

test('karts at the back get stronger items', () => {
  const count = (place) => {
    const rng = rngFrom(5); const c = Object.fromEntries(ITEMS.map((i) => [i, 0]));
    for (let i = 0; i < 1000; i++) c[rollItem(place, rng)]++;
    return c;
  };
  assert.equal(count(0).rocket, 0);
  assert.equal(count(0).ride, 0);
  assert.ok(count(1).ride > 60 && count(0.6).monster > 50 && count(0.4).ram > 50);
  assert.equal(count(1).oil, 0);
  assert.ok(count(1).rocket > 80);
});

test('standings follow distance, with finished karts first', () => {
  const { race, a, b } = duel();
  assert.deepEqual(race.standings().map((k) => k.id), ['b', 'a']);
  race.moveKart(a, track.length * 3 - 1, 0);
  run(race, 1.5, { a: { ...NONE, gas: true } });
  assert.ok(a.finished);
  race.moveKart(b, track.length * 3 - 60, 0);
  assert.deepEqual(race.standings().map((k) => k.id), ['a', 'b']);
});

test('the race ends 30 s after the first human, or at once when all humans are in', () => {
  const { race, a, b } = duel();
  race.moveKart(a, track.length * 3 - 1, 0);
  run(race, 25, { a: { ...NONE, gas: true } });
  assert.equal(race.phase, 'racing');
  run(race, 7);
  assert.equal(race.phase, 'done');
  assert.equal(b.finished, null);

  const two = duel();
  for (const k of [two.a, two.b]) two.race.moveKart(k, track.length * 3 - 1, k === two.a ? 4 : -4);
  const ev = run(two.race, 2, { a: { ...NONE, gas: true }, b: { ...NONE, gas: true } });
  assert.equal(two.race.phase, 'done');
  assert.equal(ev.filter((e) => e.type === 'done').length, 1);
});

test('a computer driver takes over a dropped player and hands back control', () => {
  const race = started([human('a')]);
  race.setHuman('a', false);
  const a = race.kart('a');
  const { dist } = a;
  run(race, 5);
  assert.ok(a.dist > dist + 80);
  race.setHuman('a', true);
  run(race, 8);
  assert.ok(Math.abs(a.speed) < 1);
});

test('a dropped player facing the wrong way at the wall gets going again', () => {
  const race = started([human('a')]);
  const a = race.kart('a');
  race.moveKart(a, 500, 13);
  a.h += 2.6;
  race.setHuman('a', false);
  const { dist } = a;
  run(race, 10);
  assert.ok(a.dist > dist + 100, `${a.dist - dist}`);
});

test('ride, monster and ram start with the item button and end by themselves', () => {
  for (const item of ['ride', 'monster', 'ram']) {
    const { race, a, b } = duel();
    race.moveKart(b, 700, 0);
    a.item = item;
    run(race, 0.1, { a: { ...NONE, use: true } });
    assert.ok(a[item] > 3, item);
    assert.equal(a.item, null);
    run(race, 12, { a: NONE });
    assert.equal(a[item], 0);
  }
});

test('ramming a kart spins it and reports who did it', () => {
  const { race, a, b } = duel();
  a.ram = 5;
  const ev = run(race, 2, { a: { ...NONE, gas: true } });
  assert.ok(ev.some((e) => e.type === 'hit' && e.id === 'b' && e.by === 'a' && e.how === 'ram'));
  assert.ok(!ev.some((e) => e.type === 'hit' && e.id === 'a'));
});

test('a monster truck crushes and ignores oil', () => {
  const { race, a } = duel();
  a.monster = 6;
  race.oils.push({ key: 99, owner: 'b', age: 5, s: 70, lateral: 0, ...track.at(70, 0) });
  const ev = run(race, 2.5, { a: { ...NONE, gas: true } });
  assert.ok(ev.some((e) => e.type === 'hit' && e.id === 'b' && e.how === 'crush'));
  assert.equal(a.spin, 0);
});

test('every turbo is announced with its reason', () => {
  const race = newRace([human('a')]);
  const ev = [];
  while (race.phase === 'countdown') { race.step(DT, () => ({ ...NONE, gas: race.countdown < 0.4 })); ev.push(...race.drainEvents()); }
  assert.ok(ev.some((e) => e.type === 'turbo' && e.id === 'a' && e.kind === 'start'));
  const a = race.kart('a');
  Object.assign(a, { drift: 1, charge: 1.2, driftHeld: true, boost: 0 });
  assert.ok(run(race, 0.05, { a: { ...NONE, gas: true } }).some((e) => e.type === 'turbo' && e.kind === 'mini'));
});
