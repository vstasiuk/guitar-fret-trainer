import { strings } from './music.ts';

export const tuning = [...strings].reverse().map(string => ({
  ...string, frequency: 440 * 2 ** ((string.openPitch - 69) / 12),
  octave: Math.floor(string.openPitch / 12) - 1,
}));

export function centsFrom(frequency: number, target: number) {
  return 1200 * Math.log2(frequency / target);
}

export function tuningReading(frequency: number, selected?: number) {
  if (!Number.isFinite(frequency) || frequency < 55 || frequency > 450) return null;
  const target = selected === undefined
    ? tuning.reduce((best, item) => Math.abs(centsFrom(frequency, item.frequency)) < Math.abs(centsFrom(frequency, best.frequency)) ? item : best)
    : tuning.find(item => item.number === selected);
  if (!target) return null;
  const cents = centsFrom(frequency, target.frequency);
  return { target, cents, tuned: Math.abs(cents) <= 3 };
}
