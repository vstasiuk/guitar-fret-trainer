import assert from 'node:assert/strict';
import test from 'node:test';
import { practiceDay, practiceStreak } from '../src/practiceHistory.ts';

test('local calendar days stay consecutive across month and year boundaries', () => {
  assert.equal(practiceDay(new Date(2027, 0, 1, 0, 1)) - practiceDay(new Date(2026, 11, 31, 23, 59)), 1);
});

test('streak counts distinct days, allows today to be unfinished, and keeps the record', () => {
  const entries = [3, 1, 2, 3, 5, 6].map(day => ({day, finishedAt: 0, exercise: 'find' as const, correct: 0, total: 10}));
  for (const today of [6, 7]) assert.deepEqual(practiceStreak(entries, today), {current: 2, best: 3});
  assert.deepEqual(practiceStreak(entries, 8), {current: 0, best: 3});
  assert.deepEqual(practiceStreak([], 8), {current: 0, best: 0});
});
