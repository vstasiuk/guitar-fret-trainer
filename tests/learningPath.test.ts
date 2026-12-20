import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  answerNoteMatch, countSteadyTaps, finishLearningStep, firstMelody, learningActivitySize, learningSteps,
  makeNoteMatches, nextLearningStep, normalizeLearningProgress, noteGroups,
} from '../src/learningPath.ts';
import { showNoteNames } from '../src/music.ts';
import { createProgressBackup, mergeProgressBackup, parseProgressBackup } from '../src/progressBackup.ts';
import { progressKeys } from '../src/progressStorageKeys.ts';

test('complete any lesson and recommend the first unfinished one', () => {
  const initial = normalizeLearningProgress(null);
  const finale = finishLearningStep(initial, 'melody');
  assert.deepEqual(finale, { completed: ['melody'], started: true });
  assert.equal(nextLearningStep(finale), 'notes');

  const first = finishLearningStep(finale, 'notes');
  assert.equal(finishLearningStep(first, 'notes'), first);
  assert.equal(nextLearningStep(first), 'strings');
  assert.deepEqual(normalizeLearningProgress({ completed: ['melody', 'notes', 'notes', 'unknown'], started: false }), first);
  assert.deepEqual(normalizeLearningProgress({ completed: ['notes', 'strings'], started: true }),
    { completed: ['notes', 'strings'], started: true });

  const complete = [...learningSteps].reverse().reduce(finishLearningStep, initial);
  assert.deepEqual(complete.completed, learningSteps);
  assert.equal(nextLearningStep(complete), undefined);
});

test('adding the finger lesson preserves every previously completed checkpoint', () => {
  const saved = ['notes', 'strings', 'rhythm', 'frets', 'staff', 'chords', 'melody'];
  const restored = normalizeLearningProgress({ completed: saved });
  assert.deepEqual(restored.completed, saved);
  assert.equal(nextLearningStep(restored), 'fingers');
  assert.ok(learningSteps.indexOf('fingers') < learningSteps.indexOf('chords'));
});

test('existing guitar path completions survive opening the three sequence lessons', () => {
  const saved = ['notes', 'strings', 'rhythm', 'frets', 'staff', 'fingers', 'chords', 'melody'];
  const restored = normalizeLearningProgress({ completed: saved });
  assert.deepEqual(restored.completed, saved);
  assert.equal(nextLearningStep(restored), 'harmony');
  const withHarmony = finishLearningStep(restored, 'harmony');
  assert.equal(nextLearningStep(withHarmony), 'caged');
  const withCaged = finishLearningStep(withHarmony, 'caged');
  assert.equal(nextLearningStep(withCaged), 'sevenths');
  assert.equal(nextLearningStep(finishLearningStep(withCaged, 'sevenths')), 'scales');
  assert.deepEqual(learningSteps.slice(-4), ['scales', 'pentatonic', 'classicalMelodies', 'etudes']);
});

test('backup import combines different completed lessons and never removes local progress', () => {
  const key = progressKeys.learningPath;
  const started = normalizeLearningProgress({ started: true });
  const local = finishLearningStep(started, 'notes');
  const other = finishLearningStep(started, 'staff');
  const imported = parseProgressBackup(createProgressBackup([[key, other]]));
  const merged = { completed: ['notes', 'staff'], started: true };
  assert.deepEqual(mergeProgressBackup([[key, local]], imported), [[key, merged]]);
  assert.deepEqual(mergeProgressBackup([[key, merged]], imported), []);
  assert.deepEqual(mergeProgressBackup([[key, merged]], [[key, started]]), []);
});

test('every progress bar counts the tasks used by its lesson', () => {
  assert.deepEqual(learningActivitySize, {
    notes: 18, strings: 3, rhythm: 4, frets: 3, staff: 3, fingers: 4, chords: 4, harmony: 11, caged: 7, sevenths: 8, melody: 2, pentatonic: 6,
    scales: 4, classicalMelodies: 11, etudes: 12,
  });
});

test('match all seven notes both ways and repeat an incorrect match at the end', () => {
  const questions = noteGroups.flatMap(makeNoteMatches);
  assert.equal(new Set(questions.map(question => question.note + ':' + question.reverse)).size, 14);
  assert.ok(questions.every(question => question.options.includes(question.note) && new Set(question.options).size === 3));
  const first = questions[0];
  const wrong = first.options.find(note => note !== first.note)!;
  const next = answerNoteMatch(questions, wrong);
  assert.equal(next.length, questions.length);
  assert.equal(next.at(-1), first);
  assert.deepEqual(answerNoteMatch(questions, first.note), questions.slice(1));
});

test('the pulse counts four steady taps and resets after losing the pulse', () => {
  assert.equal(countSteadyTaps([]), 0);
  assert.equal(countSteadyTaps([10, 1010, 2030, 3040]), 4);
  assert.equal(countSteadyTaps([10, 1010, 2400]), 1);
  assert.equal(countSteadyTaps([10, 1010, 1500]), 1);
});

test('the finale uses only the three taught notes on string one', () => {
  assert.equal(firstMelody.length, 8);
  assert.ok(firstMelody.every(position => position.string === 1 && [0, 1, 3].includes(position.fret)));
});

test('Ukrainian display labels include note names while retaining accidentals and octaves', () => {
  assert.equal(showNoteNames('E', 'uk'), 'E (мі)');
  assert.equal(showNoteNames('F♯4 / G♭4', 'uk'), 'F♯4 (фа-дієз) / G♭4 (соль-бемоль)');
  assert.equal(showNoteNames('A', 'en'), 'A');
});
