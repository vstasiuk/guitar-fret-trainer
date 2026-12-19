import { maxTempo, minTempo } from './metronome.ts';

const fullTurn = 2 * Math.PI;

export function isTempoDialTouch(x: number, y: number, size: number): boolean {
  const radius = Math.hypot(x - size / 2, y - size / 2);
  return size > 0 && radius >= size * 0.26 && radius <= size / 2;
}

export function tempoDialAngle(x: number, y: number, size: number): number | undefined {
  const offsetX = x - size / 2;
  const offsetY = y - size / 2;
  if (size <= 0 || Math.hypot(offsetX, offsetY) < size * 0.19) return undefined;
  return Math.atan2(offsetX, -offsetY);
}

export function tempoAfterRotation(bpm: number, previous: number, current: number, elapsedMs: number): number {
  const angle = ((current - previous + 3 * Math.PI) % fullTurn) - Math.PI;
  const turns = angle / fullTurn;
  const turnsPerSecond = Math.abs(turns) * 1000 / Math.max(8, elapsedMs);
  const bpmPerTurn = 36 + 180 * Math.min(turnsPerSecond / 1.5, 1);
  // Keep fractional movement between events and discard overshoot at the limits.
  return Math.max(minTempo, Math.min(maxTempo, bpm + turns * bpmPerTurn));
}
