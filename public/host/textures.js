import { random } from './scenery.js';
import { texture } from './shapes.js';

export const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export const speckle = (base, marks, n, seed = 7, size = 2) => (g, w, h) => {
  const r = random(seed);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    g.fillStyle = marks[Math.floor(r() * marks.length)];
    g.fillRect(Math.floor(r() * w), Math.floor(r() * h), 1 + Math.floor(r() * size), 1 + Math.floor(r() * size));
  }
};
export const blades = (n, seed, tones) => (g, w, h) => {
  const r = random(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * w; const y = r() * h; const l = 3 + r() * 6;
    g.strokeStyle = tones[Math.floor(r() * tones.length)]; g.lineWidth = 1 + r();
    for (const oy of [-h, 0, h]) { g.beginPath(); g.moveTo(x, y + oy); g.lineTo(x + (r() - 0.5) * 3, y + oy - l); g.stroke(); }
  }
};
// Soft blotches that repeat without a seam, for sand drifts and snow.
export const blotches = (n, seed, color, size, squash = 1) => (g, w, h) => {
  const r = random(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * w; const y = r() * h; const q = size * (0.5 + r());
    for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
      g.save(); g.translate(x + ox, y + oy); g.scale(1, squash);
      const s = g.createRadialGradient(0, 0, 0, 0, 0, q);
      s.addColorStop(0, `rgba(${color},.55)`); s.addColorStop(1, `rgba(${color},0)`);
      g.fillStyle = s; g.beginPath(); g.arc(0, 0, q, 0, 7); g.fill(); g.restore();
    }
  }
};

// extra: painted on top of the asphalt and below the lines
export function roadTexture({ base = '#6f6d78', marks = ['#666470', '#7b7985', '#5e5c67', '#85838f'], line = '#ffd34a', cracks = 9, extra } = {}) {
  return texture(512, 512, (g, w, h) => {
    speckle(base, marks, 15000, 5, 2)(g, w, h);
    const r = random(8);
    for (const x of [0.3, 0.7]) { // darker where the tyres run
      const s = g.createLinearGradient((x - 0.13) * w, 0, (x + 0.13) * w, 0);
      s.addColorStop(0, 'rgba(40,38,50,0)'); s.addColorStop(0.5, 'rgba(40,38,50,.3)'); s.addColorStop(1, 'rgba(40,38,50,0)');
      g.fillStyle = s; g.fillRect(0, 0, w, h);
    }
    for (let i = 0; i < cracks; i++) {
      let x = 40 + r() * 430; let y = r() * h;
      g.strokeStyle = 'rgba(35,33,44,.5)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 7; k++) { x += (r() - 0.5) * 34; y += r() * 22; g.lineTo(x, y); }
      g.stroke();
    }
    g.fillStyle = '#f6f6ee'; g.fillRect(12, 0, 13, h); g.fillRect(w - 25, 0, 13, h);
    g.fillStyle = line; g.beginPath(); g.roundRect(w / 2 - 7, h * 0.05, 14, h * 0.45, 5); g.fill();
    g.globalAlpha = 0.35; // worn paint
    for (let i = 0; i < 900; i++) { g.fillStyle = base; const side = [18, w / 2, w - 18][i % 3]; g.fillRect(side + (r() - 0.5) * 16, r() * h, 1 + r() * 3, 1 + r() * 3); }
    g.globalAlpha = 1;
    extra?.(g, w, h);
  });
}

export function kerbTexture([a, b]) {
  return texture(32, 128, (g) => {
    g.fillStyle = a; g.fillRect(0, 0, 32, 64); g.fillStyle = b; g.fillRect(0, 64, 32, 64);
    const s = g.createLinearGradient(0, 0, 32, 0); s.addColorStop(0, 'rgba(0,0,40,.22)'); s.addColorStop(0.5, 'rgba(255,255,255,.12)'); s.addColorStop(1, 'rgba(0,0,40,.22)');
    g.fillStyle = s; g.fillRect(0, 0, 32, 128);
    g.fillStyle = 'rgba(30,20,50,.35)'; g.fillRect(0, 0, 32, 2); g.fillRect(0, 64, 32, 2);
  });
}

// colors: four panels; the 2nd and 4th carry an arrow in the colour before them
export function fenceTexture(colors) {
  return texture(64, 512, (g) => {
    colors.forEach((c, i) => {
      g.fillStyle = c; g.fillRect(0, i * 128, 64, 128);
      g.fillStyle = 'rgba(20,20,50,.5)'; g.fillRect(0, i * 128, 64, 3);
      for (const y of [16, 112]) { g.fillStyle = 'rgba(20,20,50,.35)'; g.beginPath(); g.arc(48, i * 128 + y, 4, 0, 7); g.fill(); }
      if (i % 2) { g.fillStyle = colors[i - 1]; g.beginPath(); g.moveTo(26, i * 128 + 44); g.lineTo(42, i * 128 + 64); g.lineTo(26, i * 128 + 84); g.fill(); }
    });
    const s = g.createLinearGradient(0, 0, 64, 0); s.addColorStop(0, 'rgba(10,10,50,.5)'); s.addColorStop(0.45, 'rgba(10,10,50,0)');
    g.fillStyle = s; g.fillRect(0, 0, 64, 512);
  });
}
export const stripes = (colors) => texture(8, 128, (g) => colors.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * (128 / colors.length), 8, 128 / colors.length + 1); }));

export function waterTexture(base, tones) {
  return texture(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = random(12);
    for (let i = 0; i < 90; i++) {
      const x = r() * w; const y = r() * h; const l = 14 + r() * 34;
      g.strokeStyle = tones[i % tones.length]; g.lineWidth = 2 + r() * 2;
      for (const ox of [-w, 0, w]) { g.beginPath(); g.moveTo(x + ox, y); g.quadraticCurveTo(x + ox + l / 2, y - 5, x + ox + l, y); g.stroke(); }
    }
  });
}
