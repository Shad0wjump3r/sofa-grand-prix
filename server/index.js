import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';
import { WebSocketServer } from 'ws';
import { Hub } from './hub.js';
import { lanAddresses } from './net.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = path.join(ROOT, 'public');
const GAME_PAGE = path.join(PUBLIC, 'host', 'index.html');
const THREE = path.join(ROOT, 'node_modules', 'three', 'build');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
};

function fileFor(pathname) {
  if (pathname === '/') return path.join(PUBLIC, 'pad', 'index.html');
  if (pathname === '/host') return GAME_PAGE;
  if (pathname === '/tv') return path.join(PUBLIC, 'tv', 'index.html');
  const three = pathname.startsWith('/vendor/three/');
  const base = three ? THREE : PUBLIC;
  const file = path.join(base, three ? pathname.slice('/vendor/three/'.length) : pathname);
  return file.startsWith(base + path.sep) ? file : null;
}

async function joinInfo(port) {
  const joins = [];
  for (const address of lanAddresses(os.networkInterfaces())) {
    const url = `http://${address}${port === 80 ? '' : `:${port}`}`;
    joins.push({ url, svg: await QRCode.toString(url, { type: 'svg', margin: 1 }) });
  }
  return { joins };
}

// hostKey: known only to the desktop app, so no browser can open the game page or
// take over the race.
export function createServer({ hostKey, log, onTv }) {
  const hub = new Hub({ log, onTv });

  const server = http.createServer(async (req, res) => {
    const reply = (status, type, body) => {
      res.writeHead(status, {
        'content-type': type,
        'cache-control': 'no-cache',
        'content-security-policy': "default-src 'self'; img-src 'self' data:; connect-src 'self' ws:",
        'x-content-type-options': 'nosniff',
      });
      res.end(body);
    };
    try {
      const pathname = decodeURIComponent(req.url.split('?')[0]);
      if (pathname === '/api/info') {
        return reply(200, 'application/json', JSON.stringify(await joinInfo(server.address().port)));
      }
      const file = fileFor(pathname);
      const type = file && TYPES[path.extname(file)];
      const secret = file?.toLowerCase() === GAME_PAGE.toLowerCase() && req.url !== `/host?key=${hostKey}`;
      if (!type || secret) return reply(404, 'text/plain', 'Not found');
      reply(200, type, await readFile(file));
    } catch (err) {
      if (err instanceof URIError) reply(400, 'text/plain', 'Bad address');
      else reply(404, 'text/plain', 'Not found');
    }
  });

  const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });
  server.on('upgrade', (req, socket, head) => {
    const kind = { [`/ws/host?key=${hostKey}`]: 'host', '/ws/pad': 'pad', '/ws/tv': 'tv' }[req.url];
    const { origin, host } = req.headers;
    const foreign = origin && origin !== `http://${host}`;
    if (!kind || foreign) {
      socket.end('HTTP/1.1 403 Forbidden\r\n\r\n');
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => connect(kind, ws));
  });

  function connect(kind, ws) {
    const sock = {
      send: (s) => { if (ws.readyState === ws.OPEN) ws.send(s); },
      close: (code) => {
        // A phone that lost its Wi-Fi never answers a polite close.
        if (code) ws.close(code);
        else ws.terminate();
      },
    };
    ws.on('error', () => ws.terminate());
    if (kind === 'host') {
      ws.on('message', (d) => hub.hostMessage(sock, d.toString()));
      ws.on('close', () => hub.hostClosed(sock));
      hub.addHost(sock);
    } else if (kind === 'tv') {
      ws.on('message', (d) => hub.tvMessage(sock, d.toString()));
      ws.on('close', () => hub.tvClosed(sock));
      hub.addTv(sock);
    } else {
      ws.on('message', (d) => hub.padMessage(sock, d.toString()));
      ws.on('close', (code) => hub.padClosed(sock, code));
      hub.addPad(sock);
    }
  }

  const sweeper = setInterval(() => hub.sweep(), 500);
  const beater = setInterval(() => hub.beat(), 1000);
  return {
    server,
    hub,
    close() {
      clearInterval(sweeper);
      clearInterval(beater);
      for (const ws of wss.clients) ws.terminate();
      server.close();
      server.closeAllConnections();
    },
  };
}

// Uses the first free port from `port` upwards.
export function listen(server, port, triesLeft = 10) {
  return new Promise((resolve, reject) => {
    server.once('error', (err) => {
      if (err.code === 'EADDRINUSE' && triesLeft > 0) resolve(listen(server, port + 1, triesLeft - 1));
      else reject(err);
    });
    server.listen(port, () => resolve(port));
  });
}
