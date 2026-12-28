import test from 'node:test';
import assert from 'node:assert/strict';
import { Hub, cleanName } from '../server/hub.js';

function sock() {
  return {
    sent: [], closed: null,
    send(s) { this.sent.push(JSON.parse(s)); },
    close(code) { this.closed = code ?? 1000; },
    last(t) { return this.sent.filter((m) => m.t === t).at(-1); },
  };
}
function setup(log) {
  let time = 0;
  const hub = new Hub({ now: () => time, log });
  const host = sock();
  hub.addHost(host);
  const pad = (token) => {
    const s = sock();
    hub.addPad(s);
    hub.padMessage(s, JSON.stringify({ t: 'hello', token }));
    return s;
  };
  const join = (token, name = token, color = 0) => {
    const s = pad(token);
    hub.padMessage(s, JSON.stringify({ t: 'join', name, color }));
    return s;
  };
  const pass = (ms) => { for (let t = 0; t < ms; t += 500) { time += 500; hub.sweep(); } };
  return { hub, host, pad, join, pass, tick: (ms) => { time += ms; } };
}

test('cleanName trims, limits to 12 characters and falls back', () => {
  assert.equal(cleanName('  <b>x</b>\n '), '<b>x</b>');
  assert.equal(cleanName('x'.repeat(40)).length, 12);
  assert.equal(cleanName('   '), 'Player');
  assert.equal(cleanName(undefined), 'Player');
  assert.equal(cleanName({}), 'Player');
});

test('cleanName does not cut an emoji in half', () => {
  assert.equal(cleanName('🏎'.repeat(20)), '🏎'.repeat(12));
});

test('joining welcomes the phone and tells the game', () => {
  const { host, join } = setup();
  const a = join('a', 'Ann', 3);
  const w = a.last('welcome');
  assert.equal(w.name, 'Ann');
  assert.equal(w.color, 3);
  assert.deepEqual(host.last('join'), { t: 'join', id: w.id, name: 'Ann', color: 3, kart: 0, rank: 1 });
});

test('a fifth phone is told the game is full', () => {
  const { join } = setup();
  for (const t of ['a', 'b', 'c', 'd']) assert.ok(join(t).last('welcome'));
  const e = join('e');
  assert.ok(e.last('full'));
  assert.equal(e.last('welcome'), undefined);
});

test('a reserved keyboard place lowers the limit and blocks its colour', () => {
  const { hub, host, join } = setup();
  hub.hostMessage(host, JSON.stringify({ t: 'reserve', colors: [2] }));
  assert.notEqual(join('a', 'A', 2).last('welcome').color, 2);
  join('b'); join('c');
  assert.ok(join('d').last('full'));
});

test('a taken colour is replaced by a free one', () => {
  const { join } = setup();
  join('a', 'A', 5);
  assert.notEqual(join('b', 'B', 5).last('welcome').color, 5);
});

test('the same phone gets its place back', () => {
  const { hub, host, join, pad } = setup();
  const a = join('a', 'Ann', 1);
  const id = a.last('welcome').id;
  hub.padClosed(a);
  assert.deepEqual(host.last('gone'), { t: 'gone', id });
  const again = pad('a');
  assert.equal(again.last('welcome').id, id);
  assert.deepEqual(host.last('back'), { t: 'back', id });
});

test('a second tab with the same token replaces the first without a gone message', () => {
  const { hub, host, join, pad } = setup();
  const a = join('a');
  pad('a');
  assert.equal(a.closed, 4001);
  hub.padClosed(a);
  assert.equal(host.last('gone'), undefined);
});

test('input is clamped and tagged with the player', () => {
  const { hub, host, join } = setup();
  const a = join('a');
  const id = a.last('welcome').id;
  hub.padMessage(a, JSON.stringify({ t: 'i', s: 9, g: 1, b: 0, d: 1 }));
  assert.deepEqual(host.last('i'), { t: 'i', id, s: 1, g: 1, b: 0, d: 1, u: 0, n: 0 });
  hub.padMessage(a, JSON.stringify({ t: 'i', s: 'zz', g: 'yes' }));
  assert.deepEqual(host.last('i'), { t: 'i', id, s: 0, g: 1, b: 0, d: 0, u: 0, n: 0 });
});

test('nonsense is ignored', () => {
  const { hub, host, join } = setup();
  const a = join('a');
  const before = host.sent.length;
  for (const raw of ['{', 'null', '5', '[]', '{"t":"nope"}', '{"t":"__proto__"}']) {
    hub.padMessage(a, raw);
    hub.hostMessage(host, raw);
  }
  assert.equal(host.sent.length, before);
});

test('a phone that has not joined cannot send input', () => {
  const { hub, host, pad } = setup();
  const p = pad('x');
  hub.padMessage(p, JSON.stringify({ t: 'i', s: 1 }));
  hub.padMessage(p, JSON.stringify({ t: 'start' }));
  assert.equal(host.last('i'), undefined);
  assert.equal(host.last('start'), undefined);
});

test('a Wi-Fi hiccup hands over to the computer but keeps the connection', () => {
  const { hub, host, join, pass } = setup();
  const a = join('a');
  const id = a.last('welcome').id;
  pass(2000); hub.padMessage(a, '{"t":"hb"}'); pass(2000);
  assert.equal(host.last('gone'), undefined);
  pass(1500);
  assert.deepEqual(host.last('gone'), { t: 'gone', id });
  assert.equal(a.closed, null);
  hub.padMessage(a, '{"t":"i","s":0,"g":1}');
  assert.deepEqual(host.sent.slice(-2).map((m) => m.t), ['back', 'i']);
});

test('a phone silent for 15 s is disconnected, and reported only once', () => {
  const { hub, host, join, pass } = setup();
  const a = join('a');
  pass(16000);
  assert.notEqual(a.closed, null);
  hub.padClosed(a);
  assert.equal(host.sent.filter((m) => m.t === 'gone').length, 1);
});

test('a pause of the PC itself is not blamed on the phones', () => {
  const { hub, host, join, pass, tick } = setup();
  join('a');
  pass(1000); tick(8000); hub.sweep();
  assert.equal(host.last('gone'), undefined);
});

test('phones hear from the server regularly', () => {
  const { hub, pad } = setup();
  const a = pad('a');
  hub.beat();
  assert.ok(a.last('hb'));
});

test('the log says why a phone was lost', () => {
  const lines = [];
  const { hub, join, pass } = setup((l) => lines.push(l));
  const a = join('a', 'Ann'); const b = join('b', 'Bob');
  hub.padMessage(a, '{"t":"bye","why":"page hidden\\n"}');
  hub.padClosed(a, 1005);
  pass(3500);
  assert.ok(lines.some((l) => l.includes('Ann') && l.includes('page hidden') && l.includes('1005')), lines.join('|'));
  assert.ok(lines.some((l) => l.includes('Bob') && l.includes('silent')));
  assert.ok(lines.every((l) => !l.includes('\n')));
  hub.padMessage(b, '{"t":"hb"}');
  assert.ok(lines.at(-1).includes('Bob') && lines.at(-1).includes('again'));
});

test('the game can free the place of an absent phone, and leaving frees it too', () => {
  const { hub, host, join, pad } = setup();
  const a = join('a');
  const id = a.last('welcome').id;
  hub.padClosed(a);
  hub.hostMessage(host, JSON.stringify({ t: 'drop', id }));
  assert.ok(pad('a').last('new'));
  const b = join('b');
  hub.padMessage(b, '{"t":"leave"}');
  assert.equal(host.last('left').t, 'left');
  assert.ok(pad('b').last('new'));
});

test('a reloaded game page receives the current players', () => {
  const { hub, host, join } = setup();
  join('a', 'Ann', 1);
  hub.hostClosed(host);
  const next = sock();
  hub.addHost(next);
  assert.equal(next.last('pads').list[0].name, 'Ann');
  assert.equal(next.last('pads').list[0].on, true);
});

test('a second game page replaces the first, and phones know if a game is open', () => {
  const { hub, host, join } = setup();
  const a = join('a');
  const two = sock();
  hub.addHost(two);
  assert.equal(host.closed, 4001);
  hub.hostClosed(host);
  assert.equal(a.last('host').on, true);
  hub.hostClosed(two);
  assert.equal(a.last('host').on, false);
});

test('game messages reach only the addressed phone', () => {
  const { hub, host, join } = setup();
  const a = join('a'); const b = join('b');
  hub.hostMessage(host, JSON.stringify({ t: 'to', id: a.last('welcome').id, m: { t: 's', pos: 2 } }));
  assert.equal(a.last('s').pos, 2);
  assert.equal(b.last('s'), undefined);
});

test('a choice of mode and map is passed on, but only with sensible values', () => {
  const { hub, host, join } = setup();
  const a = join('a');
  const { id } = a.last('welcome');
  hub.padMessage(a, JSON.stringify({ t: 'set', mode: 'cup', map: 2, more: 'x' }));
  assert.deepEqual(host.last('set'), { t: 'set', id, mode: 'cup', map: 2 });
  hub.padMessage(a, JSON.stringify({ t: 'set', mode: 'nope', map: -1 }));
  assert.deepEqual(host.last('set'), { t: 'set', id });
});

test('a phone keeps its rank when it leaves and joins again', () => {
  const { hub, host, join } = setup();
  const a = join('a'); join('b');
  assert.equal(host.last('join').rank, 2);
  hub.padMessage(a, '{"t":"leave"}');
  hub.padMessage(a, JSON.stringify({ t: 'join', name: 'Daniel', color: 0 }));
  assert.deepEqual([host.last('join').name, host.last('join').rank], ['Daniel', 1]);
});

test('a reloaded game page is not told that a silent phone is present', () => {
  const { hub, join, pass } = setup();
  const a = join('a'); join('b');
  hub.padMessage(a, '{"t":"hb"}');
  pass(4000);
  const next = sock();
  hub.addHost(next);
  assert.deepEqual(next.last('pads').list.map((p) => [p.name, p.on, p.rank]), [['a', false, 1], ['b', false, 2]]);
});

test('someone who lost the phone page gets the seat back by name, but only while it is empty', () => {
  const { hub, host, join } = setup();
  const a = join('a', 'Tina');
  const { id } = a.last('welcome');
  assert.notEqual(join('x', 'Tina').last('welcome').id, id);
  hub.padClosed(a);
  const again = join('other-browser', 'tina');
  assert.equal(again.last('welcome').id, id);
  assert.deepEqual(host.last('back'), { t: 'back', id });
  const p = join('p', ''); hub.padClosed(p); // "Player" could be anyone
  assert.notEqual(join('q', '').last('welcome').id, p.last('welcome').id);
});

test('the kart is part of joining and can be changed later', () => {
  const { hub, host, pad } = setup();
  const a = pad('a');
  hub.padMessage(a, JSON.stringify({ t: 'join', name: 'A', color: 0, kart: 2 }));
  assert.equal(host.last('join').kart, 2);
  assert.equal(a.last('welcome').kart, 2);
  const { id } = a.last('welcome');
  hub.padMessage(a, '{"t":"kart","kart":1}');
  assert.deepEqual(host.last('kart'), { t: 'kart', id, kart: 1 });
  hub.padMessage(a, '{"t":"kart","kart":9}');
  assert.equal(host.sent.filter((m) => m.t === 'kart').length, 1);
  hub.padMessage(a, '{"t":"take"}');
  assert.deepEqual(host.last('take'), { t: 'take', id });
  hub.padMessage(a, '{"t":"lobby"}');
  assert.deepEqual(host.last('lobby'), { t: 'lobby', id });
});

test('a TV and the game page exchange messages, and each knows when the other is there', () => {
  let asked = 0;
  const hub = new Hub({ now: () => 0, onTv: () => { asked++; } });
  const host = sock(); const tv = sock();
  hub.addTv(tv);
  assert.equal(tv.last('host').on, false);
  hub.addHost(host);
  assert.equal(tv.last('host').on, true);
  assert.equal(asked, 1);
  const { id } = host.last('tv');
  hub.tvMessage(tv, JSON.stringify({ t: 'rtc', answer: 'x' }));
  assert.deepEqual(host.last('tvmsg'), { t: 'tvmsg', id, m: { t: 'rtc', answer: 'x' } });
  hub.hostMessage(host, JSON.stringify({ t: 'totv', id, m: { t: 'rtc', offer: 'y' } }));
  assert.equal(tv.last('rtc').offer, 'y');
  hub.tvClosed(tv);
  assert.deepEqual(host.last('tv'), { t: 'tv', id, on: false });
});

test('at most four TVs can watch', () => {
  const { hub } = setup();
  const all = Array.from({ length: 5 }, sock);
  for (const s of all) hub.addTv(s);
  assert.deepEqual(all.map((s) => s.closed), [null, null, null, null, 1000]);
  assert.equal(all[4].last('full').t, 'full');
});

test('the main player can set the kart for everyone, or leave it to each player', () => {
  const { hub, host, join } = setup();
  const a = join('a'); const { id } = a.last('welcome');
  hub.padMessage(a, '{"t":"set","kart":2}');
  assert.deepEqual(host.last('set'), { t: 'set', id, kart: 2 });
  hub.padMessage(a, '{"t":"set","kart":null}');
  assert.deepEqual(host.last('set'), { t: 'set', id, kart: null });
  hub.padMessage(a, '{"t":"set","kart":7}');
  assert.deepEqual(host.last('set'), { t: 'set', id });
});

test('a phone heard over its direct link does not count as silent', () => {
  let time = 0; const lines = [];
  const hub = new Hub({ now: () => time, log: (l) => lines.push(l) });
  const host = sock(); const a = sock();
  hub.addHost(host); hub.addPad(a);
  hub.padMessage(a, '{"t":"hello","token":"a"}'); hub.padMessage(a, '{"t":"join","name":"A","color":0}');
  const { id } = a.last('welcome');
  for (let i = 0; i < 12; i++) { time += 500; hub.hostMessage(host, JSON.stringify({ t: 'seen', ids: [id, 'nobody'] })); hub.sweep(); }
  assert.equal(host.last('gone'), undefined);
  for (let i = 0; i < 8; i++) { time += 500; hub.sweep(); }
  assert.equal(host.last('gone').id, id);
  hub.hostMessage(host, JSON.stringify({ t: 'seen', ids: [id] }));
  assert.equal(host.last('back').id, id);
  hub.hostMessage(host, JSON.stringify({ t: 'log', id, text: 'no steering for 0.9 s' }));
  hub.padMessage(a, '{"t":"note","what":"touch"}'); hub.padMessage(a, '{"t":"note","what":"constructor"}');
  assert.deepEqual(lines.slice(-2), [`A (${id}) no steering for 0.9 s`, `A (${id}) touch was interrupted by the phone`]);
  hub.padMessage(a, '{"t":"rtc","ice":{"candidate":"x"}}');
  assert.equal(host.last('rtc').id, id);
});
