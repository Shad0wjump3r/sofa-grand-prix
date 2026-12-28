import { dealKarts, fillGrid } from './race.js';

export const POINTS = [10, 7, 5, 3, 2, 1];
const SEATS = 6;

// Six drivers over several rounds. Humans may come and go in between.
export class Championship {
  constructor(humans, rounds) {
    this.rounds = rounds;
    this.round = 0; // rounds finished so far
    this.drivers = fillGrid(humans.map((h) => ({ ...h, human: true }))).map((d) => ({ ...d, points: 0, gained: 0, places: [], before: 0 }));
  }

  get over() {
    return this.round >= this.rounds;
  }

  // humans: everyone taking part now. Those missing are driven by the computer.
  update(humans) {
    const here = new Set(humans.map((h) => h.id));
    for (const d of this.drivers) if (d.human && !here.has(d.id)) d.human = false;
    for (const h of humans) {
      const known = this.drivers.find((d) => d.id === h.id);
      if (known) { known.human = true; known.kart = h.kart ?? 0; continue; }
      // A newcomer takes the computer's weakest seat; seats of people who left go last.
      const seats = this.ranking().filter((d) => !d.human).reverse();
      const seat = seats.find((d) => d.id.startsWith('cpu')) ?? seats[0];
      this.drivers.splice(this.drivers.findIndex((d) => d.id === seat.id), 1);
      this.drivers.push({ ...h, human: true, points: 0, gained: 0, places: [], before: SEATS - 1 });
    }
    this.drivers = dealKarts(this.drivers);
    const used = new Set(this.drivers.filter((d) => d.human).map((d) => d.color));
    for (const d of this.drivers) {
      if (d.human) continue;
      if (used.has(d.color)) d.color = [0, 1, 2, 3, 4, 5, 6, 7].find((c) => !used.has(c) && !this.drivers.some((o) => o.color === c));
      used.add(d.color);
    }
  }

  // The grid of the next round: the leader starts last.
  entrants() {
    const order = this.round ? this.ranking().reverse() : this.drivers;
    return order.map(({ id, name, color, human, kart }) => ({ id, name, color, human, kart }));
  }

  score(standings) {
    this.ranking().forEach((r, i) => { this.drivers.find((d) => d.id === r.id).before = i; });
    standings.forEach(({ id }, place) => {
      const d = this.drivers.find((o) => o.id === id);
      d.gained = POINTS[place];
      d.points += d.gained;
      d.places.push(place);
    });
    this.round++;
  }

  // Equal points: more wins, more second places and so on, then the last round.
  ranking() {
    const count = (d, place) => d.places.filter((p) => p === place).length;
    return [...this.drivers].sort((a, b) => {
      if (a.points !== b.points) return b.points - a.points;
      for (let p = 0; p < SEATS; p++) if (count(a, p) !== count(b, p)) return count(b, p) - count(a, p);
      return (a.places.at(-1) ?? 0) - (b.places.at(-1) ?? 0);
    }).map((d) => ({ ...d }));
  }
}
