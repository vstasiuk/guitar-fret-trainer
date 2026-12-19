import { maxTempo, minTempo } from './metronome.ts';

const fullTurn = 2 * Math.PI;
export const tempoDialDetents = 32;

export function tempoDialDetent(angle: number) {
  return Math.round(angle / fullTurn * tempoDialDetents);
}

export function tempoDialDelta(previous: number, current: number) {
  return ((current - previous + 3 * Math.PI) % fullTurn) - Math.PI;
}
const fineRotationSpeed = 0.35;
const fullRotationSpeed = 1.5;
const fineBpmPerTurn = 24;
const fastBpmPerTurn = 216;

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
  const angle = tempoDialDelta(previous, current);
  const turns = angle / fullTurn;
  const turnsPerSecond = Math.abs(turns) * 1000 / Math.max(8, elapsedMs);
  const acceleration = Math.max(0, Math.min(1,
    (turnsPerSecond - fineRotationSpeed) / (fullRotationSpeed - fineRotationSpeed)));
  const bpmPerTurn = fineBpmPerTurn + (fastBpmPerTurn - fineBpmPerTurn) * acceleration ** 2;
  const change = turns * bpmPerTurn;
  // A slow gesture can only advance one displayed BPM per sample, even after a delayed event.
  const step = acceleration === 0 ? Math.max(-1, Math.min(1, change)) : change;
  return Math.max(minTempo, Math.min(maxTempo, bpm + step));
}
