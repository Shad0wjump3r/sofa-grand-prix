// All sounds are made on the fly; there are no audio files.

import { NOTE, createAmbience, createMusic } from './music.js';
import { createEngines } from './engines.js';

const MUSIC = 0.16;
// Choices for the engine sound, in the order the N key goes through them
const ENGINE = { normal: 1, loud: 1.7, off: 0, quiet: 0.5 };

export function createSound() {
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.gain.value = 0.5;
  const limiter = ctx.createDynamicsCompressor();
  const speakers = ctx.createGain(); // the PC's own; silent while a TV plays the sound
  master.connect(limiter).connect(speakers).connect(ctx.destination);
  const off = { music: localStorage.getItem('music') === 'off', };
  let engine = localStorage.getItem('engineLevel');
  if (!(engine in ENGINE)) engine = 'normal';
  const music = ctx.createGain(); const motor = ctx.createGain();
  music.connect(master); motor.connect(master);
  const levels = () => { music.gain.value = off.music ? 0 : MUSIC * songs.volume; motor.gain.value = ENGINE[engine]; };

  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  noise.getChannelData(0).forEach((_, i, a) => { a[i] = Math.random() * 2 - 1; });

  function tone(type, from, to, at, length, volume, out = master) {
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, at);
    if (to !== from) o.frequency.exponentialRampToValueAtTime(to, at + length);
    g.gain.setValueAtTime(volume, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + length);
    o.connect(g).connect(out);
    o.start(at); o.stop(at + length);
  }
  function hiss(at, length, volume, freq, out = master, type = 'bandpass') {
    const s = ctx.createBufferSource(); const f = ctx.createBiquadFilter(); const g = ctx.createGain();
    s.buffer = noise; s.loop = true; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(volume, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + length);
    s.connect(f).connect(g).connect(out);
    s.start(at, Math.random() * 0.5); s.stop(at + length);
  }

  const play = {
    count: (t) => tone('square', 440, 440, t, 0.28, 0.25),
    go: (t) => tone('square', 880, 880, t, 0.7, 0.28),
    pickup: (t) => [72, 76, 79, 84].forEach((n, i) => tone('square', NOTE(n), NOTE(n), t + i * 0.06, 0.1, 0.13)),
    boost: (t) => { hiss(t, 0.8, 0.5, 900); tone('sawtooth', 160, 900, t, 0.5, 0.16); },
    rocket: (t) => { hiss(t, 0.7, 0.45, 1600); tone('square', 900, 200, t, 0.4, 0.13); },
    oil: (t) => tone('sine', 420, 90, t, 0.3, 0.4),
    shield: (t) => [67, 71, 74, 79].forEach((n, i) => tone('triangle', NOTE(n), NOTE(n + 12), t + i * 0.05, 0.3, 0.2)),
    ram: (t) => { tone('sawtooth', 90, 190, t, 0.5, 0.35); tone('square', 60, 120, t, 0.5, 0.2); [60, 60, 67].forEach((n, i) => tone('square', NOTE(n), NOTE(n), t + 0.1 + i * 0.12, 0.11, 0.18)); },
    monster: (t) => { tone('sawtooth', 48, 105, t, 0.9, 0.5); tone('sawtooth', 52, 98, t, 0.9, 0.4); hiss(t, 0.7, 0.5, 220, master, 'lowpass'); for (const n of [55, 59]) tone('square', NOTE(n), NOTE(n), t + 0.35, 0.45, 0.12); },
    ride: (t) => { hiss(t, 1.9, 0.75, 700); hiss(t, 1.4, 0.5, 200, master, 'lowpass'); tone('sawtooth', 90, 1300, t, 1.3, 0.14); },
    crush: (t) => { tone('sine', 300, 40, t, 0.3, 0.6); hiss(t, 0.3, 0.8, 500, master, 'lowpass'); tone('square', 900, 180, t + 0.08, 0.3, 0.1); },
    turbo: (t) => { hiss(t, 0.45, 0.35, 1300); tone('triangle', 420, 1250, t, 0.28, 0.25); },
    pad: (t) => { hiss(t, 0.6, 0.4, 1000); tone('sawtooth', 220, 1100, t, 0.35, 0.12); },
    land: (t) => { tone('sine', 150, 45, t, 0.2, 0.6); hiss(t, 0.18, 0.4, 350, master, 'lowpass'); },
    boing: (t) => { tone('sine', 170, 620, t, 0.16, 0.4); tone('sine', 620, 300, t + 0.15, 0.2, 0.25); },
    lift: (t) => { hiss(t, 0.7, 0.4, 1500); tone('sine', 240, 1300, t, 0.6, 0.22); },
    gap: (t) => { [84, 88, 91, 96].forEach((n, i) => tone('triangle', NOTE(n), NOTE(n), t + i * 0.05, 0.3, 0.2)); hiss(t, 0.4, 0.25, 2600); },
    thud: (t) => { tone('sine', 110, 34, t, 0.4, 0.75); hiss(t, 0.35, 0.6, 260, master, 'lowpass'); },
    thunder: (t) => { hiss(t, 0.12, 0.7, 3200); hiss(t + 0.05, 1.3, 0.7, 180, master, 'lowpass'); },
    gong: (t) => { for (const [f, v] of [[196, 0.3], [294, 0.16], [415, 0.1], [587, 0.06]]) tone('sine', f, f * 0.995, t, 1.8, v); },
    horn: (t) => { for (const f of [311, 370, 466]) for (const [at, len] of [[0, 0.3], [0.38, 0.8]]) tone('sawtooth', f, f * 0.99, t + at, len, 0.07); for (let i = 0; i < 5; i++) tone('triangle', 1250, 1240, t + i * 0.22, 0.18, 0.12); },
    cannon: (t) => { hiss(t, 0.9, 0.9, 220, master, 'lowpass'); tone('sine', 140, 30, t, 0.5, 0.8); tone('sine', 1500, 500, t + 0.15, 1.3, 0.07); },
    warp: (t) => { for (let i = 0; i < 7; i++) tone('sine', 300 * 1.35 ** i, 330 * 1.35 ** i, t + i * 0.045, 0.22, 0.15); hiss(t, 0.5, 0.2, 4200); },
    smash: (t) => { hiss(t, 0.28, 0.6, 1500); hiss(t, 0.16, 0.6, 420, master, 'lowpass'); },
    burnout: (t) => { hiss(t, 2.4, 0.35, 2400); hiss(t, 2.6, 0.5, 260, master, 'lowpass'); for (const f of [690, 735, 1130]) { tone('sawtooth', f, f * 1.12, t, 1.1, 0.045); tone('sawtooth', f * 1.1, f * 0.94, t + 1, 1.4, 0.045); } },
    points: (t) => tone('square', 1100, 1100, t, 0.04, 0.09),
    fanfare: (t) => [[60, 0, 0.18], [60, 0.2, 0.1], [60, 0.32, 0.1], [65, 0.44, 0.4], [69, 0.88, 0.2], [72, 1.1, 1.1]].forEach(([n, at, len]) => { for (const d of [0, 4, 7]) tone('sawtooth', NOTE(n + d), NOTE(n + d), t + at, len, 0.1); tone('square', NOTE(n - 12), NOTE(n - 12), t + at, len, 0.12); }),
    drum: (t) => { for (let i = 0; i < 26; i++) hiss(t + i * 0.055, 0.06, 0.1 + i * 0.012, 420, master, 'lowpass'); },
    firework: (t) => { tone('sine', 500, 1500, t, 0.35, 0.05); hiss(t + 0.35, 0.7, 0.3, 900); },
    hit: (t) => { hiss(t, 0.5, 0.8, 300, master, 'lowpass'); tone('square', 600, 70, t, 0.7, 0.2); },
    block: (t) => tone('triangle', 1400, 700, t, 0.35, 0.35),
    bump: (t) => { hiss(t, 0.14, 0.5, 260, master, 'lowpass'); tone('sine', 130, 60, t, 0.14, 0.4); },
    hop: (t) => tone('sine', 260, 520, t, 0.12, 0.2),
    lap: (t) => [79, 84].forEach((n, i) => tone('square', NOTE(n), NOTE(n), t + i * 0.1, 0.18, 0.16)),
    final: (t) => [72, 72, 76, 79, 84, 84].forEach((n, i) => tone('square', NOTE(n), NOTE(n), t + i * 0.09, 0.16, 0.18)),
    finish: (t) => [72, 76, 79, 84, 79, 84, 88].forEach((n, i) => tone('square', NOTE(n), NOTE(n), t + i * 0.12, 0.26, 0.18)),
    join: (t) => [67, 72].forEach((n, i) => tone('square', NOTE(n), NOTE(n), t + i * 0.09, 0.14, 0.15)),
  };

  const songs = createMusic(ctx, music, noise);
  const ambience = createAmbience(ctx, master, noise);
  const engines = createEngines(ctx, motor);
  levels();
  let speed = 1; let playing = false; let tune = 'valley';
  setInterval(() => {
    if (ctx.state !== 'running') return;
    ambience.tick();
    if (playing) songs.plan(ctx.currentTime + 0.25, speed);
  }, 60);
  let feed = null;

  return {
    play(name) {
      if (ctx.state === 'suspended') ctx.resume();
      play[name]?.(ctx.currentTime);
    },
    // The tune and the surroundings of a map
    map(theme) {
      ambience.set(theme);
      if (theme === tune) return;
      tune = theme;
      if (playing) songs.start(tune);
      levels();
    },
    music(on, fast = false) {
      if (on && !playing) songs.start(tune);
      playing = on;
      speed = fast ? 1.16 : 1;
      levels();
    },
    ambience(on) { ambience.set(on ? tune : null); },
    // what: 'music' or 'engine'. Moves on to the next setting.
    cycle(what) {
      if (what === 'music') {
        off.music = !off.music;
        localStorage.setItem('music', off.music ? 'off' : 'on');
      } else {
        const all = Object.keys(ENGINE);
        engine = all[(all.indexOf(engine) + 1) % all.length];
        localStorage.setItem('engineLevel', engine);
      }
      levels();
    },
    setting: (what) => (what === 'engine' ? engine : off.music ? 'off' : 'on'),
    engines,
    // The same sound as a stream for TVs
    stream() {
      if (!feed) { feed = ctx.createMediaStreamDestination(); limiter.connect(feed); }
      return feed.stream;
    },
    speakers(on) { speakers.gain.value = on ? 1 : 0; },
    get audible() { return speakers.gain.value > 0; }, // on the PC itself
  };
}
