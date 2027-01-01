import { test } from 'node:test';
import assert from 'node:assert/strict';
import { beatSound, beatsInBar, nativeMetronomeSettings, withBeatSound, exerciseSettings, initialMetronome, normalizeMetronome, rhythmExerciseSettings, rhythmPresets, tappedTempo, tempo } from '../src/metronome.ts';

test('tempo range and defaults', () => {
  assert.equal(tempo(9), 10);
  assert.equal(tempo(10), 10);
  assert.equal(tempo(500), 500);
  assert.equal(tempo(501), 500);
  assert.equal(tempo(NaN), 60);
  assert.deepEqual(normalizeMetronome(null), initialMetronome);
  assert.deepEqual(normalizeMetronome({bpm: 80, meter:'6/8', subdivision:2, accent:false}), {bpm:80,meter:'6/8',subdivision:3,accent:false});
});
test('compound meter has two dotted-quarter beats', () => {
  assert.equal(beatsInBar('6/8'), 2);
  assert.equal(beatsInBar('2/4'), 2);
  assert.equal(beatsInBar('3/4'), 3);
  assert.equal(beatsInBar('4/4'), 4);
});
test('tap tempo averages recent valid intervals', () => {
  assert.equal(tappedTempo([0,1000,2000,3000]),60);
  assert.equal(tappedTempo([0,500,1000]),120);
  assert.equal(tappedTempo([0,120,240]),500);
  assert.equal(tappedTempo([0,119]),null);
  assert.equal(tappedTempo([0,6000,12000]),10);
  assert.equal(tappedTempo([0,6001]),null);
  assert.equal(tappedTempo([0]),null);
});
test('exercise patterns match four beats and subdivision', () => {
  for (const p of rhythmPresets) assert.equal(p.pattern.length,4*p.subdivision);
  assert.deepEqual(rhythmPresets[2].nextPattern,['Em','—','—','—']);
});

test('exercise tempo can change without losing the rhythm or accent', () => {
  const base = normalizeMetronome({bpm:100,meter:'6/8',subdivision:3,accent:false});
  for (const [index, preset] of rhythmPresets.entries()) {
    const applied = exerciseSettings(base,index);
    assert.deepEqual(applied,{bpm:preset.bpm,meter:'4/4',subdivision:preset.subdivision,accent:false});
    assert.deepEqual(exerciseSettings(applied,index,85),{...applied,bpm:85});
    assert.equal(exerciseSettings(applied,index,9).bpm,10);
    assert.equal(exerciseSettings(applied,index,501).bpm,500);
  }
});

test('custom clicks survive preset normalization and preserve legacy accents', () => {
  const legacy = normalizeMetronome({ ...initialMetronome, accent: false });
  const custom = withBeatSound(withBeatSound(legacy, 1, 'strong'), 3, 'mute');
  const restored = normalizeMetronome(JSON.parse(JSON.stringify({ ...custom, subdivision: 4, subdivisionMask: 4 })));
  assert.equal(beatSound(legacy, 0), 'normal');
  assert.deepEqual(nativeMetronomeSettings(restored).sounds, [1, 2, 1, 3]);
  assert.equal(nativeMetronomeSettings(restored).subdivisionMask, 4);
});

test('odd meters preserve custom clicks through settings, presets, and native playback', () => {
  for (const [meter, count] of [['5/8', 5], ['5/4', 5], ['7/8', 7], ['7/4', 7]] as const) {
    const legacy = normalizeMetronome({ ...initialMetronome, meter, beatSounds: ['strong', 'soft', 'normal', 'normal'] });
    assert.equal(legacy.meter, meter);
    assert.equal(beatsInBar(meter), count);
    const custom = withBeatSound(legacy, count - 1, 'mute');
    const restored = normalizeMetronome(JSON.parse(JSON.stringify(custom)));
    assert.deepEqual(nativeMetronomeSettings(restored).sounds,
      [2, 0, ...Array(count - 3).fill(1), 3]);
    const inFour = normalizeMetronome({ ...restored, meter: '4/4' });
    assert.deepEqual(nativeMetronomeSettings(inFour).sounds, [2, 0, 1, 1]);
    assert.equal(beatSound(normalizeMetronome({ ...inFour, meter }), count - 1), 'mute');
  }
});

test('six- and eight-stroke drills keep their count and reach the native metronome', () => {
  for (const [id, strokes, divisions] of [['strum-six', 6, 2], ['strum-eight', 8, 4]] as const) {
    const index = rhythmPresets.findIndex(preset => preset.id === id);
    assert.equal(rhythmPresets[index].pattern.filter(stroke => stroke !== '—').length, strokes);
    const native = nativeMetronomeSettings(exerciseSettings(initialMetronome, index), index);
    assert.equal(native.divisions, divisions);
    assert.equal(native.exercise, index);
  }
});

test('eight-stroke variants preserve independent patterns and video chapters', () => {
  const variants = rhythmPresets.filter(item => 'variant' in item);
  assert.deepEqual(variants.map(item => item.variant), [1, 2, 3, 4]);
  assert.equal(new Set(variants.map(item => item.pattern.join(''))).size, 4);
  assert.deepEqual(variants.map(item => new URL(item.tutorialUrl).searchParams.get('t')),
    ['125s', '192s', '259s', '327s']);
  for (const variant of variants) {
    assert.equal(variant.pattern.length, 16);
    assert.ok(variant.pattern.every((stroke, step) => stroke === '—' || stroke === (step % 2 ? '↑' : '↓')));
  }
});

test('exercise tempo changes keep the standard click sounds and selected subdivision', () => {
  for (const [index, preset] of rhythmPresets.entries()) {
    const initial = nativeMetronomeSettings(rhythmExerciseSettings(index), index);
    const adjusted = nativeMetronomeSettings(rhythmExerciseSettings(index, preset.bpm + 5), index);
    assert.equal(initial.bpm, preset.bpm);
    assert.equal(initial.divisions, preset.subdivision);
    assert.equal(initial.meter, '4/4');
    assert.deepEqual(initial.sounds, [2, 1, 1, 1]);
    assert.equal(initial.subdivisionMask, 0b1110);
    assert.deepEqual(adjusted, { ...initial, bpm: preset.bpm + 5 });
  }
});
