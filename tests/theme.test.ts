import assert from 'node:assert/strict';
import test from 'node:test';
import { darkPalette, lightPalette, readThemePreference, resolveTheme } from '../src/design.ts';

const luminance = (hex: string) => {
  const channels = hex.slice(1).match(/../g)!.map(channel => parseInt(channel, 16) / 255)
    .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
};

function contrast(first: string, second: string) {
  const colors = [luminance(first), luminance(second)];
  return (Math.max(...colors) + 0.05) / (Math.min(...colors) + 0.05);
}

test('saved theme choices override the OS and older installs follow the OS', () => {
  assert.equal(readThemePreference(null), 'system');
  assert.equal(readThemePreference('invalid'), 'system');
  assert.equal(resolveTheme(readThemePreference('dark'), 'light'), 'dark');
  assert.equal(resolveTheme(readThemePreference('light'), 'dark'), 'light');
  assert.equal(resolveTheme('system', 'dark'), 'dark');
  assert.equal(resolveTheme('system', 'light'), 'light');
  assert.equal(resolveTheme('system', null), 'light');
});

test('theme labels, chords, tuner and metronome text keep contrast on their surfaces', () => {
  for (const palette of [lightPalette, darkPalette]) {
    const pairs = [
      [palette.ink, palette.background],
      [palette.ink, palette.surface],
      [palette.ink, palette.tint],
      [palette.secondary, palette.surface],
      [palette.secondary, palette.tint],
      [palette.accent, palette.surface],
      [palette.accent, palette.tint],
      [palette.onAccent, palette.accent],
      [palette.onError, palette.error],
      [palette.success, palette.surface],
      [palette.warning, palette.surface],
      [palette.warning, palette.warningSurface],
      [palette.onBrand, palette.brand],
    ];
    for (const [text, background] of pairs) {
      assert.ok(contrast(text, background) >= 4.5, text + ' on ' + background);
    }
    assert.ok(contrast(palette.success, palette.tint) >= 3);
    assert.ok(contrast(palette.switchThumb, palette.switchTrack) >= 3);
  }
});
