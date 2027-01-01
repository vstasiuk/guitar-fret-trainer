import { DOMParser, onWarningStopParsing } from '@xmldom/xmldom';
import type { Element } from '@xmldom/xmldom';
import type { Meter } from './metronome.ts';
import { positionAt, strings } from './music.ts';
import type { SequenceNote, SequencePhrase } from './pathSequences.ts';

export const maxMusicXmlBytes = 256 * 1024;
const maxMeasures = 128;
const scoreMeters: readonly Meter[] = ['2/4', '3/4', '4/4', '6/8'];
const quarterDurations = [0.5, 0.75, 1, 1.5, 2, 3, 4];
const pitchClasses: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export type ImportedMelody = { title: string; phrases: SequencePhrase<'imported'>[] };
export type MusicXmlIssue = 'extension' | 'size' | 'xml' | 'arrangement' | 'rhythm' | 'range' | 'libraryFull';

export class MusicXmlImportError extends Error {
  readonly issue: MusicXmlIssue;

  constructor(issue: MusicXmlIssue) {
    super(issue);
    this.issue = issue;
  }
}

function requireScore(condition: unknown, issue: MusicXmlIssue): asserts condition {
  if (!condition) throw new MusicXmlImportError(issue);
}

function children(parent: Element, name: string) {
  return Array.from(parent.childNodes).filter((node): node is Element =>
    node.nodeType === 1 && (node as Element).localName === name);
}

function value(parent: Element, name: string) {
  return children(parent, name)[0]?.textContent?.trim() ?? '';
}

function numberValue(parent: Element, name: string, fallback: number = NaN) {
  const raw = value(parent, name);
  return raw ? Number(raw) : fallback;
}

function guitarPosition(pitch: number) {
  const choices = strings.map(string => positionAt(string.number, pitch - string.openPitch))
    .filter(position => position.fret >= 0 && position.fret <= 12)
    .sort((left, right) => left.fret - right.fret);
  requireScore(choices.length, 'range');
  return choices[0];
}

function parseNote(note: Element, divisions: number, meter: Meter, semitones: number): SequenceNote {
  requireScore(!['chord', 'rest', 'grace', 'cue', 'tie', 'time-modification', 'unpitched'].some(name => children(note, name).length),
    'arrangement');
  const pitch = children(note, 'pitch')[0];
  requireScore(pitch, 'arrangement');
  const step = pitchClasses[value(pitch, 'step')];
  const octave = numberValue(pitch, 'octave');
  const alter = numberValue(pitch, 'alter', 0);
  requireScore(Number.isInteger(step) && Number.isInteger(octave) && Number.isInteger(alter) && Math.abs(alter) <= 2, 'range');
  const quarterNotes = numberValue(note, 'duration') / divisions;
  requireScore(quarterDurations.includes(quarterNotes), 'rhythm');
  const position = guitarPosition((octave + 1) * 12 + step + alter + semitones);
  return { position, beats: quarterNotes / (meter === '6/8' ? 1.5 : 1), finger: 0, pluck: 'i' };
}

export function parseMusicXml(xml: string, filename?: string): ImportedMelody {
  requireScore(!filename || /\.musicxml$/i.test(filename), 'extension');
  requireScore(xml.length > 0 && xml.length <= maxMusicXmlBytes, 'size');
  requireScore(!/<!ENTITY\b/i.test(xml), 'xml');

  let score: Element | null;
  try {
    score = new DOMParser({ onError: onWarningStopParsing }).parseFromString(xml, 'application/xml').documentElement;
  } catch {
    throw new MusicXmlImportError('xml');
  }
  requireScore(score?.localName === 'score-partwise', 'xml');
  const parts = children(score, 'part');
  requireScore(parts.length === 1, 'arrangement');
  const measures = children(parts[0], 'measure');
  requireScore(measures.length > 0 && measures.length <= maxMeasures, 'size');

  let divisions = 1;
  let meter: Meter | undefined;
  let semitones = 0;
  const bars = measures.map(measure => {
    requireScore(!children(measure, 'backup').length && !children(measure, 'forward').length &&
      !children(measure, 'barline').some(barline => children(barline, 'repeat').length || children(barline, 'ending').length) &&
      !Array.from(measure.getElementsByTagName('sound')).some(sound =>
        ['dacapo', 'dalsegno', 'tocoda', 'fine'].some(attr => sound.hasAttribute(attr))),
    'arrangement');
    const notes = children(measure, 'note');
    requireScore(notes.length > 0 && notes.every(note => numberValue(note, 'staff', 1) === 1) &&
      new Set(notes.map(note => value(note, 'voice') || '1')).size === 1, 'arrangement');
    const attributes = children(measure, 'attributes');
    requireScore(attributes.length <= 1, 'rhythm');
    if (attributes[0]) {
      const attributesNode = attributes[0];
      requireScore(numberValue(attributesNode, 'staves', 1) === 1 &&
        !children(attributesNode, 'staff-details').some(staff => children(staff, 'staff-tuning').length ||
          numberValue(staff, 'capo', 0) !== 0), 'arrangement');
      const time = children(attributesNode, 'time')[0];
      if (time) {
        const next = `${value(time, 'beats')}/${value(time, 'beat-type')}` as Meter;
        requireScore(scoreMeters.includes(next) && (!meter || meter === next), 'rhythm');
        meter = next;
      }
      divisions = numberValue(attributesNode, 'divisions', divisions);
      requireScore(Number.isFinite(divisions) && divisions > 0, 'rhythm');
      const transpose = children(attributesNode, 'transpose')[0];
      if (transpose) {
        semitones = numberValue(transpose, 'chromatic') + 12 * numberValue(transpose, 'octave-change', 0);
        requireScore(Number.isInteger(semitones) && !children(transpose, 'double').length, 'arrangement');
      }
    }
    requireScore(meter, 'rhythm');
    const measureMeter = meter;
    const played = notes.map(note => parseNote(note, divisions, measureMeter, semitones));
    const quartersInBar = meter === '6/8' ? 3 : Number(meter[0]);
    const quarters = notes.reduce((sum, note) => sum + numberValue(note, 'duration') / divisions, 0);
    requireScore(quarters === quartersInBar, 'rhythm');
    return played;
  });

  const title = (value(children(score, 'work')[0] ?? score, 'work-title') || value(score, 'movement-title') ||
    filename?.replace(/\.musicxml$/i, '') || 'MusicXML').trim().slice(0, 120);
  const phraseCount = Math.ceil(bars.length / 2);
  return { title, phrases: Array.from({ length: phraseCount }, (_, index) => ({
    id: 'imported', number: index + 1, phraseCount, bpm: 60, meter,
    notes: bars.slice(2 * index, 2 * index + 2).flat(),
  })) };
}
