import assert from 'node:assert/strict';
import test from 'node:test';
import { canRequestReview } from '../src/reviewPolicy.ts';

test('first request follows three finished exercises', () => {
  assert.equal(canRequestReview({ attempts: 0, completed: 2, lastVisit: 0 }, 100), false);
  assert.equal(canRequestReview({ attempts: 0, completed: 3, lastVisit: 0 }, 100), true);
});

test('manual visits and automatic requests both start the cooldown', () => {
  const week = 7 * 24 * 60 * 60 * 1000;
  for (const attempts of [0, 1]) {
    const history = { attempts, completed: 10, lastVisit: 100 };
    assert.equal(canRequestReview(history, week + 99), false);
    assert.equal(canRequestReview({ ...history, completed: 9 }, week + 100), false);
    assert.equal(canRequestReview(history, week + 100), true);
  }
  assert.equal(canRequestReview({ attempts: 2, completed: 100, lastVisit: 100 }, week + 100), false);
});
