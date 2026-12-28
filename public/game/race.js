import { collideKarts, createKart, lapOf, placeKart, stepKart } from './kart.js';
import { stepItems, strike, useItem } from './items.js';
import { stepMachines } from './machines.js';
import { KARTS } from './karts.js';
import { aiInput, aiSpeed, createBrain } from './ai.js';

const DRIVERS = ['Pepper', 'Bolt', 'Waffle', 'Turnip', 'Biscuit', 'Comet'];
const COUNTDOWN = 3.8;
const ROCKET_START = 0.6;
const WAIT_FOR_REST = 30;
const REST = { steer: 0, gas: false, brake: false, drift: false, use: false };

export function fillGrid(humans, size = 6) {
  const used = new Set(humans.map((h) => h.color));
  const free = [0, 1, 2, 3, 4, 5, 6, 7].filter((c) => !used.has(c));
  const cpu = Array.from({ length: Math.max(0, size - humans.length) }, (_, i) => ({
    id: `cpu${i + 1}`, name: DRIVERS[i], color: free[i], human: false,
  }));
  return dealKarts([...cpu, ...humans]); // players start at the back and work their way up
}

// Computer drivers use the same karts as the players, so everyone has rivals.
export function dealKarts(drivers) {
  const chosen = drivers.filter((d) => d.human).map((d) => d.kart ?? 0);
  const deck = chosen.length ? chosen : KARTS.map((_, i) => i);
  let n = 0;
  return drivers.map((d) => ({ ...d, kart: d.id.startsWith('cpu') ? deck[n++ % deck.length] : d.kart ?? 0 }));
}

export class Race {
  constructor({ track, entrants, laps = 3, rng = Math.random }) {
    Object.assign(this, { track, laps, rng });
    this.phase = 'countdown';
    this.countdown = COUNTDOWN;
    this.time = 0;
    this.smashed = new Map();
    this.clock = 0; // for the machines, which never stand still
    this.firstHuman = null; // time at which the first player finished
    this.karts = entrants.map((e, i) => createKart(e, track, -7 - i * 5.5, i % 2 ? 4 : -4));
    this.brains = new Map(this.karts.map((k) => [k, createBrain(rng)]));
    this.gasSince = new Map();
    this.lapSeen = new Map(this.karts.map((k) => [k, 1]));
    this.boxes = track.boxes.map((b, i) => ({ key: i, ...b, ...track.at(b.s, b.lateral), gone: 0 }));
    this.rockets = [];
    this.oils = [];
    this.nextKey = 1;
    this.events = [];
  }

  kart(id) {
    return this.karts.find((k) => k.id === id);
  }

  emit(type, id, more) {
    this.events.push({ type, id, ...more });
  }

  drainEvents() {
    return this.events.splice(0);
  }

  // Off: a computer driver steers this player's kart until the phone is back.
  setHuman(id, on) {
    const k = this.kart(id);
    if (k?.isPlayer) k.human = on;
  }

  // Puts a kart at a distance from the start line (used to set up situations).
  moveKart(k, dist, lateral) {
    const p = this.track.at(dist, lateral);
    k.s = ((dist % this.track.length) + this.track.length) % this.track.length;
    k.i = this.track.project(p.x, p.z).i;
    placeKart(k, this.track);
    Object.assign(k, { x: p.x, z: p.z, dist });
    stepKart(k, { steer: 0, gas: false, brake: false }, this.track, 0);
    this.lapSeen.set(k, Math.max(1, lapOf(k, this.track)));
  }

  standings() {
    return [...this.karts].sort((a, b) => {
      if (a.finished && b.finished) return a.finished.place - b.finished.place;
      if (a.finished || b.finished) return a.finished ? -1 : 1;
      return b.dist - a.dist;
    });
  }

  step(dt, inputOf) {
    this.clock += dt;
    if (this.phase === 'countdown') return this.#countdown(dt, inputOf);
    if (this.phase === 'racing') this.time += dt;

    for (const k of this.karts) {
      const player = k.human && !k.lost && !k.finished && this.phase === 'racing';
      const brain = this.brains.get(k);
      const input = player ? inputOf(k.id) : k.burnout ? REST : aiInput(this, k, brain, dt);
      if (input.use && !k.finished && !k.lost) useItem(this, k);
      stepKart(k, input, this.track, dt, player ? 1 : k.isPlayer ? 0.93 : aiSpeed(this, k, brain));
      if (k.turbo) {
        this.emit('turbo', k.id, { kind: k.turbo });
        k.turbo = null;
      }
      if (k.landed > 0.3) this.emit('land', k.id, { air: k.landed });
      if (k.finished) k.finished.ago += dt; // the race clock may have stopped
      if (k.finished?.place === 1 && !k.burnout && !k.ride && k.finished.ago > 0.4) {
        k.burnout = dt;
        this.emit('burnout', k.id);
      }
      if (k.bump > 5) this.emit('bump', k.id, { force: k.bump });
    }
    for (const { a, b, closing: force, winner, loser, how } of collideKarts(this.karts)) {
      if (winner) {
        const hit = strike(this, loser, winner.id, how);
        if (hit === 'hit' && how === 'ram' && winner.ram > 0) winner.boost = Math.max(winner.boost, 0.6);
        continue;
      }
      if (force < 4) continue;
      this.emit('bump', a.id, { force });
      this.emit('bump', b.id, { force });
    }
    stepMachines(this, dt);
    stepItems(this, dt);
    if (this.phase === 'racing') this.#progress();
  }

  #countdown(dt, inputOf) {
    const before = Math.ceil(this.countdown);
    this.countdown -= dt;
    const n = Math.ceil(this.countdown);
    if (n !== before && n >= 1 && n <= 3) this.emit('count', null, { n });
    for (const k of this.karts) {
      if (!k.human) continue;
      if (!inputOf(k.id).gas) this.gasSince.delete(k);
      else if (!this.gasSince.has(k)) this.gasSince.set(k, this.countdown);
    }
    if (this.countdown > 0) return;
    this.countdown = 0;
    this.phase = 'racing';
    this.emit('go');
    for (const k of this.karts) {
      const quick = k.human ? this.gasSince.get(k) <= ROCKET_START : this.rng() < 0.3;
      if (!quick) continue;
      k.boost = 1;
      this.emit('turbo', k.id, { kind: 'start' });
    }
  }

  #progress() {
    for (const k of this.karts) {
      if (k.finished) continue;
      const lap = lapOf(k, this.track);
      if (lap <= this.lapSeen.get(k)) continue;
      this.lapSeen.set(k, lap);
      if (lap <= this.laps) {
        this.emit('lap', k.id, { lap });
        continue;
      }
      k.finished = { ago: 0, time: this.time, place: this.karts.filter((o) => o.finished).length + 1 };
      if (k.isPlayer) this.firstHuman ??= this.time;
      this.emit('finish', k.id, { place: k.finished.place });
    }
    const players = this.karts.filter((k) => k.isPlayer);
    const allIn = (players.length ? players : this.karts).every((k) => k.finished);
    const waited = this.firstHuman !== null && this.time - this.firstHuman >= WAIT_FOR_REST;
    if (allIn || waited) {
      this.phase = 'done';
      this.emit('done');
    }
  }
}
