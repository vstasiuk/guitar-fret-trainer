import assert from 'node:assert/strict';
import test from 'node:test';
import { availablePositions, defaults, positionAt, readSettings } from '../src/music.ts';
import { autoAdvanceAnswer, createSession, finishQuestion, switchFindInput, updateFindSearchDisplay, updateSessionFretboard } from '../src/practiceSession.ts';

const questions = [positionAt(6, 3), positionAt(2, 1), positionAt(1, 5)];

test('opening or accepting guitar setup preserves the current question and attempts', () => {
  const started = {
    ...createSession('find', questions, false),
    index: 1,
    answers: [{ correct: true, selected: questions[0] }],
    retrying: true,
    hintOpen: true,
  };
  const request = switchFindInput(started, true);
  assert.equal(request.offerSetup, true);
  assert.equal(request.session, started);
  const accepted = switchFindInput(request.session, true, true);
  assert.equal(accepted.offerSetup, false);
  assert.deepEqual(accepted.session, { ...started, guitar: true, guitarSetupOffered: true });

  const touch = switchFindInput(accepted.session, false);
  assert.equal(touch.session.guitar, false);
  assert.equal(switchFindInput(touch.session, true).offerSetup, false);
  assert.equal(switchFindInput(createSession('find', questions, false), true).offerSetup, true);
});

test('changing questions preserves the session input and records the final skipped question', () => {
  const started = createSession('find', questions, true);
  const answered = { ...started, answers: [{ correct: true, guitar: true }] };
  const next = finishQuestion(answered);
  assert.equal(next.done, false);
  assert.equal(next.session.index, 1);
  const touch = switchFindInput(next.session, false).session;
  const skipped = finishQuestion({ ...touch, retrying: true, hintOpen: true }, true);
  assert.equal(skipped.session.index, 2);
  assert.equal(skipped.session.retrying, false);
  assert.equal(skipped.session.hintOpen, false);
  assert.equal(switchFindInput(skipped.session, true).offerSetup, false);
  const last = finishQuestion(skipped.session, true);
  assert.equal(last.done, true);
  assert.deepEqual(last.session.answers, [
    { correct: true, guitar: true }, { correct: false, skipped: true, mistakes: 1 }, { correct: false, skipped: true, mistakes: 1 },
  ]);
  const guitarSkip = finishQuestion({ ...next.session, wrongAttempts: 3 }, true);
  assert.deepEqual(guitarSkip.session.answers[1], { correct: false, skipped: true, mistakes: 3, guitar: true });
  assert.equal(guitarSkip.session.wrongAttempts, undefined);
});

test('other exercises keep their original input', () => {
  for (const exercise of ['name', 'find-all'] as const) {
    const started = createSession(exercise, questions, false);
    assert.deepEqual(switchFindInput(started, true), { session: started, offerSetup: false });
  }
});

test('switching to exact pitch rechecks the unfinished find-all search and keeps previous answers', () => {
  const session = {
    ...createSession('find-all', questions, false),
    index: 1,
    answers: [{ correct: true, display: 'letters' as const }],
    search: { found: [questions[1]], hadMistake: true },
    wrongAttempts: 2,
  };
  assert.equal(updateFindSearchDisplay(session, 'letters', 'letters'), session);
  const updated = updateFindSearchDisplay(session, 'letters', 'staff');
  assert.equal(updated.index, 1);
  assert.equal(updated.answers, session.answers);
  assert.equal(updated.wrongAttempts, 2);
  assert.deepEqual(updated.search, { found: [], hadMistake: true });
  const answered = { ...session, answers: [...session.answers, { correct: true, display: 'letters' as const }] };
  assert.equal(updateFindSearchDisplay(answered, 'letters', 'staff'), answered);
});

test('on-screen auto-advance defaults on and can be saved independently of guitar mode', () => {
  const legacy = readSettings('{"guitarAutoAdvance":false}');
  assert.equal(legacy.touchAutoAdvance, true);
  assert.equal(legacy.guitarAutoAdvance, false);
  assert.equal(readSettings('{"touchAutoAdvance":"false"}').touchAutoAdvance, true);
  const updated = readSettings(JSON.stringify({ ...legacy, touchAutoAdvance: false, guitarAutoAdvance: true }));
  assert.equal(updated.touchAutoAdvance, false);
  assert.equal(updated.guitarAutoAdvance, true);
});

test('only completed questions auto-advance, using the input that solved them', () => {
  const touch = { touchAutoAdvance: true, guitarAutoAdvance: false };
  const guitar = { touchAutoAdvance: false, guitarAutoAdvance: true };
  for (const exercise of ['name', 'find', 'find-all'] as const) {
    const session = createSession(exercise, questions, false);
    assert.equal(autoAdvanceAnswer({ ...session, retrying: true }, touch), undefined);
    assert.equal(autoAdvanceAnswer({ ...session, answers: [{ correct: false, skipped: true }] }, touch), undefined);
    const solvedAfterRetry = { correct: false, mistakes: 1 };
    const completed = { ...session, answers: [solvedAfterRetry] };
    assert.equal(autoAdvanceAnswer(completed, touch), solvedAfterRetry);
    assert.equal(autoAdvanceAnswer(completed, guitar), undefined);
    assert.equal(autoAdvanceAnswer(finishQuestion(completed).session, touch), undefined);
  }
  const guitarAnswer = { correct: true, guitar: true };
  const final = { ...createSession('find', [questions[0]], true), answers: [guitarAnswer] };
  assert.equal(autoAdvanceAnswer(final, touch), undefined);
  assert.equal(autoAdvanceAnswer(final, guitar), guitarAnswer);
  assert.equal(finishQuestion(final).done, true);
});

test('changing fretboard settings from an exercise keeps answers and replaces out-of-range questions', () => {
  const settings = { ...defaults, strings: [1] as const, first: 5, last: 5 };
  const nextSettings = { ...settings, strings: [...settings.strings] };
  const [allowed] = availablePositions(nextSettings);
  const session = {
    ...createSession('find', questions, false),
    index: 1, answers: [{ correct: true }], retrying: true, wrongAttempts: 2,
  };
  const updated = updateSessionFretboard(session, nextSettings, [allowed]);
  assert.deepEqual(updated.questions, [questions[0], allowed, allowed]);
  assert.equal(updated.answers, session.answers);
  assert.equal(updated.index, session.index);
  assert.equal(updated.retrying, false);
  assert.equal(updated.wrongAttempts, undefined);
  assert.equal(updateSessionFretboard(session, nextSettings, []), session);
});
