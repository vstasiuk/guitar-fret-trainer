import { pathSequences } from './pathSequences.ts';
import type { SequenceId, SequencePhrase } from './pathSequences.ts';

export type MelodyId = Extract<SequenceId, 'odeToJoy' | 'nightMusic'>;
export type MelodySectionId = 'theme';
export type MelodySection = { id: MelodySectionId; phrases: readonly SequencePhrase[] };
export type Melody = { id: MelodyId; sections: readonly MelodySection[] };
export type MelodySelection = { melody: Melody; section?: MelodySection };

export const melodyLibrary: readonly Melody[] = (['odeToJoy', 'nightMusic'] as const).map(id => ({
  id,
  sections: [{ id: 'theme', phrases: pathSequences.classicalMelodies.filter(phrase => phrase.id === id) }],
}));
