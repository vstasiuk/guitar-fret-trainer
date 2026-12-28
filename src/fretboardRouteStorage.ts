import AsyncStorage from '@react-native-async-storage/async-storage';
import { fretboardRoutes } from './fretboardRoutes';
import { queueProgressOperation, waitForProgressWrites } from './progressStorageQueue';

const key = 'fretboard-route-stars.v1';

async function readStars(): Promise<string[]> {
  const raw = await AsyncStorage.getItem(key);
  const stored: unknown = raw ? JSON.parse(raw) : [];
  if (!Array.isArray(stored)) throw new Error('Invalid fretboard route progress');
  return fretboardRoutes.filter(route => stored.includes(route.id)).map(route => route.id);
}

export async function loadFretboardRouteStars() {
  await waitForProgressWrites();
  return readStars();
}

export function saveFretboardRouteStar(id: string) {
  return queueProgressOperation(async () => {
    const stars = await readStars();
    if (stars.includes(id)) return stars;
    const updated = [...stars, id];
    await AsyncStorage.setItem(key, JSON.stringify(updated));
    return updated;
  });
}
