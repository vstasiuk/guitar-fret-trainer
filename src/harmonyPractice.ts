import { chordDegrees } from './chords.ts';
import type { ChordSuffix } from './chords.ts';
import { degreeSemitones, pitchClass } from './intervals.ts';
import { frets, positionAt, strings } from './music.ts';
import type { Position } from './music.ts';

export const practiceChordTypes = ['', 'm', 'dim', 'aug', '7', 'maj7', 'm7'] as const satisfies readonly ChordSuffix[];

export function positionsForPitch(pitch: number, exact: boolean): Position[] {
  return strings.flatMap(({ number }) => frets.map(fret => positionAt(number, fret))
    .filter(position => exact ? position.pitch === pitch : position.note === pitchClass(pitch)));
}

export type HarmonyTask =
  | { kind: 'interval'; source: Position; degree: string }
  | { kind: 'build'; root: string; suffix: ChordSuffix }
  | { kind: 'change'; root: string; from: ChordSuffix; suffix: ChordSuffix; degree: string; previous?: string };

export const harmonyTasks: readonly HarmonyTask[] = [
  { kind: 'interval', source: positionAt(5, 0), degree: '♭3' },
  { kind: 'interval', source: positionAt(5, 3), degree: '5' },
  { kind: 'interval', source: positionAt(4, 0), degree: '8' },
  { kind: 'build', root: 'C', suffix: '' },
  { kind: 'change', root: 'A', from: '', suffix: 'm', degree: '♭3', previous: '3' },
  { kind: 'build', root: 'D', suffix: 'm' },
  { kind: 'build', root: 'B', suffix: 'dim' },
  { kind: 'change', root: 'C', from: '', suffix: 'aug', degree: '♯5', previous: '5' },
  { kind: 'build', root: 'G', suffix: '7' },
  { kind: 'change', root: 'C', from: '7', suffix: 'maj7', degree: '7', previous: '♭7' },
  { kind: 'build', root: 'A', suffix: 'm7' },
];

export function taskDegrees(task: HarmonyTask) {
  return task.kind === 'build' ? chordDegrees(task.suffix) : [task.degree];
}

export function matchesHarmonyPitch(played: number, expected: number, exact: boolean) {
  return exact ? played === expected : pitchClass(played) === pitchClass(expected);
}
