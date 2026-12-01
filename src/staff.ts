import { noteLabel } from './music.ts';
import type { Notation } from './music.ts';

const letters = 'CDEFGAB';
const trebleBottomLine = 4 * 7 + 2; // E4

export function staffPlacement(soundingPitch: number, spelling: Exclude<Notation, 'both'>) {
  const writtenPitch = soundingPitch + 12;
  const name = noteLabel(writtenPitch % 12, spelling);
  const octave = Math.floor(writtenPitch / 12) - 1;
  const step = octave * 7 + letters.indexOf(name[0]) - trebleBottomLine;
  const ledgerLines: number[] = [];

  for (let line = -2; line >= step; line -= 2) ledgerLines.push(line);
  for (let line = 10; line <= step; line += 2) ledgerLines.push(line);

  return { step, ledgerLines, accidental: name.slice(1), label: `${name}${octave}` };
}
