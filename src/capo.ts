import { pitchClass } from './intervals.ts';

export const capoFrets = Array.from({ length: 13 }, (_, fret) => fret);
export const capoRoots = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'] as const;

export const openCapoChords = [
  { id: 'C', root: 0, suffix: '' }, { id: 'A', root: 9, suffix: '' },
  { id: 'G', root: 7, suffix: '' }, { id: 'E', root: 4, suffix: '' }, { id: 'D', root: 2, suffix: '' },
  { id: 'Am', root: 9, suffix: 'm' }, { id: 'Em', root: 4, suffix: 'm' }, { id: 'Dm', root: 2, suffix: 'm' },
] as const;
export type OpenCapoChord = typeof openCapoChords[number];

export function capoChordName(chord: OpenCapoChord, fret: number) {
  return capoRoots[pitchClass(chord.root + fret)] + chord.suffix;
}

export function capoOptions(target: number, suffix: '' | 'm') {
  return openCapoChords.filter(chord => chord.suffix === suffix)
    .map(chord => ({ chord, fret: pitchClass(target - chord.root) }))
    .sort((a, b) => a.fret - b.fret);
}
