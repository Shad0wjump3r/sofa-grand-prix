import { notes } from './notes.js';

export const classic = {
  // Cheerful chiptune
  valley: {
    rate: 316, bar: 8, volume: 1,
    chords: [[48, [60, 64, 67]], [45, [60, 64, 69]], [41, [60, 65, 69]], [43, [59, 62, 67]]],
    lead: notes(`76:2 79 76 72:2 74 76:2 76 74 72 69:2 72:2  77:2 77 76 74 72 69:2 71:2 74:2 79 78 77 74
      76:2 79 84:2 83 79 76 81:2 79 76 72:2 76:2  77 79 81:2 84:2 81 77 79:2 83 86 84:4`),
    play(i, at, len, n, [bass, chord], b) {
      const s = i % 8;
      if (n) b.tone('square', n[0], at, len * Math.min(2, n[1] + 0.5), 0.26);
      if (s % 2 === 0) b.tone('triangle', bass - 12 + (s % 4 === 2 ? 12 : s === 6 ? 7 : 0), at, len * 1.7, 0.75);
      else for (const c of chord) b.tone('triangle', c, at, len * 0.6, 0.17);
      if (s % 4 === 0) b.kick(at, 0.9);
      if (s % 4 === 2) b.hiss(at, 0.12, 0.5, 1900);
      b.hiss(at, 0.035, 0.17, 7000, 'highpass');
    },
  },
  // Calypso with steel drum, marimba and shaker
  beach: {
    rate: 424, bar: 16, volume: 1.1,
    chords: [[41, [65, 69, 72]], [46, [65, 70, 74]], [36, [64, 67, 72]], [41, [65, 69, 72]], [41, [65, 69, 72]], [46, [65, 70, 74]], [36, [64, 70, 72]], [41, [65, 69, 72]]],
    lead: notes(`77:3 81:3 84:2 81:3 77:3 79:2  82:3 81:3 79:2 77:4 74:4  76:3 79:3 82:2 79:3 76:3 72:2  77:3 76:3 77:2 81:6 0:2
      84:3 81:3 84:2 86:3 84:3 81:2  82:3 86:3 82:2 79:4 77:4  76:3 79:3 82:2 84:3 82:3 79:2  77:6 72:2 77:4 0:4`),
    play(i, at, len, n, [bass, chord], b) {
      const s = i % 16;
      if (n?.[0]) for (const [up, v, l] of [[0, 0.42, 0.42], [12, 0.17, 0.26], [19, 0.07, 0.14]]) b.tone('sine', n[0] + up, at, l, v);
      const low = { 0: 0, 6: 0, 8: 7, 12: 12, 14: 7 }[s];
      if (low !== undefined) b.tone('triangle', bass + low, at, len * 2.4, 0.7);
      if (s % 8 === 4 || s % 8 === 7) for (const c of chord) b.tone('sine', c, at, 0.16, 0.2);
      if (s === 0 || s === 8) b.kick(at, 0.7);
      if (s === 3 || s === 6 || s === 11 || s === 14) b.drum(at, s === 14 || s === 6 ? 330 : 240, 0.28);
      b.hiss(at, s % 4 === 2 ? 0.07 : 0.03, s % 4 === 2 ? 0.2 : 0.09, 6000, 'highpass');
    },
  },
  // A sleigh ride with bells
  snow: {
    rate: 404, bar: 12, volume: 1.15,
    chords: [[45, [60, 64, 69]], [41, [60, 65, 69]], [48, [60, 64, 67]], [43, [59, 62, 67]], [45, [60, 64, 69]], [41, [60, 65, 69]], [40, [59, 64, 68]], [45, [60, 64, 69]]],
    lead: notes(`81:4 84:2 88:4 86:2  84:4 81:2 77:4 81:2  79:4 84:2 88:4 84:2  86:6 83:4 79:2
      81:4 84:2 88:4 91:2  89:4 88:2 84:4 81:2  83:4 80:2 83:4 88:2  84:3 83:3 81:4 0:2`),
    play(i, at, len, n, [bass, chord], b) {
      const s = i % 12;
      if (n?.[0]) for (const [up, v, l] of [[0, 0.36, 0.75], [24, 0.07, 0.35], [12, 0.1, 0.5]]) b.tone('sine', n[0] + up, at, l, v);
      if (s === 0 || s === 6) { b.tone('triangle', bass + (s ? 7 : 0), at, len * 4, 0.6); b.kick(at, 0.45); }
      if (s % 6 === 2 || s % 6 === 4) for (const c of chord) b.tone('triangle', c, at, 0.18, 0.13);
      if (s % 2 === 0) { b.hiss(at, 0.09, s % 6 === 0 ? 0.16 : 0.09, 8200, 'highpass'); b.tone('sine', 112 + (s % 4), at, 0.05, 0.02); }
    },
  },
  // Night drive through space: arpeggio, deep bass and a singing synthesizer
  space: {
    rate: 496, bar: 16, volume: 0.95,
    chords: [[38, [62, 65, 69]], [34, [62, 65, 70]], [41, [60, 65, 69]], [36, [60, 64, 67]]],
    lead: notes(`74:6 77:6 81:4  82:6 81:6 77:4  79:6 81:6 84:4  79:12 76:4
      81:6 86:6 84:4  82:6 81:2 79:4 77:4  81:6 79:6 77:4  76:6 79:6 0:4`),
    play(i, at, len, n, [bass, chord], b) {
      const s = i % 16;
      if (n?.[0]) for (const d of [-0.07, 0.07]) b.tone('sawtooth', n[0] + d, at, len * n[1] + 0.12, 0.17, { cut: 1700, attack: 0.03, hold: true });
      const arp = [...chord, chord[0] + 12, chord[2], chord[1]];
      b.tone('triangle', arp[i % 6] + 12, at, 0.13, 0.15);
      if (s % 2 === 0) b.tone('sawtooth', bass + (s % 8 === 6 ? 12 : 0), at, len * 1.7, 0.42, { cut: 420 });
      if (s % 4 === 0) b.kick(at, 0.95);
      if (s === 4 || s === 12) b.hiss(at, 0.16, 0.36, 1500);
      if (s % 4 === 2) b.hiss(at, 0.05, 0.16, 7500, 'highpass');
    },
  },
};
