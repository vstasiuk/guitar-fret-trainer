import assert from 'node:assert/strict';
import test from 'node:test';
import { chordPracticeTurn, initialChordPractice, maxPracticeChords, movePracticeChord, normalizeChordPractice } from '../src/chordPractice.ts';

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
  assert.deepEqual(normalizeChordPractice({ chordIds: ['Am', null, 'missing', 'Am', 'E'], bpm: 300 }),
    { chordIds: ['Am', 'Am', 'E'], bpm: 240 });
  assert.deepEqual(normalizeChordPractice({ chordIds: [], bpm: 45 }), { chordIds: [], bpm: 45 });
  assert.equal(normalizeChordPractice({ chordIds: Array(20).fill('Am') }).chordIds.length, maxPracticeChords);
});

test('reordering moves only the chosen occurrence and leaves the original sequence intact', () => {
  const ids = ['Am', 'Dm', 'Am', 'E'];
  assert.deepEqual(movePracticeChord(ids, 2, -1), ['Am', 'Am', 'Dm', 'E']);
  assert.deepEqual(movePracticeChord(ids, 2, 1), ['Am', 'Dm', 'E', 'Am']);
  assert.equal(movePracticeChord(ids, 0, -1), ids);
  assert.deepEqual(ids, ['Am', 'Dm', 'Am', 'E']);
});
