import { notes } from './notes.js';

export const wild = {
  // A western ride: gallop, twanging guitar and a whistle
  canyon: {
    rate: 540, bar: 16, volume: 1.01,
    chords: [[40, [59, 64, 67]], [43, [59, 62, 67]], [38, [57, 62, 66]], [45, [60, 64, 69]], [40, [59, 64, 67]], [36, [60, 64, 67]], [38, [57, 62, 66]], [40, [59, 64, 67]]],
    lead: notes(`76:2 79:2 83:8 81:2 79:2  79:2 83:2 86:8 83:4  81:4 86:4 84:2 83:2 81:4  81:12 0:4
      76:2 79:2 83:8 86:2 88:2  91:6 88:6 84:4  86:4 84:2 83:2 81:4 78:4  76:12 0:4`),
    play(i, at, len, n, [bass, chord], b) {
      const s = i % 16;
      if (n?.[0]) { b.tone('sine', n[0], at, len * n[1] + 0.08, 0.19, { attack: 0.03, hold: true }); b.tone('sawtooth', n[0] - 12, at, 0.5, 0.2, { cut: 1500 }); }
      if (s % 8 === 0) b.tone('triangle', bass + (s ? 7 : 0), at, len * 4, 0.7);
      if (s % 4 !== 1) b.drum(at, s % 4 ? 420 : 300, s % 4 ? 0.16 : 0.3, 0.7, 0.05);
      if (s % 8 === 4) for (const c of chord) b.tone('sawtooth', c, at, 0.2, 0.09, { cut: 1900 });
      if (s % 8 === 0) b.kick(at, 0.7);
      if (s === 4 || s === 12) b.hiss(at, 0.1, 0.32, 2300);
    },
  },
  // Many drums, a kalimba and a bamboo flute
  jungle: {
    rate: 456, bar: 16, volume: 0.9,
    chords: [[45, [60, 64, 69]], [45, [60, 64, 69]], [41, [60, 65, 69]], [43, [59, 62, 67]]],
    lead: notes(`81:3 84:3 81:2 79:4 76:4  79:3 81:3 84:2 81:8  84:3 86:3 88:2 86:4 84:4  83:3 79:3 83:2 86:6 0:2
      81:2 0 81 84:4 88:4 86:2 84:2  81:6 79:2 76:6 0:2  77:3 81:3 84:2 88:4 86:4  86:3 83:3 79:2 83:6 0:2`),
    play(i, at, len, n, [bass, chord], b) {
      const s = i % 16;
      if (n?.[0]) { b.tone('sine', n[0], at, len * n[1] + 0.05, 0.19, { attack: 0.04, hold: true }); b.hiss(at, 0.08, 0.12, 3000); }
      const pick = { 0: 0, 3: 1, 5: 2, 6: 0, 8: 1, 11: 2, 13: 1, 14: 2 }[s];
      if (pick !== undefined) { b.tone('sine', chord[pick] + 12, at, 0.24, 0.26); b.tone('triangle', chord[pick] + 24, at, 0.08, 0.08); }
      if ([0, 3, 6, 10, 12].includes(s)) b.drum(at, s ? 130 : 95, s ? 0.55 : 0.95, 0.6, 0.2);
      if ([2, 5, 7, 9, 11, 14, 15].includes(s)) b.drum(at, [310, 250, 370][s % 3], 0.32, 0.75, 0.09);
      if (s % 8 === 0) b.tone('triangle', bass, at, len * 5, 0.55);
      b.hiss(at, 0.03, s % 4 === 2 ? 0.17 : 0.07, 6800, 'highpass');
    },
  },
  // Heavy guitars for the fortress
  lava: {
    rate: 640, bar: 16, volume: 0.89,
    chords: [[38, [50, 57, 62]], [38, [50, 57, 62]], [39, [51, 58, 63]], [36, [48, 55, 60]]],
    lead: notes(`74:4 75:2 74:2 72:4 69:4  70:4 69:2 67:2 69:8  75:4 79:4 77:2 75:2 74:4  72:4 76:4 79:6 0:2
      81:4 80:2 81:2 77:4 74:4  75:2 74:2 72:2 70:2 69:8  70:2 75:2 79:2 82:2 81:4 79:4  76:4 72:4 74:6 0:2`),
    play(i, at, len, n, [bass, chord], b) {
      const s = i % 16;
      if (n?.[0]) for (const d of [-0.1, 0.1]) b.tone('sawtooth', n[0] + d, at, len * n[1] + 0.05, 0.2, { cut: 2600, hold: true });
      if (s === 0 || s === 6 || s === 12) for (const c of chord) b.tone('sawtooth', c, at, len * 4, 0.17, { cut: 1100 });
      else if (s % 2 === 0 || s % 8 === 3) b.tone('sawtooth', bass, at, len * 0.9, 0.34, { cut: 600 });
      if (s % 2 === 0) b.kick(at, s % 8 === 0 ? 1 : 0.5);
      if (s % 8 === 4) { b.hiss(at, 0.17, 0.55, 1700); b.drum(at, 220, 0.4); }
      if (s % 4 === 0) b.hiss(at, 0.05, 0.17, 7600, 'highpass');
    },
  },
  // A crooked waltz for organ, bones and a singing saw
  haunted: {
    rate: 348, bar: 6, volume: 0.96,
    chords: [[36, [60, 63, 67]], [44, [60, 63, 68]], [41, [60, 65, 68]], [43, [59, 62, 67]], [36, [60, 63, 67]], [39, [58, 63, 67]], [41, [60, 65, 68]], [43, [59, 62, 65]]],
    lead: notes(`72:2 75:2 79:2  80:4 79:2  77:2 80:2 84:2  83:6  84:2 79:2 75:2  75:2 79:2 82:2  80:2 77:2 74:2  71:4 0:2
      87:4 86:2  84:4 80:2  84:2 80:2 77:2  79:6  75:2 79:2 84:2  82:2 79:2 75:2  77:2 80:2 77:2  71:2 74:2 71:2`),
    play(i, at, len, n, [bass, chord], b) {
      const s = i % 6; const verse = Math.floor(i / 48) % 2;
      if (n?.[0]) { b.tone('sine', n[0] + 12 * verse, at, len * n[1] + 0.12, 0.18, { attack: 0.07, hold: true }); b.tone('square', n[0] - 12, at, len * n[1], 0.09, { cut: 1300, hold: true }); }
      if (s === 0) { b.tone('triangle', bass, at, len * 2, 0.75); b.kick(at, 0.5); }
      if (s === 2 || s === 4) for (const c of chord) b.tone('square', c, at, 0.15, 0.09, { cut: 1600 });
      if (s !== 0) b.drum(at, [0, 900, 1150, 780, 1300, 980][s], 0.1, 0.9, 0.05);
      if (i % 24 === 21) for (let k = 0; k < 4; k++) b.tone('sine', 84 + k * 3, at + k * 0.07, 0.3, 0.1);
    },
  },
};
