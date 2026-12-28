// Turns thumb positions into steering and pedals.

export function stickValue(dx, radius, dead = 0.05) {
  const v = Math.min(1, Math.abs(dx) / radius);
  if (v <= dead) return 0;
  return (Math.sign(dx) * (v - dead)) / (1 - dead);
}

// How far the thumb moves for full steering. Next to the left edge of the phone
// there is less room, so the way to that side is shorter.
export function stickTravel(dx, startX, full) {
  return dx < 0 ? Math.max(30, Math.min(full, startX - 12)) : full;
}

const SLIP = 36; // px a thumb may miss a button by
// How far a thumb must move past the edge of its button before the next one
// takes over. Item and drift do something at once, so they need a real slide.
const ENTER = { item: 30, drift: 24, gas: 10, brake: 8 };
const GAS_EDGE = 14; // a touch this close to the gas pedal means the gas pedal

function distance(x, y, r) {
  return Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
}

// current: the button this thumb is on already.
export function zoneAt(x, y, rects, current) {
  const near = Object.entries(rects).map(([name, r]) => [distance(x, y, r), name]).sort((a, b) => a[0] - b[0]);
  const [gap, name] = near[0];
  if (current) return gap === 0 && distance(x, y, rects[current]) >= ENTER[name] ? name : current;
  if (distance(x, y, rects.gas) <= GAS_EDGE) return 'gas';
  return gap <= SLIP ? name : null;
}

// Gas, drift and item form one block that always accelerates.
export function pedals(fingers) {
  const on = (test) => (fingers.some(test) ? 1 : 0);
  return {
    g: on((f) => ['gas', 'drift', 'item'].includes(f.zone)),
    b: on((f) => f.zone === 'brake'),
    d: on((f) => f.zone === 'drift' || (f.zone === 'item' && f.drifting)),
  };
}
