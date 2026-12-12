import assert from 'node:assert/strict';
import test from 'node:test';
import { adjacentTheoryTopic, restoreTheoryTopic, theoryTopics } from '../src/theory.ts';
import { gradeTheoryAnswer, theoryQuestions } from '../src/theoryPractice.ts';
import { positionAt } from '../src/music.ts';

test('theory restores valid topics and falls back to the first for missing or invalid values', () => {
  for (const topic of theoryTopics) assert.equal(restoreTheoryTopic(topic), topic);
  assert.equal(restoreTheoryTopic(null), 'notes');
  assert.equal(restoreTheoryTopic('unknown'), 'notes');
});
test('theory navigation respects topic order and does not wrap at boundaries', () => {
  assert.equal(adjacentTheoryTopic('notes', -1), undefined);
  assert.equal(adjacentTheoryTopic('minor', 1), undefined);
  theoryTopics.slice(0, -1).forEach((topic, i) => {
    assert.equal(adjacentTheoryTopic(topic, 1), theoryTopics[i + 1]);
    assert.equal(adjacentTheoryTopic(theoryTopics[i + 1], -1), topic);
  });
});

test('each theory lesson has playable questions with the intended musical relationship', () => {
  const scaleOffsets = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };
  for (const topic of theoryTopics) {
    assert.ok(theoryQuestions[topic].length > 1);
    for (const question of theoryQuestions[topic]) {
      assert.ok(question.target.fret >= 0 && question.target.fret <= 12);
      if (!('source' in question)) continue;
      assert.ok(question.source.fret >= 0 && question.source.fret <= 12);
      assert.notDeepEqual(question.target, question.source);
      const offset = question.target.pitch - question.source.pitch;
      if (question.kind === 'octave') assert.equal(offset, 12);
      if (question.kind === 'unison') assert.equal(offset, 0);
      if (question.kind === 'interval') assert.ok(offset > 0 && offset < 12);
      if (question.kind === 'degree' && (topic === 'major' || topic === 'minor')) {
        assert.equal(offset, scaleOffsets[topic][question.degree - 1]);
      }
    }
  }
});

test('theory answers check the requested position on screen and exact pitch with a guitar', () => {
  const octave = theoryQuestions.octaves[0];
  const samePitchOnAnotherString = positionAt(5, 10);
  assert.equal(samePitchOnAnotherString.pitch, octave.target.pitch);
  assert.equal(gradeTheoryAnswer(octave, samePitchOnAnotherString), false);
  assert.equal(gradeTheoryAnswer(octave, samePitchOnAnotherString.pitch), true);
  assert.equal(gradeTheoryAnswer(octave, octave.target.pitch - 12), false);
  assert.equal(gradeTheoryAnswer(octave, octave.target), true);

  const unison = theoryQuestions.unison[0];
  assert.ok('source' in unison);
  assert.equal(gradeTheoryAnswer(unison, unison.source), undefined);
  assert.equal(gradeTheoryAnswer(unison, unison.source.pitch), true);
});
