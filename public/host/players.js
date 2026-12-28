// Everyone taking part: phones as reported by the server, plus the keyboard.

const STALE_MS = 500; // phones report every 250 ms; after this the computer steers
const MAX = 4;
const NEUTRAL = { s: 0, g: 0, b: 0, d: 0 };

export class Players {
  // onGap(player, ms since the last input, ms by the phone's own clock)
  constructor({ now = () => performance.now(), onGap = () => {} } = {}) {
    this.now = now;
    this.onGap = onGap;
    this.all = new Map();
    this.keys = new Set();
    this.lead = null; // the phone that took control, if any
  }

  apply(m) {
    if (m.t === 'pads') {
      const kb = this.all.get('kb');
      this.all.clear();
      for (const p of m.list) this.#add(p, p.on);
      if (kb) this.all.set('kb', kb);
      return;
    }
    if (m.t === 'join') return void this.#add(m, true);
    const p = this.all.get(m.id);
    if (!p) return;
    if (m.t === 'take') this.lead = m.id;
    else if (m.t === 'kart') p.kart = m.kart;
    else if (m.t === 'i') {
      // Comes twice, over two ways: the later copy is old news.
      if (m.n && m.n <= p.stamp) return;
      if (p.at) this.onGap(p, this.now() - p.at, m.n && p.stamp ? m.n - p.stamp : 0);
      if (m.u > p.uses) p.use = true;
      Object.assign(p, { last: m, at: this.now(), stamp: m.n ?? 0, uses: m.u ?? 0 });
    }
    else if (m.t === 'left') this.all.delete(m.id);
    else if (m.t === 'gone' || m.t === 'back') {
      p.on = m.t === 'back';
      p.since = this.now();
      Object.assign(p, { last: NEUTRAL, use: false, stamp: 0, uses: Infinity, at: 0 });
    }
  }

  #add({ id, name, color, kart = 0, rank = this.all.size + 1 }, on) {
    this.all.set(id, { id, name, color, kart, rank, on, since: this.now(), last: NEUTRAL, at: 0, use: false, stamp: 0, uses: Infinity });
  }

  list() {
    return [...this.all.values()];
  }

  // One phone chooses and starts: the one that took control, otherwise whoever
  // came first. If it is lost, the next one is in charge. The PC always can.
  leader() {
    const here = this.list().filter((p) => p.on && p.id !== 'kb');
    if (here.some((p) => p.id === this.lead)) return this.lead;
    return here.sort((a, b) => a.rank - b.rank)[0]?.id ?? null;
  }

  input(id) {
    const p = this.all.get(id);
    if (!p) return { steer: 0, gas: false, brake: false, drift: false, use: false };
    const use = p.use;
    p.use = false;
    if (id === 'kb') {
      const k = (c) => (this.keys.has(c) ? 1 : 0);
      return { steer: k('ArrowRight') - k('ArrowLeft'), gas: !!(k('ArrowUp') || k('KeyX')), brake: !!k('ArrowDown'), drift: !!k('KeyX'), use };
    }
    const { s, g, b, d } = this.now() - p.at > STALE_MS ? NEUTRAL : p.last;
    return { steer: s, gas: !!(g || d), brake: !!b, drift: !!d, use };
  }

  // No word from this phone for a moment, though it counts as connected.
  silent(id) {
    const p = this.all.get(id);
    return !!p && id !== 'kb' && this.now() - p.at > STALE_MS;
  }

  clearPresses() {
    for (const p of this.all.values()) p.use = false;
  }

  expired(ms) {
    return this.list().filter((p) => !p.on && this.now() - p.since > ms).map((p) => p.id);
  }

  setKeyboard(on) {
    if (!on) return this.all.delete('kb');
    if (this.all.size >= MAX) return false;
    const used = this.list().map((p) => p.color);
    this.#add({ id: 'kb', name: 'Keyboard', color: [4, 5, 6, 7, 0, 1, 2, 3].find((c) => !used.includes(c)) }, true);
    return true;
  }

  key(code, down) {
    if (code === 'Space' && down && !this.keys.has(code) && this.all.has('kb')) this.all.get('kb').use = true;
    if (down) this.keys.add(code);
    else this.keys.delete(code);
  }
}
