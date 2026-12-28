export const strings = [
  { name: 'E', number: 1, openPitch: 64 },
  { name: 'B', number: 2, openPitch: 59 },
  { name: 'G', number: 3, openPitch: 55 },
  { name: 'D', number: 4, openPitch: 50 },
  { name: 'A', number: 5, openPitch: 45 },
  { name: 'E', number: 6, openPitch: 40 },
] as const;

export const frets = Array.from({ length: 13 }, (_, fret) => fret);
export const naturalNotes = [0, 2, 4, 5, 7, 9, 11];
export const chromaticNotes = Array.from({ length: 12 }, (_, note) => note);

const sharpNames = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const flatNames = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const naturalNoteColors: Partial<Record<number, string>> = {
  0: '#A52D43',
  2: '#9A4213',
  4: '#796000',
  5: '#2F6B35',
  7: '#006D74',
  9: '#2E55A3',
  11: '#713E96',
};

export type Notation = 'sharp' | 'flat' | 'both';
export type NoteDisplay = 'letters' | 'staff';
export const noteFormats = ['both', 'letter', 'staff'] as const;
export type NoteFormat = typeof noteFormats[number];

function isNoteFormat(value: unknown): value is NoteFormat {
  return value === 'both' || value === 'letter' || value === 'staff';
}
export type Language = 'uk' | 'en' | 'de' | 'fr' | 'es';

export const noteSyllables = {
  uk: ['до', 'ре', 'мі', 'фа', 'соль', 'ля', 'сі'],
  en: ['do', 're', 'mi', 'fa', 'sol', 'la', 'ti'],
  de: ['do', 're', 'mi', 'fa', 'sol', 'la', 'si'],
  fr: ['do', 'ré', 'mi', 'fa', 'sol', 'la', 'si'],
  es: ['do', 're', 'mi', 'fa', 'sol', 'la', 'si'],
} as const satisfies Record<Language, readonly string[]>;

function isLanguage(code: unknown): code is Language {
  return code === 'uk' || code === 'en' || code === 'de' || code === 'fr' || code === 'es';
}
export type Exercise = 'name' | 'find' | 'find-all';
export type CourseMode = 'basic' | 'advanced';
export type StringNumber = (typeof strings)[number]['number'];
export type Position = { string: StringNumber; fret: number; note: number; pitch: number };
export type NoteSearch = { found: Position[]; mistake?: Position; hadMistake: boolean };
export type Settings = {
  language: Language;
  mode: CourseMode;
  notation: Notation;
  noteDisplay: NoteDisplay;
  findPromptDisplay?: NoteFormat;
  nameAnswerFormat?: NoteFormat;
  nameStaff?: boolean;
  guitarStaff: boolean;
  guitarAutoAdvance: boolean;
  touchAutoAdvance: boolean;
  restartMelodyOnMistake: boolean;
  touchFindStaff?: boolean;
  noteColors: boolean;
  noteSound: boolean;
  findMode: 'string' | 'all';
  findInput: 'touch' | 'guitar';
  strings: StringNumber[];
  first: number;
  last: number;
};

export const defaults: Settings = {
  language: 'en',
  mode: 'basic',
  notation: 'sharp',
  noteDisplay: 'letters',
  guitarStaff: true,
  guitarAutoAdvance: true,
  touchAutoAdvance: true,
  restartMelodyOnMistake: false,
  noteColors: true,
  noteSound: true,
  findMode: 'string',
  findInput: 'touch',
  strings: strings.map(({ number }) => number),
  first: 0,
  last: 5,
};

function defaultNoteFormat(settings: Settings): NoteFormat {
  return settings.noteDisplay === 'staff' ? 'staff' : 'both';
}

export function getFindPromptDisplay(settings: Settings): NoteFormat {
  return settings.findPromptDisplay ?? defaultNoteFormat(settings);
}

export function getNameAnswerFormat(settings: Settings): NoteFormat {
  return settings.nameAnswerFormat ?? defaultNoteFormat(settings);
}

export function exerciseAnswerDisplay(settings: Settings, exercise: Exercise): NoteDisplay {
  const format = exercise === 'name' ? getNameAnswerFormat(settings) : getFindPromptDisplay(settings);
  return format === 'staff' ? 'staff' : 'letters';
}

export function isFindStaffVisible(settings: Settings, guitar: boolean) {
  if (getFindPromptDisplay(settings) === 'staff') return true;
  return guitar ? settings.guitarStaff : settings.touchFindStaff ?? (settings.noteDisplay === 'staff');
}

export function localizedNoteName(note: string, language: Language) {
  if (language === 'uk') return ukrainianNoteName(note);
  const syllable = noteSyllables[language]['CDEFGAB'.indexOf(note[0])];
  const accidental = note.match(/[♯♭]+/)?.[0] ?? '';
  return syllable ? syllable + accidental : undefined;
}

export function formattedNote(name: string, language: Language, display: NoteFormat) {
  if (display === 'staff') return undefined;
  if (display === 'letter') return name;
  return name.split(' / ').map(part => {
    const syllable = localizedNoteName(part, language);
    return syllable ? `${part} (${syllable})` : part;
  }).join(' / ');
}

export function noteLabel(note: number, notation: Notation) {
  const sharp = sharpNames[note];
  const flat = flatNames[note];

  if (notation === 'flat') return flat;
  if (notation === 'both' && sharp !== flat) return `${sharp} / ${flat}`;
  return sharp;
}

export function soundingNoteLabel(pitch: number, notation: Notation) {
  const octave = Math.floor(pitch / 12) - 1;
  return noteLabel(pitch % 12, notation).split(' / ').map(name => name + octave).join(' / ');
}

export function ukrainianNoteName(name: string) {
  const ukrainian = noteSyllables.uk['CDEFGAB'.indexOf(name[0])];
  const marks = name.match(/[♯♭]+/)?.[0] ?? '';
  const accidental = marks.startsWith('♯') ? 'дієз' : 'бемоль';
  const suffix = marks.length > 1 ? '-дубль-' + accidental : marks.length ? '-' + accidental : '';
  return ukrainian ? ukrainian + suffix : undefined;
}

export function showNoteNames(label: string, language: Language) {
  if (language !== 'uk') return label;
  return label.split(' / ').map(name => {
    const ukrainian = ukrainianNoteName(name);
    return ukrainian ? `${name} (${ukrainian})` : name;
  }).join(' / ');
}

export function noteColor(note: number) {
  return naturalNoteColors[note];
}

export function positionAt(string: StringNumber, fret: number): Position {
  const pitch = strings[string - 1].openPitch + fret;
  return { string, fret, note: pitch % 12, pitch };
}

export function samePosition(left: Position, right: Position) {
  return left.string === right.string && left.fret === right.fret;
}

export function positionKey(position: Position) {
  return `${position.string}:${position.fret}`;
}

export function sameStringAndNote(left: Position, right: Position) {
  return left.string === right.string && left.note === right.note;
}

export function matchesFindPosition(target: Position, position: Position, exercise: 'find' | 'find-all', display: NoteDisplay) {
  if (display === 'staff') {
    return target.pitch === position.pitch && (exercise === 'find-all' || target.string === position.string);
  }
  return exercise === 'find-all' ? target.note === position.note : sameStringAndNote(target, position);
}

export function availablePositions(settings: Settings) {
  return settings.strings
    .flatMap((string) => frets.slice(settings.first, settings.last + 1)
      .map((fret) => positionAt(string, fret)))
    .filter(({ note }) => settings.mode === 'advanced' || naturalNotes.includes(note));
}

export function selectNotePosition(search: NoteSearch, position: Position, targets: readonly Position[]): NoteSearch {
  if (search.found.length === targets.length || search.found.some((found) => samePosition(found, position))) {
    return search;
  }
  if (!targets.some((target) => samePosition(target, position))) {
    return { ...search, mistake: position, hadMistake: true };
  }
  return { found: [...search.found, position], hadMistake: search.hadMistake };
}

export function questionKey(position: Position, exercise: Exercise, display: NoteDisplay, guitar: boolean) {
  if (exercise === 'name') return positionKey(position);
  const note = guitar || display === 'staff' ? position.pitch : position.note;
  return exercise === 'find' && !guitar ? `${position.string}:${note}` : String(note);
}

export function makeQuestions(
  settings: Settings,
  exercise: Exercise,
  count = 10,
  random = Math.random,
): Position[] {
  const positions = availablePositions(settings);
  const guitar = exercise === 'find' && settings.findInput === 'guitar';
  const candidates = exercise === 'name' ? positions : [...new Map(positions.map(position =>
    [questionKey(position, exercise, exerciseAnswerDisplay(settings, exercise), guitar), position] as const)).values()];

  const questions: Position[] = [];
  while (questions.length < count && candidates.length > 0) {
    const shuffled = [...candidates];
    for (let index = shuffled.length - 1; index > 0; index--) {
      const swap = Math.floor(random() * (index + 1));
      [shuffled[index], shuffled[swap]] = [shuffled[swap], shuffled[index]];
    }

    const previous = questions.at(-1);
    if (previous && shuffled.length > 1 && samePosition(previous, shuffled[0])) {
      [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
    }

    questions.push(...shuffled.slice(0, count - questions.length));
  }

  return questions;
}

export function preferredLanguage(languageCodes: readonly (string | null)[]): Language {
  for (const locale of languageCodes) {
    const language = locale?.trim().toLowerCase().split(/[-_]/u)[0];
    if (language === 'ru') return 'uk';
    if (isLanguage(language)) return language;
  }
  return defaults.language;
}

export function readSettings(raw: string | null, fallbackLanguage = defaults.language): Settings {
  const fallback = { ...defaults, language: fallbackLanguage };
  if (!raw) return fallback;

  const value = JSON.parse(raw) as Partial<Settings> | null;
  if (!value || typeof value !== 'object') return fallback;
  const selected = strings.map(({ number }) => number)
    .filter((number) => Array.isArray(value.strings) && value.strings.includes(number));
  const first = typeof value.first === 'number' && frets.includes(value.first)
    ? value.first
    : defaults.first;
  const last = typeof value.last === 'number' && frets.includes(value.last)
    ? value.last
    : defaults.last;

  return {
    language: isLanguage(value.language) ? value.language : fallbackLanguage,
    mode: value.mode === 'advanced' ? 'advanced' : 'basic',
    notation: value.notation === 'flat' || value.notation === 'both' ? value.notation : 'sharp',
    noteDisplay: value.noteDisplay === 'staff' ? 'staff' : defaults.noteDisplay,
    ...(isNoteFormat(value.findPromptDisplay) ? { findPromptDisplay: value.findPromptDisplay } : {}),
    ...(isNoteFormat(value.nameAnswerFormat) ? { nameAnswerFormat: value.nameAnswerFormat } : {}),
    ...(typeof value.nameStaff === 'boolean' ? { nameStaff: value.nameStaff } : {}),
    guitarStaff: typeof value.guitarStaff === 'boolean' ? value.guitarStaff : defaults.guitarStaff,
    guitarAutoAdvance: typeof value.guitarAutoAdvance === 'boolean' ? value.guitarAutoAdvance : defaults.guitarAutoAdvance,
    touchAutoAdvance: typeof value.touchAutoAdvance === 'boolean' ? value.touchAutoAdvance : defaults.touchAutoAdvance,
    restartMelodyOnMistake: value.restartMelodyOnMistake === true,
    ...(typeof value.touchFindStaff === 'boolean' ? { touchFindStaff: value.touchFindStaff } : {}),
    noteColors: typeof value.noteColors === 'boolean' ? value.noteColors : defaults.noteColors,
    noteSound: typeof value.noteSound === 'boolean' ? value.noteSound : defaults.noteSound,
    findMode: value.findMode === 'all' ? 'all' : defaults.findMode,
    findInput: value.findInput === 'guitar' ? 'guitar' : defaults.findInput,
    strings: selected.length ? selected : defaults.strings,
    first: Math.min(first, last),
    last: Math.max(first, last),
  };
}
