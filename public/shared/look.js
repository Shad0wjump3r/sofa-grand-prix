// Kart colours and item pictures, used by the game screen and the phones.
export const COLORS = [
  { name: 'Red', hex: '#e23b2e' }, { name: 'Blue', hex: '#2b6fe0' },
  { name: 'Green', hex: '#2fa84a' }, { name: 'Yellow', hex: '#f5c518' },
  { name: 'Orange', hex: '#f07f1c' }, { name: 'Purple', hex: '#8a4fd0' },
  { name: 'Pink', hex: '#f06fae' }, { name: 'Cyan', hex: '#22b8c8' },
];

export const ITEM_NAMES = { boost: 'Turbo', rocket: 'Rocket', oil: 'Oil', shield: 'Shield', ram: 'Ram', monster: 'Monster truck', ride: 'Rocket ride' };

const SIZE = 256;
const LINE = '#1a1430';

// Item pictures are drawn on a field of 100 x 100. `part` paints one shape with an
// outline; its colours run along the line [x0, y0, x1, y1]. `soft` adds light and shade.
function brush(g) {
  const paint = (colors, [x0, y0, x1, y1] = []) => {
    if (typeof colors === 'string') return colors;
    const f = g.createLinearGradient(x0, y0, x1, y1);
    colors.forEach((c, i) => f.addColorStop(i / (colors.length - 1), c));
    return f;
  };
  const path = (d) => (typeof d === 'string' ? new Path2D(d) : d);
  const b = {
    part(d, colors, along = [0, 0, 0, 100], line = 4) {
      const p = path(d);
      if (line) { g.lineWidth = line * 2; g.strokeStyle = LINE; g.stroke(p); }
      g.fillStyle = paint(colors, along); g.fill(p);
    },
    soft(d, color, inside) {
      g.save();
      if (inside) g.clip(path(inside));
      g.fillStyle = color; g.fill(path(d));
      g.restore();
    },
    stroke(d, colors, along, width, line = 4) {
      const p = path(d);
      if (line) { g.lineWidth = width + line * 2; g.strokeStyle = LINE; g.stroke(p); }
      g.lineWidth = width; g.strokeStyle = paint(colors, along); g.stroke(p);
    },
    circle(x, y, r) { const p = new Path2D(); p.arc(x, y, r, 0, 7); return p; },
    oval(x, y, rx, ry, turn = 0) { const p = new Path2D(); p.ellipse(x, y, rx, ry, turn, 0, 7); return p; },
    ball(x, y, r, colors, line = 4) {
      const f = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r);
      colors.forEach((c, i) => f.addColorStop(i / (colors.length - 1), c));
      if (line) { g.fillStyle = LINE; g.fill(b.circle(x, y, r + line)); }
      g.fillStyle = f; g.fill(b.circle(x, y, r));
    },
    turned(x, y, angle, draw) { g.save(); g.translate(x, y); g.rotate(angle); draw(); g.restore(); },
  };
  return b;
}

const flame = (b, s = 1) => {
  b.part(`M${-13 * s} 0 C${-20 * s} ${16 * s} ${-9 * s} ${20 * s} ${-9 * s} ${30 * s} C${-3 * s} ${24 * s} ${-2 * s} ${30 * s} 0 ${40 * s} C${3 * s} ${30 * s} ${4 * s} ${25 * s} ${9 * s} ${30 * s} C${9 * s} ${20 * s} ${20 * s} ${16 * s} ${13 * s} 0Z`, ['#ffb01f', '#ff5a1f', '#e02a1a'], [0, 0, 0, 38 * s]);
  b.soft(`M${-7 * s} 0 C${-10 * s} ${12 * s} ${-3 * s} ${14 * s} 0 ${27 * s} C${3 * s} ${14 * s} ${10 * s} ${12 * s} ${7 * s} 0Z`, '#fff2a0');
};

const DRAW = {
  boost(b) {
    const bolt = 'M60 5 L15 55 L42 58 L30 95 L85 41 L56 38 L74 6Z';
    b.part(bolt, ['#fff27a', '#ffd21f', '#ff8a12'], [40, 5, 50, 95], 5);
    b.soft('M60 5 L15 55 L30 56.5 L66 5.4Z', 'rgba(255,255,255,.65)', bolt);
    b.soft('M85 41 L30 95 L36 77 L72 40Z', 'rgba(214,74,0,.38)', bolt);
  },
  rocket(b) {
    b.turned(54, 46, Math.PI / 4, () => {
      b.turned(0, 28, 0, () => flame(b, 0.72));
      for (const s of [-1, 1]) b.part(`M${s * 12} 4 C${s * 30} 12 ${s * 31} 28 ${s * 27} 38 C${s * 22} 29 ${s * 17} 27 ${s * 10} 27Z`, ['#ff6a50', '#b5170f'], [0, 4, 0, 38]);
      const body = 'M0 -50 C15 -36 21 -12 15 28 L-15 28 C-21 -12 -15 -36 0 -50Z';
      b.part(body, ['#aeb8d2', '#ffffff', '#e9edf8', '#8f9abb'], [-18, 0, 18, 0]);
      b.soft('M0 -52 C10 -42 15 -32 18 -20 L-18 -20 C-15 -32 -10 -42 0 -52Z', '#e5301f', body);
      b.soft('M-3 -52 L-14 -20 L-7 -20 L0 -48Z', 'rgba(255,255,255,.55)', body);
      b.soft('M-20 20 L20 20 L20 25 L-20 25Z', '#e5301f', body);
      b.ball(0, -3, 7.5, ['#dff6ff', '#4fb4ff', '#1b56c8'], 3);
    });
  },
  oil(b) {
    const pool = 'M8 78 C4 66 20 64 28 67 C34 58 54 60 60 66 C72 60 96 66 93 77 C98 88 80 93 70 90 C60 97 40 96 34 91 C20 95 6 90 8 78Z';
    b.part(pool, ['#8a58c8', '#46246e', '#251040'], [0, 60, 0, 96], 4);
    b.soft(b.oval(76, 74, 9, 3, -0.1), 'rgba(255,255,255,.75)');
    b.soft(b.oval(28, 84, 11, 2.6, 0.1), 'rgba(255,140,230,.7)');
    b.soft(b.oval(55, 87, 8, 2.2, -0.1), 'rgba(120,225,255,.7)');
    b.turned(48, 38, 0.5, () => {
      b.part('M-21 -27 L-21 26 C-21 35 21 35 21 26 L21 -27Z', ['#b8860c', '#ffe25a', '#ffc81f', '#a86a06'], [-21, 0, 21, 0]);
      b.part(b.oval(0, -27, 21, 7.5), ['#ffe98a', '#e0a010'], [0, -34, 0, -20]);
      b.part(b.oval(7, -26.5, 5, 2.2), '#3a2460', undefined, 0);
      for (const y of [-9, 13]) b.soft(`M-21 ${y} C-21 ${y + 9} 21 ${y + 9} 21 ${y} L21 ${y + 4} C21 ${y + 13} -21 ${y + 13} -21 ${y + 4}Z`, 'rgba(120,70,0,.45)');
      b.part('M0 -8 C6 1 9 5 9 11 A9 9 0 0 1 -9 11 C-9 5 -6 1 0 -8Z', ['#5a3490', '#25113e'], [0, -8, 0, 20], 1.5);
      b.soft(b.oval(-3.5, 11, 1.8, 4, 0.2), 'rgba(255,255,255,.7)');
      b.soft('M-16 -19 L-12 -18 L-12 27 L-16 25Z', 'rgba(255,255,255,.5)');
    });
  },
  shield(b) {
    const rim = 'M50 5 C62 14 76 17 89 17 C91 52 80 80 50 96 C20 80 9 52 11 17 C24 17 38 14 50 5Z';
    const inner = 'M50 16 C60 23 70 26 80 26.5 C80 54 71 74 50 86 C29 74 20 54 20 26.5 C30 26 40 23 50 16Z';
    b.part(rim, ['#ffffff', '#c4cee6', '#7d89ac'], [20, 5, 80, 95], 4.5);
    b.part(inner, ['#8fe4ff', '#2f8dff', '#173fae'], [30, 16, 60, 86], 1.5);
    b.soft('M50 16 C60 23 70 26 80 26.5 C80 54 71 74 50 86Z', 'rgba(8,20,90,.25)', inner);
    b.soft('M20 26 C30 26 40 23 50 16 L58 21 C48 40 38 50 22 52Z', 'rgba(255,255,255,.42)', inner);
    b.part('M50 32 L55.6 45 L69.5 46.2 L59 55.4 L62.2 69 L50 61.8 L37.8 69 L41 55.4 L30.5 46.2 L44.4 45Z', ['#fff6a8', '#ffc21f'], [0, 32, 0, 69], 2.5);
  },
  ram(b) {
    // A charging ram, seen from the front
    for (const s of [-1, 1]) {
      const x = (v) => 50 + s * v;
      const horn = `M${x(9)} 27 C${x(20)} 6 ${x(45)} 14 ${x(41)} 40 C${x(39)} 58 ${x(20)} 58 ${x(22)} 44 C${x(23)} 37 ${x(31)} 37 ${x(31)} 43`;
      b.stroke(horn, ['#fff3b8', '#ffc936', '#c07a10'], [50, 8, 50, 58], 13, 4.5);
      b.stroke(`M${x(12)} 23 C${x(21)} 9 ${x(40)} 14 ${x(37)} 36`, 'rgba(255,255,255,.7)', undefined, 2.6, 0);
      for (const [px, py, qx, qy] of [[20, 9, 21, 21], [33, 11, 28, 22], [43, 24, 33, 28], [44, 40, 34, 38], [36, 53, 31, 45]]) b.stroke(`M${x(px)} ${py} L${x(qx)} ${qy}`, 'rgba(120,66,0,.6)', undefined, 2.2, 0);
    }
    const face = 'M50 20 C64 20 71 31 68 45 C66 58 62 66 61 76 C60 90 40 90 39 76 C38 66 34 58 32 45 C29 31 36 20 50 20Z';
    b.part(face, ['#ff7a5a', '#dc2f22', '#8f1210'], [50, 20, 50, 90], 4.5);
    b.soft('M50 20 C40 20 34 26 33 36 C40 30 60 30 67 36 C66 26 60 20 50 20Z', 'rgba(255,255,255,.35)', face);
    b.part('M39.5 73 C44 68 56 68 60.5 73 C61 88 39 88 39.5 73Z', ['#ffd9b8', '#e8a27c'], [0, 70, 0, 86], 1.5);
    for (const s of [-1, 1]) {
      const x = (v) => 50 + s * v;
      b.part(`M${x(4)} 49 L${x(16)} 41 C${x(17)} 51 ${x(8)} 54 ${x(4)} 49Z`, '#ffffff', undefined, 1.5);
      b.soft(b.circle(x(8.5), 48.6, 2.7), LINE);
      b.stroke(`M${x(2.5)} 46 L${x(17)} 37`, LINE, undefined, 4, 0);
      b.soft(b.oval(x(4.6), 76, 2.1, 3, s * 0.3), LINE);
    }
  },
  monster(b) {
    b.stroke('M27 70 L40 50 M73 70 L60 50', ['#e8ecf6', '#7a83a0'], [0, 48, 0, 70], 4, 2.5);
    const body = 'M5 50 L8 36 C9 33 12 32 15 32 L29 31 L37 14 C38 11 41 10 44 10 L66 10 C69 10 71 11 72 14 L78 31 L90 33 C94 34 96 37 96 41 L95 50 C95 54 92 56 88 56 L12 56 C7 56 4 54 5 50Z';
    b.part(body, ['#c58bff', '#8a3fe0', '#4b189a'], [0, 10, 0, 56], 4.5);
    b.part('M37 30 L43 17 L54 17 L54 30Z', ['#e2fbff', '#59b8ee'], [38, 17, 52, 30], 2);
    b.part('M59 17 L66 17 L71.5 30 L59 30Z', ['#e2fbff', '#59b8ee'], [58, 17, 70, 30], 2);
    b.soft('M8 50 C20 50 18 40 30 42 C26 46 34 48 42 40 C40 47 50 47 60 41 C56 48 70 49 80 44 C74 51 60 54 40 54 L10 54Z', '#ffb41f', body);
    b.soft('M8 53 C20 53 20 46 28 47 C28 50 36 51 43 46 C43 50 52 50 58 47 C54 52 44 54 30 55Z', '#ff5a1f', body);
    b.soft('M12 35 L30 34 L39 13 L66 13 L66 11 L38 10 L28 30 L12 32Z', 'rgba(255,255,255,.5)', body);
    b.part(b.oval(93, 42, 3, 4.4), ['#fffbd0', '#ffd84a'], [90, 38, 96, 46], 2);
    for (const x of [25, 75]) {
      const tyre = new Path2D();
      for (let i = 0; i < 28; i++) { const r = Math.floor(i / 2) % 2 ? 22.5 : 19.5; const a = ((i + 0.5) / 28) * Math.PI * 2; tyre.lineTo(x + Math.cos(a) * r, 74 + Math.sin(a) * r); }
      tyre.closePath();
      b.part(tyre, ['#66647c', '#2c2a3c', '#14121e'], [0, 52, 0, 97], 3);
      b.ball(x, 74, 10.5, ['#ffffff', '#ccd4e6', '#7f89a8'], 2.2);
      for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 0.3; b.soft(b.circle(x + Math.cos(a) * 6.6, 74 + Math.sin(a) * 6.6, 1.7), '#3a3850'); }
      b.ball(x, 74, 3.4, ['#fff2a0', '#ffb01f'], 1);
    }
  },
  ride(b) {
    // A driver sitting on a big rocket
    b.turned(50, 58, -0.3, () => {
      b.turned(-29, 4, Math.PI / 2, () => flame(b, 0.66));
      b.part('M-26 -5 C-36 -13 -39 -22 -38 -27 C-28 -26 -18 -18 -13 -9Z', ['#ff7a5c', '#c01c12'], [0, -27, 0, -5]);
      // Rider
      b.part('M-14 -10 C-15 -28 6 -30 8 -10Z', ['#5a9bff', '#1b4bb8'], [0, -28, 0, -10]);
      b.stroke('M1 -19 L15 -13', ['#6aa6ff', '#2358c8'], [0, -20, 0, -12], 6, 3);
      b.ball(17, -12, 4, ['#ffffff', '#d5dcec'], 2.5);
      b.ball(-1, -36, 13.5, ['#ffd9b0', '#f0a868', '#c97a3c'], 4);
      const cap = 'M-14.8 -35 C-16 -54 12 -57 13 -38 C5 -43 -6 -41 -14.8 -35Z';
      b.part(cap, ['#ff7a62', '#d8281b'], [0, -52, 0, -35], 3);
      b.soft('M-3 -51 C-1 -50 1 -46 1.5 -41 L6 -41 C5 -46 4 -50 2 -52Z', '#ffffff', cap);
      b.soft(b.oval(5.5, -34.5, 1.9, 3.2), LINE);
      b.stroke('M3 -28.5 C6 -26 9 -27 10.5 -30', LINE, undefined, 2, 0);
      const body = 'M46 6 C36 -9 12 -13 -28 -10 C-32 0 -32 14 -28 20 C12 23 36 19 46 6Z';
      b.part(body, ['#ffffff', '#eef1fa', '#97a2c2'], [0, -12, 0, 21], 4.5);
      b.soft('M48 6 C38 -10 30 -11 20 -12 C25 0 25 12 20 23 C32 21 38 19 48 6Z', '#e5301f', body);
      b.soft('M-22 -14 L-17 -14 C-19 0 -19 12 -17 24 L-22 24 C-24 12 -24 0 -22 -14Z', '#e5301f', body);
      b.soft('M-30 -7 C6 -10 30 -8 40 1 C30 -4 6 -5 -30 -2Z', 'rgba(255,255,255,.75)', body);
      b.part(b.circle(3, 6, 6), ['#d5f4ff', '#2b78e0'], [-2, 0, 7, 12], 2.5);
      b.part('M-26 13 C-36 19 -39 28 -38 34 C-27 33 -18 27 -11 17Z', ['#ff7a5c', '#a5150d'], [0, 13, 0, 34]);
    });
  },
};

const cache = new Map();
export function itemIcon(item) {
  if (!cache.has(item)) {
    const c = document.createElement('canvas');
    c.width = c.height = SIZE;
    const g = c.getContext('2d');
    g.scale(SIZE / 100, SIZE / 100);
    g.translate(4, 4); g.scale(0.92, 0.92); // room for the outline
    g.lineJoin = g.lineCap = 'round';
    if (item === 'ride') { g.translate(4, 0); g.scale(0.94, 0.94); }
    DRAW[item](brush(g));
    cache.set(item, c);
  }
  return cache.get(item);
}

// Side view of a kart (0 Beginner, 1 Pro, 2 Expert) on a field of 200 x 90, driving to the right.
export function drawKart(canvas, kart, hex) {
  canvas.width = 400; canvas.height = 180;
  const g = canvas.getContext('2d');
  g.scale(2, 2); g.lineJoin = g.lineCap = 'round';
  const b = brush(g);
  const paint = ['#ffffff', hex, hex, '#1a1a48'];
  const wheel = (x, y, r) => { b.ball(x, y, r, ['#5a5768', '#2a2833', '#15141b'], 3); b.ball(x, y, r * 0.48, ['#ffffff', '#c6cbdc', '#7f869b'], 0); };
  const head = (x, y, r) => { b.ball(x, y, r, ['#ffffff', hex, '#1a1a48'], 3); b.part(`M${x + r * 0.1} ${y - r * 0.35} H${x + r * 0.95} V${y + r * 0.35} H${x + r * 0.1}Z`, '#26334d', undefined, 0); };
  if (kart === 0) {
    head(88, 26, 15);
    b.part('M58 36 Q50 34 50 44 V62 H70 V52Z', paint, [0, 20, 0, 80], 3);
    b.part('M70 40 H104 L112 50 Q150 48 160 62 V70 H52 V60 H68Z', paint, [0, 30, 0, 84], 3);
    wheel(58, 66, 18); wheel(142, 69, 15);
  } else if (kart === 1) {
    b.part('M26 24 H56 V32 H26Z', paint, [0, 14, 0, 44], 3); b.part('M36 32 H46 V52 H36Z', '#4a4860', undefined, 3);
    head(92, 30, 14);
    b.part('M34 48 Q60 34 78 40 H106 Q150 44 176 66 V72 H34Z', paint, [0, 26, 0, 88], 3);
    b.part('M70 58 H128 L120 66 H78Z', '#ffffff', undefined, 0);
    wheel(54, 66, 19); wheel(148, 69, 16);
  } else {
    b.part('M8 22 H36 V30 H8Z', paint, [0, 12, 0, 40], 3); b.part('M16 30 H26 V54 H16Z', '#4a4860', undefined, 3);
    b.part('M46 46 Q66 20 82 22 L88 46Z', paint, [0, 10, 0, 66], 3);
    head(100, 38, 11);
    b.part('M22 56 Q50 44 84 46 H118 Q160 52 192 68 V73 H22Z', paint, [0, 34, 0, 86], 3);
    b.part('M172 72 H198 V79 H172Z', paint, [0, 60, 0, 90], 3);
    b.stroke('M88 38 Q104 22 120 46', '#26283a', undefined, 3, 2);
    wheel(44, 65, 20); wheel(152, 67, 18);
  }
}
