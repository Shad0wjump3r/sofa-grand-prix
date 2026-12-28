import test from 'node:test';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { request } from 'node:http';
import { createServer, listen } from '../server/index.js';

async function start(t) {
  const app = createServer({ hostKey: 'secret' });
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  t.after(() => app.close());
  return app.server.address().port;
}
const rawGet = (port, path) => new Promise((res, rej) => {
  request({ port, host: '127.0.0.1', path }, (r) => { r.resume(); res(r.statusCode); }).on('error', rej).end();
});
function open(url) {
  const ws = new WebSocket(url);
  const got = []; const waits = [];
  ws.on('message', (d) => {
    got.push(JSON.parse(d));
    for (const w of [...waits]) w();
  });
  return {
    ws, ready: new Promise((r) => ws.on('open', r)),
    send: (m) => ws.send(JSON.stringify(m)),
    wait: (type) => new Promise((resolve) => {
      const check = () => {
        const m = got.find((x) => x.t === type);
        if (m) { waits.splice(waits.indexOf(check), 1); resolve(m); }
      };
      waits.push(check); check();
    }),
  };
}

test('serves join info and hides files outside the public folders', async (t) => {
  const port = await start(t);
  const info = await (await fetch(`http://127.0.0.1:${port}/api/info`)).json();
  assert.ok(Array.isArray(info.joins));
  for (const j of info.joins) assert.match(j.svg, /<svg/);
  assert.equal(await rawGet(port, '/vendor/three/three.module.js'), 200);
  for (const p of ['/../package.json', '/..%2fpackage.json', '/vendor/three/../../../package.json', '/%', '/nope', '/..%5cpackage.json']) {
    assert.ok([400, 404].includes(await rawGet(port, p)), p);
  }
});

test('input travels from a phone to the game', async (t) => {
  const port = await start(t);
  const host = open(`ws://127.0.0.1:${port}/ws/host?key=secret`); await host.ready;
  const pad = open(`ws://127.0.0.1:${port}/ws/pad`); await pad.ready;
  pad.send({ t: 'hello', token: 'tok' });
  pad.send({ t: 'join', name: 'Ann', color: 1 });
  const { id } = await pad.wait('welcome');
  pad.send({ t: 'i', s: -0.5, g: 1, b: 0 });
  assert.deepEqual(await host.wait('i'), { t: 'i', id, s: -0.5, g: 1, b: 0, d: 0, u: 0, n: 0 });
  host.ws.close(); pad.ws.close();
});

test('the game page and its socket need the key of the app', async (t) => {
  const port = await start(t);
  for (const p of ['/host', '/host?key=', '/host?key=nope', '/host/index.html', '//host/index.html', '/host/./index.html', '/host//index.html', '/host%2findex.html', '/HOST/index.html', '/HOST/INDEX.HTML', '/host%5cindex.html']) {
    assert.equal(await rawGet(port, p), 404, p);
  }
  assert.equal(await rawGet(port, '/host?key=secret'), 200);
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws/host`);
  assert.match((await new Promise((r) => ws.on('error', r))).message, /403/);
});

test('a page from another site cannot connect', async (t) => {
  const port = await start(t);
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws/pad`, { origin: 'http://evil.example' });
  assert.match((await new Promise((r) => ws.on('error', r))).message, /403/);
});

test('a busy port moves on to the next one', async (t) => {
  const [one, two] = [createServer({ hostKey: 'k' }), createServer({ hostKey: 'k' })];
  t.after(() => { one.close(); two.close(); });
  const port = await listen(one.server, 47123);
  assert.ok(await listen(two.server, port) > port);
});
