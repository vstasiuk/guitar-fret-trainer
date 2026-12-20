import { positionAt, positionKey, strings } from './music.ts';
import type { Position, StringNumber } from './music.ts';
import type { SequencePhrase } from './pathSequences.ts';

export const pentatonicDegrees = [
  { note: 9, name: 'A', degree: '1' }, { note: 0, name: 'C', degree: '♭3' },
  { note: 2, name: 'D', degree: '4' }, { note: 4, name: 'E', degree: '5' },
  { note: 7, name: 'G', degree: '♭7' },
];

export function pentatonicTone(position: Position) {
  return pentatonicDegrees.find(tone => tone.note === position.note);
}

const boxOne = [5, 5, 5, 5, 5, 5];
const noteFrets = strings.map(({ number }, index) => Array.from({ length: 14 }, (_, i) => positionAt(number, boxOne[index] + i))
  .filter(position => pentatonicDegrees.some(tone => tone.note === position.note)));

export const pentatonicBoxes = Array.from({ length: 5 }, (_, box) => noteFrets.flatMap(notes => notes.slice(box, box + 2)));

export function pentatonicSharedNotes(box: number, previous: number) {
  const previousPositions = new Set(pentatonicBoxes[previous].map(positionKey));
  return new Set(pentatonicBoxes[box].map(positionKey).filter(key => previousPositions.has(key)));
}

// The patterns on the lower strings keep the recorded examples within the guitar detector’s range.
type PracticeNote = readonly [string: StringNumber, fret: number, box: number, beats?: number];
const practiceNotes: readonly (readonly PracticeNote[])[] = [
  [[6, 5, 0], [6, 8, 0], [5, 5, 0], [5, 7, 0], [4, 5, 0], [4, 7, 0, 3]],
  [[6, 8, 0], [5, 5, 0], [5, 7, 0], [4, 5, 0], [6, 8, 1], [6, 10, 1], [5, 7, 1], [5, 10, 1]],
  [[6, 8, 0], [5, 5, 0], [5, 7, 0], [5, 10, 1], [5, 7, 1], [5, 5, 0], [6, 8, 0, 2]],
  [[5, 10, 1], [4, 7, 1], [4, 10, 1], [4, 12, 2], [5, 12, 2], [5, 10, 2, 3]],
  [[6, 12, 2], [5, 10, 2], [5, 12, 2], [4, 14, 3], [4, 12, 3], [5, 12, 3, 3]],
  [[6, 12, 3], [6, 15, 3], [5, 12, 3], [5, 15, 3], [5, 17, 4], [5, 15, 4], [6, 17, 4, 2]],
];

export const pentatonicPhrases: SequencePhrase<'pentatonic'>[] = practiceNotes.map((phrase, index) => ({
  id: 'pentatonic', number: index + 1, phraseCount: practiceNotes.length, bpm: 55,
  notes: phrase.map(([string, fret, , beats = 1], i) => ({
    position: positionAt(string, fret), finger: 0, beats, pluck: i % 2 === 0 ? 'i' : 'm',
  })),
}));

export function pentatonicPracticeBox(phrase: number, note: number) {
  return practiceNotes[phrase - 1][note][2];
}
