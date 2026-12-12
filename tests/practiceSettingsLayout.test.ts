import assert from 'node:assert/strict';
import test from 'node:test';
import { chordChoiceLayout, practiceChoiceLayout, practiceChoiceGap } from '../src/practiceSettingsLayout.ts';

test('standard phones show 6 strings and frets in neat 7+6 rows', () => {
  assert.deepEqual(practiceChoiceLayout(328, 1, 'strings').rows, [6]);
  assert.deepEqual(practiceChoiceLayout(328, 1, 'frets').rows, [7, 6]);
});
test('narrow phones keep strings in two equal rows and avoid an isolated fret', () => {
  assert.deepEqual(practiceChoiceLayout(280, 1, 'strings').rows, [3, 3]);
  assert.deepEqual(practiceChoiceLayout(280, 1, 'frets').rows, [5, 4, 4]);
});
test('large fonts maintain readable cells and the complete set of choices', () => {
  for (const kind of ['strings', 'frets'] as const) {
    const { rows, cellWidth } = practiceChoiceLayout(320, 1.5, kind);
    assert.equal(rows.reduce((sum, count) => sum + count, 0), kind === 'strings' ? 6 : 13);
    assert.ok(rows.every(count => count * cellWidth + (count - 1) * practiceChoiceGap <= 320));
  }
});

test('popular chord rows stay balanced on standard and narrow screens', () => {
  assert.deepEqual(chordChoiceLayout(312, 1, 18, 8, 'notes').rows, [6, 6, 6]);
  assert.deepEqual(chordChoiceLayout(270, 1, 18, 8, 'notes').rows, [5, 5, 4, 4]);
  const { rows, cellWidth } = chordChoiceLayout(270, 1.4, 18, 8, 'notes');
  assert.deepEqual(rows, [3, 3, 3, 3, 3, 3]);
  assert.ok(cellWidth >= Math.ceil(44 * 1.4));
});

test('root notes and chord types use even columns and reflow with text size', () => {
  assert.deepEqual(chordChoiceLayout(328, 1, 12, 8, 'notes').rows, [6, 6]);
  assert.deepEqual(chordChoiceLayout(270, 1, 12, 8, 'notes').rows, [4, 4, 4]);
  assert.deepEqual(chordChoiceLayout(270, 1, 18, 8, 'types').rows, [3, 3, 3, 3, 3, 3]);
  const large = chordChoiceLayout(270, 1.5, 18, 8, 'types');
  assert.deepEqual(large.rows, Array(9).fill(2));
  assert.ok(large.cellWidth >= 114);
});
