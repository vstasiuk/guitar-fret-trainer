const letters = 'CDEFGAB';
const majorSteps = [0, 2, 4, 5, 7, 9, 11];

export const pitchClass = (pitch: number) => (pitch % 12 + 12) % 12;

export function spelledPitch(note: string) {
  const letter = letters.indexOf(note[0]);
  const alteration = [...note.slice(1)].reduce((sum, symbol) => sum + (symbol === '♯' ? 1 : -1), 0);
  return pitchClass(majorSteps[letter] + alteration);
}

function degreeParts(degree: string) {
  const [, modifiers, number] = /^([♭♯]*)(\d+)$/.exec(degree)!;
  return {
    steps: Number(number) - 1,
    alteration: [...modifiers].reduce((sum, symbol) => sum + (symbol === '♯' ? 1 : -1), 0),
  };
}

export function intervalDegreeCount(degree: string) {
  return degreeParts(degree).steps + 1;
}

export function degreeSemitones(degree: string) {
  const { steps, alteration } = degreeParts(degree);
  return majorSteps[steps % 7] + Math.floor(steps / 7) * 12 + alteration;
}

export function noteAtDegree(root: string, degree: string) {
  const { steps } = degreeParts(degree);
  const letter = (letters.indexOf(root[0]) + steps) % 7;
  const target = spelledPitch(root) + degreeSemitones(degree);
  const alteration = pitchClass(target - majorSteps[letter] + 6) - 6;
  return letters[letter] + (alteration < 0 ? '♭'.repeat(-alteration) : '♯'.repeat(alteration));
}

export function ascendingInterval(from: string, to: string, octave: boolean) {
  const letterDistance = (letters.indexOf(to[0]) - letters.indexOf(from[0]) + 7) % 7;
  const semitones = from === to && octave ? 12 : pitchClass(spelledPitch(to) - spelledPitch(from));
  const steps = letterDistance === 0 && semitones > 6 ? 7 : letterDistance;
  const majorDistance = steps === 7 ? 12 : majorSteps[steps];
  const altered = semitones - majorDistance;
  const alteration = altered > 6 ? altered - 12 : altered;
  const degree = (alteration < 0 ? '♭'.repeat(-alteration) : '♯'.repeat(alteration)) + (steps + 1);
  return { degree, semitones };
}

export const intervalDegrees = ['1', '♭2', '2', '♭3', '3', '4', '♯4', '♭5', '5', '♭6', '6', '♭7', '7', '8'] as const;
