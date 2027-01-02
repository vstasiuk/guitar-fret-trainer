import assert from 'node:assert/strict';
import test from 'node:test';
import { practiceSettingsForAccess, starterSteps } from '../src/fullAccessContent.ts';
import { learningSteps } from '../src/learningPath.ts';
import { availablePositions, defaults } from '../src/music.ts';

test('the first five path steps remain available to free players', () => {
  assert.deepEqual([...starterSteps], learningSteps.slice(0, 5));
});

test('free practice falls back to a playable range for saved premium settings', () => {
  const saved = { ...defaults, mode: 'advanced' as const, first: 8, last: 12 };
  const effective = practiceSettingsForAccess(saved, false);
  assert.deepEqual([effective.mode, effective.first, effective.last], ['basic', 0, 5]);
  assert.ok(availablePositions(effective).length > 0);
  assert.deepEqual([saved.mode, saved.first, saved.last], ['advanced', 8, 12]);
  assert.equal(practiceSettingsForAccess(saved, true), saved);
});
