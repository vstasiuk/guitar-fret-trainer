import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reminderRecoveryAction } from '../src/reminderStatus.ts';

test('permission recovery presents a single appropriate action', () => {
  const diagnostics = { allowed: false, channel: 'blocked' as const, scheduledCount: 0, canAskAgain: true };
  assert.equal(reminderRecoveryAction('permission', diagnostics), 'allow');
  assert.equal(reminderRecoveryAction('permission', { ...diagnostics, canAskAgain: false }), 'settings');
  assert.equal(reminderRecoveryAction('permission', { ...diagnostics, allowed: true }), 'settings');
  assert.equal(reminderRecoveryAction('quiet', diagnostics), 'settings');
  assert.equal(reminderRecoveryAction('scheduleError', undefined), 'retry');
  assert.equal(reminderRecoveryAction('active', undefined), undefined);
  assert.equal(reminderRecoveryAction('disabled', undefined), undefined);
});
