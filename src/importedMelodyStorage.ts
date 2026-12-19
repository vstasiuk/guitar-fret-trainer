import AsyncStorage from '@react-native-async-storage/async-storage';
import { MusicXmlImportError } from './musicXml';
import type { ImportedMelody } from './musicXml';

type SavedMelody = ImportedMelody & { key: number };

const storageKey = 'imported-melodies.v1';
let writes = Promise.resolve();

export async function listImportedMelodies(): Promise<SavedMelody[]> {
  const value = await AsyncStorage.getItem(storageKey);
  return value ? JSON.parse(value) : [];
}

export function saveImportedMelody(work: ImportedMelody) {
  const saving = writes.then(async () => {
    const previous = await listImportedMelodies();
    const key = (previous.at(-1)?.key ?? 0) + 1;
    const next = [...previous, { ...work, key }];
    const serialized = JSON.stringify(next);
    if (serialized.length > 500_000) throw new MusicXmlImportError('libraryFull');
    await AsyncStorage.setItem(storageKey, serialized);
    return next;
  });
  writes = saving.then(() => undefined, () => undefined);
  return saving;
}
