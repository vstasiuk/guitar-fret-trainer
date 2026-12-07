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

test('weekly streak display starts Monday, marks completed dates and distinguishes today and future', async () => {
  const { practiceWeek } = await import('../src/practiceHistory.ts');
  const today = practiceDay(new Date(2026, 11, 9)); // Wednesday
  const entries = [today - 2, today - 2, today - 1].map(day => ({ day, finishedAt: 0, exercise: 'name' as const, correct: 1, total: 1 }));
  const week = practiceWeek(entries, today);
  assert.equal(week.length, 7);
  assert.equal(week[0].day, today - 2);
  assert.deepEqual(week.map(day => day.completed), [true, true, false, false, false, false, false]);
  assert.equal(week[2].today, true);
  assert.equal(week[3].future, true);
});
