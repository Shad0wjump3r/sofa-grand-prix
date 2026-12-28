import test from 'node:test';
import assert from 'node:assert/strict';
import { Players } from '../public/host/players.js';
import { viewLayout } from '../public/host/layout.js';

function setup() {
  let time = 0;
  const p = new Players({ now: () => time });
  p.apply({ t: 'join', id: 'p1', name: 'Ann', color: 0 });
  p.apply({ t: 'join', id: 'p2', name: 'Bob', color: 1 });
  return { p, tick: (ms) => { time += ms; } };
}

test('input older than half a second is neutral, and the phone counts as silent', () => {
  const { p, tick } = setup();
  p.apply({ t: 'i', id: 'p1', s: 0.5, g: 1, b: 0 });
  assert.deepEqual(p.input('p1'), { steer: 0.5, gas: true, brake: false, drift: false, use: false });
  assert.equal(p.silent('p1'), false);
  tick(501);
  assert.equal(p.silent('p1'), true);
  assert.deepEqual(p.input('p1'), { steer: 0, gas: false, brake: false, drift: false, use: false });
});

test('losing the phone releases the pedals at once', () => {
  const { p } = setup();
  p.apply({ t: 'i', id: 'p1', s: 0.5, g: 1, b: 0 });
  p.apply({ t: 'gone', id: 'p1' });
  assert.equal(p.input('p1').gas, false);
});

const at = (n, more) => ({ t: 'i', id: 'p1', s: 0, g: 0, b: 0, d: 0, u: 0, n, ...more });

test('one press of the item button is delivered once', () => {
  const { p } = setup();
  p.apply(at(1));
  p.apply(at(2, { u: 1 })); p.apply(at(3, { u: 1 }));
  assert.equal(p.input('p1').use, true);
  assert.equal(p.input('p1').use, false);
  p.apply(at(9, { u: 2 })); // messages in between were lost
  assert.equal(p.input('p1').use, true);
});

test('presses from before the phone was back do not count', () => {
  const { p } = setup();
  p.apply(at(1, { u: 5 }));
  assert.equal(p.input('p1').use, false);
  p.apply({ t: 'gone', id: 'p1' }); p.apply({ t: 'back', id: 'p1' });
  p.apply(at(1, { u: 3 })); // another browser, another clock
  assert.equal(p.input('p1').use, false);
  p.apply(at(2, { u: 4 }));
  assert.equal(p.input('p1').use, true);
});

test('of two ways the newest input wins, and late copies are ignored', () => {
  const { p } = setup();
  p.apply(at(10, { s: 0.5 })); p.apply(at(30, { s: -1 })); p.apply(at(20, { s: 0.7 })); p.apply(at(30, { s: 0.2 }));
  assert.equal(p.input('p1').steer, -1);
});

test('gaps are reported with the time by both clocks', () => {
  let time = 0; const gaps = [];
  const p = new Players({ now: () => time, onGap: (who, ms, own) => gaps.push([who.id, ms, own]) });
  p.apply({ t: 'join', id: 'p1', name: 'Ann', color: 0 });
  time = 5; p.apply(at(1000)); time = 905; p.apply(at(1250)); time = 1905; p.apply(at(2250));
  assert.deepEqual(gaps, [['p1', 900, 250], ['p1', 1000, 1000]]);
});

test('an item press from before the race is forgotten', () => {
  const { p } = setup();
  p.apply(at(1)); p.apply(at(2, { u: 1 }));
  p.clearPresses();
  assert.equal(p.input('p1').use, false);
});

test('the lead passes on while the first player is away', () => {
  const { p } = setup();
  assert.equal(p.leader(), 'p1');
  p.apply({ t: 'gone', id: 'p1' });
  assert.equal(p.leader(), 'p2');
  p.apply({ t: 'back', id: 'p1' });
  assert.equal(p.leader(), 'p1');
  p.apply({ t: 'left', id: 'p1' });
  assert.deepEqual(p.list().map((x) => x.id), ['p2']);
});

test('players away for too long are listed as expired', () => {
  const { p, tick } = setup();
  p.apply({ t: 'gone', id: 'p2' });
  tick(5000);
  assert.deepEqual(p.expired(6000), []);
  tick(2000);
  assert.deepEqual(p.expired(6000), ['p2']);
});

test('a reloaded game page restores the list', () => {
  const p = new Players();
  p.apply({ t: 'pads', list: [{ id: 'p3', name: 'Cy', color: 4, on: false }] });
  assert.equal(p.list()[0].on, false);
  assert.equal(p.leader(), null);
});

test('the keyboard is a player with arrow keys and space', () => {
  const { p } = setup();
  assert.equal(p.setKeyboard(true), true);
  const kb = p.list().find((x) => x.id === 'kb');
  assert.ok(![0, 1].includes(kb.color));
  p.key('ArrowUp', true); p.key('ArrowLeft', true); p.key('Space', true);
  assert.deepEqual(p.input('kb'), { steer: -1, gas: true, brake: false, drift: false, use: true });
  assert.equal(p.input('kb').use, false);
  p.setKeyboard(false);
  assert.equal(p.list().length, 2);
});

test('the keyboard gets no place when four phones are in', () => {
  const { p } = setup();
  p.apply({ t: 'join', id: 'p3', name: 'C', color: 2 });
  p.apply({ t: 'join', id: 'p4', name: 'D', color: 3 });
  assert.equal(p.setKeyboard(true), false);
  assert.equal(p.list().length, 4);
});

test('views cover the screen without overlapping', () => {
  for (let n = 1; n <= 4; n++) {
    const v = viewLayout(n);
    assert.equal(v.length, n);
    const area = v.reduce((a, r) => a + r.w * r.h, 0);
    assert.ok(Math.abs(area - (n === 3 ? 0.75 : 1)) < 1e-9);
    for (const a of v) for (const b of v) {
      if (a !== b) assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y);
    }
  }
});

test('a phone can start the race even if the keyboard joined first', () => {
  const p = new Players();
  p.setKeyboard(true);
  assert.equal(p.leader(), null);
  p.apply({ t: 'join', id: 'p1', name: 'Ann', color: 0 });
  assert.equal(p.leader(), 'p1');
});

test('drifting keeps the accelerator pressed', () => {
  const { p } = setup();
  p.apply({ t: 'i', id: 'p1', s: 0.5, g: 0, b: 0, d: 1 });
  assert.deepEqual(p.input('p1'), { steer: 0.5, gas: true, brake: false, drift: true, use: false });
  p.setKeyboard(true);
  p.key('KeyX', true);
  assert.equal(p.input('kb').drift, true);
});

test('a phone that leaves and joins again keeps its rank', () => {
  const { p } = setup();
  p.apply({ t: 'join', id: 'p1', name: 'Ann', color: 0, rank: 1 });
  p.apply({ t: 'join', id: 'p2', name: 'Bob', color: 1, rank: 2 });
  p.apply({ t: 'left', id: 'p1' });
  assert.equal(p.leader(), 'p2');
  p.apply({ t: 'join', id: 'p3', name: 'Daniel', color: 0, rank: 1 });
  assert.equal(p.leader(), 'p3');
});

test('every connected phone can take control, and it moves on when that phone is lost', () => {
  const { p } = setup();
  p.apply({ t: 'take', id: 'p2' });
  assert.equal(p.leader(), 'p2');
  p.apply({ t: 'gone', id: 'p2' });
  assert.equal(p.leader(), 'p1');
  p.apply({ t: 'take', id: 'nobody' });
  assert.equal(p.leader(), 'p1');
});

test('a player can change the kart', () => {
  const { p } = setup();
  assert.equal(p.list()[0].kart, 0);
  p.apply({ t: 'kart', id: 'p1', kart: 2 });
  assert.equal(p.list()[0].kart, 2);
});
