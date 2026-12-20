import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cagedForms, cagedShape, cagedTasks, matchesCagedNote } from '../src/caged.ts';
import { chordPitchClasses, pitches } from '../src/chords.ts';
import { degreeSemitones, pitchClass, spelledPitch } from '../src/intervals.ts';
import { positionAt, samePosition } from '../src/music.ts';

test('the five CAGED forms move up the neck while keeping the same C major tones', () => {
  assert.equal(cagedForms.map(({ name }) => name).join(''), 'CAGED');
  const cForms = cagedForms.map(({ name }) => cagedShape(name, 'C'));
  assert.deepEqual(cForms.map(({ first, last }) => [first, last]), [[0, 3], [3, 5], [5, 8], [8, 10], [10, 13]]);
  for (const form of cForms) {
    assert.deepEqual([...new Set(pitches(form.shape).map(pitchClass))].sort((a, b) => a - b),
      chordPitchClasses(0, ''));
    assert.ok(form.shape.frets.every((fret, index) => (fret < 0) === (form.degrees[index] === undefined)));
    for (const position of form.positions) assert.ok(position.fret >= form.first && position.fret <= form.last);
  }
});

test('moving the A form two frets takes C major to D major without changing the muted strings', () => {
  const c = cagedShape('A', 'C');
  const d = cagedShape('A', 'D');
  assert.deepEqual(cagedShape('A', 'A').shape.frets, [-1, 0, 2, 2, 2, 0]);
  assert.deepEqual(d.shape.frets, c.shape.frets.map(fret => fret < 0 ? fret : fret + 2));
  assert.deepEqual(d.degrees, c.degrees);
  assert.deepEqual([...new Set(pitches(d.shape).map(pitchClass))].sort((a, b) => a - b), chordPitchClasses(2, ''));
});

test('every CAGED practice note belongs to the indicated shape and follows its ordered degree', () => {
  for (const task of cagedTasks) {
    const form = cagedShape(task.form, task.root);
    task.targets.forEach((target, index) => {
      assert.ok(form.positions.some(position => samePosition(position, target)));
      assert.ok(index === 0 || target.pitch > task.targets[index - 1].pitch);
      assert.equal(target.note, pitchClass(spelledPitch(task.root) + degreeSemitones(task.degrees[index])));
    });
  }
});

test('CAGED practice checks the exact position by touch and the equivalent pitch by microphone', () => {
  const fifthStringC = positionAt(5, 3);
  const sixthStringC = positionAt(6, 8);
  assert.equal(fifthStringC.pitch, sixthStringC.pitch);
  assert.equal(matchesCagedNote(fifthStringC, fifthStringC.pitch, fifthStringC), true);
  assert.equal(matchesCagedNote(fifthStringC, sixthStringC.pitch, sixthStringC), false);
  assert.equal(matchesCagedNote(fifthStringC, sixthStringC.pitch), true);
  assert.equal(matchesCagedNote(fifthStringC, fifthStringC.pitch + 12), false);
});
