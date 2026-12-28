import { COLORS, itemIcon } from '/shared/look.js';
import { ITEMS, MODES } from '/game/items.js';
import { lapOf } from '/game/kart.js';
import { drawFaded, drawText, setUnit, textWidth } from './pixelText.js';

const GOLD = ['#fff6a8', '#ffb81f'];
const RANK = [GOLD, ['#ffffff', '#b8c6e0'], ['#ffd9a8', '#e08a3c'], ['#c9f0ff', '#5aa9f0'], ['#c9f0ff', '#5aa9f0'], ['#c9f0ff', '#5aa9f0']];
export const SUFFIX = ['st', 'nd', 'rd', 'th', 'th', 'th'];
const ease = (t) => { const v = Math.max(0, Math.min(1, t)); return v * v * (3 - 2 * v); };

export function clock(t) {
  const m = Math.floor(t / 60);
  return `${m}'${String(Math.floor(t % 60)).padStart(2, '0')}"${String(Math.floor((t * 100) % 100)).padStart(2, '0')}`;
}

export function createHud(canvas) {
  const g = canvas.getContext('2d');
  const bounds = new Map();
  const boundsOf = (track) => {
    if (!bounds.has(track)) {
      const xs = track.samples.map((p) => p.x); const zs = track.samples.map((p) => p.z);
      const x = Math.min(...xs); const z = Math.min(...zs);
      bounds.set(track, { x, z, w: Math.max(...xs) - x, h: Math.max(...zs) - z });
    }
    return bounds.get(track);
  };
  const messages = new Map(); // kart id -> { text, color, until, centre }

  function panel(x, y, w, h) {
    g.fillStyle = 'rgba(16,18,48,.72)'; g.fillRect(x, y, w, h);
    g.fillStyle = '#ffffff'; g.fillRect(x, y, w, 1); g.fillRect(x, y + h - 1, w, 1); g.fillRect(x, y, 1, h); g.fillRect(x + w - 1, y, 1, h);
  }

  function map(race, x, y, size) {
    const { track } = race; const box = boundsOf(track);
    const k = size / Math.max(box.w, box.h);
    const at = (px, pz) => [Math.round(x + (px - box.x) * k), Math.round(y + (pz - box.z) * k)];
    g.lineJoin = 'round';
    for (const [width, color] of [[5, '#141022'], [2.6, '#ffffff']]) {
      g.strokeStyle = color; g.lineWidth = width; g.beginPath();
      for (let i = 0; i < track.samples.length; i += 3) g.lineTo(x + (track.samples[i].x - box.x) * k, y + (track.samples[i].z - box.z) * k);
      g.closePath(); g.stroke();
    }
    const [sx, sy] = at(track.samples[0].x, track.samples[0].z);
    g.fillStyle = '#141022'; g.fillRect(sx - 1, sy - 3, 2, 6);
    for (const kart of [...race.karts].sort((a, b) => a.isPlayer - b.isPlayer)) {
      const [a, b] = at(kart.x, kart.z);
      const r = kart.isPlayer ? 3 : 2;
      g.fillStyle = kart.isPlayer ? '#fff' : '#141022'; g.beginPath(); g.arc(a, b, r + 0.6, 0, 7); g.fill();
      g.fillStyle = COLORS[kart.color].hex; g.beginPath(); g.arc(a, b, r - 0.5, 0, 7); g.fill();
    }
  }

  function standings(race, x, y, w, row) {
    race.standings().forEach((k, i) => {
      const at = y + i * row;
      g.fillStyle = COLORS[k.color].hex; g.fillRect(x, at - row + 5, 4, row - 3);
      drawText(g, `${i + 1} ${k.name}`, x + 8, at, 9, k.isPlayer ? GOLD : '#fff');
      if (k.finished) drawText(g, clock(k.finished.time), x + w, at, 9, '#fff', 1);
    });
  }

  function itemBox(k, x, y, scale, time) {
    const size = 16 * scale + 6;
    const rolling = k.roulette > 0;
    const item = rolling ? ITEMS[Math.floor(time * 14) % ITEMS.length] : k.item;
    const flash = k.item && !rolling && Math.floor(time * 4) % 2;
    // A rounded slot with a light frame; gold while an item is ready
    g.save();
    g.beginPath(); g.roundRect(x, y, size, size, 5);
    const f = g.createLinearGradient(0, y, 0, y + size); f.addColorStop(0, 'rgba(52,60,128,.82)'); f.addColorStop(1, 'rgba(16,18,52,.86)');
    g.fillStyle = f; g.fill();
    g.lineWidth = 2.6; g.strokeStyle = '#141022'; g.stroke();
    g.lineWidth = 1.3; g.strokeStyle = flash ? '#ffd83a' : '#ffffff'; g.stroke();
    if (item) {
      g.clip();
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      const hop = rolling ? ((time * 14) % 1) * 5 - 2.5 : 0;
      g.drawImage(itemIcon(item), x + 2, y + 2 + hop, size - 4, size - 4);
    }
    g.restore();
    // How long a mode still lasts
    const mode = ['ride', 'monster', 'ram', 'shield'].find((m) => k[m] > 0);
    if (!mode) return;
    const by = y + size + 3; const w = size - 10;
    g.imageSmoothingQuality = 'high';
    g.drawImage(itemIcon(mode), x - 3, by - 3, 11, 11);
    g.fillStyle = '#141022'; g.fillRect(x + 9, by, w + 1, 5);
    g.fillStyle = k[mode] < 1.5 && Math.floor(time * 8) % 2 ? '#ffffff' : '#ffd83a'; g.fillRect(x + 10, by + 1, (w - 1) * Math.min(1, k[mode] / MODES[mode]), 3);
  }

  function view(race, k, r, time, many, title) {
    const small = r.h < 170;
    const m = small ? 5 : 8;
    const rank = race.standings().indexOf(k);
    g.save();
    g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip();

    // In split screen everything sits on the outer side, so the map fits in the middle.
    const right = many && r.x > 0;
    const side = right ? r.x + r.w - m : r.x + m;
    const align = right ? 1 : 0;
    const top = r.y + m + (small ? 8 : 12);
    const lap = Math.max(1, Math.min(race.laps, lapOf(k, race.track)));
    drawText(g, `LAP ${lap}/${race.laps}`, side, top, small ? 10 : 13, '#fff', align);
    if (many) {
      g.fillStyle = '#141022'; g.fillRect(right ? side - 7 : side - 1, top + 5, 8, 9);
      g.fillStyle = COLORS[k.color].hex; g.fillRect(right ? side - 6 : side, top + 6, 6, 7);
      drawText(g, k.name, side + (right ? -10 : 10), top + 13, 9, '#fff', align);
    }
    if (!small) drawText(g, clock(k.finished?.time ?? race.time), right ? r.x + m : r.x + r.w - m, top, 12, '#fff', right ? 0 : 1);
    const scale = small ? 1 : 2;
    itemBox(k, Math.round(r.x + r.w / 2 - 8 * scale - 3), r.y + m - 2, scale, time);

    const big = small ? 28 : 44;
    const low = r.y + r.h - m;
    const end = Math.round(big * 0.42);
    const x = right ? side - textWidth(SUFFIX[rank], end) - big * 0.74 : side;
    drawText(g, `${rank + 1}`, x, low, big, RANK[rank]);
    drawText(g, SUFFIX[rank], x + big * 0.74, low, end, RANK[rank]);

    const cx = r.x + r.w / 2; const cy = r.y + r.h * 0.4;
    const msg = messages.get(k.id);
    if (race.phase === 'countdown') {
      const n = Math.ceil(race.countdown);
      if (n <= 3) drawText(g, `${n}`, cx, cy + 12, small ? 36 : 60, GOLD, 0.5);
      title.forEach((line, i) => drawText(g, line, cx, r.y + r.h * (small ? 0.7 : 0.61) + i * (small ? 12 : 16), i ? (small ? 9 : 11) : (small ? 11 : many ? 13 : 17), i ? '#fff' : GOLD, 0.5));
    } else if (k.finished) {
      drawText(g, 'FINISH!', cx, cy, small ? 20 : 34, GOLD, 0.5);
      drawText(g, `${rank + 1}${SUFFIX[rank]}`, cx, cy + (small ? 22 : 36), small ? 18 : 28, RANK[rank], 0.5);
    } else if (msg && msg.until > time) {
      const alpha = 0.7 * Math.min(1, (msg.until - time) * 5);
      if (msg.centre) drawFaded(g, msg.text, cx, cy, small ? 16 : 28, msg.color, 0.5, alpha);
      else drawFaded(g, msg.text, cx, low, small ? 9 : many ? 11 : 14, msg.color, 0.5, alpha);
    } else if (k.speed > 3 && Math.sin(k.h) * k.tx + Math.cos(k.h) * k.tz < -0.35) {
      if (Math.floor(time * 3) % 2) drawText(g, 'WRONG WAY', cx, cy, small ? 14 : 24, ['#ffb0a0', '#ff3a2a'], 0.5);
    } else if (k.lost && k.human && !k.finished) drawText(g, 'WI-FI GAP - AUTOPILOT', cx, low, 9, '#fff', 0.5);
    else if (k.isPlayer && !k.human) drawText(g, 'PHONE LOST - AUTOPILOT', cx, low, 9, '#fff', 0.5);
    g.restore();
  }

  function hintLine(text, time, W, y) {
    if (text && Math.floor(time * 2) % 4) drawText(g, text, W / 2, y, 9, '#fff', 0.5);
  }

  function results(race, time, W, H, hint) {
    const w = Math.min(300, W - 20); const row = 21; const h = 48 + row * race.karts.length;
    const x = Math.round((W - w) / 2); const y = Math.round((H - h - 18) / 2);
    panel(x, y, w, h);
    drawText(g, 'RESULTS', x + w / 2, y + 26, 22, GOLD, 0.5);
    race.standings().forEach((k, i) => {
      const at = y + 50 + i * row;
      if (k.isPlayer) { g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x + 6, at - 14, w - 12, row - 2); }
      g.fillStyle = COLORS[k.color].hex; g.fillRect(x + 36, at - 9, 9, 9);
      drawText(g, `${i + 1}`, x + 12, at, 14, RANK[i]);
      drawText(g, k.name, x + 52, at, 12, k.isPlayer ? GOLD : '#fff');
      drawText(g, k.finished ? clock(k.finished.time) : k.isPlayer ? 'not finished' : '', x + w - 12, at, 11, '#fff', 1);
    });
    hintLine(hint, time, W, y + h + 14);
  }

  // Championship table: points are counted up, then the rows move to their new places.
  function ranking({ rows, title, since }, time, W, H, hint) {
    const w = Math.min(330, W - 20); const row = 22; const h = 54 + row * rows.length;
    const x = Math.round((W - w) / 2); const y = Math.round((H - h - 18) / 2);
    const count = Math.max(0, Math.min(1, (since - 0.7) / 1.1)); const move = ease((since - 2.1) / 0.9);
    panel(x, y, w, h);
    drawText(g, 'CHAMPIONSHIP', x + w / 2, y + 25, 21, GOLD, 0.5);
    drawText(g, title, x + w / 2, y + 40, 9, '#fff', 0.5);
    [...rows.entries()].sort(([, a], [, b]) => a.human - b.human).forEach(([i, d]) => {
      const place = d.before + (i - d.before) * move;
      const at = y + 64 + place * row;
      g.fillStyle = d.human ? 'rgba(92,104,190,.92)' : 'rgba(30,34,78,.92)'; g.fillRect(x + 6, at - 15, w - 12, row - 2);
      g.fillStyle = COLORS[d.color].hex; g.fillRect(x + 6, at - 15, 5, row - 2);
      const shown = move < 0.5 ? d.before : i;
      drawText(g, `${shown + 1}`, x + 18, at, 14, RANK[shown]);
      if (move === 1 && i !== d.before) {
        const up = i < d.before; g.fillStyle = up ? '#6af08a' : '#ff7a6a';
        g.beginPath(); g.moveTo(x + 40, at - (up ? 9 : 2)); g.lineTo(x + 36, at - (up ? 3 : 8)); g.lineTo(x + 44, at - (up ? 3 : 8)); g.fill();
      }
      drawText(g, d.name, x + 52, at, 12, d.human ? GOLD : '#fff');
      const left = Math.round(d.gained * (1 - count));
      if (since < 2.1) drawText(g, `+${left || d.gained}`, x + w - 58, at, 11, ['#d2ffd8', '#6af08a'], 1);
      drawText(g, `${d.points - left}`, x + w - 14, at, 14, '#fff', 1);
    });
    hintLine(since > 3 ? hint : '', time, W, y + h + 14);
  }

  function ceremony({ rows, since, reveal }, time, W, H, hint) {
    const place = [2, 1, 0].filter((p) => since > reveal[p] + 1).at(-1);
    if (place !== 0) drawText(g, 'WINNER CEREMONY', W / 2, 22, 15, '#fff', 0.5);
    if (place === undefined) return;
    const d = rows[place];
    const all = place === 0 && since > reveal[0] + 4;
    const y = H - (place === 0 ? 46 : 30);
    drawText(g, place ? `${place + 1}${SUFFIX[place]} PLACE` : 'CHAMPION', W / 2, y, place ? 18 : 22, RANK[place], 0.5);
    drawText(g, `${d.name}  ${d.points} points`, W / 2, y + 17, 13, '#fff', 0.5);
    if (!all) return;
    const wide = (W - 16) / 5;
    rows.slice(1).forEach((o, i) => {
      const cx = 8 + wide * (i + 0.5); const text = `${i + 2} ${o.name} ${o.points}`;
      g.fillStyle = COLORS[o.color].hex; g.fillRect(cx - textWidth(text, 8) / 2 - 7, y + 24, 4, 7);
      drawText(g, text, cx, y + 31, 8, o.human ? GOLD : '#fff', 0.5);
    });
    hintLine(hint, time, W, H - 4);
  }

  return {
    // Shown small at the lower edge, where they hide nothing of the road; centre: large in the middle.
    say(id, text, time, color = GOLD, seconds = 1.6, centre = false) { messages.set(id, { text, color, until: time + seconds, centre }); },
    clear() { messages.clear(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); },
    // page: { kind: 'race' | 'results' | 'ranking' | 'ceremony', ... }, title: lines shown before the start
    draw({ race, views, time, page, title = [], hint = '' }) {
      const u = Number(canvas.dataset.unit);
      const W = canvas.width / u; const H = canvas.height / u;
      setUnit(u);
      g.setTransform(u, 0, 0, u, 0, 0);
      g.clearRect(0, 0, W, H);
      const n = views.length;
      if (page.kind === 'results') return results(race, time, W, H, hint);
      if (page.kind === 'ranking') return ranking(page, time, W, H, hint);
      if (page.kind === 'ceremony') return ceremony(page, time, W, H, hint);
      for (const v of views) {
        const { x, y, w, h } = v.rect;
        view(race, v.kart, { x: x / u, y: y / u, w: w / u, h: h / u }, time, n > 1, title);
      }
      g.fillStyle = '#141022';
      if (n === 2) g.fillRect(Math.round(W / 2) - 1, 0, 2, H);
      if (n > 2) { g.fillRect(Math.round(W / 2) - 1, 0, 2, H); g.fillRect(0, Math.round(H / 2) - 1, W, 2); }
      if (n === 1) map(race, W - 74, H - 72, 64);
      else if (n === 2) map(race, Math.round(W / 2) - 30, H - 64, 60);
      else if (n === 4) map(race, Math.round(W / 2) - 24, Math.round(H / 2) - 20, 48);
      else {
        g.fillStyle = '#1b2350'; g.fillRect(Math.round(W / 2) + 1, Math.round(H / 2) + 1, W, H);
        const size = Math.round(H * 0.38);
        map(race, Math.round(W / 2) + 12, Math.round(H * 0.56), size);
        standings(race, Math.round(W / 2) + size + 26, Math.round(H * 0.56) + 12, Math.round(W / 2) - size - 36, 16);
      }
    },
  };
}
