import { positionAt, strings } from './music.ts';
import type { Position } from './music.ts';

const lastFret = 12;
const positions = strings.flatMap(({ number }) =>
  Array.from({ length: lastFret + 1 }, (_, fret) => positionAt(number, fret)));

export type FretboardRoute = { id: string; pitches: readonly number[]; maxFrets: number };

export const fretboardRoutes: readonly FretboardRoute[] = [
  { id: 'first-route', pitches: [64, 60, 62, 64], maxFrets: 4 },
  { id: 'across-strings', pitches: [59, 64, 62, 65, 60], maxFrets: 4 },
  { id: 'lower-position', pitches: [48, 52, 55, 50, 53], maxFrets: 4 },
  { id: 'middle-position', pitches: [62, 57, 60, 65, 59, 64], maxFrets: 4 },
  { id: 'short-stretch', pitches: [55, 60, 57, 64, 62, 69], maxFrets: 3 },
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
