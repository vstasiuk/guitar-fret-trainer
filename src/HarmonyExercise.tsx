import { seventhTasks } from './sevenths';
import { seventhText } from './seventhTranslations';
import { useRef, useState } from 'react';
import { Modal, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { cagedTasks, matchesCagedNote } from './caged';
import { cagedText } from './cagedTranslations';
import { Fretboard } from './Fretboard';
import { GuitarPracticeScreenAwake } from './GuitarPracticeScreenAwake';
import { guitarPracticeTranslations } from './guitarPracticeTranslations';
import { harmonyTasks, matchesHarmonyPitch, positionsForPitch, taskDegrees } from './harmonyPractice';
import { harmonyBoardSettings, useHarmonyStyles } from './HarmonyUI';
import { harmonyText, intervalName } from './harmonyTranslations';
import { degreeSemitones, noteAtDegree, spelledPitch } from './intervals';
import { PathButton } from './LearningPathButton';
import { noteLabel, showNoteNames } from './music';
import type { Position, Settings } from './music';
import { SettingsSegments } from './settingsUI';
import { translations } from './translations';
import { TunerScreen } from './TunerScreen';
import { useQuestionAutoAdvance } from './useQuestionAutoAdvance';
import { useGuitarPractice } from './useGuitarPractice';

type Attempt = {
  step: number;
  answered: Position[];
  mistake?: Position | true;
  last?: string;
  hint: 0 | 1 | 2;
};

const newAttempt: Attempt = { step: 0, answered: [], hint: 0 };

export function HarmonyExercise({ exercise = 'harmony', settings, play, stopReference, onProgress, onSolved, onRestart }: {
  exercise?: 'harmony' | 'caged' | 'sevenths';
  settings: Settings;
  play: (pitch: number) => void;
  stopReference: () => Promise<void> | undefined;
  onProgress: (count: number) => void;
  onSolved: () => void;
  onRestart: () => void;
}) {
  const { language } = settings;
  const t = harmonyText[language];
  const c = cagedText[language];
  const g = guitarPracticeTranslations[language];
  const ui = translations[language];
  const styles = useHarmonyStyles();
  const [mode, setMode] = useState(settings.findInput);
  const [tuning, setTuning] = useState(false);
  const [index, setIndex] = useState(0);
  const [attempt, setAttempt] = useState<Attempt>(newAttempt);
  const current = useRef(newAttempt);
  const advanced = useRef(-1);
  const tasks = exercise === 'caged' ? cagedTasks : exercise === 'sevenths' ? seventhTasks : harmonyTasks;
  const task = tasks[index];
  const caged = task?.kind === 'caged' ? task : undefined;
  const degrees = task ? task.kind === 'caged' ? task.degrees : taskDegrees(task) : [];
  const degree = degrees[attempt.step];
  const complete = !!task && !degree;
  const guitar = mode === 'guitar';
  const source = task?.kind === 'interval' ? task.source : undefined;
  const root = task?.kind === 'interval' ? noteLabel(task.source.note, 'sharp') : task?.root ?? 'C';
  const expectedPosition = caged?.targets[attempt.step];
  const expected = degree ? expectedPosition?.pitch ?? (source?.pitch ?? spelledPitch(root)) + degreeSemitones(degree) : undefined;

  function update(next: Attempt) {
    current.current = next;
    setAttempt(next);
  }

  function submit(pitch: number, position?: Position) {
    if (!task || expected === undefined || advanced.current === index || current.current.step !== attempt.step) return;
    const correct = expectedPosition ? matchesCagedNote(expectedPosition, pitch, position)
      : matchesHarmonyPitch(pitch, expected, !!source);
    if (!correct) {
      update({ ...attempt, mistake: position ?? true, hint: attempt.hint || 1 });
      return;
    }
    const answer = position ?? expectedPosition ?? positionsForPitch(pitch, true)[0] ?? positionsForPitch(pitch, false)[0];
    const step = attempt.step + 1;
    update({ step, answered: [...attempt.answered, answer], last: noteAtDegree(root, degree), hint: 0 });
    if (step === degrees.length) onProgress(index + 1);
  }

  function advance() {
    if (!complete || advanced.current === index) return;
    advanced.current = index;
    setIndex(index + 1);
    update(newAttempt);
    if (index + 1 === tasks.length) onSolved();
  }

  const input = useGuitarPractice(guitar && !!task && !tuning, stopReference, pitch => {
    if (guitar && !tuning) submit(pitch);
  });
  useQuestionAutoAdvance(complete && guitar && !tuning && settings.guitarAutoAdvance ? task : undefined, advance);

  if (!task) return <View style={styles.card}>
    <Text accessibilityLiveRegion="polite" style={styles.heading}>{t.done}</Text>
    <PathButton secondary onPress={() => {
      setIndex(0);
      update(newAttempt);
      advanced.current = -1;
      onRestart();
    }}>{t.restart}</PathButton>
  </View>;

  const suggested = attempt.hint === 2 && expected !== undefined
    ? expectedPosition ?? positionsForPitch(expected, !!source)[0] : undefined;
  const chord = task.kind === 'build' || task.kind === 'change' ? root + task.suffix.replace('b', '♭') : undefined;
  const prompt = task.kind === 'interval' ? intervalName(task.degree, language)
    : task.kind === 'caged' ? c.form + ' ' + task.form + ' · ' + c.chord + ' ' + task.root
      : task.kind === 'build' ? chord : root + task.from.replace('b', '♭') + ' → ' + chord;
  const visibleDegree = (task.kind === 'build' || caged) && degree && !complete
    ? degrees.map((value, i) => i < attempt.step ? '✓' : i === attempt.step ? '▸ ' + value : value).join(' · ')
    : undefined;
  const instruction = task.kind === 'interval' ? t.intervalTask : task.kind === 'build' ? t.buildTask
    : task.kind === 'change' ? task.previous ? t.changeTask : seventhText[language].add
      : task.rootOnly ? c.rootTask : c.triadTask;
  const status = input.status === 'listening' ? g.listening : g[input.status];

  return <>
    {guitar && <GuitarPracticeScreenAwake />}
    <SettingsSegments value={mode} onChange={value => {
      setMode(value);
      update({ ...current.current, mistake: undefined });
    }} options={[{ value: 'touch', label: g.touch }, { value: 'guitar', label: g.guitar }]} />
    {guitar && <>
      <Text style={styles.secondary}>{status}</Text>
      <PathButton secondary onPress={() => setTuning(true)}>{g.tune}</PathButton>
      {input.status === 'error' && <PathButton secondary onPress={input.retry}>{g.retry}</PathButton>}
    </>}
    <View style={styles.card}>
      <Text style={styles.secondary}>{ui.question(index + 1, tasks.length)}</Text>
      <Text accessibilityRole="header" style={styles.heading}>{prompt}</Text>
      {caged?.root === 'D' && <Text style={styles.body}>{c.transfer}</Text>}
      <Text style={styles.body}>{instruction}</Text>
      {caged && <Text style={styles.secondary}>{guitar ? c.guitarTip : c.touchTip}</Text>}
      {visibleDegree && <Text style={styles.body}>{t.formula} · {visibleDegree}</Text>}
      <Text accessibilityLiveRegion="polite" style={attempt.mistake ? styles.error : styles.good}>
        {attempt.mistake ? guitar ? g.wrong : t.wrong : attempt.last ? t.right + ' · ' + showNoteNames(attempt.last, language) : ''}
      </Text>
      {attempt.hint > 0 && degree && <Text accessibilityLiveRegion="polite" style={styles.body}>
        {task.kind === 'change' && task.previous ? t.changeHint + ' · ' + task.previous + ' → ' + degree + '\n' : ''}
        {caged ? c.frets + ' · ' + caged.first + '–' + caged.last : t.distanceHint + ' · ' + degreeSemitones(degree)}
        {suggested ? '\n' + showNoteNames(noteAtDegree(root, degree), language) + ' · ' + ui.fretPosition(suggested.string, suggested.fret) : ''}
      </Text>}
      {complete ? <PathButton onPress={advance}>{ui.next}</PathButton> :
        <PathButton secondary disabled={attempt.hint === 2} onPress={() => update({ ...current.current, hint: attempt.hint ? 2 : 1 })}>
          {attempt.hint ? t.reveal : t.hint}
        </PathButton>}
    </View>
    <Fretboard settings={{ ...harmonyBoardSettings(settings), last: caged ? 13 : 12 }} reference={source} found={attempt.answered}
      focusFret={suggested?.fret ?? (caged && attempt.hint ? caged.first : source?.fret)}
      solution={suggested} target={suggested} tapped={typeof attempt.mistake === 'object' ? attempt.mistake : undefined}
      labelFor={position => suggested?.note === position.note && degree ? noteAtDegree(root, degree)
        : source?.pitch === position.pitch ? root : noteLabel(position.note, settings.notation)}
      onSelect={!guitar && !complete ? position => {
        submit(position.pitch, position);
        play(position.pitch);
      } : undefined} />
    <Modal visible={tuning} onRequestClose={() => setTuning(false)} animationType="slide">
      <SafeAreaView style={styles.modal}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <PathButton onPress={() => setTuning(false)}>{g.resume}</PathButton>
          {tuning && <TunerScreen language={language} />}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  </>;
}
