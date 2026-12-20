import assert from 'node:assert/strict';
import { test } from 'node:test';
import { capoChordName, capoFrets, capoOptions, capoRoots, openCapoChords } from '../src/capo.ts';
import { getCatalog, pitches } from '../src/chords.ts';
import { spelledPitch } from '../src/intervals.ts';

test('capo transposes every open chord shape through all twelve frets and preserves quality', () => {
  const g = openCapoChords.find(chord => chord.id === 'G')!;
  assert.equal(capoChordName(g, 3), 'B♭');
  assert.equal(capoChordName(g, 12), 'G');
  for (const chord of openCapoChords) {
    const open = getCatalog().find(item => item.id === chord.id)!.shapes[0];
    assert.ok(open.frets.includes(0));
    for (const fret of capoFrets) {
      const sounding = capoChordName(chord, fret);
      assert.equal(spelledPitch(sounding.replace(/m$/, '')), (chord.root + fret) % 12);
      assert.equal(sounding.endsWith('m'), chord.suffix === 'm');
      assert.ok(pitches(open).every(pitch => pitch + fret <= 83));
    }
  }
});

test('reverse capo lookup ranks the lowest fret first and every solution produces the target', () => {
  assert.deepEqual(capoOptions(capoRoots.indexOf('B♭'), '').slice(0, 2)
    .map(({ chord, fret }) => [chord.id, fret]), [['A', 1], ['G', 3]]);
  assert.deepEqual(capoOptions(capoRoots.indexOf('B'), 'm').map(({ chord, fret }) => [chord.id, fret]),
    [['Am', 2], ['Em', 7], ['Dm', 9]]);
  for (const [target, root] of capoRoots.entries()) {
    for (const suffix of ['', 'm'] as const) {
      const options = capoOptions(target, suffix);
      assert.ok(options.length > 0);
      assert.ok(options.every(({ chord, fret }) => capoChordName(chord, fret) === root + suffix));
    }
  }
});
