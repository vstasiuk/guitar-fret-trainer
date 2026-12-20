import { strings } from './music.ts';

export const DEFAULT_A4 = 440;
export const MIN_A4 = 415;
export const MAX_A4 = 466;
export function normalizeA4(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(MIN_A4, Math.min(MAX_A4, Math.round(value))) : DEFAULT_A4;
}
export function tuningFor(a4 = DEFAULT_A4) { return [...strings].reverse().map(string => ({
  ...string, frequency: normalizeA4(a4) * 2 ** ((string.openPitch - 69) / 12),
  octave: Math.floor(string.openPitch / 12) - 1,
})); }
export const tuning = tuningFor();

export function centsFrom(frequency: number, target: number) {
  return 1200 * Math.log2(frequency / target);
}

export const TUNED_TOLERANCE_CENTS = 5;

export function tuningReading(frequency: number, selected?: number, a4 = DEFAULT_A4) {
  const tuning = tuningFor(a4);
  if (!Number.isFinite(frequency) || frequency < 55 || frequency > 450) return null;
  const target = selected === undefined
    ? tuning.reduce((best, item) => Math.abs(centsFrom(frequency, item.frequency)) < Math.abs(centsFrom(frequency, best.frequency)) ? item : best)
    : tuning.find(item => item.number === selected);
  if (!target) return null;
  const cents = centsFrom(frequency, target.frequency);
  return { target, cents, tuned: Math.abs(cents) <= TUNED_TOLERANCE_CENTS };
}

export function tuningStatus(reading: ReturnType<typeof tuningReading>) {
  if (!reading) return 'waiting';
  if (reading.tuned) return 'tuned';
  return reading.cents < 0 ? 'low' : 'high';
}

/** Stabilize readings without averaging across different strings or holding silent notes. */
export class PitchStabilizer {
  private history: number[] = [];
  private pending: number[] = [];
  private missing = 0;

  reset() {
    this.history = [];
    this.pending = [];
    this.missing = 0;
  }

  push(frequency: number): number {
    if (!Number.isFinite(frequency) || frequency < 55 || frequency > 450) {
      this.pending = [];
      if (++this.missing >= 3) this.history = [];
      return this.median();
    }
    this.missing = 0;
    const current = this.median();
    if (!current || Math.abs(centsFrom(frequency, current)) > 65) {
      if (this.pending.length && Math.abs(centsFrom(frequency, this.pending[0])) > 65) this.pending = [];
      this.pending.push(frequency);
      if (this.pending.length >= 3) {
        this.history = this.pending.slice(-3);
        this.pending = [];
      }
    } else {
      this.pending = [];
      this.history = [...this.history, frequency].slice(-5);
    }
    return this.median();
  }

  private median(): number {
    if (!this.history.length) return 0;
    const sorted = [...this.history].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)];
  }
}

/** Confirm a string from continuous live readings, never from the held display alone. */
export class TuningProgress {
  private confirmed = new Set<number>();
  private candidate?: number;
  private since = 0;
  private last = 0;
  private frames = 0;

  resetCandidate() {
    this.candidate = undefined;
    this.frames = 0;
  }

  reset() {
    this.confirmed.clear();
    this.resetCandidate();
  }

  push(frequency: number, stabilized: number, selected: number | undefined, now: number, a4 = DEFAULT_A4): number[] | undefined {
    const raw = tuningReading(frequency, selected, a4);
    const display = tuningReading(stabilized, selected, a4);
    if (!raw?.tuned || !display?.tuned || raw.target.number !== display.target.number) {
      this.resetCandidate();
      return;
    }
    const number = raw.target.number;
    if (this.confirmed.has(number)) {
      this.resetCandidate();
      return;
    }
    if (this.candidate !== number || now - this.last > 250 || now < this.last) {
      this.candidate = number;
      this.since = now;
      this.frames = 0;
    }
    this.last = now;
    this.frames++;
    if (now - this.since < 650 || this.frames < 4) return;
    this.confirmed.add(number);
    this.resetCandidate();
    return [...this.confirmed];
  }
}
