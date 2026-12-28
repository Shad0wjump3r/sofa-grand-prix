// One original tune per map, see the songs of each cup.
// bar: steps per bar, rate: steps per minute, chords: one [bass, chord tones] per bar.
import { classic } from './songs/classic.js';
import { dream } from './songs/dream.js';
import { wild } from './songs/wild.js';
import { world } from './songs/world.js';

export const SONGS = { ...classic, ...wild, ...world, ...dream };
