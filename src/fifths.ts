import { roots } from './chords.ts';
import { noteAtDegree, spelledPitch } from './intervals.ts';

const outerRing = ['C', 'G', 'D', 'A', 'E', 'B', 'G♭', 'D♭', 'A♭', 'E♭', 'B♭', 'F'] as const;
export const fifthsKeys = outerRing.map(major => ({ major, minor: noteAtDegree(major, '6') }));

export type FifthsSelection = { sector: number; mode: 'major' | 'minor'; pattern?: number };
export type NamedChord = { id: string; label: string };

const majorDegrees = [
  ['I', '1', ''], ['ii', '2', 'm'], ['iii', '3', 'm'], ['IV', '4', ''],
  ['V', '5', ''], ['vi', '6', 'm'], ['vii°', '7', 'dim'],
] as const;

const minorDegrees = [
  ['i', '1', 'm'], ['ii°', '2', 'dim'], ['III', '♭3', ''], ['iv', '4', 'm'],
  ['v', '5', 'm'], ['VI', '♭6', ''], ['VII', '♭7', ''],
] as const;

export function fifthsNeighbor(sector: number, direction: -1 | 1) {
  return (sector + direction + fifthsKeys.length) % fifthsKeys.length;
}

function chordAtDegree(root: string, degree: string, suffix: string): NamedChord {
  const note = noteAtDegree(root, degree);
  return { id: roots[spelledPitch(note)] + suffix, label: note + suffix };
}

export function fifthsKeyRoot({ sector, mode }: FifthsSelection) {
  return fifthsKeys[sector][mode];
}

export function fifthsKeyChords(selection: FifthsSelection) {
  const root = fifthsKeyRoot(selection);
  return (selection.mode === 'major' ? majorDegrees : minorDegrees)
    .map(([roman, degree, suffix]) => ({ roman, ...chordAtDegree(root, degree, suffix) }));
}

export function fifthsProgressions(selection: FifthsSelection) {
  const root = fifthsKeyRoot(selection);
  const [tonic, , , fourth, fifth, sixth] = fifthsKeyChords(selection);
  const dominant = chordAtDegree(root, '5', '7');
  return selection.mode === 'major' ? [
    { formula: 'I → IV → V⁷ → I', chords: [tonic, fourth, dominant, tonic] },
    { formula: 'I → V → vi → IV', chords: [tonic, fifth, sixth, fourth] },
  ] : [
    { formula: 'i → iv → V⁷ → i', chords: [tonic, fourth, dominant, tonic] },
  ];
}

export function fifthsSectorAt(x: number, y: number, size: number): FifthsSelection | undefined {
  const dx = x / size - 0.5;
  const dy = y / size - 0.5;
  const distance = Math.hypot(dx, dy);
  if (distance < 0.19 || distance > 0.5) return;
  const angle = Math.atan2(dx, -dy) * 180 / Math.PI;
  const sector = (Math.round(angle / 30) + 12) % 12;
  return { sector, mode: distance >= 0.355 ? 'major' : 'minor' };
}
