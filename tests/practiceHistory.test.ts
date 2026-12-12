import assert from 'node:assert/strict';
import test from 'node:test';
import { fretboardKnowledge, practiceDay, practiceResult, practiceStreak, weakPractice } from '../src/practiceHistory.ts';
import { availablePositions, defaults, positionAt, positionKey } from '../src/music.ts';
import { createSession } from '../src/practiceSession.ts';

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

test('weak practice ranks mistakes before slow correct answers and updates after a fast clean retry', () => {
  const missed = positionAt(2, 3);
  const slow = positionAt(1, 3);
  const fast = positionAt(1, 5);
  const entry = practiceResult({ ...createSession('name', [slow, missed, fast], false), answers: [
    { correct: true, elapsedMs: 5800 }, { correct: false, mistakes: 2, elapsedMs: 2200 }, { correct: true, elapsedMs: 1500 },
  ] }, 'letters', new Date(10000));
  const { details, ...oldEntry } = entry;
  assert.equal(details?.answers[1].mistakes, 2);
  assert.equal(weakPractice([oldEntry], defaults), undefined);
  assert.deepEqual(weakPractice([entry], defaults)?.questions, [missed, slow]);
  const retry = practiceResult({ ...createSession('name', [missed, slow], false), answers: [
    { correct: true, elapsedMs: 1800 }, { correct: true, elapsedMs: 2000 },
  ] }, 'letters', new Date(20000));
  assert.deepEqual(weakPractice([retry, entry], defaults)?.questions, [missed]);
  assert.equal(weakPractice([entry], { ...defaults, first: 4 }), undefined);
});

test('weak practice uses pitch for guitar answers, retains the input method and limits the set to ten', () => {
  const openA = positionAt(5, 0);
  const entry = practiceResult({ ...createSession('find', [openA], true), answers: [
    { correct: true, guitar: true, elapsedMs: 9000 },
  ] }, 'letters', new Date(10000));
  assert.deepEqual(weakPractice([entry], { ...defaults, strings: [6], noteDisplay: 'staff' }), {
    exercise: 'find', guitar: true, questions: [positionAt(6, 5)],
  });
  const questions = availablePositions(defaults);
  const names = practiceResult({ ...createSession('name', questions, false), answers: questions.map(() => ({ correct: false })) },
    'letters', new Date(20000));
  assert.equal(weakPractice([entry, names], defaults)?.questions.length, 10);
});

test('fretboard knowledge uses exact positions, records retries, and averages clean response times', () => {
  const openE = positionAt(1, 0);
  const higherE = positionAt(1, 12);
  const unrelated = positionAt(2, 5);
  const names = practiceResult({ ...createSession('name', [higherE, higherE], false), answers: [
    { correct: true, elapsedMs: 6500 }, { correct: false, mistakes: 2, elapsedMs: 12000 },
  ] }, 'letters', new Date(10000));
  const touch = practiceResult({ ...createSession('find', [openE], false), answers: [
    { correct: true, selected: higherE, elapsedMs: 1500 },
  ] }, 'letters', new Date(20000));
  const ambiguous = practiceResult({ ...createSession('find', [unrelated], true), answers: [
    { correct: true, guitar: true, elapsedMs: 1000 },
  ] }, 'letters', new Date(30000));
  const knowledge = fretboardKnowledge([ambiguous, touch, names]);
  assert.deepEqual([...knowledge], [[positionKey(higherE), { status: 'review', correct: 3, incorrect: 2, averageMs: 4000 }]]);
  const marked = fretboardKnowledge([ambiguous, touch, names], [positionKey(higherE), positionKey(openE)]);
  assert.deepEqual(marked.get(positionKey(higherE)), { status: 'known', correct: 3, incorrect: 2, averageMs: 4000 });
  assert.deepEqual(marked.get(positionKey(openE)), { status: 'known', correct: 0, incorrect: 0 });
  const clean = practiceResult({ ...createSession('name', [higherE], false), answers: [{ correct: true, elapsedMs: 2000 }] },
    'letters', new Date(40000));
  assert.equal(fretboardKnowledge([clean, ambiguous, touch, names]).get(positionKey(higherE))?.status, 'known');
});
