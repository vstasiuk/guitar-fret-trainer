import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeIntervalIdentificationQuestions } from '../src/intervalIdentificationQuestions.ts';
import { ascendingInterval, degreeSemitones, intervalDegreeCount, intervalDegrees, noteAtDegree, spelledPitch } from '../src/intervals.ts';
import { harmonyTasks, matchesHarmonyPitch, positionsForPitch, taskDegrees } from '../src/harmonyPractice.ts';

test('interval search preserves spelling and distinguishes a repeated pitch from an octave', () => {
  assert.equal(noteAtDegree('A', '♭3'), 'C');
  assert.equal(noteAtDegree('D♭', '3'), 'F');
  assert.deepEqual(ascendingInterval('C', 'D♯', false), { degree: '♯2', semitones: 3 });
  assert.deepEqual(ascendingInterval('C', 'E♭', false), { degree: '♭3', semitones: 3 });
  assert.deepEqual(ascendingInterval('D♯', 'D♭', false), { degree: '♭♭8', semitones: 10 });
  assert.deepEqual(ascendingInterval('A', 'A', false), { degree: '1', semitones: 0 });
  assert.deepEqual(ascendingInterval('A', 'A', true), { degree: '8', semitones: 12 });
  assert.deepEqual(ascendingInterval('C', 'F♯', false), { degree: '♯4', semitones: 6 });
  assert.deepEqual(ascendingInterval('C', 'G♭', false), { degree: '♭5', semitones: 6 });
  assert.equal(intervalDegreeCount('♯4'), 4);
  assert.equal(intervalDegreeCount('♭5'), 5);
});

test('interval identification covers all simple intervals with four distinct options', () => {
  const first = makeIntervalIdentificationQuestions([], () => 0);
  const second = makeIntervalIdentificationQuestions(first, () => 0);
  const previousByDegree = new Map(first.map(({ degree, notes }) => [degree, notes]));
  assert.deepEqual(new Set(second.map(({ degree }) => degree)), new Set(intervalDegrees));
  for (const { notes: [from, to], degree, options } of second) {
    assert.notEqual(from, previousByDegree.get(degree)?.[0]);
    const root = from.slice(0, -1);
    const target = to.slice(0, -1);
    const octave = root === target && from !== to;
    assert.equal(options.length, 4);
    assert.equal(new Set(options).size, 4);
    assert.ok(options.includes(degree));
    assert.deepEqual(ascendingInterval(root, target, octave), { degree, semitones: degreeSemitones(degree) });
  }
});

test('every harmony prompt has playable positions and checks the intended octave on guitar', () => {
  for (const task of harmonyTasks) {
    const interval = task.kind === 'interval';
    const root = interval ? task.source.pitch : spelledPitch(task.root);
    for (const degree of taskDegrees(task)) {
      const pitch = root + degreeSemitones(degree);
      const positions = positionsForPitch(pitch, interval);
      assert.ok(positions.length > 0);
      assert.ok(positions.every(position => matchesHarmonyPitch(position.pitch, pitch, interval)));
      assert.equal(matchesHarmonyPitch(positions[0].pitch + 12, pitch, interval), !interval);
      assert.equal(matchesHarmonyPitch(positions[0].pitch + 1, pitch, interval), false);
    }
  }
});
