import AsyncStorage from '@react-native-async-storage/async-storage';
import { parseChordPro } from './chordPro';
import type { ChordProSong } from './chordPro';

type SongSource = { id: number; filename: string; source: string };
export type SavedSong = ChordProSong & { id: number };

const storageKey = 'imported-songs.v1';
let writes = Promise.resolve();

async function listSources(): Promise<SongSource[]> {
  const value = await AsyncStorage.getItem(storageKey);
  return value ? JSON.parse(value) : [];
}

export async function listImportedSongs(): Promise<SavedSong[]> {
  return (await listSources()).map(({ id, source, filename }) => ({ ...parseChordPro(source, filename), id }));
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
