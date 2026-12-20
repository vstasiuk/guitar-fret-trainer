import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getCatalog } from '../src/chords.ts';
import { fifthsKeys, fifthsKeyChords, fifthsNeighbor, fifthsProgressions, fifthsSectorAt } from '../src/fifths.ts';
import { pitchClass, spelledPitch } from '../src/intervals.ts';

test('twelve fifths close the circle and each major shares a sector with its relative minor', () => {
  assert.equal(new Set(fifthsKeys.map(({ major }) => spelledPitch(major))).size, 12);
  for (const [sector, { major, minor }] of fifthsKeys.entries()) {
    const previous = fifthsKeys[fifthsNeighbor(sector, -1)];
    const next = fifthsKeys[fifthsNeighbor(sector, 1)];
    assert.equal(pitchClass(spelledPitch(next.major) - spelledPitch(major)), 7);
    assert.equal(pitchClass(spelledPitch(major) - spelledPitch(previous.major)), 7);
    assert.equal(pitchClass(spelledPitch(minor) - spelledPitch(major)), 9);
  }
  assert.deepEqual(fifthsKeys[0], { major: 'C', minor: 'A' });
  assert.deepEqual(fifthsKeys[6], { major: 'G♭', minor: 'E♭' });
});

test('progressions transpose across the wheel with playable catalog chords and key-correct spelling', () => {
  const label = (mode: 'major' | 'minor', sector: number, pattern: number) =>
    fifthsProgressions({ mode, sector })[pattern].chords.map(chord => chord.label);
  assert.deepEqual(label('major', 0, 0), ['C', 'F', 'G7', 'C']);
  assert.deepEqual(label('major', 2, 0), ['D', 'G', 'A7', 'D']);
  assert.deepEqual(label('major', 1, 1), ['G', 'D', 'Em', 'C']);
  assert.deepEqual(label('major', 6, 0), ['G♭', 'C♭', 'D♭7', 'G♭']);
  assert.deepEqual(label('minor', 0, 0), ['Am', 'Dm', 'E7', 'Am']);
  const playable = new Set(getCatalog().filter(chord => chord.shapes.length).map(chord => chord.id));
  for (const mode of ['major', 'minor'] as const) {
    for (const [sector] of fifthsKeys.entries()) {
      const selection = { mode, sector };
      assert.equal(fifthsKeyChords(selection).length, 7);
      assert.ok(fifthsKeyChords(selection).every(chord => playable.has(chord.id)));
      for (const { chords } of fifthsProgressions(selection)) {
        assert.ok(chords.every(chord => playable.has(chord.id)));
      }
    }
  }
});

test('tap coordinates select each ring and sector, including the wrap at the top', () => {
  const size = 300;
  for (const [sector] of fifthsKeys.entries()) {
    const angle = sector * Math.PI / 6;
    for (const [mode, distance] of [['major', 0.425], ['minor', 0.272]] as const) {
      const x = size * (0.5 + distance * Math.sin(angle));
      const y = size * (0.5 - distance * Math.cos(angle));
      assert.deepEqual(fifthsSectorAt(x, y, size), { sector, mode });
    }
  }
  assert.deepEqual(fifthsSectorAt(143, 24, size), { sector: 0, mode: 'major' });
  assert.equal(fifthsSectorAt(150, 150, size), undefined);
  assert.equal(fifthsSectorAt(0, 0, size), undefined);
});
