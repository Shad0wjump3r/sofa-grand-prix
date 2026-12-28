import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TRACKS } from '../public/game/trackData.js';
import { AIR, CALLS } from '../public/host/air.js';
import { SONGS } from '../public/host/tunes.js';

for (const { name, theme } of TRACKS) {
  test(`${name} has its own tune and surroundings`, () => {
    const song = SONGS[theme];
    assert.ok(song && AIR[theme] && CALLS[theme]);
    // The melody ends together with the round of chords
    assert.equal(song.lead.length % (song.bar * song.chords.length), 0, `${song.lead.length} steps`);
    let played = 0;
    const count = (...values) => { played++; for (const v of values) if (typeof v === 'number') assert.ok(Number.isFinite(v)); };
    const band = { tone: (type, ...rest) => count(...rest), hiss: count, drum: count, kick: count };
    for (let i = 0; i < song.lead.length * 2; i++) song.play(i, i, 0.1, song.lead[i % song.lead.length], song.chords[Math.floor(i / song.bar) % song.chords.length], band);
    assert.ok(played > song.lead.length);
    for (let i = 0; i < 20; i++) assert.ok(CALLS[theme](0, count) > 1);
  });
}
test('no two maps share a tune', () => {
  assert.equal(new Set(TRACKS.map((t) => JSON.stringify(SONGS[t.theme].lead))).size, TRACKS.length);
});
