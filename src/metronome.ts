export const meters = ['2/4', '3/4', '4/4', '6/8'] as const;
export type Meter = typeof meters[number];
export type Subdivision = 1 | 2 | 3 | 4;
export type MetronomeSettings = { bpm: number; meter: Meter; subdivision: Subdivision; accent: boolean };
export const initialMetronome: MetronomeSettings = { bpm: 60, meter: '4/4', subdivision: 1, accent: true };
export const minTempo = 30;
export const maxTempo = 500;
const millisecondsPerMinute = 60_000;
export const minTapInterval = millisecondsPerMinute / maxTempo;
export const maxTapInterval = millisecondsPerMinute / minTempo;

export const tempo = (value: number) => Number.isFinite(value)
  ? Math.max(minTempo, Math.min(maxTempo, Math.round(value)))
  : initialMetronome.bpm;
export const beatsInBar = (meter: Meter) => meter === '6/8' ? 2 : Number(meter[0]);
export function normalizeMetronome(value: unknown): MetronomeSettings {
  const v = (value && typeof value === 'object' ? value : {}) as Partial<MetronomeSettings>;
  const meter = meters.includes(v.meter as Meter) ? v.meter! : '4/4';
  const subdivision = [1,2,3,4].includes(v.subdivision ?? 0) ? v.subdivision! : 1;
  return { bpm: tempo(v.bpm ?? 60), meter, subdivision: meter === '6/8' && subdivision !== 1 ? 3 : subdivision, accent: typeof v.accent === 'boolean' ? v.accent : true };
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
  { id: 'strum', bpm: 70, subdivision: 2, pattern: ['↓','—','↓','↑','—','↑','↓','↑'] },
] as const;

export function exerciseSettings(settings: MetronomeSettings, index: number, bpm?: number): MetronomeSettings {
  const preset = rhythmPresets[index];
  if (!preset) throw new RangeError('Unknown rhythm exercise');
  return normalizeMetronome({...settings, bpm: bpm ?? preset.bpm, meter:'4/4', subdivision:preset.subdivision});
}
