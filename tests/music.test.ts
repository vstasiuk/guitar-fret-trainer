import assert from 'node:assert/strict';
import test from 'node:test';

import {
  availablePositions, chromaticNotes, defaults, exerciseAnswerDisplay, formattedNote, getFindPromptDisplay, getNameAnswerFormat,
  isFindStaffVisible, makeQuestions, matchesFindPosition, naturalNotes, noteColor,
  noteLabel, positionAt, preferredLanguage, readSettings, sameStringAndNote, selectNotePosition, soundingNoteLabel,
} from '../src/music.ts';
import { staffPlacement } from '../src/staff.ts';

test('standard tuning, semitone steps and the octave at fret 12', () => {
  const open = [1, 2, 3, 4, 5, 6] as const;
  assert.deepEqual(open.map((string) => noteLabel(positionAt(string, 0).note, 'sharp')), ['E', 'B', 'G', 'D', 'A', 'E']);
  assert.deepEqual(open.map((string) => positionAt(string, 0).pitch), [64, 59, 55, 50, 45, 40]);
  for (const string of open) {
    assert.deepEqual(positionAt(string, 12).note, positionAt(string, 0).note);
    assert.equal(positionAt(string, 12).pitch, positionAt(string, 0).pitch + 12);
  }
  assert.equal(positionAt(2, 1).note, 0);
  assert.equal(noteLabel(positionAt(6, 2).note, 'both'), 'F♯ / G♭');
  assert.equal(noteLabel(positionAt(6, 2).note, 'flat'), 'G♭');
  assert.equal(noteLabel(positionAt(6, 2).note, 'sharp'), 'F♯');
});

test('basic mode excludes accidentals and respects the string and fret filters', () => {
  const span = { ...defaults, strings: [6] as const, first: 0, last: 3 };
  const settings = { ...span, strings: [...span.strings] };
  assert.deepEqual(availablePositions(settings).map(({ fret }) => fret), [0, 1, 3]);
  assert.equal(availablePositions({ ...settings, mode: 'advanced' }).length, 4);
  assert.deepEqual(makeQuestions({ ...settings, first: 2, last: 2 }, 'name'), []);
});

test('find mode cycles through distinct pairs of strings and notes before repeating', () => {
  const settings = { ...defaults, first: 0, last: 0 };
  const questions = makeQuestions(settings, 'find', 10, () => 0.5);
  assert.equal(questions.length, 10);
  assert.equal(new Set(questions.slice(0, 6).map(({ string }) => string)).size, 6);
  assert.ok(questions.slice(1).every((question, index) => !sameStringAndNote(question, questions[index])));
});

test('find mode accepts an octave on the requested string but rejects the same note elsewhere', () => {
  const target = positionAt(1, 0);
  assert.ok(sameStringAndNote(target, positionAt(1, 12)));
  assert.ok(!sameStringAndNote(target, positionAt(6, 0)));
  assert.ok(!sameStringAndNote(target, positionAt(1, 1)));
});

test('find-all questions cycle once through the distinct notes in the selected range', () => {
  const settings = { ...defaults, first: 0, last: 0 };
  const questions = makeQuestions(settings, 'find-all', 10, () => 0.5);
  assert.equal(questions.length, 10);
  assert.deepEqual([...new Set(questions.slice(0, 5).map(({ note }) => note))].sort((a, b) => a - b), [2, 4, 7, 9, 11]);
  assert.ok(questions.slice(1).every(({ note }, index) => note !== questions[index].note));
});

test('find-all counts each selected open or fretted position once and remembers a mistake', () => {
  const openE = positionAt(1, 0);
  const octaveE = positionAt(1, 12);
  const otherE = positionAt(6, 0);
  const targets = availablePositions({ ...defaults, strings: [1], last: 12 })
    .filter(({ note }) => note === openE.note);
  assert.deepEqual(targets, [openE, octaveE]);

  const first = selectNotePosition({ found: [], hadMistake: false }, openE, targets);
  assert.deepEqual(first.found, [openE]);
  assert.equal(selectNotePosition(first, openE, targets), first);

  const wrong = selectNotePosition(first, otherE, targets);
  assert.deepEqual(wrong, { found: [openE], mistake: otherE, hadMistake: true });

  const complete = selectNotePosition(wrong, octaveE, targets);
  assert.deepEqual(complete, { found: targets, hadMistake: true });
  assert.equal(selectNotePosition(complete, otherE, targets), complete);
});

test('staff exercises distinguish octaves and match every unison in the selected range', () => {
  const settings = { ...defaults, noteDisplay: 'staff' as const, last: 12 };
  const target = positionAt(1, 0);
  const positions = availablePositions(settings);
  assert.deepEqual(positions.filter((position) => matchesFindPosition(target, position, 'find-all', 'staff')), [
    target, positionAt(2, 5), positionAt(3, 9),
  ]);
  assert.equal(staffPlacement(target.pitch, 'sharp').label, 'E5');
  assert.equal(staffPlacement(positionAt(2, 5).pitch, 'sharp').label, 'E5');
  assert.equal(staffPlacement(positionAt(1, 12).pitch, 'sharp').label, 'E6');
  assert.ok(matchesFindPosition(target, positionAt(1, 0), 'find', 'staff'));
  assert.ok(!matchesFindPosition(target, positionAt(2, 5), 'find', 'staff'));
  assert.ok(!matchesFindPosition(target, positionAt(1, 12), 'find', 'staff'));
  assert.ok(matchesFindPosition(target, positionAt(1, 12), 'find', 'letters'));
  assert.ok(matchesFindPosition(target, positionAt(6, 0), 'find-all', 'letters'));

  const uniquePitches = [...new Set(positions.map(({ pitch }) => pitch))].sort((a, b) => a - b);
  const questions = makeQuestions(settings, 'find-all', uniquePitches.length, () => 0.5);
  assert.deepEqual(questions.map(({ pitch }) => pitch).sort((a, b) => a - b), uniquePitches);
});

test('guitar treble staff maps open strings and the twelfth fret to written octaves', () => {
  const openStrings = [1, 2, 3, 4, 5, 6] as const;
  const placement = (fret: number) => openStrings.map((string) =>
    staffPlacement(positionAt(string, fret).pitch, 'sharp'));
  assert.deepEqual(placement(0).map(({ label, step }) => [label, step]), [
    ['E5', 7], ['B4', 4], ['G4', 2], ['D4', -1], ['A3', -4], ['E3', -7],
  ]);
  assert.deepEqual(placement(12).map(({ label }) => label), ['E6', 'B5', 'G5', 'D5', 'A4', 'E4']);
  assert.deepEqual(placement(0)[5].ledgerLines, [-2, -4, -6]);
  assert.deepEqual(placement(12)[0].ledgerLines, [10, 12, 14]);
});

test('guitar treble staff places enharmonic spellings on their respective lines or spaces', () => {
  assert.deepEqual(staffPlacement(49, 'sharp'), {
    step: -2, ledgerLines: [-2], accidental: '♯', label: 'C♯4',
  });
  assert.deepEqual(staffPlacement(49, 'flat'), {
    step: -1, ledgerLines: [], accidental: '♭', label: 'D♭4',
  });
});

test('settings round-trip and recover from invalid saved values', () => {
  const settings = {
    ...defaults, language: 'en', mode: 'advanced', notation: 'both', noteDisplay: 'staff', noteSound: false,
    noteColors: true, findMode: 'all', strings: [3], first: 4, last: 12,
  };
  assert.deepEqual(readSettings(JSON.stringify(settings)), settings);
  assert.deepEqual(readSettings(null), defaults);
  assert.equal(readSettings('{"language":"unsupported"}').language, 'en');
  assert.equal(readSettings('{"noteColors":true}').noteSound, true);
  assert.equal(readSettings('{}').restartMelodyOnMistake, false);
  assert.equal(readSettings('{"restartMelodyOnMistake":true}').restartMelodyOnMistake, true);
  assert.deepEqual(readSettings('{"strings":[14],"first":7,"last":2}'), { ...defaults, first: 2, last: 7 });
  assert.equal(readSettings('{"findMode":"unknown"}').findMode, 'string');
  assert.equal(readSettings(null).noteColors, true);
  assert.equal(readSettings('{}').noteColors, true);
  assert.equal(readSettings('{"noteColors":"true"}').noteColors, true);
  assert.equal(readSettings('{"noteColors":false}').noteColors, false);
  assert.equal(readSettings('{"noteDisplay":"text","clef":"unknown"}').noteDisplay, 'letters');
  assert.deepEqual(readSettings(JSON.stringify({ ...settings, clef: 'bass' })), settings);
});

test('new settings select the first supported device language with English as fallback', () => {
  assert.equal(preferredLanguage(['pl', 'uk', 'en']), 'uk');
  assert.equal(preferredLanguage(['en', 'uk']), 'en');
  assert.equal(preferredLanguage(['pl', 'de', 'en']), 'de');
  assert.equal(preferredLanguage(['pl', 'fr', 'de']), 'fr');
  assert.equal(readSettings(null, 'fr').language, 'fr');
  assert.equal(preferredLanguage(['pl', 'es', 'fr']), 'es');
  assert.equal(readSettings(null, 'es').language, 'es');
  assert.equal(readSettings(JSON.stringify({ ...defaults, language: 'es' }), 'fr').language, 'es');
  assert.equal(readSettings(JSON.stringify({ ...defaults, language: 'fr' }), 'de').language, 'fr');
  assert.equal(readSettings(null, 'de').language, 'de');
  assert.equal(readSettings(JSON.stringify({ ...defaults, language: 'de' }), 'uk').language, 'de');
  assert.equal(preferredLanguage(['pl', null]), 'en');
  assert.equal(preferredLanguage([]), 'en');
  assert.equal(readSettings(null, 'uk').language, 'uk');
  assert.equal(readSettings('{"noteSound":false}', 'uk').language, 'uk');
  assert.equal(readSettings('{"language":"unsupported"}', 'uk').language, 'uk');
  assert.equal(readSettings('{"language":"en"}', 'uk').language, 'en');
  assert.equal(readSettings('{"language":"uk"}', 'en').language, 'uk');
});

test('Russian device locales default to Ukrainian and preserve any saved app language', () => {
  assert.equal(preferredLanguage(['ru']), 'uk');
  assert.equal(preferredLanguage(['ru-RU', 'en-US']), 'uk');
  assert.equal(preferredLanguage(['RU_ua', 'de']), 'uk');
  assert.equal(preferredLanguage(['en-GB', 'ru-RU']), 'en');
  assert.equal(preferredLanguage(['uk-UA', 'en-US']), 'uk');
  const deviceLanguage = preferredLanguage(['ru-RU', 'en-US']);
  assert.equal(readSettings(null, deviceLanguage).language, 'uk');
  assert.equal(readSettings('{"noteSound":false}', deviceLanguage).language, 'uk');
  assert.equal(readSettings('{"language":"en"}', deviceLanguage).language, 'en');
});

test('note colors distinguish all seven natural notes and leave accidentals neutral', () => {
  const palette = naturalNotes.map(noteColor);
  assert.ok(palette.every((color) => typeof color === 'string'));
  assert.equal(new Set(palette).size, 7);
  for (const note of chromaticNotes.filter((note) => !naturalNotes.includes(note))) {
    assert.equal(noteColor(note), undefined);
  }
});

test('guitar staff visibility defaults on and persists separately from the touch display', () => {
  assert.equal(readSettings('{"noteDisplay":"letters"}').guitarStaff, true);
  const settings = readSettings('{"noteDisplay":"staff","guitarStaff":false}');
  assert.equal(settings.guitarStaff, false);
  assert.equal(settings.noteDisplay, 'staff');
  assert.deepEqual(readSettings(JSON.stringify(settings)), settings);
  assert.equal(readSettings('{"guitarStaff":"false"}').guitarStaff, true);
});

test('on-screen find staff visibility is an independent optional preference', () => {
  const previous = readSettings('{"noteDisplay":"staff","guitarStaff":true}');
  assert.equal(previous.touchFindStaff, undefined);
  const settings = readSettings(JSON.stringify({ ...previous, touchFindStaff: false }));
  assert.equal(settings.touchFindStaff, false);
  assert.equal(settings.guitarStaff, true);
  assert.equal(settings.noteDisplay, 'staff');
  assert.equal(readSettings('{"touchFindStaff":true}').touchFindStaff, true);
  assert.equal(readSettings('{"touchFindStaff":"true"}').touchFindStaff, undefined);
});

test('guitar prompts label the sounding octave while notation uses guitar treble', () => {
  const lowE = positionAt(6, 0);
  assert.equal(soundingNoteLabel(lowE.pitch, 'sharp'), 'E2');
  assert.equal(staffPlacement(lowE.pitch, 'sharp').label, 'E3');
  assert.equal(soundingNoteLabel(positionAt(6, 2).pitch, 'both'), 'F♯2 / G♭2');
});

test('find-note prompt formats preserve older settings and keep staff-only visible for both inputs', () => {
  const ukrainian = { ...defaults, language: 'uk' as const };
  assert.equal(getFindPromptDisplay(ukrainian), 'both');
  assert.equal(getFindPromptDisplay(defaults), 'both');
  assert.equal(getFindPromptDisplay(readSettings('{"noteDisplay":"staff"}')), 'staff');

  const letters = { ...ukrainian, noteDisplay: 'staff' as const, findPromptDisplay: 'letter' as const,
    touchFindStaff: false, guitarStaff: true };
  assert.equal(exerciseAnswerDisplay(letters, 'find'), 'letters');
  assert.equal(exerciseAnswerDisplay(letters, 'name'), 'staff');
  assert.equal(isFindStaffVisible(letters, false), false);
  assert.equal(isFindStaffVisible(letters, true), true);

  const staff = readSettings('{"findPromptDisplay":"staff","touchFindStaff":false,"guitarStaff":false}');
  assert.equal(exerciseAnswerDisplay(staff, 'find-all'), 'staff');
  assert.equal(isFindStaffVisible(staff, false), true);
  assert.equal(isFindStaffVisible(staff, true), true);

  assert.equal(formattedNote('A♯ / B♭', 'uk', 'both'), 'A♯ (ля-дієз) / B♭ (сі-бемоль)');
  assert.equal(formattedNote('A♯', 'uk', 'letter'), 'A♯');
  assert.equal(formattedNote('E4', 'uk', 'staff'), undefined);
});

test('name-note answer formats and staff hints persist independently of find-note settings', () => {
  assert.equal(getNameAnswerFormat(readSettings('{"language":"uk"}')), 'both');
  assert.equal(getNameAnswerFormat(defaults), 'both');
  assert.equal(getNameAnswerFormat(readSettings('{"noteDisplay":"staff"}')), 'staff');
  assert.equal(getNameAnswerFormat(readSettings('{"nameAnswerFormat":"invalid"}')), 'both');

  const hints = readSettings('{"nameAnswerFormat":"both","nameStaff":true,"touchFindStaff":false}');
  assert.equal(getNameAnswerFormat(hints), 'both');
  assert.equal(hints.nameStaff, true);
  assert.equal(exerciseAnswerDisplay(hints, 'name'), 'letters');
  assert.equal(isFindStaffVisible(hints, false), false);

  const staff = readSettings('{"nameAnswerFormat":"staff","nameStaff":false,"findPromptDisplay":"letter"}');
  assert.equal(exerciseAnswerDisplay(staff, 'name'), 'staff');
  assert.equal(exerciseAnswerDisplay(staff, 'find'), 'letters');
  assert.equal(staff.nameStaff, false);
});

test('combined note labels use the app’s syllables for each language', () => {
  const languages = ['uk', 'en', 'de', 'fr', 'es'] as const;
  assert.deepEqual(languages.map(language => formattedNote('D / B', language, 'both')), [
    'D (ре) / B (сі)', 'D (re) / B (ti)', 'D (re) / B (si)', 'D (ré) / B (si)', 'D (re) / B (si)',
  ]);
});
