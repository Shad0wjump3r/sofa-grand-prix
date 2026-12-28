import { notes } from './notes.js';

export const world = {
  // Neon disco: octave bass, claps and a cool synthesizer
  city: {
    rate: 492, bar: 16, volume: 0.86,
    chords: [[41, [60, 65, 68]], [37, [61, 65, 68]], [44, [60, 63, 68]], [39, [58, 63, 67]]],
    lead: notes(`77:2 80:2 84:3 82:3 80:2 77:4  80:3 77:3 75:2 77:8  75:2 80:2 84:3 87:3 84:2 80:4  82:3 79:3 75:2 79:6 0:2
      84:2 84 82 80:4 77:4 80:4  77:2 80:2 85:6 84:2 80:4  84:4 82:2 80:2 75:4 80:4  82:4 84:4 87:6 0:2`),
    play(i, at, len, n, [bass, chord], b) {
      const s = i % 16;
      if (n?.[0]) { b.tone('square', n[0], at, len * n[1], 0.19, { cut: 2400, hold: true }); b.tone('sawtooth', n[0] + 0.08, at, len * n[1], 0.09, { cut: 3000, hold: true }); }
      if (s % 2 === 0) b.tone('sawtooth', bass + (s % 4 ? 12 : 0) - 12, at, len * 1.4, 0.5, { cut: 700 });
      if (s % 8 === 3 || s % 8 === 6) for (const c of chord) b.tone('sawtooth', c, at, 0.13, 0.11, { cut: 2200 });
      if (s % 4 === 0) b.kick(at, 1);
      if (s % 8 === 4) for (const d of [0, 0.012, 0.026]) b.hiss(at + d, 0.09, 0.24, 1500);
      if (s % 4 === 2) b.hiss(at, 0.09, 0.22, 8200, 'highpass'); else b.hiss(at, 0.02, 0.08, 9000, 'highpass');
    },
  },
  // A sea shanty for accordion and stamping boots
  harbor: {
    rate: 456, bar: 12, volume: 1.1,
    chords: [[43, [59, 62, 67]], [36, [60, 64, 67]], [43, [59, 62, 67]], [38, [57, 62, 66]], [43, [59, 62, 67]], [36, [60, 64, 67]], [38, [57, 62, 66]], [43, [59, 62, 67]]],
    lead: notes(`71:4 74:2 79:4 78:2  76:4 72:2 76:6  74:4 71:2 67:4 71:2  69:6 74:4 0:2
      71:4 74:2 79:4 83:2  84:4 81:2 79:4 76:2  78:2 79:2 81:2 78:4 74:2  79:10 0:2`),
    play(i, at, len, n, [bass, chord], b) {
      const s = i % 12;
      if (n?.[0]) for (const [d, v] of [[-0.09, 0.13], [0.09, 0.13], [-12, 0.07]]) b.tone('sawtooth', n[0] + d, at, len * n[1], v, { cut: 2100, attack: 0.02, hold: true });
      if (s % 6 === 0) { b.tone('triangle', bass + (s ? 7 : 0), at, len * 3, 0.75); b.kick(at, 0.9); b.hiss(at, 0.07, 0.2, 500); }
      if (s % 6 === 4) for (const c of chord) b.tone('sawtooth', c, at, len * 1.4, 0.09, { cut: 1500 });
      if (s % 6 === 3) b.hiss(at, 0.09, 0.3, 1300);
      if (s === 10) b.drum(at, 1400, 0.09, 0.98, 0.2);
    },
  },
  // Bluegrass: rolling banjo, fiddle and a walking bass
  farm: {
    rate: 620, bar: 16, volume: 1.19,
    chords: [[38, [62, 66, 69]], [43, [62, 67, 71]], [38, [62, 66, 69]], [45, [61, 64, 69]], [38, [62, 66, 69]], [43, [62, 67, 71]], [45, [61, 64, 69]], [38, [62, 66, 69]]],
    lead: notes(`74:2 78:2 81:4 78:2 81:2 83:2 81:2  79:4 83:4 86:4 83:4  81:2 78:2 74:2 78:2 81:8  76:2 78:2 79:2 81:2 76:4 73:4
      74:2 78:2 81:2 86:2 85:2 86:2 81:4  83:2 86:2 83:2 79:2 83:8  81:2 79:2 78:2 76:2 73:2 76:2 79:4  78:2 76:2 74:10 0:2`),
    play(i, at, len, n, [bass, chord], b) {
      const s = i % 16;
      if (n?.[0]) b.tone('sawtooth', n[0], at, len * n[1] + 0.02, 0.21, { cut: 2700, attack: 0.025, hold: true });
      const roll = [0, 1, 2, 3, 1, 2, 3, 2][i % 8];
      b.tone('sawtooth', roll === 3 ? 74 : chord[roll], at, 0.12, 0.2, { cut: 3200 });
      if (s % 8 === 0) { b.tone('triangle', bass + (s ? 7 : 0), at, len * 3.4, 0.8); b.kick(at, 0.5); }
      if (s % 8 === 4) { b.hiss(at, 0.07, 0.34, 2600); for (const c of chord) b.tone('triangle', c, at, 0.1, 0.12); }
    },
  },
  // Koto, flute and a deep drum below cherry trees
  blossom: {
    rate: 408, bar: 16, volume: 1,
    chords: [[43, [62, 67, 70]], [39, [63, 67, 70]], [36, [60, 63, 67]], [38, [62, 67, 69]]],
    lead: notes(`74:3 79:3 82:2 81:4 79:4  75:3 79:3 82:2 86:8  84:3 82:3 79:2 75:4 79:4  81:3 79:3 74:2 74:6 0:2
      86:4 82:2 81:2 79:4 82:4  87:3 86:3 82:2 79:8  79:2 82:2 84:4 87:4 84:4  86:3 81:3 79:2 81:6 0:2`),
    play(i, at, len, n, [bass, chord], b) {
      const s = i % 16; const verse = Math.floor(i / 64) % 2;
      if (n?.[0]) { b.tone('triangle', n[0], at, 0.7, 0.4); b.tone('sawtooth', n[0], at, 0.16, 0.12, { cut: 3000 }); if (verse) b.tone('sine', n[0] + 12, at, len * n[1] + 0.1, 0.13, { attack: 0.06, hold: true }); }
      if (s % 4 === 2) b.tone('triangle', chord[(s >> 2) % 3] + (s > 8 ? 12 : 0), at, 0.4, 0.2);
      if (s === 0 || s === 10) b.tone('triangle', bass, at, len * 5, 0.6);
      if (s === 0 || s === 6 || s === 8) b.drum(at, s === 6 ? 120 : 85, s ? 0.5 : 0.9, 0.6, 0.28);
      if (s === 12 || s === 14 || s === 15) b.drum(at, 700, 0.14, 0.85, 0.05);
      if (s % 4 === 0) b.hiss(at, 0.05, 0.12, 7200, 'highpass');
    },
  },
};
