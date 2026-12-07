import assert from 'node:assert/strict';
import test from 'node:test';
import { practiceChoiceLayout, practiceChoiceGap } from '../src/practiceSettingsLayout.ts';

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
