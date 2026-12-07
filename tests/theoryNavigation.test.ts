import assert from 'node:assert/strict';
import test from 'node:test';
import { adjacentTheoryTopic, restoreTheoryTopic, theoryTopics } from '../src/theory.ts';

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
