import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chordDiagramStart, getCatalog } from '../src/chords.ts';
import { favoriteFingering, normalizeChordFavorites } from '../src/chordFavorites.ts';
import { createProgressBackup, mergeProgressBackup, parseProgressBackup } from '../src/progressBackup.ts';
import { progressKeys } from '../src/progressStorageKeys.ts';

const am = getCatalog().find(chord => chord.id === 'Am')!;
const amAtSeven = { chordId: 'Am', frets: am.shapes.find(shape => chordDiagramStart(shape.frets) === 7)!.frets };
const amAtFive = { chordId: 'Am', frets: am.shapes.find(shape => chordDiagramStart(shape.frets) === 5)!.frets };

test('a saved Am fingering opens on fret seven and remains distinct from the other positions', () => {
  const favorites = normalizeChordFavorites(['Am', amAtSeven, amAtFive, amAtSeven,
    { chordId: 'Am', frets: am.shapes[0].frets }]);
  assert.deepEqual(favorites, ['Am', amAtSeven, amAtFive]);
  assert.deepEqual(favorites.map(item => chordDiagramStart(am.shapes[favoriteFingering(am, item)].frets)), [1, 7, 5]);
});

test('a backup round trip keeps the exact frets and merges different fingerings of a chord', () => {
  const backup = parseProgressBackup(createProgressBackup([
    [progressKeys.chords, { favorites: [amAtSeven, amAtFive], recent: [] }],
  ]));
  assert.deepEqual(backup[0][1], { favorites: [amAtSeven, amAtFive], recent: [], popularExpanded: true });
  const merged = mergeProgressBackup([[progressKeys.chords, { favorites: ['Am', amAtFive], recent: [] }]], backup);
  assert.deepEqual(merged[0][1], { favorites: ['Am', amAtFive, amAtSeven], recent: [], popularExpanded: true });
});
