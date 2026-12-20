import { chordDegrees } from './chords.ts';
import type { ChordSuffix } from './chords.ts';
import type { HarmonyTask } from './harmonyPractice.ts';

export const seventhTypes = ['maj7', '7', 'm7', 'm7b5', 'dim7'] as const satisfies readonly ChordSuffix[];
export type SeventhType = typeof seventhTypes[number];

function change(root: string, from: ChordSuffix, suffix: SeventhType): HarmonyTask {
  const before = chordDegrees(from);
  const after = chordDegrees(suffix);
  return {
    kind: 'change', root, from, suffix,
    degree: after.find(degree => !before.includes(degree))!,
    previous: before.find(degree => !after.includes(degree)),
  };
}

export const seventhTasks: readonly HarmonyTask[] = [
  change('C', '', 'maj7'),
  change('C', '', '7'),
  change('C', 'm', 'm7'),
  change('C', '7', 'maj7'),
  { kind: 'build', root: 'D', suffix: '7' },
  { kind: 'build', root: 'A', suffix: 'm7' },
  change('B', 'm7', 'm7b5'),
  change('B', 'm7b5', 'dim7'),
];
