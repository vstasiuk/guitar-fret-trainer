import { intervalDegreeCount, intervalDegrees, noteAtDegree } from './intervals.ts';

type Degree = typeof intervalDegrees[number];
type Question = { degree: Degree; notes: [string, string]; options: Degree[] };

const letters = 'CDEFGAB';
const roots = [...letters];

export function makeIntervalIdentificationQuestions(previous: readonly Question[] = [], random = Math.random): Question[] {
  const remainingDegrees = [...intervalDegrees];
  return intervalDegrees.map(() => {
    const [degree] = remainingDegrees.splice(Math.floor(random() * remainingDegrees.length), 1);
    const previousNote = previous.find(question => question.degree === degree)?.notes[0];
    const freshRoots = roots.filter(root => root + '4' !== previousNote);
    const root = freshRoots[Math.floor(random() * freshRoots.length)];
    const target = noteAtDegree(root, degree);
    const targetOctave = 4 + Math.floor((letters.indexOf(root) + intervalDegreeCount(degree) - 1) / letters.length);
    const degreeIndex = intervalDegrees.indexOf(degree);
    const start = Math.min(Math.max(0, degreeIndex - 1), intervalDegrees.length - 4);
    const nearbyDegrees = intervalDegrees.slice(start, start + 4);
    const offset = Math.floor(random() * nearbyDegrees.length);
    return {
      degree,
      notes: [root + '4', target + targetOctave],
      options: [...nearbyDegrees.slice(offset), ...nearbyDegrees.slice(0, offset)],
    };
  });
}
