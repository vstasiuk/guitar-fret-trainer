import assert from 'node:assert/strict';
import test from 'node:test';
import { compactFretboard, compactFretboardMinHeight, fretboardLayout, noteAnswerGrid, shouldSuggestLandscape } from '../src/fretboardLayout.ts';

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

test('landscape answer grids fit all seven or twelve notes without horizontal scrolling', () => {
  assert.deepEqual(noteAnswerGrid(700, 7, true, 68, 4), { columns: 7, cardWidth: 96 });
  assert.deepEqual(noteAnswerGrid(600, 12, true, 88, 4), { columns: 6, cardWidth: 96 });
  assert.deepEqual(noteAnswerGrid(480, 12, true, 88, 4), { columns: 4, cardWidth: 117 });
});

test('portrait keeps a four-plus-three grid and adapts to wider note names', () => {
  assert.deepEqual(noteAnswerGrid(358, 7, false, 68, 8), { columns: 4, cardWidth: 83 });
  assert.deepEqual(noteAnswerGrid(288, 12, false, 88, 8), { columns: 3, cardWidth: 90 });
  assert.deepEqual(noteAnswerGrid(288, 12, false, 124, 8), { columns: 2, cardWidth: 140 });
});

test('the compact landscape fretboard fits six rows and their labels in its reserved height', () => {
  const { header, footer, minRowHeight } = compactFretboard;
  assert.equal(fretboardLayout(600, compactFretboardMinHeight, 6, true, true).rowHeight, minRowHeight);
  assert.equal(fretboardLayout(600, 190, 6, true, true).rowHeight * 6 + header + footer, 188);
});
