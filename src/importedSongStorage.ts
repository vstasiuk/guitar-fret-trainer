import AsyncStorage from '@react-native-async-storage/async-storage';
import { parseChordPro } from './chordPro';
import type { ChordProSong } from './chordPro';
import { parseMyChordsBookmark } from './myChords';
import type { MyChordsBookmark } from './myChords';

type SongSource = { id: number; filename: string; source: string };
export type SavedSong = ChordProSong & { id: number };

const storageKey = 'imported-songs.v1';
const repertoireKey = 'song-repertoire.v1';
const bookmarksKey = 'mychords-bookmarks.v1';
let writes = Promise.resolve();

async function listSources(): Promise<SongSource[]> {
  const value = await AsyncStorage.getItem(storageKey);
  return value ? JSON.parse(value) : [];
}

export async function listImportedSongs(): Promise<SavedSong[]> {
  return (await listSources()).map(({ id, source, filename }) => ({ ...parseChordPro(source, filename), id }));
}

export async function listRepertoire(): Promise<string[]> {
  const stored = await AsyncStorage.getItem(repertoireKey);
  const ids: unknown = stored ? JSON.parse(stored) : [];
  if (!Array.isArray(ids)) throw new Error('Invalid song repertoire');
  return [...new Set(ids.filter((id): id is string => typeof id === 'string'))];
}

export function setSongInRepertoire(id: string, included: boolean) {
  const saving = writes.then(async () => {
    const ids = await listRepertoire();
    if (ids.includes(id) === included) return ids;
    const next = included ? [...ids, id] : ids.filter(savedId => savedId !== id);
    await AsyncStorage.setItem(repertoireKey, JSON.stringify(next));
    return next;
  });
  writes = saving.then(() => undefined, () => undefined);
  return saving;
}

export async function listMyChordsBookmarks(): Promise<MyChordsBookmark[]> {
  const raw = await AsyncStorage.getItem(bookmarksKey);
  const entries = raw ? JSON.parse(raw) : [];
  if (!Array.isArray(entries)) throw new Error('Invalid MyChords bookmarks');
  return entries.map(entry => {
    const parsed = typeof entry?.url === 'string' && typeof entry.title === 'string'
      ? parseMyChordsBookmark(entry.url, entry.title) : undefined;
    if (!parsed) throw new Error('Invalid MyChords bookmark');
    return parsed;
  });
}

function writeMyChordsBookmarks(update: (previous: MyChordsBookmark[]) => MyChordsBookmark[]) {
  const saving = writes.then(async () => {
    const previous = await listMyChordsBookmarks();
    const next = update(previous);
    if (next !== previous) await AsyncStorage.setItem(bookmarksKey, JSON.stringify(next));
    return next;
  });
  writes = saving.then(() => undefined, () => undefined);
  return saving;
}

export function saveMyChordsBookmark(bookmark: MyChordsBookmark) {
  return writeMyChordsBookmarks(previous => previous.some(item => item.url === bookmark.url)
    ? previous.map(item => item.url === bookmark.url ? bookmark : item) : [...previous, bookmark]);
}

export function removeMyChordsBookmark(url: string) {
  return writeMyChordsBookmarks(previous => previous.filter(item => item.url !== url));
}

export function saveImportedSong(filename: string, source: string) {
  const saving = writes.then(async () => {
    const song = parseChordPro(source, filename);
    const previous = await listSources();
    const duplicate = previous.find(item => item.source === source && item.filename === filename);
    if (duplicate) return { ...song, id: duplicate.id };
    const id = (previous.at(-1)?.id ?? 0) + 1;
    const serialized = JSON.stringify([...previous, { id, filename, source }]);
    if (serialized.length > 500_000) throw new Error('Song library is full');
    await AsyncStorage.setItem(storageKey, serialized);
    return { ...song, id };
  });
  writes = saving.then(() => undefined, () => undefined);
  return saving;
}
