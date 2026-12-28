import test from 'node:test';
import assert from 'node:assert/strict';
import { createTrack } from '../public/game/track.js';
import { CUPS, PER_CUP, TRACKS } from '../public/game/trackData.js';

test('every cup has four maps, each with its own name and look', () => {
  assert.equal(TRACKS.length, CUPS.length * PER_CUP);
  assert.equal(new Set(TRACKS.map((t) => t.name)).size, 16);
  assert.equal(new Set(TRACKS.map((t) => t.theme)).size, 16);
});

for (const data of TRACKS) {
const track = createTrack(data);
const { samples } = track;

test(`${data.name}: samples are evenly spaced and form a closed loop`, () => {
  assert.ok(track.length > 2400 && track.length < 2900, `length ${track.length}`);
  samples.forEach((a, i) => {
    const b = samples[(i + 1) % samples.length];
    const d = Math.hypot(b.x - a.x, b.z - a.z);
    assert.ok(Math.abs(d - track.length / samples.length) < 0.1, `gap ${i}: ${d}`);
  });
});

test(`${data.name}: separate parts of the track keep clear of each other`, () => {
  const step = track.length / samples.length;
  let nearest = Infinity;
  for (let i = 0; i < samples.length; i += 2) {
    for (let j = i + 1; j < samples.length; j += 2) {
      const along = Math.min(j - i, samples.length - (j - i)) * step;
      if (along < 5 * track.wall) continue;
      nearest = Math.min(nearest, Math.hypot(samples[i].x - samples[j].x, samples[i].z - samples[j].z));
    }
  }
  assert.ok(nearest > 2 * track.wall + 4, `nearest ${nearest}`);
});

test(`${data.name}: no bend is tighter than the distance to the wall`, () => {
  const tightest = Math.min(...samples.map((s) => 1 / Math.max(1e-6, Math.abs(s.curve))));
  assert.ok(tightest > track.wall * 1.2, `radius ${tightest}`);
});

test(`${data.name}: slopes stay gentle`, () => {
  assert.ok(Math.max(...samples.map((s) => Math.abs(s.slope))) < 0.2);
});

test(`${data.name}: project is the inverse of at`, () => {
  for (const [s, lateral] of [[0.3, 0], [100, 5], [777, -8], [track.length - 0.5, 3]]) {
    const p = track.at(s, lateral);
    const q = track.project(p.x, p.z);
    assert.ok(Math.abs(q.s - s) < 0.6, `s ${s} -> ${q.s}`);
    assert.ok(Math.abs(q.lateral - lateral) < 0.2, `lateral ${lateral} -> ${q.lateral}`);
    assert.ok(Math.abs(q.y - p.y) < 0.1);
  }
});

test(`${data.name}: positive lateral is on the right of the driving direction`, () => {
  const c = track.at(50, 0); const r = track.at(50, 4);
  const right = [-Math.cos(c.h), Math.sin(c.h)];
  assert.ok((r.x - c.x) * right[0] + (r.z - c.z) * right[1] > 3.9);
});

test(`${data.name}: the start and the grid are on a straight`, () => {
  for (let d = -45; d <= 15; d += 5) assert.ok(Math.abs(track.at(d).curve) < 0.012, `curve ${track.at(d).curve} at ${d}`);
});

test(`${data.name}: features lie on the road, clear of each other, the boxes and the grid`, () => {
  assert.ok(track.features.length + track.machines.length >= 10);
  const gap = (a, b) => (((b - a) % track.length) + track.length) % track.length;
  for (const f of track.features) {
    assert.ok(Math.abs(f.lateral) + f.width / 2 <= track.half + 0.5, `${f.kind} ${f.s} too wide`);
    assert.ok(gap(f.s, track.length) > 60 + f.length && f.s > 40, `${f.kind} ${f.s} on the grid`);
    for (const b of track.boxes) assert.ok(gap(f.s, b.s) > f.length + 8 && gap(b.s, f.s) > 8, `${f.kind} at ${f.s} meets boxes at ${b.s}`);
    for (const o of track.features) if (o.s !== f.s) assert.ok(gap(f.s, o.s) > f.length + 8, `${f.kind} ${f.s} meets ${o.kind} ${o.s}`);
  }
});

test(`${data.name}: the road behind a ramp is straight enough to land on`, () => {
  const far = (38 * 0.22 / track.gravity) * 2 * 38 + 20;
  for (const f of track.features.filter((o) => o.kind === 'ramp')) {
    for (let d = 0; d < far; d += 4) assert.ok(Math.abs(track.at(f.s + d).curve) < 0.016, `ramp ${(f.s / track.length).toFixed(3)}: curve ${track.at(f.s + d).curve.toFixed(4)} after ${d} m`);
  }
});
}
