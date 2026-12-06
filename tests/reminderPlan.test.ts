import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaults, parsePreferences, planReminders } from '../src/reminderPlan.ts';
import { practiceDay } from '../src/practiceHistory.ts';
import { isIosReminderAllowed } from '../src/iosReminderPermission.ts';
import { getReminderStatus } from '../src/reminderStatus.ts';

const now = new Date(2026, 11, 5, 12);

test('default is daily at 19:00, with a bounded 56-day schedule', () => {
  assert.deepEqual(parsePreferences(null), defaults);
  assert.equal(defaults.skipActiveDay, false);
  assert.equal(parsePreferences('{}').skipActiveDay, false);
  assert.equal(parsePreferences('{"skipActiveDay":true}').skipActiveDay, true);
  assert.equal(parsePreferences('{"skipActiveDay":false}').skipActiveDay, false);
  const planned = planReminders(defaults, now, []);
  assert.equal(planned.length, 56);
  assert.deepEqual(planned[0], new Date(2026, 11, 5, 19));
  assert.deepEqual(planReminders({ ...defaults, enabled: false }, now, []), []);
});

test('completed practice skips today but preserves future dates and selected weekdays', () => {
  const planned = planReminders({ ...defaults, days: [6], skipActiveDay: true }, now, [practiceDay(now)]);
  assert.equal(planned.length, 7);
  assert.ok(planned.every(date => date.getDay() === 6));
  assert.deepEqual(planned[0], new Date(2026, 11, 12, 19));
  assert.deepEqual(planReminders(defaults, now, [practiceDay(now)])[0], new Date(2026, 11, 5, 19));
});

test('past times are skipped and local time is preserved across DST', () => {
  assert.deepEqual(planReminders(defaults, new Date(2026, 11, 5, 20), [])[0], new Date(2026, 11, 6, 19));
  const planned = planReminders({ ...defaults, hour: 8, minute: 30 }, new Date(2026, 2, 1), []);
  assert.ok(planned.every(date => date.getHours() === 8 && date.getMinutes() === 30));
});

test('settings restore and validation preserve explicit opt-outs', () => {
  assert.deepEqual(parsePreferences(JSON.stringify({ ...defaults, enabled: false, offered: true })), { ...defaults, enabled: false, offered: true });
  assert.deepEqual(parsePreferences(JSON.stringify({ ...defaults, hour: 8, minute: 30, days: [1, 3, 3, 7], skipActiveDay: false })), { ...defaults, hour: 8, minute: 30, days: [1, 3], skipActiveDay: false });
  assert.equal(parsePreferences('{"days":[]}').enabled, false);
  assert.equal(parsePreferences('{"hour":99}').hour, 19);
  assert.deepEqual(parsePreferences('{'), defaults);
});

test('status distinguishes permission, quiet delivery, errors and actual scheduled notifications', () => {
  const active = { allowed: true, channel: 'normal' as const, scheduledCount: 3 };
  assert.equal(getReminderStatus(true, active, false), 'active');
  assert.equal(getReminderStatus(false, active, true), 'disabled');
  assert.equal(getReminderStatus(true, { ...active, allowed: false }, false), 'permission');
  assert.equal(getReminderStatus(true, { ...active, channel: 'blocked' }, false), 'permission');
  assert.equal(getReminderStatus(true, { ...active, channel: 'quiet' }, false), 'quiet');
  assert.equal(getReminderStatus(true, { ...active, scheduledCount: 0 }, false), 'scheduleError');
  assert.equal(getReminderStatus(true, undefined, false), 'checking');
});

test('iOS authorization is independent of presentation settings', () => {
  assert.deepEqual([0, 1, 2, 3, 4, -1].map(isIosReminderAllowed), [false, false, true, true, true, false]);
});
