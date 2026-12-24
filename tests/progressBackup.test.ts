import assert from 'node:assert/strict';
import test from 'node:test';
import { initialMetronome } from '../src/metronome.ts';
import { positionAt } from '../src/music.ts';
import { practiceResult, practiceStreak } from '../src/practiceHistory.ts';
import type { PracticeEntry } from '../src/practiceHistory.ts';
import { createSession } from '../src/practiceSession.ts';
import { createProgressBackup, InvalidProgressBackup, mergeProgressBackup, parseProgressBackup } from '../src/progressBackup.ts';
import { progressKeys } from '../src/progressStorageKeys.ts';

test('restore retains dated sessions and their detail, restores streaks and avoids duplicate training', () => {
  const day = 20_000;
  const older = { finishedAt: 1000, day, exercise: 'name', correct: 3, total: 3 };
  const local = { ...older, finishedAt: 3000, day: day + 2 };
  const note = positionAt(6, 0);
  const session = { ...createSession('find', [note], false), answers: [
    { selected: note, correct: false, elapsedMs: 1234, mistakes: 2 },
  ] };
  const detailed = { ...practiceResult(session, 'staff', new Date(2000)), day: day + 1 };
  const copy = parseProgressBackup(createProgressBackup([
    [`${progressKeys.practice}1000:a`, older],
    [`${progressKeys.practice}2000:b`, detailed],
    [`${progressKeys.learned}6:0`, 1],
  ]));
  const existing: [string, unknown][] = [[`${progressKeys.practice}3000:c`, local]];
  const restored = [...existing, ...mergeProgressBackup(existing, copy)];
  const history = restored.filter(([key]) => key.startsWith(progressKeys.practice)).map(([, value]) => value as PracticeEntry);
  assert.deepEqual(practiceStreak(history, day + 2), { current: 3, best: 3 });
  assert.equal(history[2].details?.answers[0].elapsedMs, 1234);
  assert.deepEqual(history[2].details?.answers[0].selected, note);
  assert.deepEqual(mergeProgressBackup(restored, copy), []);
});

test('merging preserves the current chord sequence, combines favorites and keeps colliding rhythm names unique', () => {
  const local: [string, unknown][] = [
    [progressKeys.chordPractice, { chordIds: ['Am', 'Dm'], bpm: 50 }],
    [progressKeys.chords, { favorites: ['Am'], recent: ['E'], popularExpanded: false }],
    [progressKeys.rhythms, [{ id: 'one', name: 'Practice', settings: initialMetronome }]],
  ];
  const imported = parseProgressBackup(createProgressBackup([
    [progressKeys.chordPractice, { chordIds: ['E', 'C'], bpm: 70, strum: 'strum-six' }],
    [progressKeys.chords, { favorites: ['Am', 'G'], recent: ['C', 'E'] }],
    [progressKeys.rhythms, [
      { id: 'one', name: 'Older name', settings: initialMetronome },
      { id: 'two', name: 'Practice', settings: { ...initialMetronome, bpm: 75 } },
    ]],
  ]));
  assert.deepEqual(mergeProgressBackup(local, imported), [
    [progressKeys.chords, { favorites: ['Am', 'G'], recent: ['E', 'C'], popularExpanded: false }],
    [progressKeys.rhythms, [
      { id: 'one', name: 'Practice', settings: initialMetronome },
      { id: 'two', name: 'Practice (2)', settings: { ...initialMetronome, bpm: 75 } },
    ]],
  ]);
  assert.deepEqual(mergeProgressBackup([], imported).find(([key]) => key === progressKeys.chordPractice),
    [progressKeys.chordPractice, { chordIds: ['E', 'C'], bpm: 70, strum: 'strum-six' }]);
});

test('rejects unsupported versions, unapproved keys, duplicate records and damaged history', () => {
  const format = 'guitar-note-quest-progress';
  const make = (entries: unknown[], version = 1) => JSON.stringify({ format, version, entries });
  const known = [`${progressKeys.learned}4:2`, 1];
  for (const contents of ['{', make([known], 2), make([known, known]), make([known, ['developer-mode.v1', true]]),
    make([[`${progressKeys.practice}1000:a`, { finishedAt: 1000, day: 1, exercise: 'find', correct: 2, total: 1 }]])]) {
    assert.throws(() => parseProgressBackup(contents), InvalidProgressBackup);
  }
});
