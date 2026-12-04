import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tuning, tuningReading, centsFrom, PitchStabilizer } from '../src/tuner.ts';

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

test('pitch stabilizer rejects isolated harmonic jumps and follows a confirmed new string', () => {
  const filter = new PitchStabilizer();
  assert.equal(filter.push(82.4), 0);
  assert.equal(filter.push(82.5), 0);
  assert.equal(filter.push(82.4), 82.4);
  assert.equal(filter.push(164.8), 82.4);
  assert.equal(filter.push(82.4), 82.4);
  assert.equal(filter.push(110), 82.4);
  assert.equal(filter.push(110.1), 82.4);
  assert.equal(filter.push(110), 110);
  assert.equal(filter.push(0), 110);
  assert.equal(filter.push(0), 110);
  assert.equal(filter.push(0), 0);
});

test('green tuning zone accepts deviations up to five cents', () => {
  const target = tuning.find(string => string.number === 5)!;
  for (const cents of [-4.9, -3.5, 0, 3.5, 4.9]) {
    assert.equal(tuningReading(target.frequency * 2 ** (cents / 1200), target.number)?.tuned, true);
  }
  for (const cents of [-5.1, 5.1]) {
    assert.equal(tuningReading(target.frequency * 2 ** (cents / 1200), target.number)?.tuned, false);
  }
});
