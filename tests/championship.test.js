import test from 'node:test';
import assert from 'node:assert/strict';
import { Championship, POINTS } from '../public/game/championship.js';

const human = (id, color) => ({ id, name: id.toUpperCase(), color });
const standing = (ids) => ids.map((id) => ({ id }));

test('points go down with the place, and winning is worth clearly more', () => {
  assert.equal(POINTS.length, 6);
  for (let i = 1; i < 6; i++) assert.ok(POINTS[i] < POINTS[i - 1]);
});

test('a championship keeps the same six drivers through four rounds', () => {
  const c = new Championship([human('a', 0), human('b', 1)], 4);
  const first = c.entrants().map((e) => e.id).sort();
  assert.equal(first.length, 6);
  c.score(standing(c.entrants().map((e) => e.id)));
  assert.deepEqual(c.entrants().map((e) => e.id).sort(), first);
  assert.equal(new Set(c.entrants().map((e) => e.color)).size, 6);
});

test('the ranking adds up points and shows what the last round gave', () => {
  const c = new Championship([human('a', 0), human('b', 1)], 4);
  c.score(standing(['a', 'b', 'cpu1', 'cpu2', 'cpu3', 'cpu4']));
  c.score(standing(['b', 'cpu1', 'a', 'cpu2', 'cpu3', 'cpu4']));
  const table = c.ranking();
  assert.deepEqual(table.slice(0, 2).map((r) => [r.id, r.points, r.gained]), [
    ['b', POINTS[1] + POINTS[0], POINTS[0]], ['a', POINTS[0] + POINTS[2], POINTS[2]],
  ]);
  assert.equal(table[0].before, 1, 'was second before this round');
});

test('equal points are decided by the better places, then by the last round', () => {
  const c = new Championship([human('a', 0), human('b', 1)], 4);
  c.score(standing(['a', 'b', 'cpu1', 'cpu2', 'cpu3', 'cpu4']));
  c.score(standing(['b', 'a', 'cpu1', 'cpu2', 'cpu3', 'cpu4']));
  assert.equal(c.ranking()[0].id, 'b');
});

test('it is over after the last round', () => {
  const c = new Championship([human('a', 0)], 2);
  const ids = c.entrants().map((e) => e.id);
  assert.equal(c.round, 0);
  c.score(standing(ids));
  assert.equal(c.round, 1);
  assert.equal(c.over, false);
  c.score(standing(ids));
  assert.equal(c.over, true);
});

test('the leader starts from the back in the next round', () => {
  const c = new Championship([human('a', 0)], 4);
  c.score(standing(['a', 'cpu1', 'cpu2', 'cpu3', 'cpu4', 'cpu5']));
  assert.equal(c.entrants().at(-1).id, 'a');
  assert.equal(c.entrants()[0].id, 'cpu5');
});

test('a late player takes the seat of the weakest computer driver and starts with no points', () => {
  const c = new Championship([human('a', 0)], 4);
  c.score(standing(['a', 'cpu1', 'cpu2', 'cpu3', 'cpu4', 'cpu5']));
  const taken = c.ranking().find((r) => r.id === 'cpu1').color;
  c.update([human('a', 0), human('z', taken)]);
  const table = c.ranking();
  assert.equal(table.length, 6);
  assert.ok(!table.some((r) => r.id === 'cpu5'));
  assert.equal(table.find((r) => r.id === 'z').points, 0);
  assert.equal(new Set(table.map((r) => r.color)).size, 6);
});

test('a player who leaves for good is driven by the computer and keeps the points', () => {
  const c = new Championship([human('a', 0), human('b', 1)], 4);
  c.score(standing(['b', 'a', 'cpu1', 'cpu2', 'cpu3', 'cpu4']));
  c.update([human('a', 0)]);
  const b = c.entrants().find((e) => e.id === 'b');
  assert.equal(b.human, false);
  assert.equal(c.ranking()[0].id, 'b');
});

test('four players plus one who left still fit on the grid', () => {
  const c = new Championship([human('a', 0), human('b', 1), human('c', 2), human('d', 3)], 4);
  c.score(standing(['a', 'b', 'c', 'd', 'cpu1', 'cpu2']));
  c.update([human('a', 0), human('b', 1), human('c', 2), human('e', 3)]);
  c.update([human('a', 0), human('b', 1), human('e', 3), human('f', 2)]);
  c.update([human('a', 0), human('b', 1), human('g', 3), human('h', 2)]);
  assert.equal(c.entrants().length, 6);
  assert.equal(c.entrants().filter((e) => e.human).length, 4);
  assert.equal(new Set(c.entrants().map((e) => e.color)).size, 6);
});
