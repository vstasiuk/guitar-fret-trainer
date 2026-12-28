import assert from 'node:assert/strict';
import test from 'node:test';
import { adjacentTheoryTopic, isExpandedTheoryTopic, restoreTheoryTopic, searchTheoryGroups, theoryLesson, theoryLessons, theoryTopics } from '../src/theory.ts';
import { gradeTheoryAnswer, makeIntervalPracticeQuestions, theoryQuestions } from '../src/theoryPractice.ts';
import { positionAt, soundingNoteLabel } from '../src/music.ts';
import { staffPlacement } from '../src/staff.ts';
import { fingerNotationText, fingerQuestions, frettingFingers, littleFingerMarks, pickingFingers, pickingFingerSpanish } from '../src/fingerNotationContent.ts';
import { expandedLabels, expandedLesson, expandedTopics, firstProgression, openStrings, staffFretPositions, tabPhrase } from '../src/expandedTheory.ts';
import { getCatalog } from '../src/chords.ts';

test('theory restores valid topics and falls back to the first for missing or invalid values', () => {
  for (const topic of theoryTopics) assert.equal(restoreTheoryTopic(topic), topic);
  assert.equal(restoreTheoryTopic(null), 'guitarParts');
  assert.equal(restoreTheoryTopic('unknown'), 'guitarParts');
});
test('theory navigation respects topic order and does not wrap at boundaries', () => {
  assert.equal(adjacentTheoryTopic('guitarParts', -1), undefined);
  assert.equal(adjacentTheoryTopic('progression', 1), undefined);
  theoryTopics.slice(0, -1).forEach((topic, i) => {
    assert.equal(adjacentTheoryTopic(topic, 1), theoryTopics[i + 1]);
    assert.equal(adjacentTheoryTopic(theoryTopics[i + 1], -1), topic);
  });
});

test('theory search finds alternate note names, notation and diagram labels', () => {
  const find = (query: string) => searchTheoryGroups('uk', query, 'Бібліотека мелодій');
  assert.deepEqual(find('   ').groups.flat(), theoryTopics);
  assert.ok(find('C (до)').groups[1].includes('notes'));
  assert.ok(find('  8VA ').groups[2].includes('octaveMarks'));
  assert.ok(find('теноровий ключ').groups[2].includes('clefs'));
  assert.ok(find('ключ до').groups[2].includes('clefs'));
  assert.ok(find('мала септима').groups[4].includes('intervals'));
  assert.ok(find('тритон').groups[4].includes('intervals'));
  assert.ok(find('розетка').groups[0].includes('guitarParts'));
  assert.ok(find('каподастр').matchesCapo);
  assert.ok(find('каподастр').groups[0].includes('capo'));
  assert.ok(find('калькулятор каподастра').matchesCapo);
  assert.ok(find('бібліотека мел').matchesLibrary);
  assert.ok(find('карта грифа').matchesMap);
  assert.ok(searchTheoryGroups('es', 'mapa del diapason', 'Biblioteca').matchesMap);
  assert.equal(find('zzzzzz').matchesMap, false);
  assert.deepEqual(find('zzzzzz').groups.flat(), []);
  assert.ok(searchTheoryGroups('fr', 'indications octave', 'Bibliothèque').groups[2].includes('octaveMarks'));
});

test('each fretboard theory lesson has playable questions with the intended musical relationship', () => {
  const scaleOffsets = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };
  for (const topic of theoryTopics) {
    if (topic === 'fingers' || isExpandedTheoryTopic(topic)) continue;
    assert.ok(theoryQuestions[topic].length > 1);
    for (const question of theoryQuestions[topic]) {
      assert.ok(question.target.fret >= 0 && question.target.fret <= 12);
      if (!('source' in question)) continue;
      assert.ok(question.source.fret >= 0 && question.source.fret <= 12);
      assert.notDeepEqual(question.target, question.source);
      const offset = question.target.pitch - question.source.pitch;
      if (question.kind === 'octave') assert.equal(offset, 12);
      if (question.kind === 'unison') assert.equal(offset, 0);
      if (question.kind === 'interval') assert.ok(offset > 0 && offset < 12);
      if (question.kind === 'degree' && (topic === 'major' || topic === 'minor')) {
        assert.equal(offset, scaleOffsets[topic][question.degree - 1]);
      }
    }
  }
});

test('interval practice retries use new playable pairs with distinct distances', () => {
  const first = makeIntervalPracticeQuestions([], () => 0);
  const second = makeIntervalPracticeQuestions(first, () => 0);
  assert.equal(second.length, 8);
  assert.equal(new Set(second.map(({ source, target }) => target.fret - source.fret)).size, second.length);
  for (const { source, target } of second) {
    assert.equal(source.string, target.string);
    assert.ok(source.fret < target.fret && target.fret <= 12);
    assert.ok(!first.some(question =>
      question.source.string === source.string && question.source.fret === source.fret && question.target.fret === target.fret));
  }
});

test('theory answers check the requested position on screen and exact pitch with a guitar', () => {
  const octave = theoryQuestions.octaves[0];
  const samePitchOnAnotherString = positionAt(5, 10);
  assert.equal(samePitchOnAnotherString.pitch, octave.target.pitch);
  assert.equal(gradeTheoryAnswer(octave, samePitchOnAnotherString), false);
  assert.equal(gradeTheoryAnswer(octave, samePitchOnAnotherString.pitch), true);
  assert.equal(gradeTheoryAnswer(octave, octave.target.pitch - 12), false);
  assert.equal(gradeTheoryAnswer(octave, octave.target), true);

  const unison = theoryQuestions.unison[0];
  assert.ok('source' in unison);
  assert.equal(gradeTheoryAnswer(unison, unison.source), undefined);
  assert.equal(gradeTheoryAnswer(unison, unison.source.pitch), true);
});

test('notation lessons use playable examples of staff lines, ledger lines and written guitar octaves', () => {
  for (const topic of ['staff', 'clefs', 'octaveMarks'] as const) {
    for (const lessons of Object.values(theoryLessons)) assert.ok(lessons[topic].body.length > 0);
    assert.ok(theoryQuestions[topic].every(question => question.kind === 'written'));
  }
  const staffNotes = theoryQuestions.staff.map(({ target }) => staffPlacement(target.pitch, 'sharp'));
  assert.deepEqual(staffNotes.map(note => note.step), [-2, 0, 1]);
  assert.deepEqual(staffNotes[0].ledgerLines, [-2]);
  const guitarNotes = theoryQuestions.octaveMarks.map(({ target }) => target.pitch);
  assert.deepEqual(guitarNotes.map(pitch => soundingNoteLabel(pitch, 'sharp')), ['E2', 'E3', 'E4']);
  assert.deepEqual(guitarNotes.map(pitch => staffPlacement(pitch, 'sharp').label), ['E3', 'E4', 'E5']);
});

test('finger notation teaches and quizzes all four numbers in every language', () => {
  assert.deepEqual([...fingerQuestions.map(question => question.finger)].sort(), [...frettingFingers]);
  assert.deepEqual(pickingFingers, ['p', 'i', 'm', 'a']);
  assert.deepEqual(pickingFingerSpanish, ['pulgar', 'índice', 'medio', 'anular']);
  assert.deepEqual(littleFingerMarks, ['c', 'e', 'x', 's / q']);
  for (const text of Object.values(fingerNotationText)) {
    assert.equal(new Set(text.names).size, frettingFingers.length);
    assert.equal(text.pickingStrings.length, pickingFingers.length);
    assert.equal(text.littleFingerVariants.length, littleFingerMarks.length);
    assert.ok(text.whichFinger(4).includes('4'));
    assert.ok(text.whichNumber(text.names[3]).toLowerCase().includes(text.names[3].toLowerCase()));
  }
  const am = getCatalog().find(chord => chord.id === 'Am')?.shapes[0];
  assert.deepEqual(am?.fingers, [0, 0, 2, 3, 1, 0]);
});

test('expanded topics have localised lessons and checks in each app language', () => {
  for (const language of ['uk', 'en', 'de', 'fr', 'es'] as const) {
    for (const topic of expandedTopics) {
      const lesson = expandedLesson(language, topic);
      assert.equal(theoryLesson(language, topic).title, lesson.title);
      assert.ok(lesson.body && lesson.question);
      assert.equal(new Set(lesson.choices).size, 3);
    }
    assert.equal(expandedLabels[language].groups.length, 5);
  }
});

test('the guitar lessons share standard tuning and one playable TAB and staff phrase', () => {
  assert.deepEqual(openStrings.map(position => position.pitch), [40, 45, 50, 55, 59, 64]);
  assert.equal(staffFretPositions.length, 24);
  assert.equal(new Set(staffFretPositions.map(({ string, fret }) => `${string}:${fret}`)).size, 24);
  assert.deepEqual(tabPhrase.map(({ position }) => position.pitch), [60, 62, 64, 60]);
  assert.equal(tabPhrase.reduce((total, note) => total + note.beats, 0), 4);
  assert.ok(firstProgression.every(id => getCatalog().some(chord => chord.id === id && chord.shapes.length > 0)));
});
