import assert from 'node:assert/strict';
import test from 'node:test';
import { parseMusicXml, MusicXmlImportError } from '../src/musicXml.ts';
import type { MusicXmlIssue } from '../src/musicXml.ts';
import { matchesSequenceNote } from '../src/pathSequences.ts';
import { measureRows } from '../src/staff.ts';

const header = '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">';
const part = (measures: string) => `<part id="P1">${measures}</part>`;
const score = (parts: string) => `${header}<score-partwise version="4.0"><work><work-title>Étude &amp; варіація</work-title></work>${parts}</score-partwise>`;
const attributes = (beats = 4, beatType = 4, transpose = '') =>
  `<attributes><divisions>2</divisions><time><beats>${beats}</beats><beat-type>${beatType}</beat-type></time>${transpose}</attributes>`;
const note = (step: string, octave: number, duration: number, alter = 0) =>
  `<note><pitch><step>${step}</step><alter>${alter}</alter><octave>${octave}</octave></pitch><duration>${duration}</duration></note>`;
const bar = (body: string) => `<measure>${body}</measure>`;
const threeMeasures = bar(attributes() + note('C', 4, 2) + note('D', 4, 2) + note('E', 4, 4)) +
  bar(note('F', 4, 4, 1) + note('G', 4, 4)) + bar(note('C', 4, 8));

test('MusicXML imports all measures as playable phrases with the original durations', () => {
  const imported = parseMusicXml(score(part(threeMeasures)), 'piece.musicxml');
  assert.equal(imported.title, 'Étude & варіація');
  assert.deepEqual(imported.phrases.map(phrase => phrase.notes.map(item => item.beats)), [[1, 1, 2, 2, 2], [4]]);
  const first = imported.phrases[0];
  assert.equal(first.meter, '4/4');
  assert.equal(measureRows(first.notes, '4/4')[0].length, 2);
  assert.deepEqual(first.notes.map(item => item.position.pitch), [60, 62, 64, 66, 67]);
  assert.ok(matchesSequenceNote(first.notes[0], first.notes[0].position));
  assert.ok(matchesSequenceNote(first.notes[0], 60));
});

test('MusicXML keeps compound meter and honours explicit guitar transposition', () => {
  const firstBar = attributes(6, 8, '<transpose><chromatic>0</chromatic><octave-change>-1</octave-change></transpose>');
  const first = parseMusicXml(score(part(bar(firstBar + note('E', 4, 3) + note('B', 4, 3)))), 'piece.musicxml').phrases[0];
  assert.equal(first.meter, '6/8');
  assert.deepEqual(first.notes.map(item => item.beats), [1, 1]);
  assert.deepEqual(first.notes.map(item => item.position.pitch), [52, 59]);
});

test('MusicXML rejects scores that cannot be represented as a complete exercise', () => {
  const reject = (contents: string, issue: MusicXmlIssue, filename = 'piece.musicxml') =>
    assert.throws(() => parseMusicXml(contents, filename), (error: unknown) =>
      error instanceof MusicXmlImportError && error.issue === issue);
  reject(score(part(threeMeasures)), 'extension', 'piece.mxl');
  reject('<score-timewise/>', 'xml');
  reject('<score-partwise><measure></score-partwise>', 'xml');
  reject('<!DOCTYPE score-partwise [<!ENTITY item "E">]><score-partwise/>', 'xml');
  reject(score(part(threeMeasures) + part(threeMeasures)), 'arrangement');
  reject(score(part(bar(attributes() + '<note><rest/><duration>8</duration></note>'))), 'arrangement');
  reject(score(part(bar(attributes() + note('C', 4, 8) + '<barline><repeat direction="backward"/></barline>'))), 'arrangement');
  reject(score(part(bar(attributes() + note('C', 4, 2)))), 'rhythm');
  reject(score(part(bar(attributes(5, 4) + note('C', 4, 8)))), 'rhythm');
  reject(score(part(bar(attributes() + note('C', 7, 8)))), 'range');
});
