import assert from 'node:assert/strict';
import test from 'node:test';
import { GuitarPluckReader, pitchFromFrequency } from '../src/guitarInput.ts';
import { availablePositions, defaults, makeQuestions, readSettings } from '../src/music.ts';

const frequencyFor = (pitch: number, a4 = 440) => a4 * 2 ** ((pitch - 69) / 12);

test('guitar answers distinguish octaves and cover all frets at each supported calibration', () => {
  for (const a4 of [415, 440, 466]) {
    for (let pitch = 40; pitch <= 76; pitch++) {
      const frequency = frequencyFor(pitch, a4);
      assert.equal(pitchFromFrequency(frequency, a4), pitch);
      assert.equal(pitchFromFrequency(frequency * 2 ** (30 / 1200), a4), pitch);
      assert.equal(pitchFromFrequency(frequency * 2 ** (45 / 1200), a4), undefined);
    }
  }
  assert.equal(pitchFromFrequency(NaN, 440), undefined);
  assert.equal(pitchFromFrequency(0, 440), undefined);
});

test('a sustained note and a stray harmonic cannot submit a second answer', () => {
  const reader = new GuitarPluckReader();
  const e2 = frequencyFor(40);
  const e3 = frequencyFor(52);
  assert.equal(reader.push(e2, 0.05, 440), undefined);
  assert.equal(reader.push(e3, 0.05, 440), undefined);
  assert.equal(reader.push(e2, 0.05, 440), undefined);
  assert.equal(reader.push(e2, 0.05, 440), undefined);
  assert.equal(reader.push(e2, 0.05, 440), 40);
  for (let i = 0; i < 6; i++) assert.equal(reader.push(e2, 0.04, 440), undefined);
  for (let i = 0; i < 6; i++) assert.equal(reader.push(e3, 0.04, 440), undefined);
});

test('muting or picking again rearms the same note', () => {
  const reader = new GuitarPluckReader();
  const e5 = frequencyFor(76);
  const attempt = (level: number) => [0, 1, 2].map(() => reader.push(e5, level, 440));
  assert.deepEqual(attempt(0.05), [undefined, undefined, 76]);
  assert.deepEqual(attempt(0.015), [undefined, undefined, undefined]);
  assert.deepEqual(attempt(0.04), [undefined, undefined, 76]);
  for (let i = 0; i < 3; i++) reader.push(0, 0, 440);
  assert.deepEqual(attempt(0.008), [undefined, undefined, 76]);
});

test('existing practice settings default to touch and guitar preferences persist', () => {
  assert.equal(readSettings(JSON.stringify({ findMode: 'all' })).findInput, 'touch');
  assert.equal(readSettings(JSON.stringify({ ...defaults, findInput: 'guitar' })).findInput, 'guitar');
});

test('guitar auto-advance defaults on and preserves manual confirmation', () => {
  assert.equal(readSettings(null).guitarAutoAdvance, true);
  assert.equal(readSettings('{"findInput":"guitar"}').guitarAutoAdvance, true);
  assert.equal(readSettings('{"guitarAutoAdvance":"false"}').guitarAutoAdvance, true);
  assert.equal(readSettings(JSON.stringify({ ...defaults, guitarAutoAdvance: false })).guitarAutoAdvance, false);
});

test('guitar prompts cycle through distinct pitches while respecting string and fret filters', () => {
  const settings = { ...defaults, findInput: 'guitar' as const, strings: [1, 2] as const, last: 12 };
  const filtered = { ...settings, strings: [...settings.strings] };
  const pitches = new Set(availablePositions(filtered).map(position => position.pitch));
  const questions = makeQuestions(filtered, 'find', pitches.size, () => 0.5);
  assert.deepEqual(new Set(questions.map(position => position.pitch)), pitches);
  assert.ok(questions.every(position => position.string === 1 || position.string === 2));
});
