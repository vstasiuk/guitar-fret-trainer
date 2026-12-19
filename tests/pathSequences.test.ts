import assert from 'node:assert/strict';
import { test } from 'node:test';
import { melodyLibrary } from '../src/melodyLibrary.ts';
import { positionAt } from '../src/music.ts';
import { matchesSequenceNote, pathSequences, sequenceTaskCount } from '../src/pathSequences.ts';
import { measureRows, writtenDuration } from '../src/staff.ts';

test('the two exercises climb a full major and natural minor octave and return', () => {
  const [major, minor] = pathSequences.scales;
  for (const [phrase, offsets] of [
    [major, [0, 2, 4, 5, 7, 9, 11, 12]],
    [minor, [0, 2, 3, 5, 7, 8, 10, 12]],
  ] as const) {
    const root = phrase.notes[0].position.pitch;
    assert.deepEqual(phrase.notes.map(note => note.position.pitch - root),
      [...offsets, ...offsets.slice(0, -1).reverse()]);
  }
});

test('the excerpt phrases preserve the lesson meter and fit the playable first-position range', () => {
  for (const [phrases, measureCount] of [
    [pathSequences.classicalMelodies.slice(0, 2), 4],
    [pathSequences.classicalMelodies.slice(2), 2],
    [pathSequences.etudes, 2],
  ] as const) {
    for (const phrase of phrases) {
      const totalBeats = phrase.notes.reduce((beats, note) => beats + note.beats, 0);
      assert.equal(totalBeats, measureCount * 4);
      for (const note of phrase.notes) {
        assert.ok(note.position.fret <= 3);
        assert.ok(note.beats > 0);
        assert.equal(note.finger === 0, note.position.fret === 0);
      }
    }
  }
  assert.equal(sequenceTaskCount('scales'), 30);
  assert.equal(sequenceTaskCount('classicalMelodies'), 39);
  assert.equal(sequenceTaskCount('etudes'), 22);
});

test('sequence input checks a fret position on screen and the exact pitch with guitar', () => {
  const note = pathSequences.classicalMelodies[0].notes[0];
  const samePitch = positionAt(2, 5);
  assert.equal(samePitch.pitch, note.position.pitch);
  assert.equal(matchesSequenceNote(note, note.position), true);
  assert.equal(matchesSequenceNote(note, samePitch), false);
  assert.equal(matchesSequenceNote(note, samePitch.pitch), true);
  assert.equal(matchesSequenceNote(note, samePitch.pitch + 12), false);
});

test('the arpeggio separates the bass thumb from the three plucking fingers', () => {
  const phrase = pathSequences.etudes.find(phrase => phrase.id === 'openArpeggio')!;
  assert.deepEqual(phrase.notes.map(note => note.pluck), ['p', 'i', 'm', 'a', 'p', 'i', 'm', 'a']);
  assert.deepEqual(phrase.notes.map(note => note.position.pitch), [40, 55, 59, 64, 45, 57, 60, 64]);
});

test('the melody library starts with Metallica and opens the six-note guitar excerpt on the correct strings', () => {
  const [metallica, beethoven, mozart] = melodyLibrary;
  assert.equal(metallica.id, 'nothingElseMatters');
  assert.deepEqual(metallica.sections.map(section => section.id), ['intro', 'verse', 'chorus', 'solo', 'outro']);
  const [intro, ...pending] = metallica.sections;
  const [phrase] = intro.phrases!;
  assert.ok(pending.every(section => section.phrases === undefined));
  assert.equal(phrase.meter, '6/8');
  assert.deepEqual(phrase.notes.map(note => note.position.string), [6, 3, 2, 1, 2, 3]);
  assert.ok(phrase.notes.every(note => note.position.fret === 0 && matchesSequenceNote(note, note.position.pitch)));
  assert.ok(Math.abs(phrase.notes.reduce((total, note) => total + note.beats, 0) - 2) < 1e-9);
  assert.deepEqual([...beethoven.sections[0].phrases!, ...mozart.sections[0].phrases!], pathSequences.classicalMelodies);
});

test('notation keeps two measures per row and uses pulse-relative durations', () => {
  const [ode] = pathSequences.classicalMelodies;
  assert.deepEqual(measureRows(ode.notes, '4/4').map(row => row.map(bar => bar.length)), [[4, 4], [4, 3]]);
  const [scale] = pathSequences.scales;
  const scaleBars = measureRows(scale.notes, '4/4').flat();
  assert.deepEqual(scaleBars.map(bar => bar.reduce((total, { note }) => total + note.beats, 0)), [4, 4, 4, 4]);
  const [intro] = melodyLibrary[0].sections[0].phrases!;
  assert.deepEqual(measureRows(intro.notes, '6/8').map(row => row.map(bar => bar.length)), [[6]]);
  assert.equal(writtenDuration(1 / 3, '6/8').flagged, true);
  assert.equal(writtenDuration(0.5, '4/4').flagged, true);
  assert.equal(writtenDuration(1.5, '4/4').dotted, true);
  assert.equal(writtenDuration(2, '4/4').hollow, true);
});
