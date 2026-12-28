import { chordName, getCatalog } from './chords.ts';
import { pitchClass, spelledPitch } from './intervals.ts';
import { strummingExercise } from './metronome.ts';
import type { StrummingExerciseId } from './metronome.ts';

export const maxChordProBytes = 64_000;

export type SongPart = { text: string; chord?: string; fret?: number };
export type SongWord = SongPart[];
export type SongLine = SongWord[];
export type SongSectionKind = 'intro' | 'verse' | 'chorus' | 'bridge' | 'outro' | 'section';
export type SongSection = { kind: SongSectionKind; label?: string; lines: SongLine[]; strum?: StrummingExerciseId };
type SongCapo = { fret?: number };
export type ChordProSong = { title: string; artist?: string; key?: string; sections: SongSection[]; strum?: StrummingExerciseId; capo?: SongCapo };

export function songChordNotes(symbol: string) {
  const normalized = symbol.replaceAll('♯', '#').replaceAll('♭', 'b');
  const match = /^([A-G])([#b]?)([^/]*?)(?:\/([A-G])([#b]?))?$/.exec(normalized);
  if (!match || !/^(?:[a-zA-Z0-9#+°øΔ()-])*$/u.test(match[3])) return;
  const [, root, accidental, suffix, bass, bassAccidental] = match;
  const pitch = (letter: string, sign: string) =>
    spelledPitch(letter + sign.replace('#', '♯').replace('b', '♭'));
  return { root: pitch(root, accidental), suffix, accidental,
    bass: bass ? pitch(bass, bassAccidental) : undefined, bassAccidental };
}

export function transposeSongChord(symbol: string, semitones: number, preferFlats = false) {
  if (!semitones) return symbol;
  const chord = songChordNotes(symbol);
  if (!chord) return symbol;
  const transpose = (root: number, accidental: string) =>
    chordName({ root: pitchClass(root + semitones), suffix: '' },
      accidental === 'b' || (accidental !== '#' && preferFlats));
  return transpose(chord.root, chord.accidental) + chord.suffix +
    (chord.bass === undefined ? '' : '/' + transpose(chord.bass, chord.bassAccidental ?? ''));
}

function validFret(fret: number) {
  return Number.isInteger(fret) && fret >= 1 && fret <= 24;
}

export function transposeSongChordFret(fret: number | undefined, semitones: number) {
  if (fret === undefined) return;
  const position = fret + semitones;
  return validFret(position) ? position : undefined;
}

export function songChordFingerings(symbol: string, fret?: number) {
  const chord = songChordNotes(symbol);
  const shapes = chord && chord.bass === undefined
    ? getCatalog().find(item => item.root === chord.root && item.suffix === chord.suffix)?.shapes ?? []
    : [];
  const preferred = fret === undefined ? undefined
    : shapes.find(shape => Math.min(...shape.frets.filter(value => value > 0)) === fret);
  return { shapes: preferred ? [preferred, ...shapes.filter(shape => shape !== preferred)] : shapes,
    matchedFret: preferred ? fret : undefined };
}

function songPart(text: string, chord?: string): SongPart {
  const tagged = chord && /^(.*?)\s*@\s*(\d+)$/u.exec(chord);
  if (!tagged || !songChordNotes(tagged[1])) return { text, chord };
  const fret = Number(tagged[2]);
  return { text, chord: tagged[1], ...(validFret(fret) ? { fret } : {}) };
}

const romanFrets = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII',
  'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI', 'XXII', 'XXIII', 'XXIV'];

const capoWord = /(?<!\p{L})(?:capo|capodastre|kapodaster|cejilla|каподастр(?:а|ом)?)(?!\p{L})/iu;
const noCapo = /(?<!\p{L})(?:no|without|ohne|sans|sin|без)\s*$/iu;

function capoFret(value: string) {
  if (!/^(?:\d+|[IVX]+)$/iu.test(value)) return;
  const fret = /^\d+$/u.test(value) ? Number(value) : romanFrets.indexOf(value.toUpperCase()) + 1;
  if (value === '0' || validFret(fret)) return fret;
}

function capoNote(text: string): SongCapo | undefined {
  const match = capoWord.exec(text);
  if (!match) return;
  if (noCapo.test(text.slice(0, match.index))) return { fret: 0 };
  const placement = /^[\s:–—-]*(?:(?:on|at|auf|à|en|на)\s+)?(?:(?:the|dem|la|el)\s+)?(?:(?:fret|bund|case|traste|ладі?)\s+)?(\d+|[IVX]+)(?:(?:st|nd|rd|th|er|e|º)|\.(?=\s)|-(?:й|му))?(?![\p{L}\p{N}])/iu
    .exec(text.slice(match.index + match[0].length));
  const fret = placement && capoFret(placement[1]);
  return typeof fret === 'number' ? { fret } : {};
}

function positionNotes(line: string) {
  const positions = new Map<string, number>();
  for (const item of line.split(',')) {
    const match = /^([^()]+?)\s*\(([IVX]+|\d+)\s+лад\)$/iu.exec(item.trim());
    if (!match || !songChordNotes(match[1])) return;
    const fret = /^\d+$/u.test(match[2]) ? Number(match[2]) : romanFrets.indexOf(match[2].toUpperCase()) + 1;
    if (!validFret(fret)) return;
    positions.set(match[1], fret);
  }
  return positions;
}

function parseLine(line: string): SongLine {
  const words: SongLine = [];
  let word: SongWord = [];
  let chord: string | undefined;
  for (const match of line.matchAll(/\[([^\[\]\n]+)\]|[^\s[\]]+|\s+|[\[\]]/gu)) {
    const text = match[0];
    if (match[1] !== undefined) {
      if (chord) {
        word.push(songPart('', chord));
        words.push(word);
        word = [];
      }
      chord = match[1].trim() || undefined;
    } else if (/^\s/u.test(text)) {
      if (chord) word.push(songPart('', chord));
      if (word.length) words.push(word);
      word = [];
      chord = undefined;
    } else {
      word.push(songPart(text, chord));
      chord = undefined;
    }
  }
  if (chord) word.push(songPart('', chord));
  if (word.length) words.push(word);
  return words;
}

const sectionStarts: Record<string, SongSectionKind> = {
  start_of_intro: 'intro', start_of_verse: 'verse', sov: 'verse', start_of_chorus: 'chorus',
  soc: 'chorus', start_of_bridge: 'bridge', sob: 'bridge', start_of_outro: 'outro',
};

export function parseChordPro(source: string, filename: string): ChordProSong {
  if (source.length > maxChordProBytes || /\u0000|\uFFFD/u.test(source)) throw new Error('Invalid ChordPro text');
  const sections: SongSection[] = [];
  const sectionPositions = new Map<SongSection, Map<string, number>>();
  let section: SongSection | undefined;
  let chorus: SongSection | undefined;
  let title = filename.replace(/\.(?:cho|crd|chopro|chordpro|pro)$/i, '');
  let artist: string | undefined;
  let key: string | undefined;
  let strum: StrummingExerciseId | undefined;
  let capoDirective: number | undefined;
  let capoMention: SongCapo | undefined;
  for (const raw of source.replace(/^\uFEFF/u, '').split(/\r\n?|\n/u)) {
    const line = raw.trim();
    if (line.startsWith('#')) {
      if (capoMention?.fret === undefined) capoMention = capoNote(line.slice(1)) ?? capoMention;
      continue;
    }
    const directive = /^\{([\w-]+)\s*(?::\s*(.*?))?\}$/u.exec(line);
    if (directive) {
      const name = directive[1].toLowerCase();
      const value = directive[2]?.trim();
      if (name === 'title' || name === 't') title = value || title;
      else if (name === 'artist' || name === 'subtitle' || name === 'st') artist = value || artist;
      else if (name === 'key') key = value || key;
      else if (name === 'capo' && value) capoDirective = capoFret(value) ?? capoDirective;
      else if (name === 'strum') {
        const exercise = strummingExercise(value?.toLowerCase());
        if (exercise && section) section.strum = exercise;
        else if (exercise) strum = exercise;
      }
      else if (name === 'chorus' && chorus?.lines.length) {
        sections.push({ ...chorus, label: value || chorus.label });
        section = undefined;
      }
      else if (Object.hasOwn(sectionStarts, name) || name === 'comment' || name === 'c') {
        if (value && (name === 'comment' || name === 'c') && capoMention?.fret === undefined) {
          capoMention = capoNote(value) ?? capoMention;
        }
        section = { kind: sectionStarts[name] ?? 'section', label: value || undefined, lines: [] };
        sections.push(section);
        if (section.kind === 'chorus') chorus = section;
      } else if (name.startsWith('end_of_') || ['eoc', 'eov', 'eob'].includes(name)) section = undefined;
      // Other directives are ignored. They don't contribute chords or lyric text.
      continue;
    }
    if (!line && !section?.lines.length) continue;
    if (!section && capoWord.exec(line)?.index === 0) {
      const note = capoNote(line);
      if (note?.fret !== undefined) {
        if (capoMention?.fret === undefined) capoMention = note;
        continue;
      }
    }
    if (!section) {
      section = { kind: 'section', lines: [] };
      sections.push(section);
    }
    const positions = line.includes('(') ? positionNotes(line) : undefined;
    if (positions) sectionPositions.set(section, new Map([...(sectionPositions.get(section) ?? []), ...positions]));
    else section.lines.push(parseLine(line));
  }
  for (const [annotated, positions] of sectionPositions) {
    for (const part of annotated.lines.flat(2)) {
      if (part.chord && part.fret === undefined) {
        const fret = positions.get(part.chord);
        if (fret !== undefined) part.fret = fret;
      }
    }
  }
  const populated = sections.filter(item => item.lines.some(line => line.length));
  if (!populated.some(item => item.lines.some(line => line.some(word =>
    word.some(part => part.chord && songChordNotes(part.chord)))))) throw new Error('No chord symbols found');
  const capo = capoDirective === undefined ? capoMention : { fret: capoDirective };
  return { title: title.trim() || 'ChordPro', artist, key, sections: populated, strum, ...(capo && { capo }) };
}
