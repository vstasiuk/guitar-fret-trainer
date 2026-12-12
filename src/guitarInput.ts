import { centsFrom } from './tuner.ts';

export function pitchFromFrequency(frequency: number, a4: number): number | undefined {
  if (!Number.isFinite(frequency) || frequency < 55 || frequency > 750) return;
  const semitones = centsFrom(frequency, a4) / 100;
  const pitch = Math.round(semitones);
  if (Math.abs(semitones - pitch) <= 0.35) return pitch + 69;
}

export class GuitarPluckReader {
  private pitch?: number;
  private frames = 0;
  private quietFrames = 0;
  private lowestLevel?: number;
  private waitingForAttack = false;

  push(frequency: number, level: number | undefined, a4: number): number | undefined {
    const pitch = pitchFromFrequency(frequency, a4);
    if (pitch === undefined) {
      this.pitch = undefined;
      this.frames = 0;
      if (!frequency && ++this.quietFrames >= 3) {
        this.waitingForAttack = false;
        this.lowestLevel = undefined;
      } else if (frequency) {
        this.quietFrames = 0;
      }
      return;
    }
    this.quietFrames = 0;

    if (this.waitingForAttack && level !== undefined && Number.isFinite(level)) {
      this.lowestLevel = Math.min(level, this.lowestLevel ?? level);
      // A fresh pick can be heard before the previous note has faded to silence.
      if (level >= 1.65 * Math.max(0.00015, this.lowestLevel)) {
        this.waitingForAttack = false;
        this.pitch = undefined;
      }
    }
    if (this.waitingForAttack) return;

    if (pitch !== this.pitch) {
      this.pitch = pitch;
      this.frames = 0;
    }
    if (++this.frames < 3) return;
    this.waitingForAttack = true;
    this.lowestLevel = level;
    return pitch;
  }
}
