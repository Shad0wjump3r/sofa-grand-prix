import test from 'node:test';
import assert from 'node:assert/strict';
import { createTrack } from '../public/game/track.js';
import { TRACKS } from '../public/game/trackData.js';
import { MACHINES } from '../public/game/maps/machines.js';
import { Race, fillGrid } from '../public/game/race.js';
import { PRESS, bodies, createMachines, pressAt } from '../public/game/machines.js';

const DT = 1 / 120;
const GAS = { steer: 0, gas: true, brake: false };
const human = { id: 'p1', name: 'A', color: 0, human: true };
const plain = { ...TRACKS[0], features: [], boxRows: [] };
// A race with one machine on the first straight and one player `back` metres before it.
function at(kind, more = {}, { back = 20, lateral = 0, speed = 30 } = {}) {
  const track = createTrack({ ...plain, machines: [[kind, 'x', 0.035, more]] });
  const race = new Race({ track, entrants: [human], rng: () => 0.5 });
  race.phase = 'racing';
  const [m] = track.machines; const [k] = race.karts;
  m.phase = 0;
  race.moveKart(k, m.s - back, lateral);
  Object.assign(k, { vx: k.tx * speed, vz: k.tz * speed, speed });
  const events = [];
  const run = (seconds, input = GAS) => { for (let t = 0; t < seconds; t += DT) { race.step(DT, () => input); events.push(...race.drainEvents()); } return events; };
  return { race, track, m, k, run };
}
const kinds = (events) => events.map((e) => e.kind ?? e.type);

test('the first three maps are easy; every other one has at least five machines of three types', () => {
  for (const t of TRACKS.slice(0, 3)) assert.equal(t.machines.length, 0, t.name);
  for (const t of TRACKS.slice(3)) {
    assert.ok(t.machines.length >= 5, t.name);
    assert.ok(new Set(t.machines.map(([kind, , , o]) => typeOf(kind, o))).size >= 3, t.name);
  }
});

// Some kinds are two things for the players
const typeOf = (kind, o = {}) => (kind === 'press' && o.brief ? 'strike' : kind === 'crosser' && o.train ? 'train' : kind === 'geyser' && o.how ? 'eruption' : kind === 'wind' && o.steady ? 'belt' : kind === 'roller' && o.top === 2 ? 'traffic' : kind);
test('no type is on more than three maps, so that every map feels different', () => {
  const where = {};
  for (const [theme, list] of Object.entries(MACHINES)) for (const [kind, , , o] of list) (where[typeOf(kind, o)] ??= new Set()).add(theme);
  for (const t of TRACKS) for (const [kind] of t.features) if (!['boost', 'ramp'].includes(kind)) (where[kind] ??= new Set()).add(t.theme);
  for (const [type, maps] of Object.entries(where)) assert.ok(maps.size <= 3, `${type} is on ${[...maps].join(', ')}`);
});

test('a press squashes who is below it, and is a wall while it rests', () => {
  const { race, m, k, run } = at('press', {}, { back: 0, speed: 0 });
  race.clock = m.period * PRESS.fall;
  const hit = run(m.period * (PRESS.down - PRESS.fall) + 0.05, { steer: 0 }).find((e) => e.type === 'hit');
  assert.equal(hit?.how, 'crush');
  assert.ok(k.flat > 0);

  const wall = at('press', {}, { back: 12 });
  wall.race.clock = wall.m.period * (PRESS.down + 0.03);
  wall.run(0.6);
  assert.equal(pressAt(wall.m, wall.race.clock).up, 0);
  assert.ok(wall.k.dist < wall.m.s, 'stopped in front of it');
  assert.equal(wall.k.spin, 0);
});

test('a brief press only strikes; afterwards the road is free', () => {
  const { race, m, k, run } = at('press', { brief: true }, { back: 12 });
  race.clock = m.period * (PRESS.down + 0.03);
  run(0.8);
  assert.ok(k.dist > m.s);
});

test('a shield saves from a machine', () => {
  const { k, run } = at('bumper', { how: 'spin' });
  k.shield = 5;
  assert.ok(kinds(run(1)).includes('block'));
  assert.equal(k.spin, 0);
});

test('a door carries karts to its open side', () => {
  const { m, k, run } = at('door', { period: 1e6 });
  m.phase = 0.05; // stands a little to the right
  run(3);
  assert.ok(k.dist > m.s + 3, `${k.dist} against ${m.s}`);
});

test('leaping things only hit at the edges of the road', () => {
  const track = createTrack({ ...plain, machines: [['leaper', 'x', 0.12]] });
  for (let t = 0; t < 7; t += 0.05) for (const b of bodies(track.machines[0], t)) if (!b.off && Math.abs(b.lateral) < 4) assert.ok(b.y > 2.4, `${b.lateral} ${b.y}`);
});

test('a cannon shoots the kart through the air and back onto the road', () => {
  const { m, k, run } = at('cannon');
  let top = 0;
  const events = [];
  for (let i = 0; i < 30; i++) { events.push(...run(0.1)); top = Math.max(top, k.lift); events.length = 0; }
  assert.ok(top > 10);
  assert.equal(k.shot, null);
  assert.ok(k.dist > m.s + m.run);
  assert.ok(!k.offroad && k.lift < 1);
});

test('a warp gate moves the kart on, laps included', () => {
  const { m, k, run } = at('warp');
  const before = k.dist;
  const events = run(0.75);
  assert.ok(kinds(events).includes('warp'));
  assert.ok(k.dist > before + m.run + 5 && k.dist < before + m.run + 60, `${k.dist - before}`);
  assert.ok(Math.abs(k.dist - k.s) < 0.01);
});

test('bales burst, cost a little speed and come back; the golden one gives a boost', () => {
  const { m, race, k, run } = at('smash', {}, { lateral: 4.2 });
  assert.ok(kinds(run(0.8)).includes('smash'));
  assert.ok(k.speed > 15);
  assert.ok([...race.smashed.values()][0] < race.clock + 8);
  const gold = at('smash', {}, { lateral: m.lats[m.gold] });
  assert.ok(kinds(gold.run(0.8)).includes('gold'));
});

test('a trampoline and a rising column throw karts up', () => {
  for (const [kind, name] of [['bounce', 'bounce'], ['geyser', 'lift']]) {
    const { k, run } = at(kind, { open: 1 });
    let top = 0; const seen = [];
    for (let i = 0; i < 12; i++) { seen.push(...kinds(run(0.1).splice(0))); top = Math.max(top, k.lift); }
    assert.ok(seen.includes(name) && top > 1.5, `${kind} ${top}`);
  }
});

test('trains and steady belts do what they should', () => {
  const belt = at('wind', { push: 0, along: 34, steady: true, length: 60 }, { speed: 38 });
  let top = 0; for (let i = 0; i < 20; i++) { belt.run(0.1); top = Math.max(top, belt.k.speed); }
  assert.ok(top > 40, `${top}`);
  const [train] = createMachines([['crosser', 'x', 0.1, { train: 20, n: 3, gap: 8, range: 20, period: 9 }]], 1000);
  const seen = Array.from({ length: 90 }, (_, i) => bodies(train, i * 0.1).some((b) => !b.off));
  assert.ok(seen.includes(true) && seen.includes(false), 'comes and goes');
});

test('computer drivers finish every map, without getting stuck at a machine', { concurrency: true }, () => {
  for (const data of TRACKS) {
    const track = createTrack(data); const race = new Race({ track, laps: 1, entrants: fillGrid([]), rng: () => 0.4 });
    let slow = 0; let n = 0;
    while (race.phase !== 'done' && race.time < 140) { race.step(DT, () => GAS); race.drainEvents(); for (const k of race.karts) { n++; slow += race.time > 6 && k.speed < 4 && !k.spin; } }
    assert.equal(race.phase, 'done', data.name);
    assert.ok(slow / n < 0.05, `${data.name} ${slow / n}`);
  }
});
