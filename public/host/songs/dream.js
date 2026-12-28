import { notes } from './notes.js';

export const dream = {
  // A bouncing music box
  candy: {
    rate: 372, bar: 8, volume: 1.17,
    chords: [[45, [61, 64, 69]], [42, [61, 66, 69]], [38, [62, 66, 69]], [40, [59, 64, 68]]],
    lead: notes(`81 85 88 85 81:2 85:2  90:2 88 85 81:4  86 90 93 90 86:2 90:2  88:2 83 86 88:3 0
      93 92 93 88 85:2 88:2  90 92 93 90 85:4  86:2 90 88 86 85 83 81  83:2 80:2 88:3 0`),
    play(i, at, len, n, [bass, chord], b) {
      const s = i % 8;
      if (n?.[0]) for (const [up, v, l] of [[0, 0.33, 0.4], [12, 0.12, 0.22], [28, 0.04, 0.08]]) b.tone('sine', n[0] + up, at, l, v);
      if (s % 4 === 0) b.tone('triangle', bass + (s ? 7 : 0), at, len * 1.2, 0.8);
      if (s % 2) for (const c of chord) b.tone('square', c, at, 0.07, 0.09, { cut: 2600 });
      if (s % 4 === 0) b.kick(at, 0.7);
      if (s % 4 === 2) for (const d of [0, 0.015]) b.hiss(at + d, 0.06, 0.24, 2100);
      if (s === 7) b.drum(at, 500, 0.2, 2.2, 0.08);
    },
  },
  // Slow light under water: soft chords, bubbles, a glass harp
  reef: {
    rate: 336, bar: 12, volume: 1.02,
    chords: [[38, [61, 66, 69]], [35, [62, 66, 69]], [43, [62, 66, 71]], [45, [61, 64, 69]]],
    lead: notes(`78:6 81:4 85:2  83:6 78:6  79:4 83:4 86:4  85:6 81:4 0:2  90:6 88:4 85:2  86:6 83:6  83:4 81:4 79:4  76:6 81:4 0:2`),
    play(i, at, len, n, [bass, chord], b) {
      const s = i % 12;
      if (n?.[0]) { b.tone('sine', n[0], at, len * n[1] + 0.4, 0.32, { attack: 0.03 }); b.tone('sine', n[0] + 12, at + 0.12, 0.5, 0.09); b.tone('sine', n[0], at + len * 1.5, 0.5, 0.1); }
      if (s === 0) for (const c of chord) b.tone('sawtooth', c, at, len * 12, 0.1, { cut: 720, attack: 0.5, hold: true });
      if (s % 6 === 0) b.tone('triangle', bass + (s ? 12 : 0), at, len * 5, 0.65);
      b.tone('triangle', chord[[0, 1, 2, 1][i % 4]] + 12, at, 0.16, 0.12);
      if (s % 6 === 0) b.kick(at, 0.5);
      if (s === 3 || s === 9) b.hiss(at, 0.12, 0.13, 4200);
      if ([2, 7, 8].includes(s)) b.drum(at, 340 + s * 40, 0.13, 1.9, 0.09);
    },
  },
  // High above everything: strings, harp and bells
  cloud: {
    rate: 516, bar: 16, volume: 0.99,
    chords: [[46, [62, 65, 70]], [45, [60, 65, 69]], [43, [62, 67, 70]], [39, [63, 67, 70]]],
    lead: notes(`82:6 84:2 86:8  84:6 81:2 77:8  79:4 82:4 86:4 89:4  87:12 0:4
      94:6 93:2 89:8  89:6 86:2 84:8  86:4 82:4 79:4 82:4  84:6 82:2 82:6 0:2`),
    play(i, at, len, n, [bass, chord], b) {
      const s = i % 16;
      if (n?.[0]) { for (const d of [-0.08, 0.08]) b.tone('sawtooth', n[0] - 12 + d, at, len * n[1] + 0.15, 0.13, { cut: 1900, attack: 0.05, hold: true }); b.tone('sine', n[0], at, 0.8, 0.22); }
      const harp = [chord[0], chord[1], chord[2], chord[0] + 12, chord[1] + 12, chord[2] + 12, chord[1] + 12, chord[0] + 12];
      b.tone('triangle', harp[i % 8], at, 0.26, 0.17);
      if (s % 8 === 0) b.tone('triangle', bass, at, len * 7, 0.62);
      if (s === 0 || s === 8 || s === 11) b.kick(at, 0.75);
      if (s === 4 || s === 12) b.hiss(at, 0.15, 0.3, 1900);
      if (s % 2 === 0) b.hiss(at, 0.04, 0.12, 8000, 'highpass');
    },
  },
  // Echoing glass bells over a slow beat
  crystal: {
    rate: 432, bar: 16, volume: 1.04,
    chords: [[40, [59, 64, 67]], [35, [59, 62, 66]], [36, [60, 64, 67]], [33, [61, 64, 69]]],
    lead: notes(`83:4 88:4 86:2 83:6  81:4 78:4 74:8  79:4 84:4 88:2 86:2 84:4  85:6 81:8 0:2
      91:6 90:2 88:4 83:4  86:6 85:2 83:8  84:2 88:2 91:4 88:4 84:4  88:6 85:8 0:2`),
    play(i, at, len, n, [bass, chord], b) {
      const s = i % 16;
      if (n?.[0]) for (const [t, v] of [[0, 0.3], [3, 0.13], [6, 0.06]]) { b.tone('sine', n[0], at + len * t, 0.9, v); b.tone('sine', n[0] + 19, at + len * t, 0.25, v * 0.25); }
      if (s === 0) for (const c of chord) b.tone('triangle', c, at, len * 15, 0.09, { attack: 0.3, hold: true });
      if (s === 0 || s === 7 || s === 10) b.tone('sawtooth', bass + (s === 7 ? 12 : 0), at, len * 3, 0.55, { cut: 380 });
      if (i % 3 === 0) b.tone('square', chord[(i / 3) % 3] + 12, at, 0.08, 0.06, { cut: 2600 });
      if (s === 0 || s === 6 || s === 10) b.kick(at, 0.9);
      if (s === 4 || s === 12) { b.hiss(at, 0.16, 0.36, 1500); b.hiss(at + len * 3, 0.08, 0.1, 1500); }
      if (s % 2 === 0) b.hiss(at, 0.03, 0.13, 8400, 'highpass');
    },
  },
};
