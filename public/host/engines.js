// Calm engine sound, one per player view: a rounded growl that rises through four
// gears. Its strength lies between 100 and 600 Hz, so small speakers can play it.
import { MAX_SPEED } from '/game/kart.js';
import { KARTS } from '/game/karts.js';

const VOICE = [ // per kart: lowest and highest pitch in Hz, strength of the overtones, brightness, volume
  { low: 62, high: 124, over: [0.7, 1, 0.75, 0.5, 0.3, 0.16, 0.08], bright: 760, volume: 0.15 },
  { low: 72, high: 148, over: [0.7, 1, 0.8, 0.5, 0.34, 0.2, 0.1], bright: 700, volume: 0.14 },
  { low: 92, high: 200, over: [0.8, 1, 0.7, 0.42, 0.26, 0.14], bright: 860, volume: 0.118 },
];
const GEARS = [0, 0.3, 0.55, 0.78]; // share of the top speed at which each one starts

export function createEngines(ctx, out) {
  const waves = VOICE.map(({ over }) => ctx.createPeriodicWave(new Float32Array(over.length + 1), new Float32Array([0, ...over])));
  const engines = Array.from({ length: 4 }, (_, i) => {
    const a = ctx.createOscillator(); const b = ctx.createOscillator(); const half = ctx.createGain();
    const f = ctx.createBiquadFilter(); const g = ctx.createGain(); const pan = ctx.createStereoPanner();
    b.type = 'sine'; half.gain.value = 0.5; f.type = 'lowpass'; f.Q.value = 0.2; g.gain.value = 0;
    a.connect(f); b.connect(half).connect(f); f.connect(g).connect(pan).connect(out);
    a.start(); b.start();
    return { a, b, f, g, pan, side: i % 2 ? 0.4 : -0.4, gear: 0, kart: -1, speed: 0, push: 0 };
  });
  return function update(karts, quiet) {
    const t = ctx.currentTime;
    engines.forEach((e, i) => {
      const k = quiet ? null : karts[i];
      if (!k) { e.g.gain.setTargetAtTime(0, t, 0.08); return; }
      const voice = VOICE[k.kart];
      if (e.kart !== k.kart) { e.kart = k.kart; e.a.setPeriodicWave(waves[k.kart]); }
      const v = Math.min(1.25, Math.abs(k.speed) / (MAX_SPEED * KARTS[k.kart].top));
      // A gear is only left once the speed is clearly outside it, so it never flutters.
      while (e.gear < 3 && v > GEARS[e.gear + 1] + 0.03) e.gear++;
      while (e.gear > 0 && v < GEARS[e.gear] - 0.05) e.gear--;
      const from = GEARS[e.gear]; const to = GEARS[e.gear + 1] ?? 1.02;
      const turn = 0.3 + e.gear * 0.1 + Math.min(1.3, (v - from) / (to - from)) * (0.6 - e.gear * 0.1);
      const f = (voice.low + (voice.high - voice.low) * turn) * (k.monster > 0 ? 0.7 : 1) * (k.boost > 0 || k.ride > 0 ? 1.12 : 1);
      e.push += ((k.speed > e.speed + 0.02 ? 1 : 0) - e.push) * 0.04;
      e.speed = k.speed;
      e.a.frequency.setTargetAtTime(f, t, 0.09);
      e.b.frequency.setTargetAtTime(f / 2, t, 0.09);
      e.f.frequency.setTargetAtTime(voice.bright * (0.8 + v * 0.7 + e.push * 0.4), t, 0.12);
      e.g.gain.setTargetAtTime((voice.volume * (0.6 + e.push * 0.4)) / Math.sqrt(karts.length), t, 0.15);
      e.pan.pan.value = karts.length > 1 ? e.side : 0;
    });
  };
}
