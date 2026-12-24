import { getCatalog } from './chords.ts';
import type { Shape } from './chords.ts';
import { exerciseSettings, initialMetronome, rhythmPresets, strummingExercise, tempo } from './metronome.ts';
import type { StrummingExerciseId } from './metronome.ts';
import { positionAt, strings } from './music.ts';

export const minPracticeChords = 2;
export const maxPracticeChords = 8;
export const chordPracticeBeats = 4;

export type ChordPracticeSettings = { chordIds: string[]; bpm: number; strum?: StrummingExerciseId };
export const initialChordPractice: ChordPracticeSettings = { chordIds: ['Am', 'Dm', 'E'], bpm: 60 };

export function normalizeChordPractice(value: unknown): ChordPracticeSettings {
  if (!value || typeof value !== 'object') return initialChordPractice;
  const { chordIds, bpm, strum } = value as { chordIds?: unknown; bpm?: unknown; strum?: unknown };
  const selected = typeof strum === 'string' ? strummingExercise(strum) : undefined;
  const catalog = new Set(getCatalog().filter(chord => chord.shapes.length > 0).map(chord => chord.id));
  return {
    chordIds: Array.isArray(chordIds)
      ? chordIds.filter((id): id is string => typeof id === 'string' && catalog.has(id)).slice(0, maxPracticeChords)
      : initialChordPractice.chordIds,
    bpm: tempo(typeof bpm === 'number' ? bpm : initialChordPractice.bpm),
    ...(selected ? { strum: selected } : {}),
  };
}

export function chordPracticeRhythm({ bpm, strum }: ChordPracticeSettings) {
  const index = rhythmPresets.findIndex(preset => preset.id === strum);
  const settings = { ...initialMetronome, bpm };
  return index >= 0 ? { settings: exerciseSettings(settings, index, bpm), exercise: index }
    : { settings, exercise: undefined };
}

export function movePracticeChord(ids: string[], index: number, direction: -1 | 1) {
  const next = index + direction;
  if (index < 0 || index >= ids.length || next < 0 || next >= ids.length) return ids;
  const reordered = [...ids];
  [reordered[index], reordered[next]] = [reordered[next], reordered[index]];
  return reordered;
}

export function chordPracticeTurn<T>(chords: readonly T[], bar: number) {
  if (chords.length < minPracticeChords) return undefined;
  const index = bar % chords.length;
  return { current: chords[index], next: chords[(index + 1) % chords.length] };
}

export function chordShapePositions(shape: Shape) {
  return [...strings].reverse().flatMap(({ number }, index) => {
    const fret = shape.frets[index];
    return fret >= 0 ? [positionAt(number, fret)] : [];
  });
}
