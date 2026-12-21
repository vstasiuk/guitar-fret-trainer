import assert from 'node:assert/strict';
import { test } from 'node:test';
import { melodyLibrary } from '../src/melodyLibrary.ts';
import { positionAt } from '../src/music.ts';
import { matchesSequenceNote, pathSequences, sequenceTaskCount, sequenceWorks } from '../src/pathSequences.ts';
import { measureRows, writtenDuration } from '../src/staff.ts';

test('the first melody retains its eight notes and accepts their guitar pitches', () => {
  const notes = pathSequences.melody.flatMap(phrase => phrase.notes);
  assert.equal(sequenceTaskCount('melody'), 2);
  assert.deepEqual(notes.map(({ position }) => position.fret), [0, 1, 3, 1, 0, 0, 1, 0]);
  assert.ok(notes.every(note => matchesSequenceNote(note, note.position.pitch)));
  assert.ok(notes.every(note => !matchesSequenceNote(note, note.position.pitch - 12)));
});

test('each selectable scale climbs a full major or natural minor octave and returns', () => {
  const [major, minor, gMajor, eMinor] = pathSequences.scales;
  for (const [phrase, offsets] of [
    [major, [0, 2, 4, 5, 7, 9, 11, 12]],
    [minor, [0, 2, 3, 5, 7, 8, 10, 12]],
    [gMajor, [0, 2, 4, 5, 7, 9, 11, 12]],
    [eMinor, [0, 2, 3, 5, 7, 8, 10, 12]],
  ] as const) {
    const root = phrase.notes[0].position.pitch;
    assert.deepEqual(phrase.notes.map(note => note.position.pitch - root),
      [...offsets, ...offsets.slice(0, -1).reverse()]);
  }
});

test('full pieces are listed by difficulty and have the expected complete measures', () => {
  for (const [step, expected] of [
    ['classicalMelodies', [8, 12, 16]],
    ['etudes', [8, 8, 8]],
  ] as const) {
    const works = sequenceWorks(step);
    assert.deepEqual(works.map(work => work.level), [1, 2, 3]);
    const measures = works.map(work => work.phrases.flatMap(phrase => {
      const meter = phrase.meter ?? '4/4';
      const bars = measureRows(phrase.notes, meter).flat();
      bars.forEach(bar => {
        const beats = bar.reduce((total, { note }) => total + note.beats, 0);
        assert.ok(Math.abs(beats - (meter === '6/8' ? 2 : 4)) < 1e-9);
      });
      return bars;
    }).length);
    assert.deepEqual(measures, expected);
    assert.equal(sequenceTaskCount(step), works.reduce((total, work) => total + work.phrases.length, 0));
  }
});

test('sequence input checks a fret position on screen and the exact pitch with guitar', () => {
  const note = pathSequences.classicalMelodies.find(phrase => phrase.id === 'odeToJoy')!.notes[0];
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

test('the melody library reuses every full melody and study from the learning path', () => {
  assert.deepEqual(melodyLibrary.melodies.map(work => work.id), ['firstMelody', 'frereJacques', 'twinkle', 'odeToJoy']);
  assert.deepEqual(melodyLibrary.melodies.flatMap(work => work.phrases),
    [...pathSequences.melody, ...pathSequences.classicalMelodies]);
  assert.deepEqual(melodyLibrary.etudes.flatMap(work => work.phrases), pathSequences.etudes);
});

test('notation keeps two measures per row and uses pulse-relative durations', () => {
  const ode = pathSequences.classicalMelodies.find(phrase => phrase.id === 'odeToJoy')!;
  assert.deepEqual(measureRows(ode.notes, '4/4').map(row => row.map(bar => bar.length)), [[4, 4], [4, 3]]);
  const [scale] = pathSequences.scales;
  const scaleBars = measureRows(scale.notes, '4/4').flat();
  assert.deepEqual(scaleBars.map(bar => bar.reduce((total, { note }) => total + note.beats, 0)), [4, 4, 4, 4]);
  const sixEighthNotes = Array.from({ length: 6 }, () => ({ beats: 1 / 3 }));
  assert.deepEqual(measureRows(sixEighthNotes, '6/8').map(row => row.map(bar => bar.length)), [[6]]);
  assert.equal(writtenDuration(1 / 3, '6/8').flags, 1);
  assert.equal(writtenDuration(0.5, '4/4').flags, 1);
  assert.equal(writtenDuration(0.25, '4/4').flags, 2);
  assert.deepEqual(writtenDuration(4, '4/4'), { hollow: true, stem: false, flags: 0, dotted: false });
  assert.deepEqual(writtenDuration(2, '4/4'), { hollow: true, stem: true, flags: 0, dotted: false });
  assert.deepEqual(writtenDuration(3, '4/4'), { hollow: true, stem: true, flags: 0, dotted: true });
  assert.deepEqual(writtenDuration(1.5, '4/4'), { hollow: false, stem: true, flags: 0, dotted: true });
});
