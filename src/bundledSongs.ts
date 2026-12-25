import type { ChordProSong } from './chordPro.ts';

export type BundledSong = ChordProSong & { id: string };

export const bundledSongs: readonly BundledSong[] = [];
