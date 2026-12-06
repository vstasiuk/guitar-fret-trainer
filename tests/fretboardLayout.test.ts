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

test('portrait fret cells fill available width rather than leaving a blank edge', async () => {
  const { fretColumnWidth } = await import('../src/fretboardLayout.ts');
  assert.equal(fretColumnWidth(350, 5), 306 / 5);
  assert.equal(fretColumnWidth(320, 13), 44);
});

test('seven note buttons use a compact row on standard phones and wrap at large text sizes', async () => {
  const { compactNoteRow } = await import('../src/fretboardLayout.ts');
  assert.equal(compactNoteRow(350, 1), true);
  assert.equal(compactNoteRow(280, 1), false);
  assert.equal(compactNoteRow(350, 1.4), false);
});
