import assert from 'node:assert/strict';
import { test } from 'node:test';
import { positionAt } from '../src/music.ts';
import { fretboardRoutes, routeEarnedStar, routeFretSpan, routeTimeGoalMs, scoreFretboardRoute, suggestedFretboardRoute } from '../src/fretboardRoutes.ts';

test('all ten routes offer a playable suggestion and can earn three stars on screen or with guitar', () => {
  assert.equal(fretboardRoutes.length, 10);
  assert.equal(new Set(fretboardRoutes.map(route => route.id)).size, fretboardRoutes.length);
  for (const route of fretboardRoutes) {
    const path = suggestedFretboardRoute(route);
    assert.ok(routeEarnedStar(route, path), route.id);
    assert.ok(path.every(({ fret }) => fret >= 0 && fret <= 12), route.id);
    const goal = routeTimeGoalMs(route);
    assert.equal(scoreFretboardRoute(route, 'touch', path, 0, goal), 3, route.id);
    assert.equal(scoreFretboardRoute(route, 'guitar', [], 0, goal), 3, route.id);
  }
});

test('progress accepts exact pitches and a star requires the complete route in the allowed fret span', () => {
  const route = fretboardRoutes[0];
  const wide = [positionAt(1, 0), positionAt(3, 5), positionAt(3, 7), positionAt(2, 5)];
  assert.deepEqual(wide.map(position => position.pitch), route.pitches);
  assert.equal(routeFretSpan(wide), 8);
  assert.equal(routeEarnedStar(route, wide), false);
  const solution = suggestedFretboardRoute(route);
  assert.equal(routeEarnedStar(route, solution.slice(0, -1)), false);
  const wrongOctave = [positionAt(1, 12), ...solution.slice(1)];
  assert.equal(routeEarnedStar(route, wrongOctave), false);
});

test('touch and guitar award up to three stars using different second-star criteria', () => {
  const route = fretboardRoutes[0];
  const compact = suggestedFretboardRoute(route);
  const wide = [positionAt(1, 0), positionAt(3, 5), positionAt(3, 7), positionAt(2, 5)];
  const goal = routeTimeGoalMs(route);
  assert.equal(scoreFretboardRoute(route, 'touch', compact, 2, goal), 3);
  assert.equal(scoreFretboardRoute(route, 'touch', compact, 0, goal + 1), 2);
  assert.equal(scoreFretboardRoute(route, 'touch', wide, 0, 1), 1);
  assert.equal(scoreFretboardRoute(route, 'guitar', [], 0, goal), 3);
  assert.equal(scoreFretboardRoute(route, 'guitar', [], 0, goal + 1), 2);
  assert.equal(scoreFretboardRoute(route, 'guitar', [], 1, 1), 1);
});
