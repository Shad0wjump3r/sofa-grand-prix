// Text with hard pixel edges, made from an installed font. Letters are cached.

const cache = new Map();
let unit = 1;
// Text is laid out in HUD units but drawn at `unit` times the size, for sharp letters.
export function setUnit(u) { unit = u; }

function font(size) {
  return size / unit < 12 ? `700 ${size}px Verdana, sans-serif` : `900 ${size}px "Arial Black", Impact, sans-serif`;
}

function glyph(ch, size, [top, bottom]) {
  const key = `${ch}|${size}|${top}|${bottom}`;
  let g = cache.get(key);
  if (g) return g;
  const pad = 3 * unit;
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = font(size);
  const advance = Math.max(2, Math.round(probe.measureText(ch).width));
  const make = () => {
    const c = document.createElement('canvas');
    c.width = advance + pad * 2 + 2 * unit; c.height = Math.ceil(size * 1.45) + pad * 2;
    return c;
  };
  const fill = make(); const f = fill.getContext('2d', { willReadFrequently: true });
  f.font = font(size); f.textBaseline = 'alphabetic'; f.fillStyle = '#fff';
  const base = pad + Math.round(size * 1.05);
  f.fillText(ch, pad, base);
  const img = f.getImageData(0, 0, fill.width, fill.height);
  for (let i = 3; i < img.data.length; i += 4) img.data[i] = img.data[i] > 105 ? 255 : 0;
  f.putImageData(img, 0, 0);
  const tint = (c, paint) => { const x = c.getContext('2d'); x.globalCompositeOperation = 'source-in'; paint(x); };
  const edge = make(); const e = edge.getContext('2d');
  for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1], [1, 2], [0, 2]]) for (let k = 1; k <= unit; k++) e.drawImage(fill, x * k, y * k);
  tint(edge, (x) => { x.fillStyle = '#141022'; x.fillRect(0, 0, 9999, 9999); });
  tint(fill, (x) => {
    const mid = base - Math.round(size * 0.34);
    x.globalCompositeOperation = 'source-atop'; // source-in would clear the other half
    x.fillStyle = top; x.fillRect(0, 0, 9999, mid);
    x.fillStyle = bottom; x.fillRect(0, mid, 9999, 9999);
  });
  g = { fill, edge, advance, pad, base };
  cache.set(key, g);
  return g;
}

// Whole lines for see-through text: outline and letters must fade as one picture.
const lines = new Map();
export function drawFaded(g, text, x, y, size, color, align, alpha) {
  const key = `${text}|${size * unit}|${color}`;
  let c = lines.get(key);
  if (!c) {
    if (lines.size > 40) lines.clear();
    c = document.createElement('canvas');
    c.width = Math.ceil((textWidth(text, size) + 8) * unit); c.height = Math.ceil((size * 1.6 + 8) * unit);
    drawText(c.getContext('2d'), text, 4, size * 1.2 + 4, size, color);
    lines.set(key, c);
  }
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = Math.max(0, Math.min(1, alpha));
  g.drawImage(c, Math.round((x - 4) * unit - align * (c.width - 8 * unit)), Math.round((y - size * 1.2 - 4) * unit));
  g.restore();
}

const gapFor = (size) => (size < 12 ? 0 : unit);

export function textWidth(text, size) {
  return [...text].reduce((w, ch) => w + glyph(ch, Math.round(size * unit), ['#fff', '#fff']).advance + gapFor(size), 0) / unit;
}

// y is the baseline. align: 0 left, 0.5 centre, 1 right.
export function drawText(g, text, x, y, size, color = '#fff', align = 0) {
  const tones = Array.isArray(color) ? color : [color, color];
  const glyphs = [...text].map((ch) => glyph(ch, Math.round(size * unit), tones));
  const gap = gapFor(size);
  const start = Math.round(x * unit - align * glyphs.reduce((w, c) => w + c.advance + gap, 0));
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  for (const layer of ['edge', 'fill']) {
    let at = start;
    for (const c of glyphs) {
      g.drawImage(c[layer], at - c.pad, Math.round(y * unit) - c.base);
      at += c.advance + gap;
    }
  }
  g.restore();
}
