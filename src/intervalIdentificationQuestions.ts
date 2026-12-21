import { intervalDegreeCount, intervalDegrees, noteAtDegree } from './intervals.ts';

type Degree = typeof intervalDegrees[number];

const prompts: readonly [root: string, degree: Degree][] = [
  ['C', '♭3'], ['A', '5'], ['D', '2'], ['C', '♯4'], ['E', '8'], ['F', '3'], ['B', '♭2'],
  ['D', '6'], ['C', '♭5'], ['A', '4'], ['F', '♭7'], ['G', '1'], ['G', '♭6'], ['G', '7'],
];

export const intervalIdentificationQuestions = prompts.map(([root, degree], index) => {
  const target = noteAtDegree(root, degree);
  const letters = 'CDEFGAB';
  const targetOctave = 4 + Math.floor((letters.indexOf(root[0]) + intervalDegreeCount(degree) - 1) / letters.length);
  const degreeIndex = intervalDegrees.indexOf(degree);
  const start = Math.min(Math.max(0, degreeIndex - 1), intervalDegrees.length - 4);
  const nearbyDegrees = intervalDegrees.slice(start, start + 4);
  const offset = (index * 3 + Math.floor(index / 4)) % nearbyDegrees.length;
  return {
    degree,
    notes: [root + '4', target + targetOctave],
    options: [...nearbyDegrees.slice(offset), ...nearbyDegrees.slice(0, offset)],
  };
});
