import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PracticeEntry } from './practiceHistory';

// A separate immutable record per session avoids rewriting or losing older results.
const prefix = 'practice-history.v1:';
let pending: Promise<void> = Promise.resolve();

export function savePractice(entry: PracticeEntry) {
  const key = prefix + entry.finishedAt + ':' + Math.random().toString(36).slice(2);
  const write = pending.then(() => AsyncStorage.setItem(key, JSON.stringify(entry)));
  pending = write.catch(() => undefined);
  return write;
}

export async function loadPractice() {
  await pending;
  const keys = (await AsyncStorage.getAllKeys()).filter(key => key.startsWith(prefix));
  const rows = await AsyncStorage.multiGet(keys);
  return rows.flatMap(([, raw]) => raw ? [JSON.parse(raw) as PracticeEntry] : [])
    .sort((left, right) => right.finishedAt - left.finishedAt);
}
