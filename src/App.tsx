import { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BackHandler, Pressable, ScrollView, StatusBar, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import type { ReactNode } from 'react';

import { expo as appConfig } from '../app.json';
import { version } from '../package.json';
import { Fretboard } from './Fretboard';
import { StaffNote } from './StaffNote';
import {
  availablePositions, chromaticNotes, defaults, frets, makeQuestions, matchesFindPosition,
  naturalNotes, noteColor, noteLabel, readSettings, selectNotePosition, strings,
} from './music';
import type { Exercise, NoteSearch, Position, Settings } from './music';
import { staffPlacement } from './staff';

const settingsKey = 'practice-settings.v1';
const exerciseNames = { name: 'Назви ноту', find: 'Знайди ноту', 'find-all': 'Знайди всі позиції ноти' };
const notationChoices = [
  { value: 'sharp', label: 'Дієзи ♯' },
  { value: 'flat', label: 'Бемолі ♭' },
  { value: 'both', label: 'Обидва' },
] as const;

const emptySearch: NoteSearch = { found: [], hadMistake: false };

type Session = { exercise: Exercise; questions: Position[]; answers: Answer[]; index: number; search: NoteSearch };
type Answer = { correct: boolean; selected?: Position };
type Page = 'home' | 'settings' | 'map' | 'quiz' | 'result';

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
  return (
    <>
      <Text style={styles.heading}>Режим</Text>
      <View style={styles.choices}>
        <Choice label="Базовий" selected={settings.mode === 'basic'}
          onPress={() => update({ ...settings, mode: 'basic' })} />
        <Choice label="Просунутий" selected={settings.mode === 'advanced'}
          onPress={() => update({ ...settings, mode: 'advanced' })} />
      </View>
      {settings.mode === 'advanced' && (
        <>
          <Text style={styles.heading}>Позначення нот</Text>
          <View style={styles.choices}>
            {notationChoices.map(({ value, label }) => (
              <Choice key={value} label={label} selected={settings.notation === value}
                onPress={() => update({ ...settings, notation: value })} />
            ))}
          </View>
        </>
      )}
      <Text style={styles.heading}>Ноти у вправах</Text>
      <View style={styles.choices}>
        <Choice label="Букви" selected={settings.noteDisplay === 'letters'}
          onPress={() => update({ ...settings, noteDisplay: 'letters' })} />
        <Choice label="Нотний стан" selected={settings.noteDisplay === 'staff'}
          onPress={() => update({ ...settings, noteDisplay: 'staff' })} />
      </View>
      {settings.noteDisplay === 'staff' && (
        <>
          <Text style={styles.heading}>Ключ</Text>
          <View style={styles.choices}>
            <Choice label="Скрипковий" selected={settings.clef === 'treble'}
              onPress={() => update({ ...settings, clef: 'treble' })} />
            <Choice label="Басовий" selected={settings.clef === 'bass'}
              onPress={() => update({ ...settings, clef: 'bass' })} />
          </View>
          <Text style={styles.muted}>Ноти показано на висоті, на якій вони звучать.</Text>
        </>
      )}
      <View style={styles.settingRow}>
        <Text style={styles.settingLabel}>Кольори нот</Text>
        <Switch accessibilityLabel="Кольори нот" value={settings.noteColors}
          onValueChange={(noteColors) => update({ ...settings, noteColors })} />
      </View>
      <Text style={styles.heading}>Вправа «Знайди ноту»</Text>
      <View style={styles.choices}>
        <Choice label="На вказаній струні" selected={settings.findMode === 'string'}
          onPress={() => update({ ...settings, findMode: 'string' })} />
        <Choice label="Усі позиції ноти" selected={settings.findMode === 'all'}
          onPress={() => update({ ...settings, findMode: 'all' })} />
      </View>
      <Text style={styles.heading}>Струни</Text>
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
      <Text style={styles.heading}>Перший лад</Text>
      <View style={styles.choices}>
        {frets.map((fret) => (
          <Choice key={fret} label={String(fret)} selected={settings.first === fret}
            onPress={() => update({ ...settings, first: fret, last: Math.max(fret, settings.last) })} />
        ))}
      </View>
      <Text style={styles.heading}>Останній лад</Text>
      <View style={styles.choices}>
        {frets.map((fret) => (
          <Choice key={fret} label={String(fret)} selected={settings.last === fret}
            onPress={() => update({ ...settings, first: Math.min(fret, settings.first), last: fret })} />
        ))}
      </View>
      <Text style={styles.muted}>Лад 0 — відкрита струна.</Text>
      <Text style={[styles.muted, styles.version]}>Версія {version}</Text>
    </>
  );
}

function FretboardMap({ settings }: { settings: Settings }) {
  const [position, setPosition] = useState<Position>();
  const spelling = settings.mode === 'advanced' && settings.notation === 'flat' ? 'flat' : 'sharp';
  const placement = position && settings.noteDisplay === 'staff'
    ? staffPlacement(position.pitch, settings.clef, spelling)
    : undefined;

  return (
    <>
      <Text style={styles.muted}>Стандартний стрій · Лади 0–12</Text>
      <Fretboard settings={settings} map tapped={position} onSelect={setPosition} />
      {placement && (
        <View style={styles.mapNote}>
          <StaffNote placement={placement} clef={settings.clef} />
          <Text accessibilityLiveRegion="polite" style={styles.heading}>{placement.label}</Text>
        </View>
      )}
      <Text style={styles.muted}>Гортай гриф убік і торкайся підписаних нот.</Text>
    </>
  );
}

function Trainer() {
  const [page, setPage] = useState<Page>('home');
  const [settings, setSettings] = useState(defaults);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const writes = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(settingsKey)
      .then((raw) => { if (active) setSettings(readSettings(raw)); })
      .catch(() => { if (active) setStorageError(true); })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (page === 'home') return false;
      setPage('home');
      return true;
    });
    return () => listener.remove();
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

  function answer(value: number | Position) {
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
        return { ...current, search, answers };
      }
      const selected = typeof value === 'number' ? undefined : value;
      const correct = selected ? matchesFindPosition(target, selected, 'find', settings.noteDisplay)
        : value === (usingStaff ? target.pitch : target.note);
      return { ...current, answers: [...current.answers, { correct, selected }] };
    });
  }

  const notation = settings.mode === 'basic' ? 'sharp' : settings.notation;
  const usingStaff = settings.noteDisplay === 'staff';
  const playablePositions = availablePositions(settings);
  const playable = ready && playablePositions.length > 0;
  const findExercise = settings.findMode === 'all' ? 'find-all' : 'find';
  const title = page === 'home' ? appConfig.name
    : page === 'map' ? 'Карта грифа'
      : page === 'settings' ? 'Налаштування'
        : page === 'result' ? 'Результат'
          : session ? exerciseNames[session.exercise] : '';

  function renderSession() {
    if (!session) return null;
    const { exercise, questions, answers, index, search } = session;
    if (page === 'result') {
      const wrong = questions.filter((_, item) => !answers[item].correct);
      return (
        <>
          <View style={styles.result}>
            <Text style={styles.score}>{questions.length - wrong.length} / {questions.length}</Text>
            <Text style={styles.muted}>Правильні відповіді з першої спроби</Text>
          </View>
          {wrong.length > 0 && (
            <Button onPress={() => start(exercise, wrong)}>Повторити помилки ({wrong.length})</Button>
          )}
          <Button secondary onPress={() => start(exercise)}>Нова вправа</Button>
        </>
      );
    }

    const target = questions[index];
    const feedback = answers[index];
    const naming = exercise === 'name';
    const findingAll = exercise === 'find-all';
    const spelling = notation === 'flat' || (notation === 'both' && index % 2 === 1) ? 'flat' : 'sharp';
    const staffTarget = usingStaff ? staffPlacement(target.pitch, settings.clef, spelling) : undefined;
    const expected = noteLabel(target.note, notation);
    const pitchLabel = staffTarget?.label ?? expected;
    const answerLabel = naming ? pitchLabel : `${pitchLabel} · струна ${target.string}`;
    const fretRange = settings.first === settings.last
      ? `на ладу ${settings.first}`
      : `на ладах ${settings.first}–${settings.last}`;
    const noteInPrompt = usingStaff ? 'цю ноту' : expected;
    const prompt = findingAll ? `Знайди всі позиції ${usingStaff ? 'цієї ноти' : expected} ${fretRange}`
      : naming ? 'Яка нота позначена?' : `Знайди ${noteInPrompt} на струні ${target.string}`;
    function advance() {
      if (index === questions.length - 1) {
        setPage('result');
        return;
      }
      setSession({ exercise, questions, answers, index: index + 1, search: emptySearch });
    }

    return (
      <>
        <View style={styles.progress}>
          <Text style={styles.muted}>Запитання {index + 1} з {questions.length}</Text>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${100 * ((index + Number(Boolean(feedback))) / questions.length)}%` }]} />
          </View>
        </View>
        <Text style={styles.prompt}>{prompt}</Text>
        {staffTarget && !naming && (
          <StaffNote placement={staffTarget} clef={settings.clef} label={staffTarget.label} />
        )}
        {findingAll && (
          <Text accessibilityLiveRegion="polite" style={styles.muted}>
            Знайдено {search.found.length} з {playablePositions.filter((position) =>
              matchesFindPosition(target, position, 'find-all', settings.noteDisplay)).length}
          </Text>
        )}
        {settings.last - settings.first > 5 && <Text style={styles.muted}>Гортай гриф убік, щоб побачити інші лади.</Text>}
        <Fretboard
          settings={settings}
          target={naming ? target : undefined}
          tapped={findingAll ? search.mistake : feedback?.selected}
          solution={feedback && !findingAll ? target : undefined}
          found={findingAll ? search.found : undefined}
          onSelect={!naming && !feedback ? answer : undefined}
        />
        {findingAll && search.mistake && (
          <Text accessibilityLiveRegion="polite" style={[styles.feedback, styles.incorrect]}>
            Тут інша нота. Продовжуй пошук.
          </Text>
        )}
        {naming && !feedback && (
          <View style={styles.choices}>
            {(settings.mode === 'basic' ? naturalNotes : chromaticNotes).map((note) => {
              const color = settings.noteColors ? noteColor(note) : undefined;
              if (usingStaff) {
                const pitch = target.pitch - target.note + note;
                const placement = staffPlacement(pitch, settings.clef, spelling);
                return (
                  <Pressable key={note} accessibilityRole="button" accessibilityLabel={placement.label}
                    style={({ pressed }) => [styles.staffChoice, pressed && styles.pressed]}
                    onPress={() => answer(pitch)}>
                    <StaffNote placement={placement} clef={settings.clef} color={color} />
                  </Pressable>
                );
              }
              return <Choice key={note} label={noteLabel(note, notation)} selected={false} large
                color={color} onPress={() => answer(note)} />;
            })}
          </View>
        )}
        {feedback && (
          <>
            <Text accessibilityLiveRegion="polite" style={[styles.feedback, !findingAll && !feedback.correct && styles.incorrect]}>
              {findingAll ? 'Усі позиції знайдено'
                : feedback.correct ? `Правильно · ${answerLabel}` : `Правильна відповідь · ${answerLabel}`}
            </Text>
            {staffTarget && naming && <StaffNote placement={staffTarget} clef={settings.clef} />}
            <Button onPress={advance}>{index === questions.length - 1 ? 'До результату' : 'Далі'}</Button>
          </>
        )}
      </>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <ScrollView key={page} contentContainerStyle={styles.scroll}>
        <View style={styles.content}>
          {page !== 'home' && (
            <Pressable accessibilityRole="button" onPress={() => setPage('home')} hitSlop={8} style={styles.back}>
              <Text style={styles.backText}>‹  Головна</Text>
            </Pressable>
          )}
          <Text accessibilityRole="header" style={styles.title}>{title}</Text>
          {storageError && <Text style={styles.incorrect}>Не вдалося прочитати або зберегти налаштування.</Text>}
          {page === 'home' && (
            <>
              <View style={styles.summary}>
                <Text style={styles.summaryTitle}>{settings.mode === 'basic' ? 'Базовий' : 'Просунутий'} · Лади {settings.first}–{settings.last}</Text>
                <Text style={styles.summaryText}>E–A–D–G–B–E</Text>
              </View>
              <Button disabled={!playable} onPress={() => start('name')}>Назви ноту</Button>
              <Button disabled={!playable} onPress={() => start(findExercise)}>{exerciseNames[findExercise]}</Button>
              {ready && !playable && <Text style={styles.incorrect}>У цьому діапазоні немає нот базового режиму.</Text>}
              <Button secondary onPress={() => setPage('map')}>Карта грифа</Button>
              <Button secondary disabled={!ready} onPress={() => setPage('settings')}>Налаштування</Button>
            </>
          )}
          {page === 'settings' && <PracticeSettings settings={settings} update={updateSettings} />}
          {page === 'map' && <FretboardMap settings={settings} />}
          {(page === 'quiz' || page === 'result') && renderSession()}
        </View>
      </ScrollView>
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
  progress: { gap: 8 },
  track: { height: 7, borderRadius: 4, overflow: 'hidden', backgroundColor: '#DEDCD0' },
  fill: { height: 7, backgroundColor: '#3E7759' },
  prompt: { color: '#1C3127', fontSize: 22, fontWeight: '800' },
  feedback: { fontSize: 17, color: '#285A41', fontWeight: '700' },
  incorrect: { color: '#913C30' },
  result: { padding: 20, borderRadius: 18, backgroundColor: '#E5E9DA', gap: 8 },
  score: { fontSize: 46, fontWeight: '800', color: '#233D30' },
});
