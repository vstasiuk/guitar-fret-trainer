import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PracticeEntry } from './practiceHistory';

// A separate immutable record per session avoids rewriting or losing older results.
const prefix = 'practice-history.v1:';
const learnedPrefix = 'practice-learned.v1:';
let pending: Promise<void> = Promise.resolve();

function writeInOrder(action: () => Promise<void>) {
  const write = pending.then(action);
  pending = write.catch(() => undefined);
  return write;
}

export function savePractice(entry: PracticeEntry) {
  const key = prefix + entry.finishedAt + ':' + Math.random().toString(36).slice(2);
  return writeInOrder(() => AsyncStorage.setItem(key, JSON.stringify(entry)));
}

export function setLearnedPosition(positionKey: string, learned: boolean) {
  const key = learnedPrefix + positionKey;
  return writeInOrder(() => learned ? AsyncStorage.setItem(key, '1') : AsyncStorage.removeItem(key));
}

export async function loadLearnedPositions() {
  await pending;
  const keys = await AsyncStorage.getAllKeys();
  return new Set(keys.filter(key => key.startsWith(learnedPrefix)).map(key => key.slice(learnedPrefix.length)));
}

export async function loadPractice() {
  await pending;
  const keys = (await AsyncStorage.getAllKeys()).filter(key => key.startsWith(prefix));
  const rows = await AsyncStorage.multiGet(keys);
  return rows.flatMap(([, raw]) => raw ? [JSON.parse(raw) as PracticeEntry] : [])
    .sort((left, right) => right.finishedAt - left.finishedAt);
}
