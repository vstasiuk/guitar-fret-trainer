import { positionAt, samePosition, strings } from './music.ts';
import type { Language, Position } from './music.ts';
import { examples } from './theory.ts';
import type { FretboardTheoryTopic } from './theory.ts';

export type TheoryQuestion =
  | { kind: 'note' | 'written'; target: Position }
  | { kind: 'unison' | 'octave'; source: Position; target: Position }
  | { kind: 'interval'; source: Position; target: Position }
  | { kind: 'degree'; source: Position; target: Position; degree: number };

function pairs(kind: 'unison' | 'octave' | 'interval', examples: readonly (readonly [Position, Position])[]): TheoryQuestion[] {
  return examples.map(([source, target]) => ({ kind, source, target }));
}

function degrees(scale: readonly Position[], steps: readonly number[]): TheoryQuestion[] {
  return steps.map(degree => ({ kind: 'degree', source: scale[0], target: scale[degree - 1], degree }));
}

function writtenNotes(positions: readonly Position[]): TheoryQuestion[] {
  return positions.map(target => ({ kind: 'written', target }));
}

const intervalQuestionsByDistance = Array.from({ length: 11 }, (_, index) => {
  const distance = index + 1;
  return strings.flatMap(({ number }) =>
    Array.from({ length: 13 - distance }, (_, fret) => ({
      kind: 'interval' as const,
      source: positionAt(number, fret),
      target: positionAt(number, fret + distance),
    })));
});

export function makeIntervalPracticeQuestions(previous: readonly TheoryQuestion[] = [], random = Math.random) {
  const remainingDistances = [...intervalQuestionsByDistance];
  return Array.from({ length: 8 }, () => {
    const [pool] = remainingDistances.splice(Math.floor(random() * remainingDistances.length), 1);
    const fresh = pool.filter(({ source, target }) => !previous.some(question =>
      question.kind === 'interval' && samePosition(source, question.source) && samePosition(target, question.target)));
    return fresh[Math.floor(random() * fresh.length)];
  });
}

export const theoryQuestions: Record<FretboardTheoryTopic, TheoryQuestion[]> = {
  notes: examples.notes.map(target => ({ kind: 'note', target })),
  frets: pairs('interval', examples.frets.slice(1).map(target => [examples.frets[0], target])),
  staff: writtenNotes(examples.staff),
  clefs: writtenNotes(examples.clefs),
  octaveMarks: writtenNotes(examples.octaveMarks),
  unison: pairs('unison', [[examples.unison[0], examples.unison[1]], [examples.unison[2], examples.unison[3]]]),
  octaves: pairs('octave', [[examples.octaves[0], examples.octaves[1]], [positionAt(5, 3), positionAt(3, 5)]]),
  bString: pairs('octave', [[examples.bString[0], examples.bString[1]], [positionAt(3, 2), positionAt(1, 5)]]),
  twelfth: pairs('octave', [[examples.twelfth[0], examples.twelfth[1]], [examples.twelfth[2], examples.twelfth[3]]]),
  intervals: intervalQuestionsByDistance.flat(),
  major: degrees(examples.major, [3, 5, 7]),
  minor: degrees(examples.minor, [3, 6, 7]),
};

export function gradeTheoryAnswer(question: TheoryQuestion, answer: Position | number): boolean | undefined {
  if (typeof answer === 'number') return answer === question.target.pitch;
  if ('source' in question && samePosition(question.source, answer)) return undefined;
  return samePosition(question.target, answer);
}

const en = {
  start: 'Try this lesson', back: 'Back to theory',
  guitarHint: 'Play on the indicated string. The microphone checks the pitch.',
  written: (note: string | undefined, string: number) => `Find ${note ? `written ${note}` : 'the note on the staff'} on string ${string}.`,
  octaveExample: (written: string, sounding: string) => `Written ${written} · Sounds ${sounding}`,
  unison: (string: number) => `Find the same pitch on string ${string}.`,
  octave: (string: number) => `Find the octave above the marked note on string ${string}.`,
  interval: (steps: number, string: number) => `On string ${string}, find the note ${steps} ${steps === 1 ? 'semitone' : 'semitones'} above the marked note.`,
  degree: (step: number, string: number) => `Find scale degree ${step} on string ${string}. The tonic is marked.`,
};

export const theoryPracticeText: Record<Language, typeof en> = {
  en,
  uk: {
    start: 'Спробувати на практиці', back: 'Повернутися до теорії',
    guitarHint: 'Зіграй на вказаній струні. Мікрофон перевіряє висоту звуку.',
    written: (note, string) => `На струні ${string} знайди ${note ? `ноту, записану як ${note}` : 'ноту з нотного стану'}.`,
    octaveExample: (written, sounding) => `Записано ${written} · Звучить ${sounding}`,
    unison: string => `Знайди звук тієї самої висоти на струні ${string}.`,
    octave: string => `На струні ${string} знайди ноту на октаву вище за позначену.`,
    interval: (steps, string) => `На струні ${string} знайди ноту на ${steps} ${steps === 1 ? 'півтон' : steps < 5 ? 'півтони' : 'півтонів'} вище за позначену.`,
    degree: (step, string) => `Знайди ${step}-й ступінь гами на струні ${string}. Тоніку позначено.`,
  },
  de: {
    start: 'Thema praktisch üben', back: 'Zurück zur Theorie',
    guitarHint: 'Spiele auf der angegebenen Saite. Das Mikrofon prüft die Tonhöhe.',
    written: (note, string) => `Finde auf Saite ${string} ${note ? `das notierte ${note}` : 'die Note im Notensystem'}.`,
    octaveExample: (written, sounding) => `Notiert: ${written} · Klingt: ${sounding}`,
    unison: string => `Finde dieselbe Tonhöhe auf Saite ${string}.`,
    octave: string => `Finde auf Saite ${string} die Oktave über dem markierten Ton.`,
    interval: (steps, string) => `Finde auf Saite ${string} den Ton ${steps} ${steps === 1 ? 'Halbton' : 'Halbtöne'} über dem markierten Ton.`,
    degree: (step, string) => `Finde die ${step}. Stufe auf Saite ${string}. Der Grundton ist markiert.`,
  },
  fr: {
    start: 'Mettre en pratique', back: 'Revenir à la théorie',
    guitarHint: 'Joue sur la corde indiquée. Le microphone vérifie la hauteur.',
    written: (note, string) => `Sur la corde ${string}, trouve ${note ? `la note écrite ${note}` : 'la note sur la portée'}.`,
    octaveExample: (written, sounding) => `Écrit : ${written} · Son réel : ${sounding}`,
    unison: string => `Trouve la même hauteur sur la corde ${string}.`,
    octave: string => `Trouve l’octave au-dessus de la note indiquée sur la corde ${string}.`,
    interval: (steps, string) => `Sur la corde ${string}, trouve la note ${steps} ${steps === 1 ? 'demi-ton' : 'demi-tons'} au-dessus de la note indiquée.`,
    degree: (step, string) => `Trouve le degré ${step} de la gamme sur la corde ${string}. La tonique est indiquée.`,
  },
  es: {
    start: 'Practicar esta lección', back: 'Volver a la teoría',
    guitarHint: 'Toca en la cuerda indicada. El micrófono comprueba la altura.',
    written: (note, string) => `En la cuerda ${string}, encuentra ${note ? `la nota escrita ${note}` : 'la nota del pentagrama'}.`,
    octaveExample: (written, sounding) => `Escrito: ${written} · Suena: ${sounding}`,
    unison: string => `Encuentra la misma altura en la cuerda ${string}.`,
    octave: string => `Encuentra la octava por encima de la nota marcada en la cuerda ${string}.`,
    interval: (steps, string) => `En la cuerda ${string}, encuentra la nota ${steps} ${steps === 1 ? 'semitono' : 'semitonos'} por encima de la nota marcada.`,
    degree: (step, string) => `Encuentra el grado ${step} de la escala en la cuerda ${string}. La tónica está marcada.`,
  },
};
