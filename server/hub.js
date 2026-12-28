// Passes messages between the phones and the game page, and remembers which
// phone holds which of the four places. The game itself runs in the game page.

export const MAX_PLAYERS = 4;
export const COLORS = 8;
export const KARTS = 3;
const MAX_TVS = 4;
const SILENCE_MS = 3000; // then a computer driver takes over
const GIVE_UP_MS = 15_000; // then the connection is closed
const PAUSE_MS = 1500; // longer between two sweeps means this PC was busy or asleep
const NOTES = new Map([['touch', 'touch was interrupted by the phone']]);
const REPLACED = 4001; // close code: the same phone or game page opened again

export function cleanName(raw) {
  if (typeof raw !== 'string') return 'Player';
  const text = raw.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ').trim();
  return [...text].slice(0, 12).join('').trim() || 'Player';
}

const validKart = (n) => Number.isInteger(n) && n >= 0 && n < KARTS;
const clampSteer = (v) => (Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0);

function parse(raw) {
  try {
    const m = JSON.parse(raw);
    return m && typeof m === 'object' && typeof m.t === 'string' ? m : null;
  } catch {
    return null;
  }
}

export class Hub {
  constructor({ now = Date.now, log = () => {}, onTv = () => {} } = {}) {
    this.now = now;
    this.log = log;
    this.onTv = onTv; // someone wants to watch, so the picture is needed
    this.swept = now();
    this.host = null;
    this.pads = new Map(); // sock -> { token, player, seen }
    this.players = new Map(); // id -> { id, token, name, color, sock }
    this.reserved = [];
    this.nextId = 1;
    this.ranks = new Map(); // token -> who came first; kept when a phone leaves
    this.tvs = new Map(); // sock -> id
    this.nextTv = 1;
  }

  // --- game page ---

  addHost(sock) {
    const old = this.host;
    this.host = sock;
    this.reserved = [];
    old?.close(REPLACED);
    this.#toHost({
      t: 'pads',
      list: [...this.players.values()].map(({ id, name, color, kart, rank, sock: s }) => ({ id, name, color, kart, rank, on: !!s && !this.pads.get(s)?.quiet })),
    });
    for (const [tv, id] of this.tvs) {
      this.#send(tv, { t: 'host', on: true });
      this.#announceTv(id);
    }
    this.#toPads({ t: 'host', on: true });
    this.#lobby();
  }

  hostClosed(sock) {
    if (this.host !== sock) return;
    this.host = null;
    this.reserved = [];
    for (const tv of this.tvs.keys()) this.#send(tv, { t: 'host', on: false });
    this.#toPads({ t: 'host', on: false });
    this.#lobby();
  }

  hostMessage(sock, raw) {
    const m = parse(raw);
    if (!m || sock !== this.host) return;
    if (m.t === 'to') {
      const player = this.players.get(m.id);
      if (player?.sock && m.m) this.#send(player.sock, m.m);
    } else if (m.t === 'seen') {
      // Heard over their direct links
      for (const id of m.ids ?? []) { const pad = this.pads.get(this.players.get(id)?.sock); if (pad) this.#heard(pad); }
    } else if (m.t === 'log') {
      const player = this.players.get(m.id);
      if (player) this.log(`${player.name} (${player.id}) ${String(m.text).slice(0, 120)}`);
    } else if (m.t === 'totv') {
      for (const [tv, id] of this.tvs) if (id === m.id && m.m) this.#send(tv, m.m);
    } else if (m.t === 'drop') {
      const player = this.players.get(m.id);
      if (player && !player.sock) this.#free(player);
    } else if (m.t === 'reserve' && Array.isArray(m.colors)) {
      this.reserved = m.colors;
      this.#lobby();
    }
  }

  // --- TVs: pages that show the picture of the game ---

  addTv(sock) {
    if (this.tvs.size >= MAX_TVS) {
      this.#send(sock, { t: 'full' });
      sock.close(1000);
      return;
    }
    const id = `tv${this.nextTv++}`;
    this.tvs.set(sock, id);
    this.#send(sock, { t: 'host', on: !!this.host });
    if (this.host) this.#announceTv(id);
  }

  tvMessage(sock, raw) {
    const id = this.tvs.get(sock);
    const m = parse(raw);
    if (id && m) this.#toHost({ t: 'tvmsg', id, m });
  }

  tvClosed(sock) {
    const id = this.tvs.get(sock);
    this.tvs.delete(sock);
    if (id) this.#toHost({ t: 'tv', id, on: false });
  }

  #announceTv(id) {
    this.#toHost({ t: 'tv', id, on: true });
    this.onTv();
  }

  // --- phones ---

  addPad(sock) {
    this.pads.set(sock, { token: null, player: null, seen: this.now(), quiet: false, bye: '' });
    this.#send(sock, { t: 'host', on: !!this.host });
  }

  padMessage(sock, raw) {
    const pad = this.pads.get(sock);
    if (!pad) return;
    this.#heard(pad);
    const m = parse(raw);
    if (!m) return;
    if (m.t === 'bye') pad.bye = String(m.why).replace(/[^\w ]/g, '').slice(0, 30);
    if (m.t === 'hello') return this.#hello(sock, pad, m);
    if (m.t === 'join') return this.#join(sock, pad, m);
    if (!pad.player) return;
    const { id } = pad.player;
    if (m.t === 'i') this.#toHost({ t: 'i', id, s: clampSteer(m.s), g: m.g ? 1 : 0, b: m.b ? 1 : 0, d: m.d ? 1 : 0, u: Number(m.u) || 0, n: Number(m.n) || 0 });
    else if (m.t === 'rtc') this.#toHost({ t: 'rtc', id, sdp: m.sdp, ice: m.ice });
    else if (m.t === 'note') { if (NOTES.has(m.what)) this.#note(pad, NOTES.get(m.what)); } else if (m.t === 'start' || m.t === 'lobby' || m.t === 'take') this.#toHost({ t: m.t, id });
    else if (m.t === 'kart') {
      if (!validKart(m.kart)) return;
      pad.player.kart = m.kart;
      this.#toHost({ t: 'kart', id, kart: m.kart });
    } else if (m.t === 'set') {
      const out = { t: 'set', id };
      if (m.mode === 'single' || m.mode === 'cup') out.mode = m.mode;
      if (Number.isInteger(m.map) && m.map >= 0 && m.map < 16) out.map = m.map;
      if (m.kart === null || validKart(m.kart)) out.kart = m.kart; // null: each picks their own
      this.#toHost(out);
    } else if (m.t === 'leave') {
      this.#note(pad, 'left');
      this.#toHost({ t: 'left', id });
      this.#free(pad.player);
      pad.player = null;
      this.#send(sock, { t: 'new' });
    }
  }

  padClosed(sock, code = '') {
    const pad = this.pads.get(sock);
    if (!pad) return;
    this.pads.delete(sock);
    if (pad.player) {
      pad.player.sock = null;
      this.#note(pad, `disconnected (${pad.bye || 'no reason given'}, code ${code})`);
      if (!pad.quiet) this.#toHost({ t: 'gone', id: pad.player.id });
    }
  }

  // Wi-Fi loss does not close a socket, so silence has to count as absence. The
  // connection stays open for a while, because most gaps are short.
  sweep() {
    const now = this.now();
    const paused = now - this.swept > PAUSE_MS;
    this.swept = now;
    for (const [sock, pad] of [...this.pads]) {
      if (paused) pad.seen = now;
      const silence = now - pad.seen;
      if (silence > GIVE_UP_MS) {
        pad.bye = 'silent for too long';
        this.padClosed(sock);
        sock.close();
      } else if (silence > SILENCE_MS && !pad.quiet) {
        pad.quiet = true;
        this.#note(pad, `is silent for ${SILENCE_MS / 1000} s, computer drives`);
        if (pad.player) this.#toHost({ t: 'gone', id: pad.player.id });
      }
    }
  }

  // Lets the phones notice a dead connection.
  beat() {
    this.#toPads({ t: 'hb' });
  }

  // --- internals ---

  #heard(pad) {
    pad.seen = this.now();
    if (!pad.quiet) return;
    pad.quiet = false;
    this.#note(pad, 'is heard again');
    if (pad.player) this.#toHost({ t: 'back', id: pad.player.id });
  }

  #note(pad, text) {
    if (pad.player) this.log(`${pad.player.name} (${pad.player.id}) ${text}`);
  }

  #hello(sock, pad, m) {
    if (pad.token || typeof m.token !== 'string' || !m.token || m.token.length > 64) return;
    pad.token = m.token;
    for (const [other, p] of [...this.pads]) {
      if (other === sock || p.token !== m.token) continue;
      this.pads.delete(other);
      if (p.player) p.player.sock = null;
      other.close(REPLACED);
    }
    const player = [...this.players.values()].find((p) => p.token === m.token);
    if (!player) {
      this.#send(sock, { t: 'new' });
      this.#lobby();
      return;
    }
    pad.player = player;
    player.sock = sock;
    this.#welcome(player);
    this.#note(pad, 'reconnected');
    this.#toHost({ t: 'back', id: player.id });
  }

  #join(sock, pad, m) {
    if (!pad.token || pad.player) return;
    const name = cleanName(m.name);
    if (this.#reclaim(sock, pad, name)) return;
    if (this.players.size + this.reserved.length >= MAX_PLAYERS) {
      this.#send(sock, { t: 'full' });
      return;
    }
    const taken = this.#taken();
    let color = Number.isInteger(m.color) && m.color >= 0 && m.color < COLORS ? m.color : 0;
    while (taken.includes(color)) color = (color + 1) % COLORS;
    if (!this.ranks.has(pad.token)) this.ranks.set(pad.token, this.ranks.size + 1);
    const rank = this.ranks.get(pad.token);
    const player = { id: `p${this.nextId++}`, token: pad.token, name, color, kart: validKart(m.kart) ? m.kart : 0, rank, sock };
    this.players.set(player.id, player);
    pad.player = player;
    this.#welcome(player);
    this.#note(pad, 'joined');
    this.#toHost({ t: 'join', id: player.id, name, color, kart: player.kart, rank });
    this.#lobby();
  }

  // Scanning the code again can open another browser, which does not know its
  // old seat. The same name takes it over, as long as nobody is on it.
  #reclaim(sock, pad, name) {
    const same = (p) => p.name.toLowerCase() === name.toLowerCase() && (!p.sock || this.pads.get(p.sock)?.quiet);
    const player = name === 'Player' ? null : [...this.players.values()].find(same);
    if (!player) return false;
    const old = player.sock;
    if (old) { this.pads.delete(old); old.close(REPLACED); }
    this.ranks.set(pad.token, player.rank);
    Object.assign(player, { token: pad.token, sock });
    pad.player = player;
    this.#welcome(player);
    this.#note(pad, 'came back with another browser');
    this.#toHost({ t: 'back', id: player.id });
    return true;
  }

  #welcome({ sock, id, name, color, kart }) {
    this.#send(sock, { t: 'welcome', id, name, color, kart });
  }

  #free(player) {
    this.players.delete(player.id);
    this.#lobby();
  }

  #taken() {
    return [...[...this.players.values()].map((p) => p.color), ...this.reserved];
  }

  #lobby() {
    const taken = this.#taken();
    for (const [sock, pad] of this.pads) if (!pad.player) this.#send(sock, { t: 'lobby', taken });
  }

  #toHost(m) {
    if (this.host) this.#send(this.host, m);
  }

  #toPads(m) {
    for (const sock of this.pads.keys()) this.#send(sock, m);
  }

  #send(sock, m) {
    sock.send(JSON.stringify(m));
  }
}
