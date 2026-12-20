import { pentatonicPhrases } from './pentatonic.ts';
import { seventhTasks } from './sevenths.ts';
import { cagedTasks } from './caged.ts';
import { harmonyTasks } from './harmonyPractice.ts';
import { fingerQuestions } from './fingerNotationContent.ts';
import { naturalNotes, positionAt } from './music.ts';
import { pathSequences, sequenceTaskCount } from './pathSequences.ts';

export const learningSteps = ['notes', 'strings', 'rhythm', 'frets', 'staff', 'fingers', 'chords', 'harmony', 'caged', 'sevenths', 'melody', 'scales', 'pentatonic', 'classicalMelodies', 'etudes'] as const;
export type LearningStep = typeof learningSteps[number];
export type LearningProgress = { completed: LearningStep[]; started: boolean };

export function normalizeLearningProgress(value: unknown): LearningProgress {
  const saved = (value && typeof value === 'object' ? value : {}) as Partial<LearningProgress>;
  const completed = Array.isArray(saved.completed) ? saved.completed : [];
  const known = learningSteps.filter(step => completed.includes(step));
  return { completed: known, started: saved.started === true || known.length > 0 };
}

export function nextLearningStep(progress: LearningProgress): LearningStep | undefined {
  return learningSteps.find(step => !progress.completed.includes(step));
}

export function finishLearningStep(progress: LearningProgress, step: LearningStep): LearningProgress {
  if (progress.completed.includes(step)) return progress;
  return normalizeLearningProgress({ completed: [...progress.completed, step], started: true });
}

export const openStringPositions = [positionAt(1, 0), positionAt(6, 0), positionAt(1, 1)];
export const firstStringNotes = [positionAt(1, 0), positionAt(1, 1), positionAt(1, 3)];
export const firstMelody = pathSequences.melody.flatMap(phrase => phrase.notes.map(note => note.position));

export const noteGroups = [naturalNotes.slice(0, 3), naturalNotes.slice(3, 5), naturalNotes.slice(5)];
export type NoteMatch = { note: number; reverse: boolean; options: number[] };

export function makeNoteMatches(group: readonly number[], groupIndex: number): NoteMatch[] {
  // Review one familiar note alongside each new pair.
  const options = [...group, ...(groupIndex ? [noteGroups[groupIndex - 1][0]] : [])];
  return [false, true].flatMap((reverse, round) => [...options].reverse().map((note, index) => {
    const offset = (index + round + groupIndex) % options.length;
    return { note, reverse, options: [...options.slice(offset), ...options.slice(0, offset)] };
  }));
}

export const noteMatchRounds = noteGroups.map(makeNoteMatches);
export const steadyTapGoal = 4;
export const chordChangeGoal = 4;

export const learningActivitySize: Record<LearningStep, number> = {
  notes: noteMatchRounds.reduce((total, round) => total + round.length, 0),
  strings: openStringPositions.length,
  rhythm: steadyTapGoal,
  frets: firstStringNotes.length,
  staff: firstStringNotes.length,
  fingers: fingerQuestions.length,
  chords: chordChangeGoal,
  harmony: harmonyTasks.length,
  caged: cagedTasks.length,
  sevenths: seventhTasks.length,
  melody: sequenceTaskCount('melody'),
  scales: sequenceTaskCount('scales'),
  classicalMelodies: sequenceTaskCount('classicalMelodies'),
  etudes: sequenceTaskCount('etudes'),
  pentatonic: pentatonicPhrases.length,
};

export function answerNoteMatch(queue: NoteMatch[], answer: number): NoteMatch[] {
  const [current, ...rest] = queue;
  if (!current || current.note === answer) return rest;
  return [...rest, current];
}

export function countSteadyTaps(timestamps: readonly number[]) {
  if (timestamps.length < 2) return timestamps.length;
  const interval = timestamps[timestamps.length - 1] - timestamps[timestamps.length - 2];
  // An exercise at 60 BPM, with room for a beginner to find the pulse.
  return interval >= 700 && interval <= 1300 ? timestamps.length : 1;
}
