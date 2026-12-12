import assert from 'node:assert/strict';
import test from 'node:test';
import { initialMetronome } from '../src/metronome.ts';
import { disambiguatePresetNames, presetNameTaken, suggestedPresetName } from '../src/metronomePresetNames.ts';

test('the suggested preset name uses tempo and meter and skips taken names', () => {
  const settings = { ...initialMetronome, bpm: 75, meter: '3/4' as const };
  assert.equal(suggestedPresetName(settings, []), '75 BPM · 3/4');
  assert.equal(suggestedPresetName(settings, [
    { id: 'a', name: ' 75 bpm · 3/4 ' }, { id: 'b', name: '75 BPM · 3/4 (2)' },
  ]), '75 BPM · 3/4 (3)');
});

test('duplicate checks ignore case, spacing and Unicode composition and allow the current preset name', () => {
  const presets = [{ id: 'a', name: 'Étude lente' }, { id: 'b', name: 'Swing' }];
  assert.equal(presetNameTaken('  E\u0301TUDE  lente ', presets), true);
  assert.equal(presetNameTaken('  E\u0301TUDE  lente ', presets, 'a'), false);
  assert.equal(presetNameTaken('swing', presets, 'a'), true);
});

test('existing duplicate names are separated without taking an existing numbered name or dropping a preset', () => {
  const presets = [{ id: 'a', name: 'Rock' }, { id: 'b', name: 'Rock' }, { id: 'c', name: 'Rock (2)' }];
  assert.deepEqual(disambiguatePresetNames(presets), [presets[0], { ...presets[1], name: 'Rock (3)' }, presets[2]]);
  assert.equal(presets[1].name, 'Rock');
});
