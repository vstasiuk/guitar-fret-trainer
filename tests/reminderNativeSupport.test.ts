import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hasReminderNativeModules } from '../src/reminderNativeSupport.ts';

test('old iOS binary without notification pods does not load notifications', () => {
  assert.equal(hasReminderNativeModules('ios', false, () => null), false);
});
test('partially linked native modules are rejected', () => {
  assert.equal(hasReminderNativeModules('ios', false, name => name === 'ExpoNotificationScheduler' ? null : {}), false);
  assert.equal(hasReminderNativeModules('android', false, name => name === 'ExpoNotificationChannelGroupManager' ? null : {}), false);
});
test('complete native builds support notifications', () => {
  assert.equal(hasReminderNativeModules('ios', false, () => ({})), true);
  assert.equal(hasReminderNativeModules('android', false, () => ({})), true);
});
test('Expo Go, web and failing native lookups remain safe', () => {
  const fail = () => { throw new Error('native unavailable'); };
  assert.equal(hasReminderNativeModules('ios', true, fail), false);
  assert.equal(hasReminderNativeModules('web', false, fail), false);
  assert.equal(hasReminderNativeModules('ios', false, fail), false);
});
