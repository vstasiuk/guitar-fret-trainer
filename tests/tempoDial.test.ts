import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tempo } from '../src/metronome.ts';
import { isTempoDialTouch, tempoAfterRotation, tempoDialAngle, tempoDialDelta, tempoDialDetent } from '../src/tempoDialMath.ts';

const size = 176;
const center = size / 2;

test('only touches on the ring claim the scroll gesture', () => {
  assert.ok(isTempoDialTouch(center, 3, size));
  assert.ok(isTempoDialTouch(size - 3, center, size));
  assert.equal(isTempoDialTouch(center, center, size), false);
  assert.equal(isTempoDialTouch(0, 0, size), false);
});

test('dial geometry follows clockwise movement and ignores the center', () => {
  const top = tempoDialAngle(center, 10, size)!;
  const right = tempoDialAngle(size - 10, center, size)!;
  assert.equal(top, 0);
  assert.equal(right, Math.PI / 2);
  assert.equal(tempoDialAngle(center, center, size), undefined);
  assert.ok(tempoAfterRotation(120, top, right, 500) > 120);
  assert.ok(tempoAfterRotation(120, right, top, 500) < 120);
});

test('crossing the angular seam makes a small change in the correct direction', () => {
  const before = Math.PI - 0.02;
  const after = -Math.PI + 0.02;
  const clockwise = tempoAfterRotation(120, before, after, 30);
  const counterclockwise = tempoAfterRotation(120, after, before, 30);
  assert.ok(clockwise > 120 && clockwise < 121);
  assert.ok(counterclockwise > 119 && counterclockwise < 120);
  assert.equal(tempoAfterRotation(120, before, before, 30), 120);
});

test('the same rotation changes tempo more when turned faster', () => {
  const slow = tempoAfterRotation(100, 0, Math.PI / 4, 700);
  const fast = tempoAfterRotation(100, 0, Math.PI / 4, 80);
  assert.ok(fast > slow);
  assert.ok(slow > 100);

  const oneEvent = tempoAfterRotation(100, 0, 0.08, 16);
  const twoEvents = tempoAfterRotation(tempoAfterRotation(100, 0, 0.04, 8), 0.04, 0.08, 8);
  assert.ok(Math.abs(oneEvent - twoEvents) < 0.001);
});

test('the dial discards overshoot so a reversal moves away from either limit', () => {
  const upper = tempoAfterRotation(499, 0, Math.PI / 2, 200);
  const lower = tempoAfterRotation(11, 0, -Math.PI / 2, 200);
  assert.equal(upper, 500);
  assert.equal(lower, 10);
  assert.ok(tempoAfterRotation(upper, 0, -0.1, 25) < 500);
  assert.ok(tempoAfterRotation(lower, 0, 0.1, 25) > 10);
});

test('one continuous drag can go through several turns and travel across the whole tempo range', () => {
  const increments = 48;
  for (const direction of [1, -1]) {
    let bpm = direction > 0 ? 10 : 500;
    let previous = 0;
    const firstTurnLimit = direction > 0 ? 500 : 10;
    for (let step = 1; step <= 3 * increments; step++) {
      const angle = direction * step / increments * 2 * Math.PI;
      const point = tempoDialAngle(center + 77 * Math.sin(angle), center - 77 * Math.cos(angle), size)!;
      const next = tempoAfterRotation(bpm, previous, point, 12);
      assert.ok(direction * (next - bpm) >= 0);
      if (step === increments) assert.notEqual(next, firstTurnLimit);
      bpm = next;
      previous = point;
    }
    assert.equal(bpm, firstTurnLimit);
  }
});

test('slow rotation reaches each BPM in order and never skips a number after a delayed sample', () => {
  let bpm = 120;
  let angle = 0;
  const visited = [];
  for (let sample = 0; sample < 36; sample++) {
    const nextAngle = angle + Math.PI / 12;
    const next = tempoAfterRotation(bpm, angle, tempoDialAngle(
      center + 77 * Math.sin(nextAngle), center - 77 * Math.cos(nextAngle), size,
    )!, 140);
    if (tempo(next) !== tempo(bpm)) visited.push(tempo(next));
    angle = Math.atan2(Math.sin(nextAngle), Math.cos(nextAngle));
    bpm = next;
  }
  assert.deepEqual(visited, Array.from({ length: 36 }, (_, index) => 121 + index));
  assert.equal(tempo(tempoAfterRotation(120, 0, -Math.PI / 2, 800)), 119);
});

test('the physical ring passes its angular detent even when BPM is at the maximum', () => {
  const start = Math.PI - 0.08;
  const end = -Math.PI + 0.08;
  const rotation = tempoDialDelta(start, end);
  assert.ok(Math.abs(rotation - 0.16) < 0.001);
  assert.equal(tempoDialDetent(rotation), 1);
  assert.equal(tempoDialDetent(-rotation), -1);
  assert.equal(tempoAfterRotation(500, start, end, 120), 500);
});
