import { positionAt, samePosition } from './music.ts';
import type { Position, StringNumber } from './music.ts';
import type { Meter } from './metronome.ts';

export const sequenceSteps = ['melody', 'scales', 'classicalMelodies', 'etudes'] as const;
export type SequenceStep = typeof sequenceSteps[number];
export type SequenceId = 'firstMelody' | 'cMajor' | 'aMinor' | 'odeToJoy' | 'nightMusic' | 'sor60' | 'openArpeggio';
type FrettingFinger = 0 | 1 | 2 | 3 | 4;
type PluckingFinger = 'p' | 'i' | 'm' | 'a';
type TabNote = readonly [string: StringNumber, fret: number, finger: FrettingFinger, beats?: number, pluck?: PluckingFinger];
export type SequenceNote = { position: Position; finger: FrettingFinger; beats: number; pluck: PluckingFinger };
export type SequencePhrase = { id: SequenceId; number: number; phraseCount: number; bpm: number; meter?: Meter; notes: SequenceNote[] };

function makePhrases(id: SequenceId, bpm: number, phrases: readonly (readonly TabNote[])[], meter?: Meter): SequencePhrase[] {
  return phrases.map((notes, index) => ({
    id, number: index + 1, phraseCount: phrases.length, bpm, meter,
    notes: notes.map(([string, fret, finger, beats = 1, pluck], noteIndex) => ({
      position: positionAt(string, fret), finger, beats, pluck: pluck ?? (noteIndex % 2 === 0 ? 'i' : 'm'),
    })),
  }));
}

function upAndDown(notes: readonly TabNote[]) {
  return [...notes, ...notes.slice(1, -1).reverse(), withBeats(notes[0], 2)];
}

const cMajor = upAndDown([
  [5, 3, 3], [4, 0, 0], [4, 2, 2], [4, 3, 3], [3, 0, 0], [3, 2, 2], [2, 0, 0], [2, 1, 1],
]);
const aMinor = upAndDown([
  [5, 0, 0], [5, 2, 2], [5, 3, 3], [4, 0, 0], [4, 2, 2], [4, 3, 3], [3, 0, 0], [3, 2, 2],
]);

const c: TabNote = [2, 1, 1];
const d: TabNote = [2, 3, 3];
const e: TabNote = [1, 0, 0];
const f: TabNote = [1, 1, 1];
const g: TabNote = [1, 3, 3];
const b: TabNote = [2, 0, 0];
const lowG: TabNote = [3, 0, 0];
const lowD: TabNote = [4, 0, 0];

function withBeats([string, fret, finger]: TabNote, beats: number): TabNote {
  return [string, fret, finger, beats];
}

// First-position teaching arrangements. Durations are in metronome pulses.
export const pathSequences: Record<SequenceStep, SequencePhrase[]> = {
  melody: makePhrases('firstMelody', 60, [[e, f, g, f, e, e, f, e]]),
  scales: [
    ...makePhrases('cMajor', 60, [cMajor]),
    ...makePhrases('aMinor', 60, [aMinor]),
  ],
  classicalMelodies: [
    // Beethoven, Symphony No. 9, movement IV: opening of the main theme, in C.
    ...makePhrases('odeToJoy', 64, [
      [e, e, f, g, g, f, e, d, c, c, d, e, withBeats(e, 1.5), withBeats(d, 0.5), withBeats(d, 2)],
      [e, e, f, g, g, f, e, d, c, c, d, e, withBeats(d, 1.5), withBeats(c, 0.5), withBeats(c, 2)],
    ]),
    // Mozart, K. 525, movement I: the opening motif simplified for one guitar line.
    ...makePhrases('nightMusic', 66, [[
      withBeats(lowG, 1.5), withBeats(lowD, 0.5), withBeats(lowG, 1.5), withBeats(lowD, 0.5),
      withBeats(lowG, 0.5), lowD, withBeats(lowG, 0.5), withBeats(b, 0.5), withBeats(d, 1.5),
    ]]),
  ],
  etudes: [
    // Sor, Op. 60 No. 1: bars 1–4, with first-position fingering for this app.
    ...makePhrases('sor60', 60, [
      [withBeats(c, 2), b, lowG, withBeats(c, 2), b, lowG],
      [c, d, e, g, f, e, d, lowG],
    ]),
    // Original exercise: the thumb changes bass string while i–m–a stay on strings 3–2–1.
    ...makePhrases('openArpeggio', 56, [[
      [6, 0, 0, 1, 'p'], [3, 0, 0, 1, 'i'], [2, 0, 0, 1, 'm'], [1, 0, 0, 1, 'a'],
      [5, 0, 0, 1, 'p'], [3, 2, 3, 1, 'i'], [2, 1, 1, 1, 'm'], [1, 0, 0, 1, 'a'],
    ]]),
  ],
};

export function sequenceTaskCount(step: SequenceStep) {
  return pathSequences[step].reduce((total, phrase) => total + phrase.notes.length, 0);
}

export function isSequenceStep(step: string): step is SequenceStep {
  return sequenceSteps.some(id => id === step);
}

export function matchesSequenceNote(note: SequenceNote, answer: Position | number) {
  return typeof answer === 'number' ? note.position.pitch === answer : samePosition(note.position, answer);
}
