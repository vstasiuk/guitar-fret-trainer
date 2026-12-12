import type { MetronomeSettings } from './metronome.ts';

type NamedPreset = { id: string; name: string };
export const presetNameMaxLength = 60;

function nameKey(name: string) {
  return name.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
}

function availableName(base: string, names: ReadonlySet<string>) {
  let candidate = base;
  let copy = 2;
  while (names.has(nameKey(candidate))) {
    const suffix = ` (${copy++})`;
    candidate = base.slice(0, presetNameMaxLength - suffix.length).trimEnd() + suffix;
  }
  return candidate;
}

export function suggestedPresetName(settings: MetronomeSettings, presets: readonly NamedPreset[]) {
  return availableName(`${settings.bpm} BPM · ${settings.meter}`, new Set(presets.map(({ name }) => nameKey(name))));
}

export function presetNameTaken(name: string, presets: readonly NamedPreset[], exceptId?: string) {
  const key = nameKey(name);
  return presets.some(preset => preset.id !== exceptId && nameKey(preset.name) === key);
}

export function disambiguatePresetNames<T extends NamedPreset>(presets: readonly T[]): T[] {
  const reserved = new Set(presets.map(({ name }) => nameKey(name)));
  const seen = new Set<string>();
  return presets.map(preset => {
    const key = nameKey(preset.name);
    if (!seen.has(key)) {
      seen.add(key);
      return preset;
    }
    const name = availableName(preset.name, reserved);
    reserved.add(nameKey(name));
    return { ...preset, name };
  });
}
