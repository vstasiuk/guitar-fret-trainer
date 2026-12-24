import { getCatalog } from './chords.ts';
import type { Chord } from './chords.ts';

export type ChordFavorite = string | { chordId: string; frets: readonly number[] };

export function favoriteChordId(favorite: ChordFavorite) {
  return typeof favorite === 'string' ? favorite : favorite.chordId;
}

function findFingering(chord: Chord, frets: readonly unknown[]) {
  return chord.shapes.findIndex(shape =>
    shape.frets.length === frets.length && shape.frets.every((fret, index) => fret === frets[index]));
}

export function favoriteFingering(chord: Chord, favorite: ChordFavorite) {
  return typeof favorite === 'string' ? 0 : Math.max(0, findFingering(chord, favorite.frets));
}

export function favoriteKey(chord: Chord, favorite: ChordFavorite) {
  return chord.id + ':' + (chord.shapes[favoriteFingering(chord, favorite)]?.frets.join(',') ?? '');
}

export function normalizeChordFavorites(value: unknown): ChordFavorite[] {
  if (!Array.isArray(value)) return [];
  const catalog = getCatalog();
  const unique = new Map<string, ChordFavorite>();
  for (const entry of value) {
    const chordId = typeof entry === 'string' ? entry : entry?.chordId;
    const chord = catalog.find(item => item.id === chordId);
    if (!chord) continue;
    const index = Array.isArray(entry?.frets) ? findFingering(chord, entry.frets) : -1;
    const favorite = index >= 0 ? { chordId: chord.id, frets: chord.shapes[index].frets } : chord.id;
    const key = favoriteKey(chord, favorite);
    if (!unique.has(key)) unique.set(key, favorite);
  }
  return [...unique.values()];
}
