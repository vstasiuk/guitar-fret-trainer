import { noteLabel } from './music.ts';
import type { Clef, Notation } from './music.ts';

const letters = 'CDEFGAB';
const bottomLine: Record<Clef, number> = { treble: 4 * 7 + 2, bass: 2 * 7 + 4 };

export function staffPlacement(pitch: number, clef: Clef, spelling: Exclude<Notation, 'both'>) {
  const name = noteLabel(pitch % 12, spelling);
  const octave = Math.floor(pitch / 12) - 1;
  const step = octave * 7 + letters.indexOf(name[0]) - bottomLine[clef];
  const ledgerLines: number[] = [];

  for (let line = -2; line >= step; line -= 2) ledgerLines.push(line);
  for (let line = 10; line <= step; line += 2) ledgerLines.push(line);

  return { step, ledgerLines, accidental: name.slice(1), label: `${name}${octave}` };
}
