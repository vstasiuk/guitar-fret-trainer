import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  answerNoteMatch, countSteadyTaps, finishLearningStep, firstMelody, learningSteps,
  makeNoteMatches, nextLearningStep, normalizeLearningProgress, noteGroups,
} from '../src/learningPath.ts';
import { showNoteNames } from '../src/music.ts';
import { createProgressBackup, mergeProgressBackup, parseProgressBackup } from '../src/progressBackup.ts';
import { progressKeys } from '../src/progressStorageKeys.ts';

test('complete steps in order and keep all completed steps replayable', () => {
  const initial = normalizeLearningProgress(null);
  assert.equal(nextLearningStep(initial), 'notes');
  assert.equal(finishLearningStep(initial, 'melody'), initial);
  const first = finishLearningStep(initial, 'notes');
  assert.equal(finishLearningStep(first, 'notes'), first);
  assert.equal(nextLearningStep(first), 'strings');
  assert.deepEqual(normalizeLearningProgress({ completed: ['rhythm', 'notes'], started: false }), first);
  const complete = learningSteps.reduce(finishLearningStep, initial);
  assert.deepEqual(complete.completed, learningSteps);
  assert.equal(nextLearningStep(complete), undefined);
});

test('restore the furthest checkpoint and keep newer local progress', () => {
  const key = progressKeys.learningPath;
  const started = normalizeLearningProgress({ started: true });
  const completed = finishLearningStep(started, 'notes');
  const imported = parseProgressBackup(createProgressBackup([[key, completed]]));
  assert.deepEqual(mergeProgressBackup([[key, started]], imported), [[key, completed]]);
  assert.deepEqual(mergeProgressBackup([[key, completed]], [[key, started]]), []);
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
