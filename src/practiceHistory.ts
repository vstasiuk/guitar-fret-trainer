import type { Exercise } from './music.ts';

export type PracticeEntry = {
  finishedAt: number;
  day: number;
  exercise: Exercise;
  correct: number;
  total: number;
};

// Encode the local calendar date at completion. DST and later travel do not move it.
export function practiceDay(date: Date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}

export function practiceStreak(entries: readonly PracticeEntry[], today: number) {
  const days = [...new Set(entries.map(entry => entry.day))].sort((a, b) => a - b);
  let best = 0;
  let current = 0;
  let previous = -Infinity;
  for (const day of days) {
    current = day === previous + 1 ? current + 1 : 1;
    best = Math.max(best, current);
    previous = day;
  }
  return { best, current: previous === today || previous === today - 1 ? current : 0 };
}

export function practiceWeek(entries: readonly PracticeEntry[], today: number) {
  const completed = new Set(entries.map(entry => entry.day));
  const weekday = new Date(today * 86400000).getUTCDay();
  const monday = today - (weekday + 6) % 7;
  return Array.from({ length: 7 }, (_, index) => {
    const day = monday + index;
    return { day, completed: completed.has(day), today: day === today, future: day > today };
  });
}
