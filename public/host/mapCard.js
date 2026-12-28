// Draws the outline of a track on a small canvas, for the cards in the lobby.
export function drawMap(canvas, track) {
  const S = 220; const pad = 16;
  const xs = track.samples.map((p) => p.x); const zs = track.samples.map((p) => p.z);
  const x = Math.min(...xs); const z = Math.min(...zs);
  const w = Math.max(...xs) - x; const h = Math.max(...zs) - z;
  const k = (S - pad * 2) / Math.max(w, h);
  canvas.width = w * k + pad * 2; canvas.height = h * k + pad * 2;
  const g = canvas.getContext('2d');
  g.lineJoin = 'round';
  for (const [width, color] of [[20, '#141022'], [11, '#ffffff']]) {
    g.lineWidth = width; g.strokeStyle = color; g.beginPath();
    for (let i = 0; i < track.samples.length; i += 3) g.lineTo(pad + (track.samples[i].x - x) * k, pad + (track.samples[i].z - z) * k);
    g.closePath(); g.stroke();
  }
  const s = track.samples[0];
  g.fillStyle = '#e5382b'; g.beginPath(); g.arc(pad + (s.x - x) * k, pad + (s.z - z) * k, 9, 0, 7); g.fill();
}
