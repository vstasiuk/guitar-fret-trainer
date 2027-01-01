export const meters = ['2/4', '3/4', '4/4', '6/8', '5/8', '5/4', '7/8', '7/4'] as const;
export type Meter = typeof meters[number];
export type Subdivision = 1 | 2 | 3 | 4;
export const beatSounds = ['soft', 'normal', 'strong', 'mute'] as const;
export type BeatSound = typeof beatSounds[number];
export const allSubdivisionClicks = 0b1110;
export type MetronomeSettings = {
  bpm: number;
  meter: Meter;
  subdivision: Subdivision;
  accent: boolean;
  beatSounds?: BeatSound[];
  subdivisionMask?: number;
};
export const initialMetronome: MetronomeSettings = { bpm: 60, meter: '4/4', subdivision: 1, accent: true };
export const minTempo = 10;
export const maxTempo = 500;
const millisecondsPerMinute = 60_000;
export const minTapInterval = millisecondsPerMinute / maxTempo;
export const maxTapInterval = millisecondsPerMinute / minTempo;

export const tempo = (value: number) => Number.isFinite(value)
  ? Math.max(minTempo, Math.min(maxTempo, Math.round(value)))
  : initialMetronome.bpm;
export const beatsInBar = (meter: Meter) => meter === '6/8' ? 2 : Number(meter[0]);
export function beatSound(settings: MetronomeSettings, beat: number): BeatSound {
  return settings.beatSounds?.[beat] ?? (beat === 0 && settings.accent ? 'strong' : 'normal');
}

export function withBeatSound(settings: MetronomeSettings, beat: number, sound: BeatSound): MetronomeSettings {
  const count = Math.max(4, beatsInBar(settings.meter), settings.beatSounds?.length ?? 0);
  const sounds = Array.from({ length: count }, (_, index) => index === beat ? sound : beatSound(settings, index));
  return { ...settings, accent: sounds[0] === 'strong', beatSounds: sounds };
}

export function normalizeMetronome(value: unknown): MetronomeSettings {
  const v = (value && typeof value === 'object' ? value : {}) as Partial<MetronomeSettings>;
  const meter = meters.includes(v.meter as Meter) ? v.meter! : '4/4';
  const subdivision = [1,2,3,4].includes(v.subdivision ?? 0) ? v.subdivision! : 1;
  const settings: MetronomeSettings = {
    bpm: tempo(v.bpm ?? 60), meter, subdivision: meter === '6/8' && subdivision !== 1 ? 3 : subdivision,
    accent: typeof v.accent === 'boolean' ? v.accent : true,
  };
  if (Array.isArray(v.beatSounds)) {
    const sounds = v.beatSounds;
    const count = Math.max(4, beatsInBar(meter), Math.min(sounds.length, 7));
    settings.beatSounds = Array.from({ length: count }, (_, index) =>
      beatSounds.includes(sounds[index]) ? sounds[index] : beatSound(settings, index));
    settings.accent = settings.beatSounds[0] === 'strong';
  }
  if (typeof v.subdivisionMask === 'number' && Number.isInteger(v.subdivisionMask)
    && v.subdivisionMask >= 0 && v.subdivisionMask <= allSubdivisionClicks) {
    settings.subdivisionMask = v.subdivisionMask & allSubdivisionClicks;
  }
  return settings;
}
export function tappedTempo(taps: number[]): number | null {
  if (taps.length < 2) return null;
  const intervals = taps.slice(1).map((v,i) => v-taps[i]);
  if (intervals.some(n => n < minTapInterval || n > maxTapInterval)) return null;
  return tempo(millisecondsPerMinute / (intervals.reduce((a,b)=>a+b,0)/intervals.length));
}
export const rhythmPresets = [
  { id: 'single', bpm: 60, subdivision: 1, pattern: ['↓','↓','↓','↓'] },
  { id: 'alternate', bpm: 60, subdivision: 2, pattern: ['↓','↑','↓','↑','↓','↑','↓','↑'] },
  { id: 'chords', bpm: 50, subdivision: 1, pattern: ['Am','—','—','—'], nextPattern: ['Em','—','—','—'] },
  { id: 'strum-down', bpm: 60, subdivision: 1, strumming: true,
    tutorialUrl: 'https://www.youtube.com/watch?v=wHZ3RQbAYWw&t=0s', pattern: ['↓','↓','↓','↓'] },
  { id: 'strum-four', bpm: 60, subdivision: 1, strumming: true,
    tutorialUrl: 'https://www.youtube.com/watch?v=wHZ3RQbAYWw&t=39s', pattern: ['↓','↓','↓','↑'] },
  { id: 'strum-six', bpm: 70, subdivision: 2, strumming: true,
    tutorialUrl: 'https://www.youtube.com/watch?v=wHZ3RQbAYWw&t=83s',
    pattern: ['↓','—','↓','↑','—','↑','↓','↑'] },
  { id: 'strum-eight', bpm: 60, subdivision: 4, strumming: true, variant: 1,
    tutorialUrl: 'https://www.youtube.com/watch?v=wHZ3RQbAYWw&t=125s', pattern: [
    '↓','—','—','—', '↓','—','—','↑', '—','↑','—','↑', '↓','—','↓','↑',
  ] },
  { id: 'strum-eight-2', bpm: 60, subdivision: 4, strumming: true, variant: 2,
    tutorialUrl: 'https://www.youtube.com/watch?v=wHZ3RQbAYWw&t=192s', pattern: [
    '↓','—','—','—', '↓','—','—','↑', '—','↑','—','↑', '↓','↑','↓','↑',
  ] },
  { id: 'strum-eight-3', bpm: 60, subdivision: 4, strumming: true, variant: 3,
    tutorialUrl: 'https://www.youtube.com/watch?v=wHZ3RQbAYWw&t=259s', pattern: [
    '↓','—','—','—', '↓','—','—','↑', '—','↑','↓','—', '↓','—','↓','↑',
  ] },
  { id: 'strum-eight-4', bpm: 60, subdivision: 4, strumming: true, variant: 4,
    tutorialUrl: 'https://www.youtube.com/watch?v=wHZ3RQbAYWw&t=327s', pattern: [
    '↓','—','↓','—', '↓','—','—','↑', '—','↑','—','↑', '↓','—','↓','↑',
  ] },
] as const;

export type StrummingExerciseId = Extract<typeof rhythmPresets[number], { strumming: true }>['id'];

export function strummingExercise(value?: string): StrummingExerciseId | undefined {
  const preset = rhythmPresets.find(item => item.id === value);
  return preset && 'strumming' in preset ? preset.id : undefined;
}

export function exerciseSettings(settings: MetronomeSettings, index: number, bpm?: number): MetronomeSettings {
  const preset = rhythmPresets[index];
  if (!preset) throw new RangeError('Unknown rhythm exercise');
  return normalizeMetronome({...settings, bpm: bpm ?? preset.bpm, meter:'4/4', subdivision:preset.subdivision});
}

export function rhythmExerciseSettings(index: number, bpm?: number) {
  return exerciseSettings(initialMetronome, index, bpm);
}

export function nativeMetronomeSettings(settings: MetronomeSettings, exercise = -1) {
  return {
    bpm: settings.bpm, meter: settings.meter, divisions: settings.subdivision, exercise,
    sounds: Array.from({ length: Math.max(4, beatsInBar(settings.meter)) }, (_, index) => beatSounds.indexOf(beatSound(settings, index))),
    subdivisionMask: settings.subdivisionMask ?? allSubdivisionClicks,
  };
}
