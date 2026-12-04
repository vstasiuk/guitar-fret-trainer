import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tuning, tuningReading, centsFrom } from '../src/tuner.ts';

test('standard tuning distinguishes both E strings', () => {
  for (const string of tuning) {
    const reading = tuningReading(string.frequency);
    assert.equal(reading?.target.number, string.number);
    assert.equal(reading?.tuned, true);
  }
});
test('signed cents and manual mode', () => {
  assert.ok(Math.abs(centsFrom(110 * 2 ** (10 / 1200), 110) - 10) < 0.00001);
  assert.equal(tuningReading(110, 6)?.target.number, 6);
  assert.equal(tuningReading(110, 6)?.tuned, false);
  assert.equal(tuningReading(0), null);
  assert.equal(tuningReading(NaN), null);
});
