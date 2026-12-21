import type { Language } from './music.ts';

export const clefExamples = [
  { glyph: 'treble', line: 2 },
  { glyph: 'bass', line: 4 },
  { glyph: 'c', line: 3 },
  { glyph: 'c', line: 4 },
] as const;

export const clefTheoryText = {
  uk: {
    names: ['Скрипковий ключ', 'Басовий ключ', 'Альтовий ключ', 'Теноровий ключ'],
    pitches: { treble: 'Соль (G4)', bass: 'Фа (F3)', c: 'Середнє до (C4)' },
    line: (n: number) => `${n}-а лінія знизу`,
    guitar: 'Гітарні партії зазвичай записують у скрипковому ключі.',
    alias: 'ключ соль ключ фа ключ до',
  },
  en: {
    names: ['Treble clef', 'Bass clef', 'Alto clef', 'Tenor clef'],
    pitches: { treble: 'G4', bass: 'F3', c: 'Middle C (C4)' },
    line: (n: number) => `Line ${n} from the bottom`,
    guitar: 'Guitar music usually uses the treble clef.',
    alias: 'G clef F clef C clef',
  },
  de: {
    names: ['Violinschlüssel', 'Bassschlüssel', 'Altschlüssel', 'Tenorschlüssel'],
    pitches: { treble: 'G4', bass: 'F3', c: 'Mittleres C (C4)' },
    line: (n: number) => `${n}. Linie von unten`,
    guitar: 'Gitarrennoten stehen gewöhnlich im Violinschlüssel.',
    alias: 'G-Schlüssel F-Schlüssel C-Schlüssel',
  },
  fr: {
    names: ['Clé de sol', 'Clé de fa', 'Clé d’ut alto', 'Clé d’ut ténor'],
    pitches: { treble: 'Sol (G4)', bass: 'Fa (F3)', c: 'Do central (C4)' },
    line: (n: number) => `${n}e ligne en partant du bas`,
    guitar: 'Les partitions de guitare utilisent généralement la clé de sol.',
    alias: 'clé d’ut',
  },
  es: {
    names: ['Clave de sol', 'Clave de fa', 'Clave de do en tercera', 'Clave de do en cuarta'],
    pitches: { treble: 'Sol (G4)', bass: 'Fa (F3)', c: 'Do central (C4)' },
    line: (n: number) => `Línea ${n} desde abajo`,
    guitar: 'La música para guitarra suele escribirse en clave de sol.',
    alias: 'clave de alto clave de tenor',
  },
} as const satisfies Record<Language, {
  names: readonly [string, string, string, string];
  pitches: Record<(typeof clefExamples)[number]['glyph'], string>;
  line: (n: number) => string;
  guitar: string;
  alias: string;
}>;
