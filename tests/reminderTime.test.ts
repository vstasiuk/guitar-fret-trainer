import { test } from 'node:test';
import assert from 'node:assert/strict';
import { editReminderTime, parseReminderTime } from '../src/reminderTime.ts';

test('inserts separator automatically and accepts valid time prefixes', () => {
  assert.equal(editReminderTime('', '1'), '1');
  assert.equal(editReminderTime('1', '19'), '19:');
  assert.equal(editReminderTime('19:', '19:4'), '19:4');
  assert.equal(editReminderTime('19:4', '19:45'), '19:45');
  assert.equal(editReminderTime('', '0000'), '00:00');
  assert.equal(editReminderTime('', '2359'), '23:59');
  assert.equal(editReminderTime('', '08:30'), '08:30');
});
test('rejects invalid hours, minutes, characters and excessive digits', () => {
  for (const input of ['3', '24', '29', '99', '19:6', '19:60', '12:99', '12345', 'ab', '12::34', '12:3x', '1:30', ':1234']) {
    assert.equal(editReminderTime('', input), '', input);
  }
  assert.equal(editReminderTime('2', '24'), '2');
  assert.equal(editReminderTime('23:', '23:6'), '23:');
  assert.equal(editReminderTime('23:59', '23:599'), '23:59');
});
test('supports deleting the minute, separator and hours, and replacing the whole value', () => {
  assert.equal(editReminderTime('12:34', '12:3'), '12:3');
  assert.equal(editReminderTime('12:3', '12:'), '12:');
  assert.equal(editReminderTime('12:', '12'), '1');
  assert.equal(editReminderTime('1', ''), '');
  assert.equal(editReminderTime('12:34', '08'), '08:');
});
test('only complete valid times are saveable', () => {
  assert.deepEqual(parseReminderTime('00:00'), { hour: 0, minute: 0 });
  assert.deepEqual(parseReminderTime('23:59'), { hour: 23, minute: 59 });
  for (const input of ['', '1', '12:', '12:3', '1:30', '24:00', '12:60']) {
    assert.equal(parseReminderTime(input), undefined);
  }
});
