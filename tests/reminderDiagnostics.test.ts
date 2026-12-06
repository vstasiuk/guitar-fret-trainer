import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REMINDER_TEST_ID, classifyTestReminderState, isOwnPracticeReminder } from '../src/reminderDiagnostics.ts';
import { REMINDER_PREFIX } from '../src/reminderPlan.ts';

test('recognizes both scheduled and test reminders without depending on payload serialization', () => {
  assert.equal(isOwnPracticeReminder({ identifier: REMINDER_TEST_ID, content: {} }), true);
  assert.equal(isOwnPracticeReminder({ identifier: REMINDER_PREFIX + '123', content: {} }), true);
  assert.equal(isOwnPracticeReminder({ identifier: 'other', content: { data: { practiceReminder: true } } }), true);
  assert.equal(isOwnPracticeReminder({ identifier: 'other', content: {} }), false);
});

test('test diagnostics report native pending and presented identifiers only', () => {
  assert.equal(classifyTestReminderState([REMINDER_TEST_ID], []), 'pending');
  assert.equal(classifyTestReminderState([], [REMINDER_TEST_ID]), 'presented');
  assert.equal(classifyTestReminderState([REMINDER_PREFIX + '123'], ['other']), 'notFound');
  assert.equal(classifyTestReminderState([REMINDER_TEST_ID], [REMINDER_TEST_ID]), 'presented');
});
