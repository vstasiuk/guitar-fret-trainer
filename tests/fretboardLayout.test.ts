import assert from 'node:assert/strict';
import test from 'node:test';
import { fretboardLayout, shouldSuggestLandscape } from '../src/fretboardLayout.ts';

test('landscape fills available width and height with all 13 fret positions', () => {
  const layout = fretboardLayout(720, 280, 13);
  assert.equal(layout.columnWidth, 52);
  assert.equal(layout.rowHeight, 40);
});

test('narrow boards retain usable cells and allow horizontal scroll', () => {
  assert.deepEqual(fretboardLayout(320, 160, 13), { columnWidth: 44, rowHeight: 28 });
});

test('suggest landscape when more than five frets are shown, excluding open strings', () => {
  assert.equal(shouldSuggestLandscape(0, 5), false);
  assert.equal(shouldSuggestLandscape(0, 6), true);
  assert.equal(shouldSuggestLandscape(1, 5), false);
  assert.equal(shouldSuggestLandscape(1, 6), true);
  assert.equal(shouldSuggestLandscape(0, 12), true);
});
