import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tuning, tuningReading, tuningStatus, centsFrom, PitchStabilizer, TuningProgress } from '../src/tuner.ts';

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

test('the tuner indicator follows stable low, in-tune and high readings, then clears on silence', () => {
  const target = tuning.find(string => string.number === 5)!;
  const filter = new PitchStabilizer();
  const push = (cents: number) => tuningStatus(tuningReading(
    filter.push(target.frequency * 2 ** (cents / 1200)),
    target.number,
  ));
  assert.equal(push(-9), 'waiting');
  assert.equal(push(-9), 'waiting');
  assert.equal(push(-9), 'low');
  push(0);
  push(0);
  assert.equal(push(0), 'tuned');
  push(9);
  push(9);
  assert.equal(push(9), 'high');
  const silence = () => tuningStatus(tuningReading(filter.push(0), target.number));
  assert.equal(silence(), 'high');
  assert.equal(silence(), 'high');
  assert.equal(silence(), 'waiting');
});

test('tuning progress confirms stable live pitch only and preserves completed strings', () => {
  const progress = new TuningProgress();
  const e = tuning.find(s => s.number === 6)!.frequency;
  const a = tuning.find(s => s.number === 5)!.frequency;
  for (let t = 0; t < 650; t += 50) assert.equal(progress.push(e, e, undefined, t), undefined);
  assert.deepEqual(progress.push(e, e, undefined, 650), [6]);
  assert.equal(progress.push(0, e, undefined, 700), undefined);
  for (let t = 800; t < 1450; t += 50) assert.equal(progress.push(a, a, 5, t), undefined);
  assert.deepEqual(progress.push(a, a, 5, 1450), [6, 5]);
  progress.reset();
  for (let t = 1500; t < 2150; t += 50) assert.equal(progress.push(e, e, 6, t), undefined);
  assert.deepEqual(progress.push(e, e, 6, 2150), [6]);
});

test('silence, pitch changes, mismatched strings and frame gaps interrupt confirmation', () => {
  const progress = new TuningProgress();
  const e = tuning.find(s => s.number === 6)!.frequency;
  const a = tuning.find(s => s.number === 5)!.frequency;
  for (let t = 0; t < 600; t += 50) progress.push(e, e, undefined, t);
  assert.equal(progress.push(0, e, undefined, 600), undefined);
  assert.equal(progress.push(e, e, undefined, 650), undefined);
  assert.equal(progress.push(e, e, undefined, 1400), undefined);
  assert.equal(progress.push(a, e, undefined, 1450), undefined);
  assert.equal(progress.push(e, e, 5, 1500), undefined);
  for (let t = 1550; t < 2150; t += 50) progress.push(e, e, 6, t);
  progress.resetCandidate();
  assert.equal(progress.push(e, e, 6, 2200), undefined);
});

test('calibrating A4 scales every string and applies to auto and manual readings', async () => {
  const { tuningFor, normalizeA4 } = await import('../src/tuner.ts');
  assert.equal(normalizeA4(undefined), 440);
  assert.equal(normalizeA4(NaN), 440);
  assert.equal(normalizeA4(400), 415);
  assert.equal(normalizeA4(500), 466);
  assert.equal(normalizeA4(432.4), 432);
  for (const a4 of [415, 432, 440, 466]) {
    for (const string of tuningFor(a4)) {
      assert.ok(Math.abs(string.frequency - tuning.find(s => s.number === string.number)!.frequency * a4 / 440) < 1e-8);
      assert.equal(tuningReading(string.frequency, undefined, a4)?.target.number, string.number);
      assert.equal(tuningReading(string.frequency, string.number, a4)?.tuned, true);
    }
  }
  const progress = new TuningProgress();
  const e = tuningFor(432)[0].frequency;
  for (let t = 0; t < 650; t += 50) assert.equal(progress.push(e, e, 6, t, 432), undefined);
  assert.deepEqual(progress.push(e, e, 6, 650, 432), [6]);
  progress.reset();
  assert.equal(progress.push(e, e, 6, 700, 440), undefined);
});
