import type { Exercise, NoteSearch, Position } from './music';

export type Answer = {
  correct: boolean;
  selected?: Position;
  guitar?: boolean;
  mistakes?: number;
  skipped?: boolean;
  elapsedMs?: number;
  targetCount?: number;
};
export type Session = {
  exercise: Exercise;
  guitar: boolean;
  guitarSetupOffered: boolean;
  questions: Position[];
  answers: Answer[];
  index: number;
  search: NoteSearch;
  hintOpen?: boolean;
  retrying?: boolean;
  wrongAttempts?: number;
};

const emptySearch: NoteSearch = { found: [], hadMistake: false };

export function createSession(exercise: Exercise, questions: Position[], guitar: boolean): Session {
  return { exercise, questions, guitar, guitarSetupOffered: guitar, answers: [], index: 0, search: emptySearch };
}

export function switchFindInput(session: Session, guitar: boolean, setupAccepted = false) {
  if (session.exercise !== 'find' || session.guitar === guitar) return { session, offerSetup: false };
  if (guitar && !session.guitarSetupOffered && !setupAccepted) return { session, offerSetup: true };
  return { session: { ...session, guitar, guitarSetupOffered: session.guitarSetupOffered || guitar }, offerSetup: false };
}

export function finishQuestion(session: Session, skipped = false) {
  const done = session.index === session.questions.length - 1;
  if (done && !skipped) return { session, done };
  return {
    session: {
      ...session,
      answers: skipped ? [...session.answers, {
        correct: false, skipped: true, mistakes: session.wrongAttempts ?? 1,
        ...(session.guitar ? { guitar: true } : {}),
      }] : session.answers,
      index: done ? session.index : session.index + 1,
      search: emptySearch,
      hintOpen: false,
      retrying: false,
      wrongAttempts: undefined,
    },
    done,
  };
}
