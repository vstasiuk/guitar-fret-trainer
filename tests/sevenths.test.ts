import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chordDegrees, chordNotes, chordShapeDegrees, getCatalog } from '../src/chords.ts';
import { positionsForPitch, taskDegrees } from '../src/harmonyPractice.ts';
import { degreeSemitones, spelledPitch } from '../src/intervals.ts';
import { formattedNote, showNoteNames } from '../src/music.ts';
import { seventhTasks, seventhTypes } from '../src/sevenths.ts';
import { adjacentTheoryTopic } from '../src/theory.ts';

test('the five seventh chords show the correct degrees, spelled notes and playable diagrams', () => {
  const expected = [
    [['1', '3', '5', '7'], ['C', 'E', 'G', 'B']],
    [['1', '3', '5', '♭7'], ['C', 'E', 'G', 'B♭']],
    [['1', '♭3', '5', '♭7'], ['C', 'E♭', 'G', 'B♭']],
    [['1', '♭3', '♭5', '♭7'], ['C', 'E♭', 'G♭', 'B♭']],
    [['1', '♭3', '♭5', '♭♭7'], ['C', 'E♭', 'G♭', 'B♭♭']],
  ];
  for (const [index, suffix] of seventhTypes.entries()) {
    const chord = getCatalog().find(item => item.id === 'C' + suffix)!;
    const [degrees, notes] = expected[index];
    assert.deepEqual(chordDegrees(suffix), degrees);
    assert.deepEqual(chordNotes(chord), notes);
    const shape = chord.shapes[0];
    const diagramDegrees = chordShapeDegrees(chord, shape);
    assert.deepEqual(new Set(diagramDegrees.filter(Boolean)), new Set(degrees));
    assert.ok(diagramDegrees.every((degree, string) => Boolean(degree) === (shape.frets[string] >= 0)));
  }
  assert.equal(showNoteNames('B♭♭', 'uk'), 'B♭♭ (сі-дубль-бемоль)');
  assert.equal(formattedNote('E♯♯', 'en', 'both'), 'E♯♯ (mi♯♯)');
});

test('seventh exercises add or change one degree and every target can be played', () => {
  for (const task of seventhTasks) {
    assert.ok(task.kind !== 'interval');
    const degrees = taskDegrees(task);
    const expected = chordDegrees(task.suffix);
    if (task.kind === 'change') {
      const before = chordDegrees(task.from);
      assert.deepEqual(expected.filter(degree => !before.includes(degree)), degrees);
      assert.deepEqual(before.filter(degree => !expected.includes(degree)), task.previous ? [task.previous] : []);
    } else assert.deepEqual(degrees, expected);
    for (const degree of degrees) assert.ok(positionsForPitch(spelledPitch(task.root) + degreeSemitones(degree), false).length);
  }
  assert.equal(adjacentTheoryTopic('triads', 1), 'sevenths');
  assert.equal(adjacentTheoryTopic('sevenths', 1), 'progression');
});
