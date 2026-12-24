import { normalizeLearningProgress } from './learningPath.ts';
import { normalizeChordPractice } from './chordPractice.ts';
import { normalizeChordFavorites } from './chordFavorites.ts';
import { getCatalog } from './chords.ts';
import { normalizeMetronome } from './metronome.ts';
import { readTracks } from './metronomeTracks.ts';
import { disambiguatePresetNames } from './metronomePresetNames.ts';
import { positionAt, strings } from './music.ts';
import { isProgressKey, progressKeys } from './progressStorageKeys.ts';

const format = 'guitar-note-quest-progress';
export const maxBackupBytes = 16 * 1024 * 1024;
type Row = [key: string, value: unknown];

export class InvalidProgressBackup extends Error {}

function requireValid(condition: unknown): asserts condition {
  if (!condition) throw new InvalidProgressBackup('Invalid Guitar Note Quest progress file');
}

function record(value: unknown): Record<string, unknown> {
  requireValid(value && typeof value === 'object' && !Array.isArray(value));
  return value as Record<string, unknown>;
}

function integer(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value);
}

function count(value: unknown): value is number {
  return integer(value) && value >= 0;
}

function position(value: unknown) {
  const { string, fret, pitch, note } = record(value);
  const instrumentString = strings.find(item => item.number === string);
  requireValid(instrumentString && count(fret) && fret <= 12);
  const result = positionAt(instrumentString.number, fret);
  requireValid(result.pitch === pitch && result.note === note);
  return result;
}

function practiceEntry(value: unknown) {
  const { finishedAt, day, exercise, correct, total, details } = record(value);
  requireValid(integer(finishedAt) && Math.abs(finishedAt) <= 8.64e15);
  requireValid(integer(day) && Math.abs(day) <= 100_000_000);
  requireValid(exercise === 'name' || exercise === 'find' || exercise === 'find-all');
  requireValid(count(correct) && count(total) && total > 0 && correct <= total);
  const summary = { finishedAt, day, exercise, correct, total };
  if (details === undefined) return summary;
  const { answers, display } = record(details);
  requireValid((display === 'staff' || display === 'letters') && Array.isArray(answers) && answers.length === total);
  return { ...summary, details: { display, answers: answers.map(value => {
    const answer = record(value);
    const { correct, solved, mistakes, guitar, elapsedMs, targetCount, display: answerDisplay } = answer;
    requireValid(typeof correct === 'boolean' && typeof solved === 'boolean' && typeof guitar === 'boolean' && count(mistakes));
    requireValid(elapsedMs === undefined || count(elapsedMs));
    requireValid(answerDisplay === undefined || answerDisplay === 'letters' || answerDisplay === 'staff');
    requireValid(targetCount === undefined || (count(targetCount) && targetCount > 0));
    return { position: position(answer.position), selected: answer.selected === undefined ? undefined : position(answer.selected),
      correct, solved, mistakes, guitar, elapsedMs, targetCount, ...(answerDisplay ? { display: answerDisplay } : {}) };
  }) } };
}

function chordIds(value: unknown) {
  requireValid(Array.isArray(value));
  const catalog = getCatalog();
  return value.filter((id): id is string => typeof id === 'string' && catalog.some(chord => chord.id === id));
}

function chordHistory(value: unknown) {
  const { favorites, recent, popularExpanded } = record(value);
  requireValid(Array.isArray(favorites));
  return { favorites: normalizeChordFavorites(favorites), recent: [...new Set(chordIds(recent))].slice(0, 18),
    popularExpanded: popularExpanded !== false };
}

function rhythmPresets(value: unknown) {
  requireValid(Array.isArray(value));
  const ids = new Set<string>();
  return value.map(item => {
    const { id, name, settings } = record(item);
    requireValid(typeof id === 'string' && !!id && !ids.has(id) && typeof name === 'string' && !!name.trim());
    ids.add(id);
    return { id, name: name.trim(), settings: normalizeMetronome(record(settings)) };
  });
}

function normalizeValue(key: string, value: unknown) {
  if (key.startsWith(progressKeys.practice)) return practiceEntry(value);
  if (key.startsWith(progressKeys.learned)) {
    requireValid(/^[1-6]:(?:[0-9]|1[0-2])$/.test(key.slice(progressKeys.learned.length)) && value === 1);
    return 1;
  }
  if (key === progressKeys.chords) return chordHistory(value);
  if (key === progressKeys.rhythms) return rhythmPresets(value);
  if (key === progressKeys.tracks) {
    try { return readTracks(value); }
    catch { throw new InvalidProgressBackup('Invalid metronome tracks'); }
  }
  if (key === progressKeys.learningPath) return normalizeLearningProgress(record(value));
  const draft = record(value);
  requireValid(Array.isArray(draft.chordIds) && count(draft.bpm));
  return normalizeChordPractice(draft);
}

function normalizeRows(value: unknown): Row[] {
  requireValid(Array.isArray(value));
  const keys = new Set<string>();
  return value.map(row => {
    requireValid(Array.isArray(row) && row.length === 2);
    const [key, data] = row;
    requireValid(typeof key === 'string' && isProgressKey(key) && !keys.has(key));
    if (key.startsWith(progressKeys.practice)) {
      requireValid(/^-?\d+:[a-z0-9]*$/i.test(key.slice(progressKeys.practice.length)));
    }
    keys.add(key);
    return [key, normalizeValue(key, data)];
  });
}

export function createProgressBackup(rows: Row[]) {
  return JSON.stringify({ format, version: 1, entries: normalizeRows(rows) });
}

export function parseProgressBackup(contents: string) {
  requireValid(contents.length <= maxBackupBytes);
  let value: unknown;
  try { value = JSON.parse(contents); }
  catch { throw new InvalidProgressBackup('Invalid JSON'); }
  const container = record(value);
  requireValid(container.format === format && container.version === 1);
  return normalizeRows(container.entries);
}

// Existing immutable records and the current chord sequence take precedence.
export function mergeProgressBackup(existing: Row[], incoming: Row[]): Row[] {
  const stored = new Map(existing);
  const changes: Row[] = [];
  for (const [key, value] of incoming) {
    if (!stored.has(key)) {
      changes.push([key, key === progressKeys.rhythms ? disambiguatePresetNames(rhythmPresets(value)) : value]);
      continue;
    }
    const saved = stored.get(key);
    if (key === progressKeys.chords) {
      const local = chordHistory(saved);
      const imported = chordHistory(value);
      const favorites = normalizeChordFavorites([...local.favorites, ...imported.favorites]);
      const recent = [...new Set([...local.recent, ...imported.recent])].slice(0, 18);
      if (favorites.length !== local.favorites.length || recent.some((id, index) => id !== local.recent[index])) {
        changes.push([key, { ...local, favorites, recent }]);
      }
    } else if (key === progressKeys.learningPath) {
      const local = normalizeLearningProgress(saved);
      const imported = normalizeLearningProgress(value);
      const merged = normalizeLearningProgress({
        completed: [...local.completed, ...imported.completed],
        started: local.started || imported.started,
      });
      if (merged.completed.length > local.completed.length || merged.started !== local.started) {
        changes.push([key, merged]);
      }
    } else if (key === progressKeys.tracks) {
      const local = readTracks(saved);
      const ids = new Set(local.map(track => track.id));
      const added = readTracks(value).filter(track => !ids.has(track.id));
      if (added.length) changes.push([key, [...local, ...added]]);
    } else if (key === progressKeys.rhythms) {
      const local = rhythmPresets(saved);
      const ids = new Set(local.map(preset => preset.id));
      const added = rhythmPresets(value).filter(preset => !ids.has(preset.id));
      if (added.length) changes.push([key, disambiguatePresetNames([...local, ...added])]);
    }
  }
  return changes;
}
