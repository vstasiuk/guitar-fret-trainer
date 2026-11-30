import assert from 'node:assert/strict';
import test from 'node:test';

import {
  availablePositions, chromaticNotes, defaults, makeQuestions, naturalNotes, noteColor,
  noteLabel, positionAt, readSettings, sameStringAndNote, selectNotePosition,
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

test('find-all questions cycle once through the distinct notes in the selected range', () => {
  const settings = { ...defaults, first: 0, last: 0 };
  const questions = makeQuestions(settings, 'find-all', 10, () => 0.5);
  assert.equal(questions.length, 10);
  assert.deepEqual([...new Set(questions.slice(0, 5).map(({ note }) => note))].sort((a, b) => a - b), [2, 4, 7, 9, 11]);
  assert.ok(questions.slice(1).every(({ note }, index) => note !== questions[index].note));
});

test('find-all counts each selected open or fretted position once and remembers a mistake', () => {
  const openE = positionAt(1, 0);
  const octaveE = positionAt(1, 12);
  const otherE = positionAt(6, 0);
  const targets = availablePositions({ ...defaults, strings: [1], last: 12 })
    .filter(({ note }) => note === openE.note);
  assert.deepEqual(targets, [openE, octaveE]);

  const first = selectNotePosition({ found: [], hadMistake: false }, openE, targets);
  assert.deepEqual(first.found, [openE]);
  assert.equal(selectNotePosition(first, openE, targets), first);

  const wrong = selectNotePosition(first, otherE, targets);
  assert.deepEqual(wrong, { found: [openE], mistake: otherE, hadMistake: true });

  const complete = selectNotePosition(wrong, octaveE, targets);
  assert.deepEqual(complete, { found: targets, hadMistake: true });
  assert.equal(selectNotePosition(complete, otherE, targets), complete);
});

test('settings round-trip and recover from invalid saved values', () => {
  const settings = {
    ...defaults, mode: 'advanced', notation: 'both', noteColors: true, findMode: 'all', strings: [3], first: 4, last: 12,
  };
  assert.deepEqual(readSettings(JSON.stringify(settings)), settings);
  assert.deepEqual(readSettings(null), defaults);
  assert.deepEqual(readSettings('{"strings":[14],"first":7,"last":2}'), { ...defaults, first: 2, last: 7 });
  assert.equal(readSettings('{"findMode":"unknown"}').findMode, 'string');
  assert.equal(readSettings('{"noteColors":"true"}').noteColors, false);
});

test('note colors distinguish all seven natural notes and leave accidentals neutral', () => {
  const palette = naturalNotes.map(noteColor);
  assert.ok(palette.every((color) => typeof color === 'string'));
  assert.equal(new Set(palette).size, 7);
  for (const note of chromaticNotes.filter((note) => !naturalNotes.includes(note))) {
    assert.equal(noteColor(note), undefined);
  }
});
