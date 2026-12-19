import { sequenceWorks } from './pathSequences.ts';

export const melodyLibrary = {
  melodies: [...sequenceWorks('melody'), ...sequenceWorks('classicalMelodies')],
  etudes: sequenceWorks('etudes'),
};
