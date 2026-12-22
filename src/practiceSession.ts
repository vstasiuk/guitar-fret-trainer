import type { Exercise, NoteDisplay, NoteSearch, Position, Settings } from './music';

export type Answer = {
  correct: boolean;
  selected?: Position;
  guitar?: boolean;
  mistakes?: number;
  skipped?: boolean;
  elapsedMs?: number;
  targetCount?: number;
  display?: NoteDisplay;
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

export function updateFindSearchDisplay(session: Session, previous: NoteDisplay, next: NoteDisplay): Session {
  if (previous === next || session.exercise !== 'find-all' || session.answers[session.index]) return session;
  return { ...session, search: { found: [], hadMistake: session.search.hadMistake }, hintOpen: false };
}

export function autoAdvanceAnswer(session: Session, settings: Pick<Settings, 'guitarAutoAdvance' | 'touchAutoAdvance'>) {
  const answer = session.answers[session.index];
  if (!answer || answer.skipped) return;
  // An answer solved after a retry still completes the question.
  if (answer.guitar ? settings.guitarAutoAdvance : settings.touchAutoAdvance) return answer;
}

export function finishQuestion(session: Session, skipped = false, display?: NoteDisplay) {
  const done = session.index === session.questions.length - 1;
  if (done && !skipped) return { session, done };
  return {
    session: {
      ...session,
      answers: skipped ? [...session.answers, {
        correct: false, skipped: true, mistakes: session.wrongAttempts ?? 1,
        ...(display ? { display } : {}),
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
