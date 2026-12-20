import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pitchFromFrequency } from '../src/guitarInput.ts';
import { positionKey } from '../src/music.ts';
import { pentatonicBoxes, pentatonicPhrases, pentatonicPracticeBox, pentatonicSharedNotes, pentatonicTone } from '../src/pentatonic.ts';

test('each pentatonic position has two notes per string and shares six positions with its neighbour', () => {
  assert.equal(pentatonicBoxes.length, 5);
  for (const [index, box] of pentatonicBoxes.entries()) {
    assert.equal(box.length, 12);
    assert.equal(new Set(box.map(positionKey)).size, 12);
    assert.deepEqual([...new Set(box.map(position => pentatonicTone(position)?.name))].sort(), ['A', 'C', 'D', 'E', 'G']);
    assert.ok(Array.from({ length: 6 }, (_, i) => box.filter(position => position.string === i + 1).length)
      .every(count => count === 2));
    if (index) assert.equal(pentatonicSharedNotes(index, index - 1).size, 6);
  }
  assert.equal(pentatonicBoxes[0].find(position => position.string === 6 && position.fret === 5)?.note, 9);
});

test('practice phrases use their highlighted positions and stay in the supported microphone range', () => {
  const visited = new Set<number>();
  for (const phrase of pentatonicPhrases) {
    for (const [index, { position }] of phrase.notes.entries()) {
      const box = pentatonicPracticeBox(phrase.number, index);
      visited.add(box);
      assert.ok(pentatonicBoxes[box].some(item => positionKey(item) === positionKey(position)));
      const frequency = 440 * 2 ** ((position.pitch - 69) / 12);
      assert.equal(pitchFromFrequency(frequency, 440), position.pitch);
    }
    assert.equal(phrase.notes.reduce((sum, note) => sum + note.beats, 0), 8);
  }
  assert.deepEqual([...visited].sort(), [0, 1, 2, 3, 4]);
  const repeated = pentatonicPhrases[1].notes.map(note => note.position.pitch);
  assert.deepEqual(repeated.slice(0, 4), repeated.slice(4));
});
