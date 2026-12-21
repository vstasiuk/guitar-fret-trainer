import { noteLabel } from './music.ts';
import type { Notation } from './music.ts';
import { beatsInBar } from './metronome.ts';
import type { Meter } from './metronome.ts';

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

export function measureRows<Note extends { beats: number }>(notes: readonly Note[], meter: Meter) {
  const beatsPerMeasure = beatsInBar(meter);
  const measures: { note: Note; index: number }[][] = [];
  let elapsed = 0;
  notes.forEach((note, index) => {
    const measure = Math.floor((elapsed + 1e-8) / beatsPerMeasure);
    (measures[measure] ??= []).push({ note, index });
    elapsed += note.beats;
  });
  return Array.from({ length: Math.ceil(measures.length / 2) }, (_, row) => measures.slice(row * 2, row * 2 + 2));
}

export function writtenDuration(pulseBeats: number, meter: Meter) {
  const quarterNotes = pulseBeats * (meter === '6/8' ? 1.5 : 1);
  const flags = quarterNotes === 0.25 ? 2 : quarterNotes === 0.5 || quarterNotes === 0.75 ? 1 : 0;
  return {
    hollow: quarterNotes >= 2,
    stem: quarterNotes < 4,
    flags,
    dotted: quarterNotes === 0.75 || quarterNotes === 1.5 || quarterNotes === 3,
  };
}
