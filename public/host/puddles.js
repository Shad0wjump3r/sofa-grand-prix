import { random } from './scenery.js';
import { texture } from './shapes.js';

// An uneven puddle that fills its picture, painted by `inside`.
const puddle = (seed, base, rim, inside) => texture(256, 512, (g, w, h) => {
  const r = random(seed);
  const spots = Array.from({ length: 46 }, () => { const a = r() * 7; const q = Math.sqrt(r()); return [w / 2 + Math.cos(a) * q * w * 0.34, h / 2 + Math.sin(a) * q * h * 0.4, w * (0.1 + r() * 0.05)]; });
  for (const [c, more] of [[rim, 9], [base, 0]]) {
    g.fillStyle = c;
    g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.36 + more, h * 0.4 + more, 0, 0, 7); g.fill();
    for (const [x, y, q] of spots) { g.beginPath(); g.arc(x, y, q + more, 0, 7); g.fill(); }
  }
  g.globalCompositeOperation = 'source-atop';
  inside(g, w, h, r);
  g.globalCompositeOperation = 'source-over';
}, { repeat: false });

const specks = (colors, n, size) => (g, w, h, r) => { for (let i = 0; i < n; i++) { g.fillStyle = colors[i % colors.length]; g.fillRect(r() * w, r() * h, 1 + r() * size, 1 + r() * size); } };
export const PUDDLES = {
  sand: () => puddle(3, '#f7d58c', '#dcb263', (g, w, h, r) => {
    specks(['#ffe6ae', '#e2b96c', '#fff1c8'], 5000, 3)(g, w, h, r);
    g.lineWidth = 5;
    for (let y = -20; y < h + 20; y += 21) { g.strokeStyle = 'rgba(190,140,66,.55)'; g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x * 0.05 + y) * 7); g.stroke(); g.strokeStyle = 'rgba(255,246,214,.6)'; g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + 5 + Math.sin(x * 0.05 + y) * 7); g.stroke(); }
  }),
  mud: () => puddle(5, '#6b4526', '#8d6a3c', (g, w, h, r) => {
    specks(['#573619', '#7d5530', '#4a2d14'], 2600, 5)(g, w, h, r);
    for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? 'rgba(50,28,10,.55)' : 'rgba(170,205,235,.4)'; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 26, 14 + r() * 40, r(), 0, 7); g.fill(); }
  }),
  ice: () => puddle(7, 'rgba(172,228,255,.88)', 'rgba(255,255,255,.85)', (g, w, h, r) => {
    for (let i = 0; i < 22; i++) { g.fillStyle = `rgba(255,255,255,${0.12 + r() * 0.25})`; g.beginPath(); g.ellipse(r() * w, r() * h, 12 + r() * 40, 20 + r() * 70, 0.5, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 2;
    for (let i = 0; i < 15; i++) { let x = r() * w; let y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 70; y += (r() - 0.5) * 110; g.lineTo(x, y); } g.stroke(); }
  }),
};

// Other things to drive through. `look` for the theme: its picture, whether it
// shines, and the colours that spray from the wheels.
const liquid = (seed, base, rim, dark, light) => () => puddle(seed, base, rim, (g, w, h, r) => {
  for (let i = 0; i < 26; i++) { g.fillStyle = i % 2 ? dark : light; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 34, 12 + r() * 46, r() * 2, 0, 7); g.fill(); }
  g.strokeStyle = light; g.lineWidth = 3;
  for (let i = 0; i < 7; i++) { const x = r() * w; const y = r() * h; for (let q = 10; q < 40; q += 13) { g.beginPath(); g.ellipse(x, y, q, q * 1.5, 0, 0, 7); g.stroke(); } }
});
const grains = (seed, base, rim, colors) => () => puddle(seed, base, rim, (g, w, h, r) => { specks(colors, 5200, 5)(g, w, h, r); });
export const SPOTS = {
  sand: { map: PUDDLES.sand, spray: ['#f7d58c', '#ffe6ae', '#dcb263'] },
  mud: { map: PUDDLES.mud, spray: ['#6b4526', '#8d6a3c', '#4a2d14'] },
  ice: { map: PUDDLES.ice, shiny: true, spray: ['#ffffff', '#bfe9ff'] },
  redSand: { map: grains(3, '#e8965a', '#b85a2c', ['#f4b07a', '#d07a3e', '#ffc890', '#c0642e']), spray: ['#e8965a', '#f4b07a', '#b85a2c'] },
  water: { map: liquid(9, 'rgba(70,140,190,.82)', 'rgba(190,225,240,.7)', 'rgba(24,70,120,.4)', 'rgba(220,245,255,.5)'), shiny: true, spray: ['#d8f2ff', '#8fc8ea', '#ffffff'] },
  neonWater: { map: liquid(9, 'rgba(40,40,96,.86)', 'rgba(150,130,230,.7)', 'rgba(255,60,170,.42)', 'rgba(70,220,255,.42)'), shiny: true, spray: ['#8af0ff', '#ff9ae0', '#ffffff'] },
  ash: { map: grains(11, '#5a5054', '#2c2326', ['#776b6e', '#453b3f', '#8c7f80', '#ff8a3a']), spray: ['#776b6e', '#453b3f', '#ff8a3a'] },
  swamp: { map: liquid(5, '#3e4a26', '#26301c', 'rgba(20,26,10,.6)', 'rgba(150,200,80,.4)'), spray: ['#4e5e2c', '#8fb04a', '#26301c'] },
  leaves: { map: () => puddle(15, '#6a4426', '#4a2d14', (g, w, h, r) => { for (let i = 0; i < 900; i++) { g.fillStyle = ['#d8641e', '#f0a030', '#a83a1c', '#e8c040', '#7a4a20'][i % 5]; g.beginPath(); g.ellipse(r() * w, r() * h, 9, 4, r() * 7, 0, 7); g.fill(); } }), spray: ['#d8641e', '#f0a030', '#6a4426'] },
  chocolate: { map: liquid(5, '#5a2c16', '#8a4a26', 'rgba(50,20,8,.5)', 'rgba(220,150,100,.4)'), shiny: true, spray: ['#5a2c16', '#8a4a26', '#c8865a'] },
  syrup: { map: liquid(7, 'rgba(255,90,160,.85)', 'rgba(255,205,228,.9)', 'rgba(200,30,110,.4)', 'rgba(255,255,255,.55)'), shiny: true, spray: ['#ff5aa0', '#ffd0e4', '#ffffff'] },
  petals: { map: () => puddle(15, 'rgba(120,170,200,.85)', 'rgba(255,214,228,.8)', (g, w, h, r) => { for (let i = 0; i < 520; i++) { g.fillStyle = ['#ffc2d8', '#ff9abf', '#ffe6ee'][i % 3]; g.beginPath(); g.ellipse(r() * w, r() * h, 7, 4, r() * 7, 0, 7); g.fill(); } }), shiny: true, spray: ['#ffc2d8', '#ff9abf', '#ffffff'] },
  frost: { map: liquid(7, 'rgba(90,220,235,.8)', 'rgba(225,255,255,.85)', 'rgba(120,70,220,.4)', 'rgba(255,255,255,.6)'), shiny: true, spray: ['#8af6ff', '#d0b8ff', '#ffffff'] },
};
export const sprayOf = (theme) => Object.fromEntries(['sand', 'mud', 'ice'].map((kind) => [kind, SPOTS[theme.spots?.[kind] ?? kind].spray]));
