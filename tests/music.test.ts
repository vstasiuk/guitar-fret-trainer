import assert from 'node:assert/strict';
import test from 'node:test';

import {
  availablePositions, defaults, makeQuestions, noteLabel, positionAt, readSettings, sameStringAndNote,
} from '../src/music.ts';

test('standard tuning, semitone steps and the octave at fret 12', () => {
  const open = [1, 2, 3, 4, 5, 6] as const;
  assert.deepEqual(open.map((string) => noteLabel(positionAt(string, 0).note, 'sharp')), ['E', 'B', 'G', 'D', 'A', 'E']);
  for (const string of open) {
    assert.deepEqual(positionAt(string, 12).note, positionAt(string, 0).note);
  }
  assert.equal(positionAt(2, 1).note, 0);
  assert.equal(noteLabel(positionAt(6, 2).note, 'both'), 'F♯ / G♭');
  assert.equal(noteLabel(positionAt(6, 2).note, 'flat'), 'G♭');
  assert.equal(noteLabel(positionAt(6, 2).note, 'sharp'), 'F♯');
});

test('basic mode excludes accidentals and respects the string and fret filters', () => {
  const span = { ...defaults, strings: [6] as const, first: 0, last: 3 };
  const settings = { ...span, strings: [...span.strings] };
  assert.deepEqual(availablePositions(settings).map(({ fret }) => fret), [0, 1, 3]);
  assert.equal(availablePositions({ ...settings, mode: 'advanced' }).length, 4);
  assert.deepEqual(makeQuestions({ ...settings, first: 2, last: 2 }, 'name'), []);
});

test('find mode cycles through distinct pairs of strings and notes before repeating', () => {
  const settings = { ...defaults, first: 0, last: 0 };
  const questions = makeQuestions(settings, 'find', 10, () => 0.5);
  assert.equal(questions.length, 10);
  assert.equal(new Set(questions.slice(0, 6).map(({ string }) => string)).size, 6);
  assert.ok(questions.slice(1).every((question, index) => !sameStringAndNote(question, questions[index])));
});

test('find mode accepts an octave on the requested string but rejects the same note elsewhere', () => {
  const target = positionAt(1, 0);
  assert.ok(sameStringAndNote(target, positionAt(1, 12)));
  assert.ok(!sameStringAndNote(target, positionAt(6, 0)));
  assert.ok(!sameStringAndNote(target, positionAt(1, 1)));
});

test('settings round-trip and recover from invalid saved values', () => {
  const settings = { ...defaults, mode: 'advanced', notation: 'both', strings: [3], first: 4, last: 12 };
  assert.deepEqual(readSettings(JSON.stringify(settings)), settings);
  assert.deepEqual(readSettings(null), defaults);
  assert.deepEqual(readSettings('{"strings":[14],"first":7,"last":2}'), { ...defaults, first: 2, last: 7 });
});
