import { hitKart } from './kart.js';

export const ITEMS = ['boost', 'rocket', 'oil', 'shield', 'ram', 'monster', 'ride'];
// Seconds the modes last
export const MODES = { shield: 8, ram: 7, monster: 8, ride: 4.5 };
const BOX_BACK = 5;
const ROULETTE = 1.5;
const ROCKET_SPEED = 66;
// Chances for the leader, the middle and the last kart
const CHANCES = {
  boost: [22, 26, 22], rocket: [0, 24, 14], oil: [46, 8, 0], shield: [32, 14, 4],
  ram: [0, 14, 14], monster: [0, 12, 20], ride: [0, 2, 26],
};

// place: 0 for the leader, 1 for the last kart.
export function rollItem(place, rng) {
  const weights = ITEMS.map((i) => {
    const [lead, middle, tail] = CHANCES[i];
    return place < 0.5 ? lead + (middle - lead) * place * 2 : middle + (tail - middle) * (place * 2 - 1);
  });
  let r = rng() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < ITEMS.length; i++) {
    if (r < weights[i]) return ITEMS[i];
    r -= weights[i];
  }
  return place < 0.5 ? 'oil' : 'boost';
}

export function useItem(race, k) {
  const item = k.item;
  if (!item || k.spin > 0) return;
  k.item = null;
  race.emit('use', k.id, { item });
  if (item === 'boost') k.boost = 1.6;
  else if (MODES[item]) {
    if (item !== 'shield') Object.assign(k, { ride: 0, monster: 0, ram: 0, flat: 0 }); // one mode at a time
    k[item] = MODES[item];
  }
  else if (item === 'rocket') {
    const order = race.standings();
    const target = order[order.indexOf(k) - 1];
    race.rockets.push({
      key: race.nextKey++, owner: k.id, target: target && !target.finished ? target.id : null,
      dist: k.dist + 3, lateral: k.lateral, life: 6, ...race.track.at(k.dist + 3, k.lateral),
    });
  } else if (item === 'oil') {
    const p = race.track.at(k.dist - 3.4, k.lateral);
    race.oils.push({ key: race.nextKey++, owner: k.id, s: race.track.project(p.x, p.z).s, lateral: k.lateral, age: 0, x: p.x, y: p.y, z: p.z });
  }
}

const near = (a, b, r) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2 < r * r;

export function strike(race, k, by, how) {
  const result = hitKart(k, how);
  if (result) race.emit(result, k.id, { by, how });
  return result;
}

export function stepItems(race, dt) {
  const { track, karts } = race;

  for (const box of race.boxes) {
    box.gone = Math.max(0, box.gone - dt);
    if (box.gone) continue;
    const taker = karts.find((k) => !k.item && !k.next && !k.finished && !k.ride && !k.shot && k.lift < 2.2 && near(k, box, k.monster ? 3 : 2.3));
    if (!taker) continue;
    box.gone = BOX_BACK;
    taker.roulette = ROULETTE;
    const place = race.standings().indexOf(taker) / Math.max(1, karts.length - 1);
    taker.next = rollItem(place, race.rng);
    race.emit('pickup', taker.id);
  }
  for (const k of karts) {
    if (!k.next) continue;
    k.roulette = Math.max(0, k.roulette - dt);
    if (k.roulette === 0) {
      k.item = k.next;
      k.next = null;
    }
  }

  race.rockets = race.rockets.filter((r) => {
    r.life -= dt;
    r.dist += ROCKET_SPEED * dt;
    const target = r.target && race.kart(r.target);
    if (target) {
      const gap = target.dist - r.dist;
      if (gap < -8) r.target = null;
      else if (gap < 45) r.lateral += Math.max(-26 * dt, Math.min(26 * dt, target.lateral - r.lateral));
    }
    Object.assign(r, track.at(r.dist, r.lateral));
    const victim = karts.find((k) => k.id !== r.owner && k.lift < 1.6 && near(k, r, 2.2));
    if (victim) strike(race, victim, r.owner);
    return r.life > 0 && !victim;
  });

  race.oils = race.oils.filter((o) => {
    o.age += dt;
    const victim = karts.find((k) => (k.id !== o.owner || o.age > 1.5) && k.lift < 0.5 && near(k, o, 1.9));
    if (victim) strike(race, victim, o.owner);
    return o.age < 40 && !victim;
  });
}
