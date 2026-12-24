import { chordName } from './chords.ts';
import { pitchClass, spelledPitch } from './intervals.ts';
import { strummingExercise } from './metronome.ts';
import type { StrummingExerciseId } from './metronome.ts';

export const maxChordProBytes = 64_000;

export type SongPart = { text: string; chord?: string };
export type SongWord = SongPart[];
export type SongLine = SongWord[];
export type SongSectionKind = 'intro' | 'verse' | 'chorus' | 'bridge' | 'outro' | 'section';
export type SongSection = { kind: SongSectionKind; label?: string; lines: SongLine[]; strum?: StrummingExerciseId };
export type ChordProSong = { title: string; artist?: string; key?: string; sections: SongSection[]; strum?: StrummingExerciseId };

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

function parseLine(line: string): SongLine {
  const words: SongLine = [];
  let word: SongWord = [];
  let chord: string | undefined;
  for (const match of line.matchAll(/\[([^\[\]\n]+)\]|[^\s[\]]+|\s+|[\[\]]/gu)) {
    const text = match[0];
    if (match[1] !== undefined) {
      if (chord) {
        word.push({ text: '', chord });
        words.push(word);
        word = [];
      }
      chord = match[1].trim() || undefined;
    } else if (/^\s/u.test(text)) {
      if (chord) word.push({ text: '', chord });
      if (word.length) words.push(word);
      word = [];
      chord = undefined;
    } else {
      word.push({ text, chord });
      chord = undefined;
    }
  }
  if (chord) word.push({ text: '', chord });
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
  let section: SongSection | undefined;
  let chorus: SongSection | undefined;
  let title = filename.replace(/\.(?:cho|crd|chopro|chordpro|pro)$/i, '');
  let artist: string | undefined;
  let key: string | undefined;
  let strum: StrummingExerciseId | undefined;
  for (const raw of source.replace(/^\uFEFF/u, '').split(/\r\n?|\n/u)) {
    const line = raw.trim();
    if (line.startsWith('#')) continue;
    const directive = /^\{([\w-]+)\s*(?::\s*(.*?))?\}$/u.exec(line);
    if (directive) {
      const name = directive[1].toLowerCase();
      const value = directive[2]?.trim();
      if (name === 'title' || name === 't') title = value || title;
      else if (name === 'artist' || name === 'subtitle' || name === 'st') artist = value || artist;
      else if (name === 'key') key = value || key;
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
        section = { kind: sectionStarts[name] ?? 'section', label: value || undefined, lines: [] };
        sections.push(section);
        if (section.kind === 'chorus') chorus = section;
      } else if (name.startsWith('end_of_') || ['eoc', 'eov', 'eob'].includes(name)) section = undefined;
      // Other directives are ignored. They don't contribute chords or lyric text.
      continue;
    }
    if (!line && !section?.lines.length) continue;
    if (!section) {
      section = { kind: 'section', lines: [] };
      sections.push(section);
    }
    section.lines.push(parseLine(line));
  }
  const populated = sections.filter(item => item.lines.some(line => line.length));
  if (!populated.some(item => item.lines.some(line => line.some(word =>
    word.some(part => part.chord && songChordNotes(part.chord)))))) throw new Error('No chord symbols found');
  return { title: title.trim() || 'ChordPro', artist, key, sections: populated, strum };
}
