import { chordDegrees } from './chords.ts';
import type { Shape } from './chords.ts';
import { degreeSemitones, pitchClass, spelledPitch } from './intervals.ts';
import { positionAt, samePosition, strings } from './music.ts';
import type { Position } from './music.ts';

type Form = {
  name: string;
  frets: readonly number[];
  openFingers: readonly number[];
  movedFingers: readonly number[];
  barre: NonNullable<Shape['barre']>;
};

// Diagrams run from the sixth string (low E) to the first (high E).
export const cagedForms = [
  { name: 'C', frets: [-1, 3, 2, 0, 1, 0], openFingers: [0, 3, 2, 0, 1, 0], movedFingers: [0, 4, 3, 1, 2, 1], barre: { fret: 0, from: 3, to: 5 } },
  { name: 'A', frets: [-1, 0, 2, 2, 2, 0], openFingers: [0, 0, 1, 2, 3, 0], movedFingers: [0, 1, 2, 3, 4, 1], barre: { fret: 0, from: 1, to: 5 } },
  { name: 'G', frets: [3, 2, 0, 0, 0, 3], openFingers: [2, 1, 0, 0, 0, 3], movedFingers: [3, 2, 1, 1, 1, 4], barre: { fret: 0, from: 2, to: 4 } },
  { name: 'E', frets: [0, 2, 2, 1, 0, 0], openFingers: [0, 2, 3, 1, 0, 0], movedFingers: [1, 3, 4, 2, 1, 1], barre: { fret: 0, from: 0, to: 5 } },
  { name: 'D', frets: [-1, -1, 0, 2, 3, 2], openFingers: [0, 0, 0, 1, 3, 2], movedFingers: [0, 0, 1, 2, 4, 3], barre: { fret: 0, from: 2, to: 2 } },
] as const satisfies readonly Form[];

export type CagedName = typeof cagedForms[number]['name'];
const major = chordDegrees('');

export function cagedShape(formName: CagedName, chord: CagedName) {
  const form = cagedForms.find(value => value.name === formName)!;
  const shift = pitchClass(spelledPitch(chord) - spelledPitch(form.name));
  const shifted = shift > 0;
  const shape: Shape = {
    frets: form.frets.map(fret => fret < 0 ? fret : fret + shift),
    fingers: [...(shifted ? form.movedFingers : form.openFingers)],
    barre: shifted && form.barre.from < form.barre.to ? { ...form.barre, fret: shift } : undefined,
    score: 0,
  };
  const positions = shape.frets.flatMap((fret, i) => fret < 0 ? [] : [positionAt(strings[5 - i].number, fret)]);
  const root = spelledPitch(chord);
  const degrees = shape.frets.map((fret, i) => fret < 0 ? undefined : major.find(degree =>
    pitchClass(root + degreeSemitones(degree)) === positionAt(strings[5 - i].number, fret).note));
  return {
    shape, shift, degrees, positions,
    first: Math.min(...positions.map(({ fret }) => fret)),
    last: Math.max(...positions.map(({ fret }) => fret)),
  };
}

function exercise(form: CagedName, root: CagedName, rootOnly = false) {
  const { positions, first, last } = cagedShape(form, root);
  let previousPitch = -1;
  const degrees = rootOnly ? major.slice(0, 1) : major;
  const targets = degrees.map(degree => {
    const note = pitchClass(spelledPitch(root) + degreeSemitones(degree));
    const target = positions.find(position => position.note === note && position.pitch > previousPitch)!;
    previousPitch = target.pitch;
    return target;
  });
  return { kind: 'caged' as const, form, root, first, last, degrees, targets, rootOnly };
}

export const cagedTasks = [
  exercise('C', 'C', true),
  exercise('C', 'C'),
  exercise('A', 'C'),
  exercise('E', 'C'),
  exercise('G', 'C'),
  exercise('D', 'C', true),
  exercise('A', 'D'),
];

export function matchesCagedNote(expected: Position, pitch: number, position?: Position) {
  return position ? samePosition(expected, position) : expected.pitch === pitch;
}
