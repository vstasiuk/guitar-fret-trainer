import { makePhrases, pathSequences } from './pathSequences.ts';
import type { SequenceId, SequencePhrase } from './pathSequences.ts';

export type MelodyId = Extract<SequenceId, 'nothingElseMatters' | 'odeToJoy' | 'nightMusic'>;
export type MelodySectionId = 'intro' | 'verse' | 'chorus' | 'solo' | 'outro' | 'theme';
export type MelodySection = { id: MelodySectionId; phrases?: readonly SequencePhrase[] };
export type Melody = { id: MelodyId; artist?: string; sections: readonly MelodySection[] };
export type MelodySelection = { melody: Melody; section?: MelodySection };

export const melodyLibrary: readonly Melody[] = [
  {
    id: 'nothingElseMatters',
    artist: 'Metallica',
    sections: [
      {
        id: 'intro',
        phrases: makePhrases('nothingElseMatters', 48, [[
          [6, 0, 0, 1 / 3, 'p'], [3, 0, 0, 1 / 3, 'i'], [2, 0, 0, 1 / 3, 'm'],
          [1, 0, 0, 1 / 3, 'a'], [2, 0, 0, 1 / 3, 'm'], [3, 0, 0, 1 / 3, 'i'],
        ]], '6/8'),
      },
      { id: 'verse' },
      { id: 'chorus' },
      { id: 'solo' },
      { id: 'outro' },
    ],
  },
  ...(['odeToJoy', 'nightMusic'] as const).map(id => ({
    id,
    sections: [{ id: 'theme' as const, phrases: pathSequences.classicalMelodies.filter(phrase => phrase.id === id) }],
  })),
];
