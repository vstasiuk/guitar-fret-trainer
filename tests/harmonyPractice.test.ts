import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ascendingInterval, degreeSemitones, noteAtDegree, spelledPitch } from '../src/intervals.ts';
import { harmonyTasks, matchesHarmonyPitch, positionsForPitch, taskDegrees } from '../src/harmonyPractice.ts';

test('interval search preserves spelling and distinguishes a repeated pitch from an octave', () => {
  assert.equal(noteAtDegree('A', '♭3'), 'C');
  assert.equal(noteAtDegree('D♭', '3'), 'F');
  assert.deepEqual(ascendingInterval('C', 'D♯', false), { degree: '♯2', semitones: 3 });
  assert.deepEqual(ascendingInterval('C', 'E♭', false), { degree: '♭3', semitones: 3 });
  assert.deepEqual(ascendingInterval('D♯', 'D♭', false), { degree: '♭♭8', semitones: 10 });
  assert.deepEqual(ascendingInterval('A', 'A', false), { degree: '1', semitones: 0 });
  assert.deepEqual(ascendingInterval('A', 'A', true), { degree: '8', semitones: 12 });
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
