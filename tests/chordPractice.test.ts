import assert from 'node:assert/strict';
import test from 'node:test';
import { chordPracticeRhythm, chordPracticeTurn, chordShapePositions, initialChordPractice, maxPracticeChords, movePracticeChord, normalizeChordPractice } from '../src/chordPractice.ts';
import { nativeMetronomeSettings, rhythmPresets } from '../src/metronome.ts';
import { getCatalog } from '../src/chords.ts';

test('a chord advances with each metronome bar and repeats the sequence in order', () => {
  const ids = ['Am', 'Dm', 'Am', 'E'];
  assert.deepEqual([0, 1, 2, 3, 4, 9].map(bar => chordPracticeTurn(ids, bar)), [
    { current: 'Am', next: 'Dm' }, { current: 'Dm', next: 'Am' }, { current: 'Am', next: 'E' },
    { current: 'E', next: 'Am' }, { current: 'Am', next: 'Dm' }, { current: 'Dm', next: 'Am' },
  ]);
  assert.equal(chordPracticeTurn([], 0), undefined);
  assert.equal(chordPracticeTurn(['Am'], 0), undefined);
});

test('saved practice restores the draft, keeps intentional repeats, and rejects invalid chord ids', () => {
  assert.deepEqual(normalizeChordPractice(null), initialChordPractice);
  assert.deepEqual(normalizeChordPractice({ chordIds: ['Am', null, 'missing', 'Am', 'E'], bpm: 500 }),
    { chordIds: ['Am', 'Am', 'E'], bpm: 500 });
  assert.deepEqual(normalizeChordPractice({ chordIds: [], bpm: 45 }), { chordIds: [], bpm: 45 });
  assert.equal(normalizeChordPractice({ chordIds: Array(20).fill('Am') }).chordIds.length, maxPracticeChords);
});

test('the beginner chord microphone prompts use the diagram pitches and skip muted bass strings', () => {
  const em = getCatalog().find(chord => chord.id === 'Em')!.shapes[0];
  const am = getCatalog().find(chord => chord.id === 'Am')!.shapes[0];
  const asPairs = (shape: typeof em) => chordShapePositions(shape).map(({ string, pitch }) => [string, pitch]);
  assert.deepEqual(asPairs(em), [[6, 40], [5, 47], [4, 52], [3, 55], [2, 59], [1, 64]]);
  assert.deepEqual(asPairs(am), [[5, 45], [4, 52], [3, 57], [2, 60], [1, 64]]);
});

test('reordering moves only the chosen occurrence and leaves the original sequence intact', () => {
  const ids = ['Am', 'Dm', 'Am', 'E'];
  assert.deepEqual(movePracticeChord(ids, 2, -1), ['Am', 'Am', 'Dm', 'E']);
  assert.deepEqual(movePracticeChord(ids, 2, 1), ['Am', 'Dm', 'E', 'Am']);
  assert.equal(movePracticeChord(ids, 0, -1), ids);
  assert.deepEqual(ids, ['Am', 'Dm', 'Am', 'E']);
});

test('chord transitions use each strum preset subdivision at the chord practice tempo', () => {
  for (const [index, preset] of rhythmPresets.entries()) {
    if (!('strumming' in preset)) continue;
    const draft = normalizeChordPractice({ chordIds: ['Am', 'Dm'], bpm: 85, strum: preset.id });
    assert.equal(draft.strum, preset.id);
    const { settings, exercise } = chordPracticeRhythm(draft);
    const native = nativeMetronomeSettings(settings, exercise);
    assert.equal(native.exercise, index);
    assert.equal(native.meter, '4/4');
    assert.equal(native.divisions, preset.subdivision);
    assert.equal(native.bpm, 85);
  }

  const draft = normalizeChordPractice({ chordIds: ['Am', 'Dm'], bpm: 85, strum: 'alternate' });
  assert.equal(draft.strum, undefined);
  assert.deepEqual(chordPracticeRhythm(draft), {
    settings: { bpm: 85, meter: '4/4', subdivision: 1, accent: true }, exercise: undefined,
  });
});
