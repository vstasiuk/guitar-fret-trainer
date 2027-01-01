import { positionAt, strings } from './music.ts';
import type { NoteFormat, Position } from './music.ts';

const lastFret = 12;
const positions = strings.flatMap(({ number }) =>
  Array.from({ length: lastFret + 1 }, (_, fret) => positionAt(number, fret)));

export type FretboardRoute = { id: string; pitches: readonly number[]; maxFrets: number };
export type RouteInput = 'touch' | 'guitar';
export type RoutePreferences = { input: RouteInput; format: NoteFormat };
export type RouteStars = 1 | 2 | 3;

export const defaultRoutePreferences: RoutePreferences = { input: 'touch', format: 'both' };

export const fretboardRoutes: readonly FretboardRoute[] = [
  { id: 'first-route', pitches: [64, 60, 62, 64], maxFrets: 4 },
  { id: 'across-strings', pitches: [59, 64, 62, 65, 60], maxFrets: 4 },
  { id: 'lower-position', pitches: [48, 52, 55, 50, 53], maxFrets: 4 },
  { id: 'middle-position', pitches: [62, 57, 60, 65, 59, 64], maxFrets: 4 },
  { id: 'short-stretch', pitches: [55, 60, 57, 64, 62, 69], maxFrets: 3 },
  { id: 'bass-strings', pitches: [40, 43, 45, 47, 48, 47, 45], maxFrets: 4 },
  { id: 'chromatic-steps', pitches: [57, 58, 59, 60, 61, 60, 59], maxFrets: 4 },
  { id: 'minor-arpeggio', pitches: [57, 60, 64, 69, 64, 60, 57], maxFrets: 3 },
  { id: 'octave-jumps', pitches: [55, 67, 57, 69, 60, 72, 57, 69], maxFrets: 4 },
  { id: 'upper-register', pitches: [72, 76, 74, 72, 74, 76, 74, 72], maxFrets: 5 },
];

export function routeFretSpan(path: readonly Position[]) {
  if (!path.length) return 0;
  const frets = path.map(position => position.fret);
  return Math.max(...frets) - Math.min(...frets) + 1;
}

export function routeEarnedStar(route: FretboardRoute, path: readonly Position[]) {
  return path.length === route.pitches.length &&
    path.every((position, index) => position.pitch === route.pitches[index]) &&
    routeFretSpan(path) <= route.maxFrets;
}

export function routeTimeGoalMs(route: FretboardRoute) {
  return route.pitches.length * 3000;
}

export function scoreFretboardRoute(route: FretboardRoute, input: RouteInput, path: readonly Position[],
  mistakes: number, elapsedMs: number): RouteStars {
  const qualifies = input === 'guitar' ? mistakes === 0 : routeEarnedStar(route, path);
  if (!qualifies) return 1;
  return elapsedMs <= routeTimeGoalMs(route) ? 3 : 2;
}

export function suggestedFretboardRoute(route: FretboardRoute): Position[] {
  const candidates = route.pitches.map(pitch => positions.filter(position => position.pitch === pitch));
  let best: Position[] = [];
  let shortest = Infinity;

  function visit(path: Position[], movement: number) {
    if (movement >= shortest || routeFretSpan(path) > route.maxFrets) return;
    if (path.length === route.pitches.length) {
      best = path;
      shortest = movement;
      return;
    }

    const previous = path.at(-1);
    for (const position of candidates[path.length]) {
      const distance = previous
        ? Math.abs(previous.fret - position.fret) + Math.abs(previous.string - position.string)
        : 0;
      visit([...path, position], movement + distance);
    }
  }

  visit([], 0);
  return best;
}
