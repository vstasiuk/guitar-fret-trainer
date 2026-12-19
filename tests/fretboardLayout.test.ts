import assert from 'node:assert/strict';
import test from 'node:test';
import { fretboardLayout, localizedNoteColumns, shouldSuggestLandscape } from '../src/fretboardLayout.ts';

test('landscape fills available width and height with all 13 fret positions', () => {
  const layout = fretboardLayout(720, 280, 13);
  assert.equal(layout.columnWidth, 52);
  assert.equal(layout.rowHeight, 40);
});

test('narrow boards retain usable cells and allow horizontal scroll', () => {
  assert.deepEqual(fretboardLayout(320, 160, 13), { columnWidth: 44, openWidth: 44, rowHeight: 28 });
});

test('suggest landscape when more than five frets are shown, excluding open strings', () => {
  assert.equal(shouldSuggestLandscape(0, 5), false);
  assert.equal(shouldSuggestLandscape(0, 6), true);
  assert.equal(shouldSuggestLandscape(1, 5), false);
  assert.equal(shouldSuggestLandscape(1, 6), true);
  assert.equal(shouldSuggestLandscape(0, 12), true);
});

test('fret cells fill available width rather than leaving a blank edge', () => {
  assert.equal(fretboardLayout(350, 160, 5).columnWidth, 306 / 5);
  assert.equal(fretboardLayout(320, 160, 13).columnWidth, 44);
});

test('the open-string column uses less width when space permits', () => {
  const roomy = fretboardLayout(554, 280, 6, true);
  assert.equal(roomy.columnWidth, 90);
  assert.equal(roomy.openWidth, 60);
  const compact = fretboardLayout(350, 160, 6, true);
  assert.equal(compact.openWidth, 44);
  assert.equal(compact.openWidth + 5 * compact.columnWidth, 306);
  const narrow = fretboardLayout(300, 160, 6, true);
  assert.equal(narrow.openWidth, 44);
  assert.equal(narrow.columnWidth, 44);
  assert.equal(fretboardLayout(350, 160, 1, true).openWidth, 306);
});

test('seven note buttons use a compact row on standard phones and wrap at large text sizes', async () => {
  const { compactNoteRow } = await import('../src/fretboardLayout.ts');
  assert.equal(compactNoteRow(350, 1), true);
  assert.equal(compactNoteRow(280, 1), false);
  assert.equal(compactNoteRow(350, 1.4), false);
});

test('localized chromatic answers fit three columns and adapt to larger text or narrow screens', () => {
  assert.equal(localizedNoteColumns(398, 1, 8), 3);
  assert.equal(localizedNoteColumns(288, 1, 8), 3);
  assert.equal(localizedNoteColumns(288, 1.4, 8), 2);
  assert.equal(localizedNoteColumns(288, 2, 8), 1);
});
