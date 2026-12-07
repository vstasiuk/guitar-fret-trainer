import assert from 'node:assert/strict';
import test from 'node:test';
import { reminderDayLayout } from '../src/reminderDayLayout.ts';

test('normal width keeps all seven days in one row', () => {
  assert.deepEqual(reminderDayLayout(304, 1), { rows: [[1, 2, 3, 4, 5, 6, 0]], dayWidth: 40 });
});
test('narrow width moves the entire weekend to the second row', () => {
  assert.deepEqual(reminderDayLayout(303, 1), { rows: [[1, 2, 3, 4, 5], [6, 0]], dayWidth: 57 });
});
test('large font size preserves readable day labels and keeps weekends together', () => {
  assert.deepEqual(reminderDayLayout(320, 1.5), { rows: [[1, 2, 3, 4, 5], [6, 0]], dayWidth: 60 });
});
