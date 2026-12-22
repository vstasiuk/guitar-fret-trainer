import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialMetronome, withBeatSound } from '../src/metronome.ts';
import { maxTrackBars, nativeMetronomeTrack, normalizeTrack } from '../src/metronomeTracks.ts';
import { createProgressBackup, mergeProgressBackup, parseProgressBackup } from '../src/progressBackup.ts';
import { progressKeys } from '../src/progressStorageKeys.ts';

const first = { source: 'Warm-up', settings: { ...initialMetronome, bpm: 72 }, bars: 10 };
const second = {
  source: 'Sixteenths',
  settings: withBeatSound({ ...initialMetronome, bpm: 80, subdivision: 4, subdivisionMask: 4 }, 1, 'strong'),
  bars: 20,
  ramp: { every: 4, step: 8, maxBpm: 112 },
};
const track = { id: 'practice', name: 'Practice', loop: false, blocks: [first, second] };

test('tracks retain ordered blocks, copied clicks and a separate ramp for each block', () => {
  const restored = normalizeTrack(JSON.parse(JSON.stringify(track)));
  assert.deepEqual(restored, track);
  const native = nativeMetronomeTrack(restored!);
  assert.equal(native.blocks[0].ramp, undefined);
  assert.deepEqual(native.blocks[1], {
    rhythm: { bpm: 80, meter: '4/4', divisions: 4, exercise: -1, sounds: [2, 2, 1, 1], subdivisionMask: 4 },
    bars: 20,
    ramp: { every: 4, step: 8, maxBpm: 112 },
  });
});

test('track validation supports long blocks and rejects invalid bar counts and ramps', () => {
  assert.ok(normalizeTrack({ ...track, blocks: [{ ...first, bars: maxTrackBars }] }));
  for (const bars of [0, 1.5, maxTrackBars + 1]) {
    assert.equal(normalizeTrack({ ...track, blocks: [{ ...first, bars }] }), undefined);
  }
  for (const ramp of [{ every: 0, step: 8, maxBpm: 112 }, { every: 4, step: 0, maxBpm: 112 }, { every: 4, step: 8, maxBpm: 79 }]) {
    assert.equal(normalizeTrack({ ...track, blocks: [{ ...second, ramp }] }), undefined);
  }
});

test('progress backup keeps local track edits and imports other tracks', () => {
  const another = { ...track, id: 'performance', name: 'Performance', loop: true };
  const incoming = parseProgressBackup(createProgressBackup([[progressKeys.tracks, [track, another]]]));
  const local = { ...track, name: 'Local version' };
  assert.deepEqual(mergeProgressBackup([[progressKeys.tracks, [local]]], incoming),
    [[progressKeys.tracks, [local, another]]]);
});
