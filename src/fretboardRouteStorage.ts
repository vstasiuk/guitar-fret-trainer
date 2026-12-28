import AsyncStorage from '@react-native-async-storage/async-storage';
import { defaultRoutePreferences, fretboardRoutes } from './fretboardRoutes';
import type { RouteInput, RoutePreferences, RouteStars } from './fretboardRoutes';
import { queueProgressOperation, waitForProgressWrites } from './progressStorageQueue';

const starsKey = 'fretboard-route-stars.v1';
const preferencesKey = 'fretboard-route-preferences.v1';
type RouteResults = Record<string, Partial<Record<RouteInput, RouteStars>>>;

function parseStar(value: unknown): RouteStars | undefined {
  return value === 1 || value === 2 || value === 3 ? value : undefined;
}

async function readStars(): Promise<RouteResults> {
  const raw = await AsyncStorage.getItem(starsKey);
  const stored = raw ? JSON.parse(raw) : {};
  if (!stored || typeof stored !== 'object') throw new Error('Invalid fretboard route progress');
  const stars: RouteResults = {};
  for (const { id } of fretboardRoutes) {
    const touch = Array.isArray(stored) ? (stored.includes(id) ? 2 : undefined) : parseStar(stored[id]?.touch);
    const guitar = Array.isArray(stored) ? undefined : parseStar(stored[id]?.guitar);
    if (touch || guitar) stars[id] = { touch, guitar };
  }
  return stars;
}

export async function loadFretboardRouteStars() {
  await waitForProgressWrites();
  return readStars();
}

export function saveFretboardRouteStar(id: string, input: RouteInput, score: RouteStars) {
  return queueProgressOperation(async () => {
    const stars = await readStars();
    if ((stars[id]?.[input] ?? 0) >= score) return stars;
    const updated = { ...stars, [id]: { ...stars[id], [input]: score } };
    await AsyncStorage.setItem(starsKey, JSON.stringify(updated));
    return updated;
  });
}

export async function loadRoutePreferences(): Promise<RoutePreferences> {
  await waitForProgressWrites();
  const raw = await AsyncStorage.getItem(preferencesKey);
  const saved = raw ? JSON.parse(raw) : null;
  return {
    input: saved?.input === 'guitar' ? 'guitar' : defaultRoutePreferences.input,
    format: saved?.format === 'staff' || saved?.format === 'letter' ? saved.format : defaultRoutePreferences.format,
  };
}

export function saveRoutePreferences(preferences: RoutePreferences) {
  return queueProgressOperation(() => AsyncStorage.setItem(preferencesKey, JSON.stringify(preferences)));
}
