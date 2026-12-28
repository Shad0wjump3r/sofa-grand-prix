// Birds, waves, wind or the hum of space, quiet behind the music.
export const AIR = {
  valley: { type: 'bandpass', freq: 900, volume: 0.015, swell: 0.4, every: 0.09 },
  beach: { type: 'lowpass', freq: 620, volume: 0.1, swell: 0.85, every: 0.13 },
  snow: { type: 'bandpass', freq: 520, volume: 0.08, swell: 0.6, every: 0.11, sweep: 260 },
  space: { type: 'lowpass', freq: 130, volume: 0.2, swell: 0.3, every: 0.07 },
  canyon: { type: 'bandpass', freq: 420, volume: 0.07, swell: 0.7, every: 0.08, sweep: 180 },
  jungle: { type: 'highpass', freq: 5200, volume: 0.012, swell: 0.7, every: 0.6 },
  lava: { type: 'lowpass', freq: 190, volume: 0.24, swell: 0.6, every: 0.21 },
  haunted: { type: 'bandpass', freq: 640, volume: 0.05, swell: 0.9, every: 0.09, sweep: 380 },
  city: { type: 'lowpass', freq: 260, volume: 0.12, swell: 0.5, every: 0.1 },
  harbor: { type: 'lowpass', freq: 480, volume: 0.1, swell: 0.9, every: 0.17 },
  farm: { type: 'highpass', freq: 6200, volume: 0.008, swell: 0.5, every: 1.7 },
  blossom: { type: 'bandpass', freq: 1500, volume: 0.02, swell: 0.6, every: 0.12, sweep: 500 },
  candy: { type: 'bandpass', freq: 1900, volume: 0.01, swell: 0.6, every: 0.15 },
  reef: { type: 'lowpass', freq: 240, volume: 0.2, swell: 0.6, every: 0.1, sweep: 90 },
  cloud: { type: 'bandpass', freq: 760, volume: 0.055, swell: 0.7, every: 0.07, sweep: 340 },
  crystal: { type: 'lowpass', freq: 170, volume: 0.17, swell: 0.4, every: 0.06 },
};

// Now and then something calls. Each returns the seconds until the next call.
export const CALLS = {
  valley(at, chirp) { const f = 2300 + Math.random() * 1500; for (let i = 0; i < 2 + Math.random() * 4; i++) chirp(at + i * 0.13, f, f * (i % 2 ? 0.8 : 1.25), 0.1, 0.045); return 1.5 + Math.random() * 3; },
  beach(at, chirp) { for (let i = 0; i < 3; i++) chirp(at + i * 0.34, 1250, 820, 0.28, 0.035); return 7 + Math.random() * 9; },
  snow(at, chirp) { chirp(at, 2700, 2650, 0.9, 0.012); return 4 + Math.random() * 6; },
  space(at, chirp) { for (let i = 0; i < 4; i++) chirp(at + i * 0.09, 900 + i * 420, 940 + i * 420, 0.3, 0.018); return 5 + Math.random() * 6; },
  // An eagle
  canyon(at, chirp) { chirp(at, 2300, 1500, 0.7, 0.022); chirp(at + 0.8, 2100, 1400, 0.5, 0.014); return 8 + Math.random() * 9; },
  // Parrots and frogs
  jungle(at, chirp) { if (Math.random() < 0.5) for (let i = 0; i < 3; i++) chirp(at + i * 0.2, 900, 1700 - i * 150, 0.15, 0.035); else for (let i = 0; i < 5; i++) chirp(at + i * 0.12, 420, 520, 0.07, 0.05); return 2 + Math.random() * 3; },
  // Bubbling lava
  lava(at, chirp) { for (let i = 0; i < 5; i++) chirp(at + i * 0.17 + Math.random() * 0.1, 90, 210 + Math.random() * 90, 0.13, 0.12); return 1.5 + Math.random() * 3; },
  // An owl or a ghost
  haunted(at, chirp) { if (Math.random() < 0.5) { chirp(at, 390, 370, 0.3, 0.05); chirp(at + 0.45, 400, 340, 0.7, 0.05); } else { chirp(at, 320, 690, 0.9, 0.025); chirp(at + 0.9, 690, 380, 1.1, 0.025); } return 5 + Math.random() * 6; },
  // A far siren or horn
  city(at, chirp) { if (Math.random() < 0.4) for (let i = 0; i < 4; i++) chirp(at + i * 0.5, i % 2 ? 940 : 660, i % 2 ? 660 : 940, 0.5, 0.01); else { chirp(at, 415, 412, 0.22, 0.03); chirp(at + 0.3, 415, 412, 0.35, 0.03); } return 8 + Math.random() * 9; },
  // Gulls and a ship
  harbor(at, chirp) { if (Math.random() < 0.7) for (let i = 0; i < 4; i++) chirp(at + i * 0.3, 1350, 860, 0.24, 0.03); else for (const f of [98, 147]) chirp(at, f, f * 0.98, 1.8, 0.12); return 6 + Math.random() * 7; },
  // A cow, a rooster or a cricket
  farm(at, chirp) { const n = Math.random(); if (n < 0.25) chirp(at, 165, 120, 1, 0.14); else if (n < 0.4) for (const [t, a, b, l] of [[0, 700, 900, 0.14], [0.2, 850, 950, 0.14], [0.4, 900, 1200, 0.3], [0.7, 1200, 720, 0.5]]) chirp(at + t, a, b, l, 0.028); else for (let i = 0; i < 6; i++) chirp(at + i * 0.06, 4300, 4350, 0.035, 0.018); return 3 + Math.random() * 5; },
  // A bush warbler
  blossom(at, chirp) { chirp(at, 1480, 1490, 0.6, 0.03); chirp(at + 0.65, 2100, 2900, 0.12, 0.035); chirp(at + 0.8, 2700, 1800, 0.2, 0.035); return 5 + Math.random() * 6; },
  // Popping soda
  candy(at, chirp) { for (let i = 0; i < 4; i++) chirp(at + i * 0.1 + Math.random() * 0.05, 700 + i * 130, 1500 + i * 200, 0.05, 0.035); return 3 + Math.random() * 4; },
  // Bubbles and a whale
  reef(at, chirp) { if (Math.random() < 0.65) for (let i = 0; i < 7; i++) chirp(at + i * 0.08, 380 + i * 60, 760 + i * 90, 0.06, 0.045); else { chirp(at, 210, 390, 1.2, 0.05); chirp(at + 1.2, 390, 180, 1.6, 0.05); } return 3 + Math.random() * 5; },
  // Wind chimes
  cloud(at, chirp) { for (let i = 0; i < 5; i++) { const f = [2093, 2349, 2637, 3136, 3520][Math.floor(Math.random() * 5)]; chirp(at + i * 0.16, f, f, 0.6, 0.012); } return 4 + Math.random() * 5; },
  // Drops of water with an echo
  crystal(at, chirp) { const f = 1100 + Math.random() * 700; for (let i = 0; i < 4; i++) chirp(at + i * 0.23, f, f * 1.5, 0.07, 0.05 / 2 ** i); return 1.5 + Math.random() * 3; },
};
