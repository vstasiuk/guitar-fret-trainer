import { positionAt, samePosition } from './music.ts';
import type { Position, StringNumber } from './music.ts';
import type { Meter } from './metronome.ts';

export const sequenceSteps = ['melody', 'scales', 'classicalMelodies', 'etudes'] as const;
export type SequenceStep = typeof sequenceSteps[number];
export type SequenceId = 'firstMelody' | 'cMajor' | 'aMinor' | 'gMajor' | 'eMinor' | 'frereJacques' | 'twinkle' | 'odeToJoy' | 'alternatingStudy' | 'openArpeggio' | 'sixEightStudy';
type FrettingFinger = 0 | 1 | 2 | 3 | 4;
type PluckingFinger = 'p' | 'i' | 'm' | 'a';
type TabNote = readonly [string: StringNumber, fret: number, finger: FrettingFinger, beats?: number, pluck?: PluckingFinger];
export type SequenceNote = { position: Position; finger: FrettingFinger; beats: number; pluck: PluckingFinger };
export type SequencePhrase<Id extends SequenceId | 'imported' | 'pentatonic' = SequenceId | 'imported' | 'pentatonic'> = { id: Id; number: number; phraseCount: number; bpm: number; meter?: Meter; notes: SequenceNote[] };

function makePhrases(id: SequenceId, bpm: number, phrases: readonly (readonly TabNote[])[], meter?: Meter): SequencePhrase<SequenceId>[] {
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

const lowC: TabNote = [5, 3, 3];
const lowE: TabNote = [4, 2, 2];
const a: TabNote = [3, 2, 2];
const bassE: TabNote = [6, 0, 0];
const bassA: TabNote = [5, 0, 0];
const bassC: TabNote = [5, 3, 3];
const bassG: TabNote = [6, 3, 3];

const odeOpening = [e, e, f, g, g, f, e, d, c, c, d, e];
const odeClosing = [...odeOpening, withBeats(d, 1.5), withBeats(c, 0.5), withBeats(c, 2)];
const lowF: TabNote = [4, 3, 3];
const bells = [lowG, a, lowG, lowF].map(note => withBeats(note, 0.5)).concat([lowE, lowC]);
const starOpening = [lowC, lowC, lowG, lowG, a, a, withBeats(lowG, 2), lowF,
  lowF, lowE, lowE, lowD, lowD, withBeats(lowC, 2)];
const starMiddle = [lowG, lowG, lowF, lowF, lowE, lowE, withBeats(lowD, 2)];

function arpeggioBar(bass: TabNote, middle: TabNote, second: TabNote, top: TabNote): TabNote[] {
  return [bass, middle, second, top].map(([string, fret, finger], index) =>
    [string, fret, finger, 1, (['p', 'i', 'm', 'a'] as const)[index]]);
}

function compoundBar(bass: TabNote, middle: TabNote, second: TabNote, top: TabNote): TabNote[] {
  return [bass, middle, second, top, second, middle].map(([string, fret, finger], index) =>
    [string, fret, finger, 1 / 3, (['p', 'i', 'm', 'a', 'm', 'i'] as const)[index]]);
}

// In the training arrangements, durations are in metronome pulses.
export const pathSequences: Record<SequenceStep, SequencePhrase<SequenceId>[]> = {
  melody: makePhrases('firstMelody', 60, [[e, f, g, f], [e, e, f, e]]),
  scales: [
    ...makePhrases('cMajor', 60, [cMajor]),
    ...makePhrases('aMinor', 60, [aMinor]),
    ...makePhrases('gMajor', 64, [upAndDown([bassG, bassA, [5, 2, 2], bassC, lowD, lowE, [4, 4, 4], lowG])]),
    ...makePhrases('eMinor', 64, [upAndDown([bassE, [6, 2, 2], bassG, bassA, [5, 2, 2], bassC, lowD, lowE])]),
  ],
  classicalMelodies: [
    ...makePhrases('frereJacques', 60, [
      [lowC, lowD, lowE, lowC, lowC, lowD, lowE, lowC],
      [lowE, lowF, withBeats(lowG, 2), lowE, lowF, withBeats(lowG, 2)],
      [...bells, ...bells],
      [lowC, bassG, withBeats(lowC, 2), lowC, bassG, withBeats(lowC, 2)],
    ]),
    // Traditional French tune, in C. A–B–A, with both repetitions of B.
    ...makePhrases('twinkle', 62, [starOpening, [...starMiddle, ...starMiddle], starOpening]),
    // Beethoven's complete 16-bar song theme, as a single-line teaching arrangement in C.
    ...makePhrases('odeToJoy', 66, [
      [...odeOpening, withBeats(e, 1.5), withBeats(d, 0.5), withBeats(d, 2)],
      odeClosing,
      [d, d, e, c, d, withBeats(e, 0.5), withBeats(f, 0.5), e, c,
        d, withBeats(e, 0.5), withBeats(f, 0.5), e, d, c, d, withBeats(lowG, 2)],
      odeClosing,
    ]),
  ],
  etudes: [
    // Original study in four phrases, with a return to the opening motif and a closing tonic.
    ...makePhrases('alternatingStudy', 60, [
      [e, f, g, f, e, d, c, d], [e, d, c, b, c, d, e, d],
      [e, f, g, f, e, d, c, d], [c, d, e, d, c, b, withBeats(c, 2)],
    ]),
    ...makePhrases('openArpeggio', 60, [
      [...arpeggioBar(bassE, lowG, b, e), ...arpeggioBar(bassA, [3, 2, 3], c, e)],
      [...arpeggioBar(bassC, lowG, c, e), ...arpeggioBar(bassG, lowG, b, g)],
      [...arpeggioBar(bassA, [3, 2, 3], c, e), ...arpeggioBar(bassC, lowG, c, e)],
      [...arpeggioBar(bassG, lowG, b, g), ...arpeggioBar(bassE, lowG, b, e)],
    ]),
    ...makePhrases('sixEightStudy', 54, [
      [...compoundBar(bassE, lowG, b, e), ...compoundBar(bassA, [3, 2, 3], c, e)],
      [...compoundBar(bassC, lowG, c, g), ...compoundBar(bassG, lowG, b, g)],
      [...compoundBar(bassA, [3, 2, 3], c, e), ...compoundBar(lowD, [3, 2, 2], d, f)],
      [...compoundBar(bassG, lowG, b, g), ...compoundBar(bassE, lowG, b, e)],
    ], '6/8'),
  ],
};

export type SequenceWork = { id: SequenceId; level: 1 | 2 | 3; phrases: readonly SequencePhrase<SequenceId>[] };

const difficulty: Record<SequenceId, SequenceWork['level']> = {
  firstMelody: 1, cMajor: 1, aMinor: 1, gMajor: 2, eMinor: 2,
  frereJacques: 1, twinkle: 2, odeToJoy: 3, alternatingStudy: 1, openArpeggio: 2, sixEightStudy: 3,
};

export function sequenceWorks(step: SequenceStep): SequenceWork[] {
  const phrases = pathSequences[step];
  return [...new Set(phrases.map(phrase => phrase.id))].map(id => ({
    id, level: difficulty[id], phrases: phrases.filter(phrase => phrase.id === id),
  }));
}

export function sequenceTaskCount(step: SequenceStep) {
  return pathSequences[step].length;
}

export function isSequenceStep(step: string): step is SequenceStep {
  return sequenceSteps.some(id => id === step);
}

export function matchesSequenceNote(note: SequenceNote, answer: Position | number) {
  return typeof answer === 'number' ? note.position.pitch === answer : samePosition(note.position, answer);
}
