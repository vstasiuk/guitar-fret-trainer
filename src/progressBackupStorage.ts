import AsyncStorage from '@react-native-async-storage/async-storage';
import { createProgressBackup, mergeProgressBackup, parseProgressBackup } from './progressBackup';
import { isProgressKey, progressKeys } from './progressStorageKeys';
import { queueProgressOperation } from './progressStorageQueue';

async function readRows() {
  const keys = (await AsyncStorage.getAllKeys()).filter(isProgressKey);
  if (!keys.length) return [];
  return (await AsyncStorage.multiGet(keys)).flatMap(([key, value]) => value === null
    ? [] : [[key, JSON.parse(value)] as [string, unknown]]);
}

export function exportProgress() {
  return queueProgressOperation(async () => createProgressBackup(await readRows()));
}

export function importProgress(contents: string) {
  const incoming = parseProgressBackup(contents);
  return queueProgressOperation(async () => {
    const updates = mergeProgressBackup(await readRows(), incoming);
    if (updates.length) await AsyncStorage.multiSet(updates.map(([key, value]) => [key, JSON.stringify(value)]));
    return updates.filter(([key]) => key.startsWith(progressKeys.practice)).length;
  });
}
