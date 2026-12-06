import { useEffect, useRef, useState } from 'react';
import { requireOptionalNativeModule } from 'expo';
import { getLocales } from 'expo-localization';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, AppState, BackHandler, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import type { ReactNode } from 'react';

import { expo as appConfig } from '../app.json';
import { version } from '../package.json';
import { openReviewPage, recordFinishedExercise } from './storeReview';
import { practiceDay, practiceStreak } from './practiceHistory';
import type { PracticeEntry } from './practiceHistory';
import { loadPractice, savePractice } from './practiceStorage';
import { usePlayUpdates } from './usePlayUpdates';
import { Fretboard } from './Fretboard';
import { examples, theoryLessons, theoryTopics } from './theory';
import type { TheoryTopic } from './theory';
import { StaffNote } from './StaffNote';
import {
  availablePositions, chromaticNotes, defaults, frets, makeQuestions, matchesFindPosition,
  naturalNotes, noteColor, noteLabel, preferredLanguage, readSettings, samePosition, selectNotePosition, strings,
} from './music';
import type { Exercise, NoteSearch, Position, Settings } from './music';
import { staffPlacement } from './staff';
import { MetronomeScreen } from './MetronomeScreen';
import { metronomeTranslations } from './metronomeTranslations';
import { TunerScreen } from './TunerScreen';
import { tunerTranslations } from './tunerTranslations';
import { translations } from './translations';
import { usePracticeReminders } from './usePracticeReminders';
import { ReminderSettings, ReminderInvitation } from './ReminderSettings';

const guitarAudio = requireOptionalNativeModule<{
  play(pitch: number): Promise<void>;
  stop(): Promise<void>;
}>('GuitarAudio');

function playNote(pitch: number, enabled: boolean) {
  if (enabled) {
    void guitarAudio?.play(pitch).catch((error) => console.warn('Could not play guitar audio', error));
  }
}

const settingsKey = 'practice-settings.v1';
const languages = [
  { value: 'uk', label: 'Українська' },
  { value: 'en', label: 'English' },
  { value: 'de', label: 'Deutsch' },
  { value: 'fr', label: 'Français' },
  { value: 'es', label: 'Español' },
] as const;
const notationChoices = ['sharp', 'flat', 'both'] as const;

const emptySearch: NoteSearch = { found: [], hadMistake: false };

type Session = { exercise: Exercise; questions: Position[]; answers: Answer[]; index: number; search: NoteSearch; hintOpen?: boolean; retrying?: boolean };
type Answer = { correct: boolean; selected?: Position };
type Page = 'home' | 'settings' | 'map' | 'quiz' | 'result' | 'theory' | 'history' | 'tuner' | 'metronome';

function Button({ children, onPress, secondary, disabled }: {
  children: ReactNode;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button, secondary && styles.secondaryButton, pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Text style={[styles.buttonText, secondary && styles.secondaryText]}>{children}</Text>
    </Pressable>
  );
}

function Choice({ label, selected, onPress, large, color }: {
  label: string; selected: boolean; onPress: () => void; large?: boolean; color?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choice, large && styles.largeChoice, selected && styles.choiceSelected,
        color && { backgroundColor: color, borderColor: color }, pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.choiceText, large && styles.largeChoiceText, (selected || color) && styles.choiceTextLight]}>
        {label}
      </Text>
    </Pressable>
  );
}

function PracticeSettings({ settings, update }: { settings: Settings; update: (value: Settings) => void }) {
  const text = translations[settings.language];

  return (
    <>
      <Text style={styles.heading}>{text.language}</Text>
      <View style={styles.choices}>
        {languages.map(({ value, label }) => (
          <Choice key={value} label={label} selected={settings.language === value}
            onPress={() => update({ ...settings, language: value })} />
        ))}
      </View>
      <Text style={styles.heading}>{text.mode}</Text>
      <View style={styles.choices}>
        <Choice label={text.modes.basic} selected={settings.mode === 'basic'}
          onPress={() => update({ ...settings, mode: 'basic' })} />
        <Choice label={text.modes.advanced} selected={settings.mode === 'advanced'}
          onPress={() => update({ ...settings, mode: 'advanced' })} />
      </View>
      {settings.mode === 'advanced' && (
        <>
          <Text style={styles.heading}>{text.notationHeading}</Text>
          <View style={styles.choices}>
            {notationChoices.map((value) => (
              <Choice key={value} label={text.notation[value]} selected={settings.notation === value}
                onPress={() => update({ ...settings, notation: value })} />
            ))}
          </View>
        </>
      )}
      <Text style={styles.heading}>{text.exerciseNotes}</Text>
      <View style={styles.choices}>
        <Choice label={text.letters} selected={settings.noteDisplay === 'letters'}
          onPress={() => update({ ...settings, noteDisplay: 'letters' })} />
        <Choice label={text.staff} selected={settings.noteDisplay === 'staff'}
          onPress={() => update({ ...settings, noteDisplay: 'staff' })} />
      </View>
      {settings.noteDisplay === 'staff' && (
        <Text style={styles.muted}>{text.staffHint}</Text>
      )}
      <View style={styles.settingRow}>
        <Text style={styles.settingLabel}>{text.noteColors}</Text>
        <Switch accessibilityLabel={text.noteColors} value={settings.noteColors}
          onValueChange={(noteColors) => update({ ...settings, noteColors })} />
      </View>
      <View style={styles.settingRow}>
        <Text style={styles.settingLabel}>{text.noteSound}</Text>
        <Switch accessibilityLabel={text.noteSound} value={settings.noteSound}
          onValueChange={(noteSound) => update({ ...settings, noteSound })} />
      </View>
      <Text style={styles.heading}>{text.findSettings}</Text>
      <View style={styles.choices}>
        <Choice label={text.findOnString} selected={settings.findMode === 'string'}
          onPress={() => update({ ...settings, findMode: 'string' })} />
        <Choice label={text.findAll} selected={settings.findMode === 'all'}
          onPress={() => update({ ...settings, findMode: 'all' })} />
      </View>
      <Text style={styles.heading}>{text.strings}</Text>
      <View style={styles.choices}>
        {strings.map(({ name, number }) => {
          const selected = settings.strings.includes(number);
          return (
            <Choice key={number} label={`${number} · ${name}`} selected={selected} onPress={() => {
              if (selected && settings.strings.length === 1) return;
              const next = selected
                ? settings.strings.filter((item) => item !== number)
                : [...settings.strings, number].sort((a, b) => a - b);
              update({ ...settings, strings: next });
            }} />
          );
        })}
      </View>
      <Text style={styles.heading}>{text.firstFret}</Text>
      <View style={styles.choices}>
        {frets.map((fret) => (
          <Choice key={fret} label={String(fret)} selected={settings.first === fret}
            onPress={() => update({ ...settings, first: fret, last: Math.max(fret, settings.last) })} />
        ))}
      </View>
      <Text style={styles.heading}>{text.lastFret}</Text>
      <View style={styles.choices}>
        {frets.map((fret) => (
          <Choice key={fret} label={String(fret)} selected={settings.last === fret}
            onPress={() => update({ ...settings, first: Math.min(fret, settings.first), last: fret })} />
        ))}
      </View>
      <Text style={styles.muted}>{text.openStringHint}</Text>
      <Text style={[styles.muted, styles.version]}>{text.version(version)}</Text>
    </>
  );
}

function FretboardMap({ settings }: { settings: Settings }) {
  const [position, setPosition] = useState<Position>();
  const text = translations[settings.language];
  function selectPosition(next: Position) {
    setPosition(next);
    playNote(next.pitch, settings.noteSound);
  }

  const spelling = settings.mode === 'advanced' && settings.notation === 'flat' ? 'flat' : 'sharp';
  const placement = position && settings.noteDisplay === 'staff'
    ? staffPlacement(position.pitch, spelling)
    : undefined;

  return (
    <>
      <Text style={styles.muted}>{text.mapRange}</Text>
      <Fretboard settings={settings} map tapped={position} onSelect={selectPosition} />
      {placement && (
        <View style={styles.mapNote}>
          <StaffNote placement={placement} />
          <Text accessibilityLiveRegion="polite" style={styles.heading}>{placement.label}</Text>
        </View>
      )}
      <Text style={styles.muted}>{text.mapHint}</Text>
    </>
  );
}

function TheoryGuide({ settings }: { settings: Settings }) {
  const [topic, setTopic] = useState<TheoryTopic>('notes');
  const [selected, setSelected] = useState<Position>();
  const text = translations[settings.language];
  const lessons = theoryLessons[settings.language];
  const positions = examples[topic];
  const fretsShown = positions.map((position) => position.fret);
  const spellFlats = topic === 'minor' || topic === 'intervals';
  const spelling = spellFlats || (settings.notation === 'flat' && settings.mode === 'advanced') ? 'flat' : 'sharp';
  const placement = selected && staffPlacement(selected.pitch, spelling);
  return (
    <>
      <View style={styles.choices}>
        {theoryTopics.map((item) => (
          <Choice key={item} label={lessons[item].title} selected={topic === item} onPress={() => {
            setTopic(item);
            setSelected(undefined);
          }} />
        ))}
      </View>
      <Text style={styles.heading}>{lessons[topic].title}</Text>
      <Text style={styles.lessonText}>{lessons[topic].body}</Text>
      <Text style={styles.muted}>{text.theoryTap}</Text>
      <Fretboard key={topic} settings={{ ...settings, mode: spellFlats ? 'advanced' : settings.mode,
        notation: spellFlats ? 'flat' : settings.notation, first: Math.min(...fretsShown), last: Math.max(...fretsShown),
        strings: strings.map((string) => string.number) }} example={positions} tapped={selected}
        onSelect={(position) => {
          setSelected(position);
          playNote(position.pitch, settings.noteSound);
        }} />
      {selected && placement && (
        <View style={styles.noteRow}>
          <StaffNote placement={placement} label={placement.label} />
          <Text accessibilityLiveRegion="polite" style={styles.heading}>
            {placement.label} · {text.fretPosition(selected.string, selected.fret)}
          </Text>
        </View>
      )}
    </>
  );
}

function PracticeHistory({ language }: { language: Settings['language'] }) {
  const text = translations[language];
  const [entries, setEntries] = useState<PracticeEntry[]>();
  const [error, setError] = useState(false);
  const [limit, setLimit] = useState(30);
  const [today, setToday] = useState(() => practiceDay(new Date()));
  useEffect(() => {
    let active = true;
    loadPractice().then(items => { if (active) setEntries(items); })
      .catch(() => { if (active) setError(true); });
    const refresh = () => setToday(practiceDay(new Date()));
    const timer = setInterval(refresh, 60000);
    const listener = AppState.addEventListener('change', state => { if (state === 'active') refresh(); });
    return () => { active = false; clearInterval(timer); listener.remove(); };
  }, []);
  if (error) return <Text style={styles.incorrect}>{text.historyError}</Text>;
  if (!entries) return <Text style={styles.muted}>{text.historyLoading}</Text>;
  if (!entries.length) return <Text style={styles.lessonText}>{text.historyEmpty}</Text>;
  const streak = practiceStreak(entries, today);
  const date = new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  return (
    <>
      <View style={styles.summary}>
        <Text style={styles.summaryTitle}>{text.currentStreak(streak.current)}</Text>
        <Text style={styles.summaryText}>{text.bestStreak(streak.best)}</Text>
      </View>
      <Text style={styles.heading}>{text.finishedCount(entries.length)}</Text>
      {entries.slice(0, limit).map((entry, index) => (
        <View key={entry.finishedAt + ':' + index} style={styles.result}>
          <Text style={styles.muted}>{date.format(entry.day * 86400000)}</Text>
          <Text style={styles.heading}>{text.exercises[entry.exercise]}</Text>
          <Text style={styles.lessonText}>{text.firstTry} · {entry.correct}/{entry.total}</Text>
        </View>
      ))}
      {entries.length > limit && <Button secondary onPress={() => setLimit(limit + 30)}>{text.showMore}</Button>}
    </>
  );
}

function Trainer() {
  const [page, setPage] = useState<Page>('home');
  const [deviceLanguage] = useState(() => preferredLanguage(getLocales().map(({ languageCode }) => languageCode)));
  const [settings, setSettings] = useState(() => ({ ...defaults, language: deviceLanguage }));
  const [ready, setReady] = useState(false);
  const updates = usePlayUpdates(settings.language, ready);
  const [practiceRevision, setPracticeRevision] = useState(0);
  const reminders = usePracticeReminders(settings.language, ready, practiceRevision, () => setPage('home'));
  const [storageError, setStorageError] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const savedResult = useRef<Session | null>(null);
  const [historySaveFailed, setHistorySaveFailed] = useState(false);
  useEffect(() => {
    if (page !== 'result' || !session || savedResult.current === session) return;
    savedResult.current = session;
    const finished = new Date();
    setHistorySaveFailed(false);
    void savePractice({ finishedAt: finished.getTime(), day: practiceDay(finished), exercise: session.exercise,
      correct: session.answers.filter(answer => answer.correct).length, total: session.questions.length })
      .then(() => setPracticeRevision(n => n + 1))
      .catch(() => setHistorySaveFailed(true));
  }, [page, session]);
  const currentPage = useRef(page);
  currentPage.current = page;
  const recordedSession = useRef<Session | null>(null);
  const updateDialogBusy = updates.isBusy;
  useEffect(() => {
    if (Platform.OS !== 'android' || page !== 'result' || !session || recordedSession.current === session) return;
    recordedSession.current = session;
    void recordFinishedExercise(() => currentPage.current === 'result' &&
      recordedSession.current === session && AppState.currentState === 'active' && !updateDialogBusy());
  }, [page, session, updateDialogBusy]);
  const writes = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(settingsKey)
      .then((raw) => { if (active) setSettings(readSettings(raw, deviceLanguage)); })
      .catch(() => { if (active) setStorageError(true); })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, [deviceLanguage]);

  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (page === 'home') return false;
      setPage('home');
      return true;
    });
    return () => listener.remove();
  }, [page]);

  useEffect(() => {
    if (page !== 'map' && page !== 'quiz' && page !== 'theory') return;
    return () => {
      void guitarAudio?.stop().catch((error) => console.warn('Could not stop guitar audio', error));
    };
  }, [page]);

  function updateSettings(next: Settings) {
    setSettings(next);
    writes.current = writes.current
      .then(() => AsyncStorage.setItem(settingsKey, JSON.stringify(next)))
      .then(() => setStorageError(false))
      .catch(() => setStorageError(true));
  }

  function start(exercise: Exercise, questions = makeQuestions(settings, exercise)) {
    if (questions.length === 0) return;
    setSession({ exercise, questions, answers: [], index: 0, search: emptySearch });
    setPage('quiz');
  }

  function answer(value: number | Position, pitch: number) {
    playNote(pitch, settings.noteSound);
    setSession((current) => {
      if (!current || current.answers[current.index]) return current;
      const target = current.questions[current.index];
      if (current.exercise === 'find-all' && typeof value !== 'number') {
        const targets = playablePositions.filter((position) => matchesFindPosition(target, position, 'find-all', settings.noteDisplay));
        const search = selectNotePosition(current.search, value, targets);
        if (search === current.search) return current;
        const answers = search.found.length === targets.length
          ? [...current.answers, { correct: !search.hadMistake }]
          : current.answers;
        return { ...current, search, answers, hintOpen: false };
      }
      const selected = typeof value === 'number' ? undefined : value;
      const correct = selected ? matchesFindPosition(target, selected, 'find', settings.noteDisplay)
        : value === (usingStaff ? target.pitch : target.note);
      if (!correct) {
        return { ...current, retrying: true, hintOpen: false, search: { ...current.search, mistake: selected } };
      }
      return { ...current, answers: [...current.answers, { correct: !current.retrying, selected }] };
    });
  }

  const notation = settings.mode === 'basic' ? 'sharp' : settings.notation;
  const usingStaff = settings.noteDisplay === 'staff';
  const playablePositions = availablePositions(settings);
  const playable = ready && playablePositions.length > 0;
  const findExercise = settings.findMode === 'all' ? 'find-all' : 'find';
  const text = translations[settings.language];
  const title = page === 'home' ? appConfig.name
    : page === 'metronome' ? metronomeTranslations[settings.language].title
    : page === 'tuner' ? tunerTranslations[settings.language].title
    : page === 'history' ? text.history
    : page === 'theory' ? text.theory
    : page === 'map' ? text.map
      : page === 'settings' ? text.settings
        : page === 'result' ? text.result
          : session ? text.exercises[session.exercise] : '';

  function renderSession() {
    if (!session) return null;
    const { exercise, questions, answers, index, search } = session;
    if (page === 'result') {
      const wrong = questions.filter((_, item) => !answers[item].correct);
      return (
        <>
          <View style={styles.result}>
            <Text style={styles.score}>{questions.length - wrong.length} / {questions.length}</Text>
            <Text style={styles.muted}>{text.firstTry}</Text>
          </View>
          {historySaveFailed && <Text style={styles.incorrect}>{text.historySaveError}</Text>}
          {wrong.length > 0 && (
            <Button onPress={() => start(exercise, wrong)}>{text.repeatMistakes(wrong.length)}</Button>
          )}
          <Button secondary onPress={() => start(exercise)}>{text.newExercise}</Button>
          <ReminderInvitation language={settings.language} reminders={reminders} />
        </>
      );
    }

    const target = questions[index];
    const feedback = answers[index];
    const naming = exercise === 'name';
    const findingAll = exercise === 'find-all';
    const spelling = notation === 'flat' || (notation === 'both' && index % 2 === 1) ? 'flat' : 'sharp';
    const staffTarget = usingStaff ? staffPlacement(target.pitch, spelling) : undefined;
    const expected = noteLabel(target.note, notation);
    const pitchLabel = staffTarget?.label ?? expected;
    const answerLabel = naming ? pitchLabel : text.answerOnString(pitchLabel, target.string);
    const shownNote = usingStaff ? undefined : expected;
    const prompt = findingAll ? text.findAllPrompt(shownNote, settings.first, settings.last)
      : naming ? text.namePrompt : text.findPrompt(shownNote, target.string);
    const missed = !feedback && (session.retrying || search.mistake);
    const hintPosition = findingAll
      ? playablePositions.find((position) => matchesFindPosition(target, position, 'find-all', settings.noteDisplay)
        && !search.found.some((found) => samePosition(found, position)))
      : target;
    function skip() {
      const updated = [...answers, { correct: false }];
      setSession({ exercise, questions, answers: updated, index: Math.min(index + 1, questions.length - 1),
        search: emptySearch, retrying: false, hintOpen: false });
      if (index === questions.length - 1) setPage('result');
    }
    function advance() {
      if (index === questions.length - 1) {
        setPage('result');
        return;
      }
      setSession({ exercise, questions, answers, index: index + 1, search: emptySearch });
    }

    return (
      <>
        <ScrollView key={index} style={styles.quizScroll} contentContainerStyle={styles.scroll}>
          <View style={styles.content}>
            <View style={styles.quizHeader}>
              {homeButton}
              <Text style={styles.muted}>{text.question(index + 1, questions.length)}</Text>
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${100 * ((index + Number(Boolean(feedback))) / questions.length)}%` }]} />
            </View>
            <Text accessibilityRole="header" style={styles.prompt}>{prompt}</Text>
            {storageError && <Text style={styles.incorrect}>{text.storageError}</Text>}
            {((staffTarget && !naming) || findingAll) && (
              <View style={styles.noteRow}>
                {staffTarget && !naming && <StaffNote placement={staffTarget} label={staffTarget.label} />}
                {findingAll && (
                  <Text accessibilityLiveRegion="polite" style={feedback ? styles.feedback : styles.muted}>
                    {feedback && '✓ '}{text.found(search.found.length, playablePositions.filter((position) =>
                      matchesFindPosition(target, position, 'find-all', settings.noteDisplay)).length)}
                  </Text>
                )}
              </View>
            )}
            {settings.last - settings.first > 5 && <Text style={styles.muted}>{text.scrollHint}</Text>}
            <Fretboard
              settings={settings}
              target={naming ? target : undefined}
              tapped={feedback?.selected ?? search.mistake}
              solution={feedback && !findingAll ? target : undefined}
              found={findingAll ? search.found : undefined}
              onSelect={!naming && !feedback ? (position) => answer(position, position.pitch) : undefined}
            />
            {naming && !feedback && (
              <View style={styles.choices}>
                {(settings.mode === 'basic' ? naturalNotes : chromaticNotes).map((note) => {
                  const color = settings.noteColors ? noteColor(note) : undefined;
                  const pitch = target.pitch - target.note + note;
                  if (usingStaff) {
                    const placement = staffPlacement(pitch, spelling);
                    return (
                      <Pressable key={note} accessibilityRole="button" accessibilityLabel={placement.label}
                        style={({ pressed }) => [styles.staffChoice, pressed && styles.pressed]}
                        onPress={() => answer(pitch, pitch)}>
                        <StaffNote placement={placement} color={color} />
                      </Pressable>
                    );
                  }
                  return <Choice key={note} label={noteLabel(note, notation)} selected={false} large
                    color={color} onPress={() => answer(note, pitch)} />;
                })}
              </View>
            )}
            {feedback && staffTarget && naming && <StaffNote placement={staffTarget} />}
          </View>
        </ScrollView>
        {(feedback || missed) && (
          <View style={styles.footer}>
            <ScrollView bounces={false} contentContainerStyle={styles.footerInset}>
              <View style={styles.content}>
                {feedback ? (
                  <>
                    {!findingAll && <Text accessibilityLiveRegion="polite" style={styles.feedback}>{text.correct(answerLabel)}</Text>}
                    <Button onPress={advance}>{index === questions.length - 1 ? text.showResults : text.next}</Button>
                  </>
                ) : hintPosition && (
                  <>
                    <Text accessibilityLiveRegion="polite" style={session.hintOpen ? styles.muted : styles.incorrect}>
                      {session.hintOpen
                        ? naming ? text.nameHint(strings[target.string - 1].name, target.fret)
                          : text.searchHint(hintPosition.string, strings[hintPosition.string - 1].name)
                        : naming ? text.tryAgain : text.wrongPosition}
                    </Text>
                    <View style={styles.actionRow}>
                      {session.retrying && <Button secondary onPress={skip}>{text.skip}</Button>}
                      {!session.hintOpen && <View style={styles.hintAction}>
                        <Button onPress={() => setSession({ ...session, hintOpen: true })}>{text.hint}</Button>
                      </View>}
                    </View>
                  </>
                )}
              </View>
            </ScrollView>
          </View>
        )}
      </>
    );
  }

  const homeButton = (
    <Pressable accessibilityRole="button" onPress={() => setPage('home')} hitSlop={8} style={styles.back}>
      <Text style={styles.backText}>{text.home}</Text>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      {page === 'quiz' ? renderSession() : (
        <ScrollView key={page} contentContainerStyle={styles.scroll}>
          <View style={styles.content}>
            {page !== 'home' && homeButton}
            <Text accessibilityRole="header" style={styles.title} onPress={page === 'home' ? reminders.tapTitle : undefined}>{title}</Text>
            {storageError && <Text style={styles.incorrect}>{text.storageError}</Text>}
            {page === 'home' && (
              <>
                <View style={styles.summary}>
                  <Text style={styles.summaryTitle}>{text.modes[settings.mode]} · {text.fretRange(settings.first, settings.last)}</Text>
                  <Text style={styles.summaryText}>E–A–D–G–B–E</Text>
                </View>
                <Button disabled={!playable} onPress={() => start('name')}>{text.exercises.name}</Button>
                <Button disabled={!playable} onPress={() => start(findExercise)}>{text.exercises[findExercise]}</Button>
                {ready && !playable && <Text style={styles.incorrect}>{text.emptyRange}</Text>}
                <Button secondary onPress={() => setPage('tuner')}>{tunerTranslations[settings.language].title}</Button>
                <Button secondary onPress={() => setPage('metronome')}>{metronomeTranslations[settings.language].title}</Button>
                <Button secondary onPress={() => setPage('history')}>{text.history}</Button>
                <Button secondary disabled={!ready} onPress={() => setPage('theory')}>{text.theory}</Button>
                <Button secondary disabled={!ready} onPress={() => setPage('map')}>{text.map}</Button>
                <Button secondary disabled={!ready} onPress={() => setPage('settings')}>{text.settings}</Button>
              </>
            )}
            {page === 'settings' && (
              <>
                <ReminderSettings language={settings.language} reminders={reminders} />
                <PracticeSettings settings={settings} update={updateSettings} />
                {Platform.OS === 'android' && (
                  <>
                    <Button secondary disabled={updates.checking || !ready} onPress={updates.check}>
                      {updates.checking ? text.checkingUpdates : text.checkUpdates}
                    </Button>
                    <Button secondary onPress={() => {
                      void openReviewPage().catch(() => Alert.alert(text.rateApp, text.storeError));
                    }}>{text.rateApp}</Button>
                  </>
                )}
              </>
            )}
            {page === 'metronome' && <MetronomeScreen language={settings.language} />}
            {page === 'tuner' && <TunerScreen language={settings.language} />}
            {page === 'history' && <PracticeHistory language={settings.language} />}
            {page === 'theory' && <TheoryGuide settings={settings} />}
            {page === 'map' && <FretboardMap settings={settings} />}
            {page === 'result' && renderSession()}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return <SafeAreaProvider><Trainer /></SafeAreaProvider>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F1E7' },
  scroll: { padding: 18, paddingBottom: 32 },
  content: { width: '100%', maxWidth: 690, alignSelf: 'center', gap: 12 },
  title: { color: '#1C3127', fontWeight: '800', fontSize: 35, letterSpacing: -1 },
  back: { alignSelf: 'flex-start', paddingVertical: 8 },
  backText: { color: '#305D48', fontSize: 16, fontWeight: '700' },
  summary: { backgroundColor: '#233D30', borderRadius: 20, padding: 22, gap: 8, marginBottom: 8 },
  summaryTitle: { color: '#F8F2DA', fontSize: 19, fontWeight: '700' },
  summaryText: { color: '#E1BD83', fontWeight: '700', letterSpacing: 3 },
  button: { minHeight: 52, justifyContent: 'center', alignItems: 'center', padding: 12, borderRadius: 14, backgroundColor: '#305D48' },
  buttonText: { fontSize: 17, fontWeight: '700', color: '#FFFFFF' },
  secondaryButton: { backgroundColor: '#E5E9DA', borderWidth: 1, borderColor: '#CBD4C3' },
  secondaryText: { color: '#243E31' },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.78 },
  lessonText: { fontSize: 17, lineHeight: 25, color: '#263F33' },
  heading: { color: '#263F33', fontSize: 18, fontWeight: '800', marginTop: 6 },
  settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, gap: 8 },
  settingLabel: { color: '#263F33', fontSize: 18, fontWeight: '800', flexShrink: 1 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 12, borderWidth: 1, borderColor: '#CBD4C3', backgroundColor: '#FFFCF3', paddingHorizontal: 10 },
  largeChoice: { minWidth: 48, minHeight: 48 },
  choiceSelected: { backgroundColor: '#305D48', borderColor: '#305D48' },
  choiceText: { color: '#254334', fontWeight: '700', fontSize: 16 },
  largeChoiceText: { fontSize: 20 },
  choiceTextLight: { color: '#FFFFFF' },
  staffChoice: { justifyContent: 'center', alignItems: 'center', padding: 3, borderRadius: 10, borderWidth: 1, borderColor: '#CBD4C3', backgroundColor: '#FFFCF3' },
  mapNote: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  muted: { color: '#505F53', fontSize: 14 },
  version: { marginTop: 8, textAlign: 'center' },
  quizScroll: { flex: 1 },
  quizHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  noteRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
  footer: { maxHeight: '50%', flexShrink: 0, borderTopWidth: StyleSheet.hairlineWidth, borderColor: '#CBD4C3' },
  footerInset: { paddingHorizontal: 18, paddingVertical: 8 },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hintAction: { flexGrow: 1 },
  track: { height: 7, borderRadius: 4, overflow: 'hidden', backgroundColor: '#DEDCD0' },
  fill: { height: 7, backgroundColor: '#3E7759' },
  prompt: { color: '#1C3127', fontSize: 22, fontWeight: '800' },
  feedback: { fontSize: 17, color: '#285A41', fontWeight: '700' },
  incorrect: { color: '#913C30' },
  result: { padding: 20, borderRadius: 18, backgroundColor: '#E5E9DA', gap: 8 },
  score: { fontSize: 46, fontWeight: '800', color: '#233D30' },
});
