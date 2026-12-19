import { availablePositions, exerciseAnswerDisplay, positionKey, questionKey } from './music.ts';
import type { Exercise, NoteDisplay, Position, Settings } from './music.ts';
import type { Session } from './practiceSession.ts';

type PracticeAnswer = {
  position: Position;
  selected?: Position;
  correct: boolean;
  solved: boolean;
  guitar: boolean;
  mistakes: number;
  elapsedMs?: number;
  targetCount?: number;
  display?: NoteDisplay;
};

export type PracticeEntry = {
  finishedAt: number;
  day: number;
  exercise: Exercise;
  correct: number;
  total: number;
  details?: {
    display: NoteDisplay;
    answers: PracticeAnswer[];
  };
};

export type WeakPractice = { exercise: Exercise; guitar: boolean; questions: Position[] };
export type KnowledgeStatus = 'unseen' | 'review' | 'known';
export type PositionKnowledge = {
  status: Exclude<KnowledgeStatus, 'unseen'>;
  correct: number;
  incorrect: number;
  averageMs?: number;
};

export function practiceResult(session: Session, display: NoteDisplay, finished: Date): PracticeEntry {
  return {
    finishedAt: finished.getTime(),
    day: practiceDay(finished),
    exercise: session.exercise,
    correct: session.answers.filter(answer => answer.correct).length,
    total: session.questions.length,
    details: {
      display,
      answers: session.answers.map(({ correct, guitar, selected, skipped, mistakes, elapsedMs, targetCount, display: answerDisplay }, index) => ({
        position: session.questions[index], selected, correct, solved: !skipped, guitar: guitar === true,
        mistakes: mistakes ?? Number(!correct), elapsedMs, targetCount,
        ...(answerDisplay ? { display: answerDisplay } : {}),
      })),
    },
  };
}

const reviewModes = [
  { exercise: 'name', guitar: false },
  { exercise: 'find', guitar: false },
  { exercise: 'find-all', guitar: false },
  { exercise: 'find', guitar: true },
] as const;

function reviewKey(exercise: Exercise, guitar: boolean, position: Position, display: NoteDisplay) {
  return `${exercise}:${guitar}:${questionKey(position, exercise, display, guitar)}`;
}

type QuestionStats = {
  correct: number;
  incorrect: number;
  outstanding: number;
  slow: boolean;
  timed: number;
  totalMs: number;
  lastFlagged: number;
};

function recordAnswer(stats: QuestionStats | undefined, exercise: Exercise, answer: PracticeAnswer, finishedAt: number) {
  const result = stats ?? { correct: 0, incorrect: 0, outstanding: 0, slow: false, timed: 0, totalMs: 0, lastFlagged: 0 };
  result.correct += Number(answer.solved);
  result.incorrect += answer.mistakes;
  result.outstanding = Math.max(0, result.outstanding + answer.mistakes - Number(answer.correct));
  if (answer.correct && answer.elapsedMs !== undefined) {
    const threshold = answer.guitar ? 8000 : 5000 * (exercise === 'find-all' ? answer.targetCount ?? 1 : 1);
    result.slow = answer.elapsedMs > threshold;
    result.totalMs += answer.elapsedMs;
    result.timed++;
  }
  if (answer.mistakes > 0 || (answer.correct && result.slow)) result.lastFlagged = finishedAt;
  return result;
}

function chronological(entries: readonly PracticeEntry[]) {
  return [...entries].sort((left, right) => left.finishedAt - right.finishedAt);
}

function reviewPriority(stats: QuestionStats) {
  return stats.outstanding * 2 + Number(stats.slow);
}

export function fretboardKnowledge(entries: readonly PracticeEntry[], learned: Iterable<string> = []): ReadonlyMap<string, PositionKnowledge> {
  const positions = new Map<string, QuestionStats>();
  for (const { details, exercise, finishedAt } of chronological(entries)) {
    if (!details || exercise === 'find-all') continue;
    for (const answer of details.answers) {
      if (answer.guitar) continue;
      const position = exercise === 'name' ? answer.position : answer.selected;
      if (!position) continue;
      const key = positionKey(position);
      positions.set(key, recordAnswer(positions.get(key), exercise, answer, finishedAt));
    }
  }
  const knowledge = new Map<string, PositionKnowledge>([...positions].map(([key, stats]) => [key, {
    status: reviewPriority(stats) > 0 ? 'review' : 'known',
    correct: stats.correct,
    incorrect: stats.incorrect,
    averageMs: stats.timed > 0 ? stats.totalMs / stats.timed : undefined,
  }]));
  for (const key of learned) {
    knowledge.set(key, { correct: 0, incorrect: 0, ...knowledge.get(key), status: 'known' });
  }
  return knowledge;
}

export function weakPractice(entries: readonly PracticeEntry[], settings: Settings): WeakPractice | undefined {
  const positions = availablePositions(settings);
  const eligible = new Map(reviewModes.flatMap(mode => positions.map(position => [
    reviewKey(mode.exercise, mode.guitar, position, exerciseAnswerDisplay(settings, mode.exercise)), { ...mode, position },
  ] as const)));
  const scores = new Map<string, QuestionStats>();

  for (const { details, exercise, finishedAt } of chronological(entries)) {
    if (!details) continue;
    for (const answer of details.answers) {
      const display = answer.display ?? details.display;
      if (!answer.guitar && display !== exerciseAnswerDisplay(settings, exercise)) continue;
      const key = reviewKey(exercise, answer.guitar, answer.position, display);
      if (!eligible.has(key)) continue;
      scores.set(key, recordAnswer(scores.get(key), exercise, answer, finishedAt));
    }
  }

  const ranked = [...scores].filter(([, score]) => reviewPriority(score) > 0)
    .sort(([, left], [, right]) => reviewPriority(right) - reviewPriority(left) || right.lastFlagged - left.lastFlagged);
  const primary = eligible.get(ranked[0]?.[0]);
  if (!primary) return undefined;
  const { exercise, guitar } = primary;
  const questions = ranked.flatMap(([key]) => {
    const candidate = eligible.get(key);
    return candidate?.exercise === exercise && candidate.guitar === guitar ? [candidate.position] : [];
  }).slice(0, 10);
  return { exercise, guitar, questions };
}

// Encode the local calendar date at completion. DST and later travel do not move it.
export function practiceDay(date: Date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}

export function practiceStreak(entries: readonly PracticeEntry[], today: number) {
  const days = [...new Set(entries.map(entry => entry.day))].sort((a, b) => a - b);
  let best = 0;
  let current = 0;
  let previous = -Infinity;
  for (const day of days) {
    current = day === previous + 1 ? current + 1 : 1;
    best = Math.max(best, current);
    previous = day;
  }
  return { best, current: previous === today || previous === today - 1 ? current : 0 };
}

export function practiceWeek(entries: readonly PracticeEntry[], today: number) {
  const completed = new Set(entries.map(entry => entry.day));
  const weekday = new Date(today * 86400000).getUTCDay();
  const monday = today - (weekday + 6) % 7;
  return Array.from({ length: 7 }, (_, index) => {
    const day = monday + index;
    return { day, completed: completed.has(day), today: day === today, future: day > today };
  });
}
