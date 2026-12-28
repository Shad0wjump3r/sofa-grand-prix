// Plays the tune of a map and the sounds of its surroundings.
import { AIR, CALLS } from './air.js';
import { SONGS } from './tunes.js';

export const NOTE = (n) => 440 * 2 ** ((n - 69) / 12);

export function createMusic(ctx, out, noise) {
  function shaped(volume, at, length, { attack = 0, hold = false } = {}) {
    const g = ctx.createGain();
    if (attack) { g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(volume, at + attack); } else g.gain.setValueAtTime(volume, at);
    if (hold) g.gain.setValueAtTime(volume, at + Math.max(attack, length - 0.12));
    g.gain.exponentialRampToValueAtTime(0.001, at + length);
    g.connect(out);
    return g;
  }
  const band = {
    tone(type, note, at, length, volume, how = {}) {
      const o = ctx.createOscillator();
      o.type = type; o.frequency.value = NOTE(note);
      let to = shaped(volume, at, length, how);
      if (how.cut) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = how.cut; f.connect(to); to = f; }
      o.connect(to); o.start(at); o.stop(at + length);
    },
    hiss(at, length, volume, freq, type = 'bandpass') {
      const s = ctx.createBufferSource(); const f = ctx.createBiquadFilter();
      s.buffer = noise; s.loop = true; f.type = type; f.frequency.value = freq;
      s.connect(f).connect(shaped(volume, at, length));
      s.start(at, Math.random() * 0.5); s.stop(at + length);
    },
    drum(at, freq, volume, drop = 0.6, length = 0.13) {
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(freq, at); o.frequency.exponentialRampToValueAtTime(freq * drop, at + length);
      o.connect(shaped(volume, at, length)); o.start(at); o.stop(at + length);
    },
    kick(at, volume) { band.drum(at, 150, volume, 0.3); },
  };
  let song = null; let step = 0; let nextAt = 0;
  return {
    start(name) { song = SONGS[name]; step = 0; nextAt = 0; },
    // Notes are planned a little ahead of time.
    plan(until, speed = 1) {
      if (!song) return;
      if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05;
      const len = 60 / (song.rate * speed);
      while (nextAt < until) {
        song.play(step, nextAt, len, song.lead[step % song.lead.length], song.chords[Math.floor(step / song.bar) % song.chords.length], band);
        nextAt += len;
        step++;
      }
    },
    get volume() { return song?.volume ?? 1; },
  };
}

// Sounds of the surroundings, quiet behind the music.
export function createAmbience(ctx, out, noise) {
  const now = () => ctx.currentTime;
  let bed = null; let name = null; let callAt = 0;
  function chirp(at, from, to, length, volume) {
    const o = ctx.createOscillator(); const g = ctx.createGain(); const pan = ctx.createStereoPanner();
    pan.pan.value = Math.random() * 1.6 - 0.8;
    o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + length);
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(volume, at + length * 0.3); g.gain.linearRampToValueAtTime(0.0001, at + length);
    o.connect(g).connect(pan).connect(out); o.start(at); o.stop(at + length);
  }
  return {
    set(next) {
      if (next === name) return;
      name = next;
      if (bed) { bed.g.gain.setTargetAtTime(0, now(), 0.3); for (const n of [bed.s, bed.lfo]) n.stop(now() + 2); bed = null; }
      const air = AIR[next];
      if (!air) return;
      const s = ctx.createBufferSource(); const f = ctx.createBiquadFilter(); const g = ctx.createGain(); const wave = ctx.createGain();
      const lfo = ctx.createOscillator(); const depth = ctx.createGain();
      s.buffer = noise; s.loop = true; f.type = air.type; f.frequency.value = air.freq;
      g.gain.setValueAtTime(0, now()); g.gain.setTargetAtTime(air.volume, now(), 0.6);
      wave.gain.value = 1 - air.swell / 2; depth.gain.value = air.swell / 2; lfo.frequency.value = air.every;
      lfo.connect(depth).connect(wave.gain);
      if (air.sweep) { const d = ctx.createGain(); d.gain.value = air.sweep; lfo.connect(d).connect(f.frequency); }
      s.connect(f).connect(wave).connect(g).connect(out);
      s.start(); lfo.start();
      bed = { s, g, lfo };
      callAt = now() + 1;
    },
    tick() { if (name && now() > callAt) callAt = now() + CALLS[name](now() + 0.05, chirp); },
  };
}
